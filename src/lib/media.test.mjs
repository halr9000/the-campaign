import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPanoramaConfig, normalizeMediaItem, normalizeMediaItems } from './media.js';

test('defaults a media item to an image and resolves the deployment base path', () => {
  assert.deepEqual(normalizeMediaItem({ src: '/media/photo.jpg', alt: 'Photo' }, '/the-campaign/'), {
    src: '/the-campaign/media/photo.jpg',
    preview: '/the-campaign/media/photo.jpg',
    alt: 'Photo',
    type: 'image',
    title: '',
    author: '',
    caption: '',
  });
});

test('preserves panorama metadata and preview override', () => {
  const item = normalizeMediaItem({
    src: '/media/panoramas/library.jpg',
    preview: '/media/panoramas/library-preview.jpg',
    alt: 'Library panorama',
    type: 'panorama',
    title: 'George Peabody Library',
    author: 'Matthew Petroff',
    caption: 'A quiet room with a very loud ceiling.',
  }, '/the-campaign/');
  assert.equal(item.type, 'panorama');
  assert.equal(item.preview, '/the-campaign/media/panoramas/library-preview.jpg');
  assert.equal(item.title, 'George Peabody Library');
  assert.equal(item.author, 'Matthew Petroff');
  assert.equal(item.caption, 'A quiet room with a very loud ceiling.');
});

test('a normalized panorama item contains the fields the modal and caption consume', () => {
  const item = normalizeMediaItem({ src: 'media/pano.jpg', alt: 'Pano', type: 'panorama' });
  assert.deepEqual(Object.keys(item).sort(), ['alt', 'author', 'caption', 'preview', 'src', 'title', 'type']);
  assert.equal(item.type, 'panorama');
});

test('normalizes a list without mutating its input', () => {
  const input = [{ src: 'media/a.jpg', alt: 'A' }];
  const result = normalizeMediaItems(input, '/');
  assert.deepEqual(result[0], { src: '/media/a.jpg', preview: '/media/a.jpg', alt: 'A', type: 'image', title: '', author: '', caption: '' });
  assert.deepEqual(input, [{ src: 'media/a.jpg', alt: 'A' }]);
});

test('gallery items retain a panorama type for the launch control', () => {
  const items = normalizeMediaItems([
    { src: '/media/a.jpg', alt: 'A' },
    { src: '/media/pano.jpg', alt: 'Pano', type: 'panorama' },
  ]);
  assert.equal(items[0].type, 'image');
  assert.equal(items[1].type, 'panorama');
  assert.ok(items.every((item) => item.src && item.preview && item.alt !== undefined));
});

test('builds the minimal gyro panorama configuration', () => {
  assert.deepEqual(getPanoramaConfig({
    src: '/media/panorama.jpg',
    preview: '/media/preview.jpg',
    title: 'Library',
    author: 'Photographer',
  }), {
    type: 'equirectangular',
    panorama: '/media/panorama.jpg',
    preview: '/media/preview.jpg',
    title: 'Library',
    author: 'Photographer',
    autoLoad: true,
    orientationOnByDefault: true,
    showControls: false,
    compass: false,
  });
});
