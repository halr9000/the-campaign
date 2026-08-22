import { getPanoramaConfig } from '../lib/media.js';
import {
  createOrientationPermissionRequester,
  createRetryableLoader,
  getPanoramaPresentation,
  toPanoramaErrorMessage,
} from '../lib/panorama.js';

const modal = document.querySelector('[data-panorama-modal]');
const stage = modal?.querySelector('[data-panorama-stage]');
const status = modal?.querySelector('[data-panorama-status]');
const description = modal?.querySelector('[data-panorama-description]');
const metadata = modal?.querySelector('[data-panorama-meta]');
const title = modal?.querySelector('[data-panorama-title]');
const author = modal?.querySelector('[data-panorama-author]');
const errorPanel = modal?.querySelector('[data-panorama-error]');
const errorMessage = modal?.querySelector('[data-panorama-error-message]');
const retryButton = modal?.querySelector('[data-panorama-retry]');
const closeButtons = modal?.querySelectorAll('[data-panorama-close]') ?? [];
const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

let viewer;
let opener;
let activeItem;
let activeRequest = 0;

const requestOrientationPermission = createOrientationPermissionRequester();

function vendorUrl(filename) {
  return `${baseUrl}vendor/pannellum/${filename}`;
}

function waitForStylesheet(stylesheet) {
  return new Promise((resolve, reject) => {
    stylesheet.addEventListener('load', () => {
      stylesheet.dataset.pannellumLoadState = 'ready';
      resolve();
    }, { once: true });
    stylesheet.addEventListener('error', () => {
      stylesheet.remove();
      reject(new Error('Panorama styles could not load.'));
    }, { once: true });
  });
}

function loadStylesheet() {
  const existing = document.querySelector('link[data-pannellum-styles]');
  if (existing?.dataset.pannellumLoadState === 'ready' || existing?.sheet) return Promise.resolve();
  if (existing) return waitForStylesheet(existing);

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = vendorUrl('pannellum.css');
  stylesheet.dataset.pannellumStyles = 'true';
  stylesheet.dataset.pannellumLoadState = 'loading';
  const ready = waitForStylesheet(stylesheet);
  document.head.append(stylesheet);
  return ready;
}

function waitForRuntime(script) {
  return new Promise((resolve, reject) => {
    script.addEventListener('load', () => {
      if (window.pannellum) {
        script.dataset.pannellumLoadState = 'ready';
        resolve(window.pannellum);
        return;
      }

      script.remove();
      reject(new Error('Panorama viewer could not load.'));
    }, { once: true });
    script.addEventListener('error', () => {
      script.remove();
      reject(new Error('Panorama viewer could not load.'));
    }, { once: true });
  });
}

function loadRuntime() {
  if (window.pannellum) return Promise.resolve(window.pannellum);

  const existing = document.querySelector('script[data-pannellum-runtime]');
  if (existing) return waitForRuntime(existing);

  const script = document.createElement('script');
  script.src = vendorUrl('pannellum.js');
  script.dataset.pannellumRuntime = 'true';
  script.dataset.pannellumLoadState = 'loading';
  const ready = waitForRuntime(script);
  document.head.append(script);
  return ready;
}

const loadPannellum = createRetryableLoader(async () => {
  const [, pannellum] = await Promise.all([loadStylesheet(), loadRuntime()]);
  return pannellum;
});

function setStatus(message = '') {
  if (status) status.textContent = message;
}

function clearError() {
  if (errorPanel) errorPanel.hidden = true;
  if (errorMessage) errorMessage.textContent = '';
}

function destroyViewer() {
  viewer?.destroy();
  viewer = undefined;
  stage?.replaceChildren();
}

function renderPresentation(item) {
  if (!description || !metadata || !title || !author) return;

  const presentation = getPanoramaPresentation(item);
  description.textContent = presentation.description;
  title.textContent = presentation.title;
  author.textContent = presentation.author;
  title.hidden = !presentation.title;
  author.hidden = !presentation.author;
  metadata.hidden = !presentation.hasVisibleMetadata;
}

function showError(error) {
  const message = toPanoramaErrorMessage(error);
  if (stage) stage.ariaBusy = 'false';
  if (errorMessage) errorMessage.textContent = message;
  if (errorPanel) errorPanel.hidden = false;
  setStatus(message);
}

function resetModal() {
  if (modal?.open) return;

  activeRequest += 1;
  destroyViewer();
  renderPresentation({});
  clearError();
  setStatus();
  delete document.body.dataset.modalOpen;
  activeItem = undefined;
  const previousOpener = opener;
  opener = undefined;
  previousOpener?.focus();
}

function closePanorama() {
  activeRequest += 1;
  if (modal?.open) modal.close();
  else resetModal();
}

async function initialisePanorama(item, requestId, permissionRequest) {
  try {
    const [, pannellum] = await Promise.all([permissionRequest, loadPannellum()]);
    if (!modal?.open || activeItem !== item || activeRequest !== requestId || !pannellum) return;

    viewer = pannellum.viewer(stage, getPanoramaConfig(item));
    viewer.on('error', (message) => {
      if (modal.open && activeRequest === requestId) showError(`Panorama error: ${message}`);
    });
    if (stage) stage.ariaBusy = 'false';
    setStatus();
  } catch (error) {
    if (!modal?.open || activeItem !== item || activeRequest !== requestId) return;
    showError(error);
  }
}

function openPanorama(item, trigger) {
  if (!modal || !stage || !item?.src) return;

  const permissionRequest = requestOrientationPermission();
  const requestId = ++activeRequest;

  const wasOpen = modal.open;
  if (wasOpen) destroyViewer();
  opener = trigger;
  activeItem = item;
  renderPresentation(item);
  clearError();
  stage.ariaBusy = 'true';
  setStatus('Loading panorama.');
  document.body.dataset.modalOpen = 'true';
  if (!wasOpen) modal.showModal();
  initialisePanorama(item, requestId, permissionRequest);
}

function retryPanorama() {
  if (!modal?.open || !activeItem) return;

  const requestId = ++activeRequest;
  destroyViewer();
  clearError();
  stage.ariaBusy = 'true';
  setStatus('Loading panorama.');
  initialisePanorama(activeItem, requestId, requestOrientationPermission());
}

if (modal) {
  document.addEventListener('blacksite:open-panorama', (event) => {
    const { item, trigger } = event.detail ?? {};
    openPanorama(item, trigger);
  });

  closeButtons.forEach((button) => button.addEventListener('click', closePanorama));
  retryButton?.addEventListener('click', retryPanorama);
  modal.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' && event.keyCode !== 27) return;
    event.preventDefault();
    event.stopPropagation();
    closePanorama();
  }, true);
  modal.addEventListener('cancel', (event) => {
    event.preventDefault();
    closePanorama();
  });
  modal.addEventListener('close', resetModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closePanorama();
  });
}
