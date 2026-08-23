import { getHorizontalSwipeChange, shouldCaptureHorizontalSwipe, wrapMediaIndex } from '../lib/media-gallery.js';

function getGalleryItems(gallery) {
  try {
    const items = JSON.parse(gallery.dataset.mediaGallery ?? '[]');
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function initialiseGallery(gallery) {
  const items = getGalleryItems(gallery);
  const viewport = gallery.querySelector('[data-media-viewport]');
  const image = gallery.querySelector('[data-media-image]');
  const previous = gallery.querySelector('[data-media-action="previous"]');
  const next = gallery.querySelector('[data-media-action="next"]');
  const panorama = gallery.querySelector('[data-media-action="open-panorama"]');
  const caption = gallery.querySelector('[data-media-caption]');

  if (!items.length || !viewport || !image || !previous || !next || !panorama || !caption) return;

  let activeIndex = 0;
  let pointerStart;
  let suppressNextClick = false;

  const update = () => {
    const item = items[activeIndex];
    image.src = item.preview;
    image.alt = item.alt;
    gallery.dataset.mediaActiveIndex = String(activeIndex);
    viewport.dataset.mediaType = item.type;
    caption.textContent = item.caption;
    caption.hidden = !item.caption;
    panorama.hidden = item.type !== 'panorama';
  };

  const moveBy = (change) => {
    activeIndex = wrapMediaIndex(activeIndex + change, items.length);
    update();
  };

  const stopRecordCarousel = (event) => event.stopPropagation();

  previous.addEventListener('click', (event) => {
    stopRecordCarousel(event);
    moveBy(-1);
  });

  next.addEventListener('click', (event) => {
    stopRecordCarousel(event);
    moveBy(1);
  });

  panorama.addEventListener('click', (event) => {
    stopRecordCarousel(event);
    panorama.dispatchEvent(new CustomEvent('blacksite:open-panorama', {
      bubbles: true,
      detail: { item: items[activeIndex], trigger: panorama },
    }));
  });

  viewport.addEventListener('click', (event) => {
    if (!suppressNextClick) return;
    suppressNextClick = false;
    event.preventDefault();
    event.stopPropagation();
  });

  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    suppressNextClick = false;
    pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY, locked: false };
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;

    if (!pointerStart.locked && shouldCaptureHorizontalSwipe(pointerStart, { x: event.clientX, y: event.clientY })) {
      event.preventDefault();
      viewport.setPointerCapture(event.pointerId);
      pointerStart.locked = true;
    }
  });

  const finishPointer = (event) => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;

    const change = getHorizontalSwipeChange(pointerStart, { x: event.clientX, y: event.clientY });
    if (pointerStart.locked && viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    pointerStart = undefined;

    if (change) {
      event.preventDefault();
      suppressNextClick = true;
      moveBy(change);
    }
  };

  viewport.addEventListener('pointerup', finishPointer);
  viewport.addEventListener('pointercancel', (event) => {
    if (pointerStart?.id === event.pointerId) pointerStart = undefined;
  });
  update();
}

export function initialiseMediaGalleries(root = document) {
  root.querySelectorAll('[data-media-gallery]').forEach(initialiseGallery);
}
