import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createOrientationPermissionRequester,
  createRetryableLoader,
  getPanoramaPresentation,
  toPanoramaErrorMessage,
} from './panorama.js';

test('requests device-orientation permission synchronously and only once', async () => {
  let calls = 0;
  let resolvePermission;
  const requestPermission = createOrientationPermissionRequester(() => ({
    requestPermission() {
      calls += 1;
      return new Promise((resolve) => { resolvePermission = resolve; });
    },
  }));

  const firstRequest = requestPermission();
  const secondRequest = requestPermission();

  assert.equal(calls, 1);
  assert.equal(firstRequest, secondRequest);
  resolvePermission('granted');
  assert.equal(await firstRequest, 'granted');
});

test('normalizes denied and unavailable orientation permission to fallback states', async () => {
  const denied = createOrientationPermissionRequester(() => ({
    requestPermission: () => Promise.resolve('denied'),
  }));
  const unavailable = createOrientationPermissionRequester(() => undefined);

  assert.equal(await denied(), 'denied');
  assert.equal(await unavailable(), 'unavailable');
});

test('shares a successful loader result across concurrent and later calls', async () => {
  let attempts = 0;
  let resolveLoad;
  const load = createRetryableLoader(() => {
    attempts += 1;
    return new Promise((resolve) => { resolveLoad = resolve; });
  });

  const firstLoad = load();
  const concurrentLoad = load();

  assert.equal(firstLoad, concurrentLoad);
  assert.equal(attempts, 1);
  resolveLoad('ready');
  assert.equal(await firstLoad, 'ready');
  assert.equal(await load(), 'ready');
  assert.equal(attempts, 1);
});

test('clears a rejected loader result so a retry can run', async () => {
  let attempts = 0;
  const load = createRetryableLoader(() => {
    attempts += 1;
    return attempts === 1
      ? Promise.reject(new Error('first load failed'))
      : Promise.resolve('ready');
  });

  await assert.rejects(load(), /first load failed/);
  assert.equal(await load(), 'ready');
  assert.equal(attempts, 2);
});

test('keeps panorama alt text separate from optional visible metadata', () => {
  assert.deepEqual(getPanoramaPresentation({
    alt: 'A full view of the observation deck',
    title: '',
    author: '',
  }), {
    description: 'A full view of the observation deck',
    title: '',
    author: '',
    hasVisibleMetadata: false,
  });

  assert.deepEqual(getPanoramaPresentation({
    alt: 'A full view of the observation deck',
    title: 'Observation deck',
    author: 'Blacksite archive',
  }), {
    description: 'A full view of the observation deck',
    title: 'Observation deck',
    author: 'Blacksite archive',
    hasVisibleMetadata: true,
  });
});

test('returns a readable panorama error message for thrown and unknown failures', () => {
  assert.equal(toPanoramaErrorMessage(new Error('Panorama styles could not load.')), 'Panorama styles could not load.');
  assert.equal(toPanoramaErrorMessage('WebGL failed'), 'WebGL failed');
  assert.equal(toPanoramaErrorMessage(null), 'Panorama viewer could not load.');
});
