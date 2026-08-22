import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getHorizontalSwipeChange, shouldCaptureHorizontalSwipe, wrapMediaIndex } from './media-gallery.js';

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
