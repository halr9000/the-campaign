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
    this.capturedPointers = new Set();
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

  setPointerCapture(pointerId) { this.capturedPointers.add(pointerId); }
  hasPointerCapture(pointerId) { return this.capturedPointers.has(pointerId); }
  releasePointerCapture(pointerId) { this.capturedPointers.delete(pointerId); }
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

function pointer(target, type, { x, y, pointerId = 1 } = {}) {
  let stopped = false;
  let prevented = false;
  target.dispatchEvent({
    type,
    bubbles: true,
    target,
    pointerId,
    pointerType: 'touch',
    button: 0,
    clientX: x,
    clientY: y,
    get cancelBubble() { return stopped; },
    get defaultPrevented() { return prevented; },
    stopPropagation() { stopped = true; },
    preventDefault() { prevented = true; },
  });
}

function commitSwipe(target) {
  pointer(target, 'pointerdown', { x: 100, y: 20 });
  pointer(target, 'pointermove', { x: 40, y: 22 });
  pointer(target, 'pointerup', { x: 40, y: 22 });
}

function tap(target) {
  pointer(target, 'pointerdown', { x: 40, y: 22 });
  pointer(target, 'pointerup', { x: 40, y: 22 });
  click(target);
}

function galleryFixture() {
  const card = new FakeNode();
  const gallery = new FakeNode(card);
  const viewport = new FakeNode(gallery);
  const image = new FakeNode(viewport);
  const previous = new FakeNode(viewport);
  const next = new FakeNode(viewport);
  const panorama = new FakeNode(viewport);
  const caption = new FakeNode(viewport);
  let cardClicks = 0;

  gallery.dataset.mediaGallery = JSON.stringify([
    { src: '/portrait.png', preview: '/portrait.png', alt: 'Portrait', type: 'image', caption: 'A portrait from the road.' },
  ]);
  gallery.nodes = new Map([
    ['[data-media-viewport]', viewport],
    ['[data-media-image]', image],
    ['[data-media-action="previous"]', previous],
    ['[data-media-action="next"]', next],
    ['[data-media-action="open-panorama"]', panorama],
    ['[data-media-caption]', caption],
  ]);
  card.addEventListener('click', () => { cardClicks += 1; });
  initialiseMediaGalleries({ querySelectorAll: () => [gallery] });

  return { image, viewport, previous, next, panorama, caption, getCardClicks: () => cardClicks };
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

test('a committed gallery swipe suppresses only its follow-up click', () => {
  const fixture = galleryFixture();

  commitSwipe(fixture.image);
  click(fixture.image);
  click(fixture.image);

  assert.equal(fixture.getCardClicks(), 1);
});

test('a genuine tap after a gallery swipe still bubbles to center an inactive card', () => {
  const fixture = galleryFixture();

  commitSwipe(fixture.image);
  click(fixture.image);
  tap(fixture.image);

  assert.equal(fixture.getCardClicks(), 1);
});

test('gallery controls and panorama launch clicks stay isolated from the containing card', () => {
  const fixture = galleryFixture();

  click(fixture.previous);
  click(fixture.next);
  click(fixture.panorama);

  assert.equal(fixture.getCardClicks(), 0);
});

test('gallery initialization works without a numeric counter and updates the caption', () => {
  const fixture = galleryFixture();

  assert.equal(fixture.caption.textContent, 'A portrait from the road.');
  assert.equal(fixture.caption.hidden, false);
});
