const GESTURE_LOCK_DISTANCE = 24;
const GESTURE_CHANGE_DISTANCE = 48;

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
  const counter = gallery.querySelector('[data-media-counter]');
  const previous = gallery.querySelector('[data-media-action="previous"]');
  const next = gallery.querySelector('[data-media-action="next"]');
  const panorama = gallery.querySelector('[data-media-action="open-panorama"]');

  if (!items.length || !viewport || !image || !counter || !previous || !next || !panorama) return;

  let activeIndex = 0;
  let pointerStart;

  const update = () => {
    const item = items[activeIndex];
    image.src = item.preview;
    image.alt = item.alt;
    gallery.dataset.mediaActiveIndex = String(activeIndex);
    viewport.dataset.mediaType = item.type;
    counter.textContent = `${activeIndex + 1} / ${items.length}`;
    panorama.hidden = item.type !== 'panorama';
  };

  const moveBy = (change) => {
    activeIndex = (activeIndex + change + items.length) % items.length;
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

  gallery.addEventListener('click', stopRecordCarousel);

  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY, locked: false };
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;

    const deltaX = event.clientX - pointerStart.x;
    const deltaY = event.clientY - pointerStart.y;
    if (!pointerStart.locked && Math.abs(deltaX) > GESTURE_LOCK_DISTANCE && Math.abs(deltaX) > Math.abs(deltaY)) {
      event.preventDefault();
      viewport.setPointerCapture(event.pointerId);
      pointerStart.locked = true;
    }
  });

  const finishPointer = (event) => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;

    const deltaX = event.clientX - pointerStart.x;
    const deltaY = event.clientY - pointerStart.y;
    if (pointerStart.locked && viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    pointerStart = undefined;

    if (Math.abs(deltaX) > GESTURE_CHANGE_DISTANCE && Math.abs(deltaX) > Math.abs(deltaY)) {
      event.preventDefault();
      moveBy(deltaX < 0 ? 1 : -1);
    }
  };

  viewport.addEventListener('pointerup', finishPointer);
  viewport.addEventListener('pointercancel', (event) => {
    if (pointerStart?.id === event.pointerId) pointerStart = undefined;
  });
  update();
}

document.querySelectorAll('[data-media-gallery]').forEach(initialiseGallery);
