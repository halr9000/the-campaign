import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialiseRecordCarousel } from '../scripts/record-carousel.js';

function fixture(hash = '') {
  const events = new Map();
  const winEvents = new Map();
  const location = { hash, href: `https://example.test/the-campaign/crew/?view=all${hash}` };
  const writes = [];
  const cards = ['kreia', 'dax-thorne', 'maurice'].map((id, index) => ({
    id,
    classList: { toggle() {} },
    getBoundingClientRect: () => ({ left: index * 300 - track.scrollLeft, width: 300 }),
    closest: (selector) => selector === '[data-record-card]' ? cards[index] : null,
  }));
  const track = {
    scrollLeft: 0, clientWidth: 300,
    querySelectorAll: () => cards,
    getBoundingClientRect: () => ({ left: 0 }),
    addEventListener: (type, fn) => events.set(type, fn),
    scrollTo({ left }) { this.scrollLeft = left; },
    closest: () => ({ querySelectorAll: () => [] }),
  };
  const win = {
    location,
    history: { state: { existing: true }, replaceState(state, _, url) {
      writes.push({ state, url: String(url) }); location.href = String(url); location.hash = new URL(url).hash;
    } },
    addEventListener: (type, fn) => winEvents.set(type, fn),
    setTimeout, clearTimeout,
    matchMedia: () => ({ matches: true }),
  };
  initialiseRecordCarousel(track, win);
  return { track, cards, events, winEvents, location, writes };
}

test('a direct card anchor restores the matching card instead of the first', () => {
  const f = fixture('#maurice');
  assert.equal(f.track.scrollLeft, 600);
  assert.equal(f.location.hash, '#maurice');
});

test('unknown or malformed anchors safely fall back to the first card', () => {
  assert.equal(fixture('#missing').track.scrollLeft, 0);
  assert.equal(fixture('#%invalid').track.scrollLeft, 0);
});

test('opening a card records its anchor without adding browser history', () => {
  const f = fixture();
  f.events.get('click')({ target: f.cards[2] });
  assert.equal(f.location.hash, '#maurice');
  assert.match(f.writes.at(-1).url, /\?view=all#maurice$/);
  assert.deepEqual(f.writes.at(-1).state, { existing: true });
});

test('back-forward cache and hash navigation restore the selected card', () => {
  const f = fixture('#maurice');
  f.track.scrollLeft = 0;
  f.winEvents.get('pageshow')();
  assert.equal(f.track.scrollLeft, 600);
  f.location.hash = '#dax-thorne';
  f.winEvents.get('hashchange')();
  assert.equal(f.track.scrollLeft, 300);
});
