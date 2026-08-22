import { getPanoramaConfig } from '../lib/media.js';

const modal = document.querySelector('[data-panorama-modal]');
const stage = modal?.querySelector('[data-panorama-stage]');
const status = modal?.querySelector('[data-panorama-status]');
const metadata = modal?.querySelector('[data-panorama-meta]');
const title = modal?.querySelector('[data-panorama-title]');
const author = modal?.querySelector('[data-panorama-author]');
const closeButton = modal?.querySelector('[data-panorama-close]');
const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

let viewer;
let opener;
let activeItem;
let pannellumReady;

function vendorUrl(filename) {
  return `${baseUrl}vendor/pannellum/${filename}`;
}

function loadStylesheet() {
  const existing = document.querySelector('link[data-pannellum-styles]');
  if (existing) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = vendorUrl('pannellum.css');
    stylesheet.dataset.pannellumStyles = 'true';
    stylesheet.addEventListener('load', resolve, { once: true });
    stylesheet.addEventListener('error', () => reject(new Error('Panorama styles could not load.')), { once: true });
    document.head.append(stylesheet);
  });
}

function loadPannellum() {
  if (window.pannellum) return Promise.resolve(window.pannellum);
  if (pannellumReady) return pannellumReady;

  pannellumReady = Promise.all([
    loadStylesheet(),
    new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-pannellum-runtime]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.pannellum), { once: true });
        existing.addEventListener('error', () => reject(new Error('Panorama viewer could not load.')), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = vendorUrl('pannellum.js');
      script.dataset.pannellumRuntime = 'true';
      script.addEventListener('load', () => resolve(window.pannellum), { once: true });
      script.addEventListener('error', () => reject(new Error('Panorama viewer could not load.')), { once: true });
      document.head.append(script);
    }),
  ]).then(([, pannellum]) => pannellum);

  return pannellumReady;
}

function setStatus(message = '') {
  if (status) status.textContent = message;
}

function destroyViewer() {
  viewer?.destroy();
  viewer = undefined;
  stage?.replaceChildren(status);
}

function renderMetadata(item) {
  if (!metadata || !title || !author) return;
  title.textContent = item.title;
  author.textContent = item.author;
  title.hidden = !item.title;
  author.hidden = !item.author;
  metadata.hidden = !item.title && !item.author;
}

function resetModal() {
  if (modal?.open) return;
  destroyViewer();
  renderMetadata({ title: '', author: '' });
  setStatus();
  delete document.body.dataset.modalOpen;
  activeItem = undefined;
  const previousOpener = opener;
  opener = undefined;
  previousOpener?.focus();
}

function closePanorama() {
  if (modal?.open) modal.close();
  else resetModal();
}

async function openPanorama(item, trigger) {
  if (!modal || !stage || !item?.src) return;

  if (modal.open) destroyViewer();
  else modal.showModal();
  opener = trigger;
  activeItem = item;
  renderMetadata(item);
  setStatus('Loading panorama.');
  document.body.dataset.modalOpen = 'true';

  try {
    const pannellum = await loadPannellum();
    if (!modal.open || activeItem !== item || !pannellum) return;

    viewer = pannellum.viewer(stage, getPanoramaConfig(item));
    viewer.on('error', (message) => setStatus(`Panorama error: ${message}`));
    stage.append(status);
    setStatus();
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'Panorama viewer could not load.');
  }
}

if (modal) {
  document.addEventListener('blacksite:open-panorama', (event) => {
    const { item, trigger } = event.detail ?? {};
    openPanorama(item, trigger);
  });

  closeButton?.addEventListener('click', closePanorama);
  modal.addEventListener('cancel', (event) => {
    event.preventDefault();
    closePanorama();
  });
  modal.addEventListener('close', resetModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closePanorama();
  });
}
