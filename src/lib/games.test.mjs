import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGames } from './games.js';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'campaign-games-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'test-game'));
  writeFileSync(join(dir, 'test-game', 'index.html'), '<title>Test</title>');
  writeFileSync(join(dir, 'test-game', 'cover.png'), '');
  return dir;
}
const game = { slug: 'test-game', title: 'Test game', description: 'An example release.' };

test('allows an empty public gallery without placeholder games', () => {
  assert.deepEqual(getGames([], '/the-campaign/'), []);
});

test('resolves the GitHub Pages base and an optional thumbnail', (t) => {
  const dir = fixture(t);
  assert.deepEqual(getGames([{ ...game, thumbnail: 'cover.png' }], '/the-campaign', dir), [
    { ...game, href: '/the-campaign/games/test-game/', image: '/the-campaign/games/test-game/cover.png' },
  ]);
  assert.equal(getGames([game], '/', dir)[0].href, '/games/test-game/');
});

test('rejects an unexported game rather than building a broken link', (t) => {
  const dir = fixture(t);
  assert.throws(() => getGames([{ ...game, slug: 'missing' }], '/', dir), /missing its index/);
});

test('rejects duplicate slugs, path escapes, and missing cover files', (t) => {
  const dir = fixture(t);
  assert.throws(() => getGames([game, game], '/', dir), /Duplicate/);
  assert.throws(() => getGames([{ ...game, slug: '../secret' }], '/', dir), /Invalid/);
  assert.throws(() => getGames([{ ...game, thumbnail: '../cover.png' }], '/', dir), /thumbnail/);
  assert.throws(() => getGames([{ ...game, thumbnail: 'absent.png' }], '/', dir), /thumbnail/);
});

test('rejects missing catalog copy', (t) => {
  const dir = fixture(t);
  assert.throws(() => getGames([{ ...game, title: '  ' }], '/', dir), /title and description/);
});
