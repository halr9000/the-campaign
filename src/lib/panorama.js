const asText = (value) => typeof value === 'string' ? value : '';

export function createOrientationPermissionRequester(getOrientationEvent = () => globalThis.DeviceOrientationEvent) {
  let permissionRequest;

  return function requestOrientationPermission() {
    if (permissionRequest) return permissionRequest;

    const orientationEvent = getOrientationEvent();
    if (typeof orientationEvent?.requestPermission !== 'function') {
      permissionRequest = Promise.resolve('unavailable');
      return permissionRequest;
    }

    try {
      permissionRequest = Promise.resolve(orientationEvent.requestPermission())
        .then((result) => result === 'granted' ? 'granted' : 'denied')
        .catch(() => 'denied');
    } catch {
      permissionRequest = Promise.resolve('denied');
    }

    return permissionRequest;
  };
}

export function createRetryableLoader(load) {
  let cachedLoad;

  return function loadOnce() {
    if (cachedLoad) return cachedLoad;

    try {
      cachedLoad = Promise.resolve(load());
    } catch (error) {
      return Promise.reject(error);
    }

    cachedLoad = cachedLoad.catch((error) => {
      cachedLoad = undefined;
      throw error;
    });
    return cachedLoad;
  };
}

export function getPanoramaPresentation(item = {}) {
  const title = asText(item.title);
  const author = asText(item.author);

  return {
    description: asText(item.alt),
    title,
    author,
    hasVisibleMetadata: Boolean(title || author),
  };
}

export function toPanoramaErrorMessage(error) {
  const message = error instanceof Error ? error.message : asText(error);
  return message.trim() || 'Panorama viewer could not load.';
}
