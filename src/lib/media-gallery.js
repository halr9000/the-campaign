export const GESTURE_LOCK_DISTANCE = 24;
export const GESTURE_CHANGE_DISTANCE = 48;

export function wrapMediaIndex(index, length) {
  if (!Number.isInteger(length) || length < 1) return 0;
  return ((index % length) + length) % length;
}

export function shouldCaptureHorizontalSwipe(start, end, threshold = GESTURE_LOCK_DISTANCE) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  return Math.abs(deltaX) > threshold && Math.abs(deltaX) > Math.abs(deltaY);
}

export function getHorizontalSwipeChange(start, end, threshold = GESTURE_CHANGE_DISTANCE) {
  if (!shouldCaptureHorizontalSwipe(start, end, threshold)) return 0;
  return end.x < start.x ? 1 : -1;
}
