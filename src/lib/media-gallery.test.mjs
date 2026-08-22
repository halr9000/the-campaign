import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getHorizontalSwipeChange, shouldCaptureHorizontalSwipe, wrapMediaIndex } from './media-gallery.js';
import { initialiseMediaGalleries } from '../scripts/media-gallery.js';

class FakeNode {
  constructor(parent = null) {
    this.parent = parent;
    this.dataset = {};
    this.listeners = new Map();
    this.nodes = new Map();
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatchEvent(event) {
    for (const listener of this.listeners.get(event.type) ?? []) listener(event);
    if (event.bubbles && !event.cancelBubble) this.parent?.dispatchEvent(event);
    return !event.defaultPrevented;
  }

  querySelector(selector) {
    return this.nodes.get(selector) ?? null;
  }

  setPointerCapture() {}
  hasPointerCapture() { return false; }
  releasePointerCapture() {}
}

function click(target) {
  let stopped = false;
  let prevented = false;
  target.dispatchEvent({
    type: 'click',
    bubbles: true,
    target,
    get cancelBubble() { return stopped; },
    get defaultPrevented() { return prevented; },
    stopPropagation() { stopped = true; },
    preventDefault() { prevented = true; },
  });
}

function galleryFixture() {
  const card = new FakeNode();
  const gallery = new FakeNode(card);
  const viewport = new FakeNode(gallery);
  const image = new FakeNode(viewport);
  const previous = new FakeNode(viewport);
  const next = new FakeNode(viewport);
  const panorama = new FakeNode(viewport);
  const counter = new FakeNode(viewport);
  let cardClicks = 0;

  gallery.dataset.mediaGallery = JSON.stringify([
    { src: '/portrait.png', preview: '/portrait.png', alt: 'Portrait', type: 'image' },
  ]);
  gallery.nodes = new Map([
    ['[data-media-viewport]', viewport],
    ['[data-media-image]', image],
    ['[data-media-counter]', counter],
    ['[data-media-action="previous"]', previous],
    ['[data-media-action="next"]', next],
    ['[data-media-action="open-panorama"]', panorama],
  ]);
  card.addEventListener('click', () => { cardClicks += 1; });
  initialiseMediaGalleries({ querySelectorAll: () => [gallery] });

  return { image, viewport, previous, next, panorama, getCardClicks: () => cardClicks };
}

test('wraps a gallery index circularly', () => {
  assert.equal(wrapMediaIndex(0, 3), 0);
  assert.equal(wrapMediaIndex(3, 3), 0);
  assert.equal(wrapMediaIndex(-1, 3), 2);
});

test('captures a normal horizontal gesture only after it exceeds the lock threshold', () => {
  assert.equal(shouldCaptureHorizontalSwipe({ x: 0, y: 0 }, { x: 24, y: 0 }), false);
  assert.equal(shouldCaptureHorizontalSwipe({ x: 0, y: 0 }, { x: 25, y: 4 }), true);
});

test('rejects vertical-dominant and sub-threshold swipe changes', () => {
  assert.equal(getHorizontalSwipeChange({ x: 0, y: 0 }, { x: 60, y: 80 }), 0);
  assert.equal(getHorizontalSwipeChange({ x: 0, y: 0 }, { x: -48, y: 0 }), 0);
});

test('maps committed left and right swipes to one gallery step', () => {
  assert.equal(getHorizontalSwipeChange({ x: 0, y: 0 }, { x: -49, y: 0 }), 1);
  assert.equal(getHorizontalSwipeChange({ x: 0, y: 0 }, { x: 49, y: 0 }), -1);
});

test('ordinary gallery image and viewport clicks bubble to the containing card', () => {
  const fixture = galleryFixture();

  click(fixture.image);
  click(fixture.viewport);

  assert.equal(fixture.getCardClicks(), 2);
});

test('gallery controls and panorama launch clicks stay isolated from the containing card', () => {
  const fixture = galleryFixture();

  click(fixture.previous);
  click(fixture.next);
  click(fixture.panorama);

  assert.equal(fixture.getCardClicks(), 0);
});
