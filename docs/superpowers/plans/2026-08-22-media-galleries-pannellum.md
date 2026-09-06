# Shared Media Galleries and Pannellum Panorama Viewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add local multi-image galleries and a minimal, gyro-capable Pannellum panorama viewer across the travelogue, crew, and hangar experiences while cleaning up crew roster and dossier layouts.

**Architecture:** Add a pure media-normalization module, a shared `MediaGallery.astro` component, and one shared `PanoramaModal.astro` mounted by the site layout. Page data and crew frontmatter provide media descriptors; the browser modules own only gallery index changes, isolated image swipes, modal lifecycle, and Pannellum initialization. Existing outer record carousels remain in place.

**Tech Stack:** Astro 5 static output, vanilla browser JavaScript, local CSS, Node `node:test`, self-hosted Pannellum 2.5.7 assets.

**Spec:** `docs/superpowers/specs/2026-08-22-media-galleries-pannellum-design.md`

## Global Constraints

- Panorama assets are local files under `public/media/`; there is no browser upload service or backend.
- The panorama viewer uses Pannellum 2.5.7 with `autoLoad: true`, `orientationOnByDefault: true`, `showControls: false`, and `compass: false`.
- On mobile, the panorama view exposes no viewer control chrome other than optional bottom title/author metadata and an accessible close action.
- Image-gallery swipes are handled only inside the image viewport; outer page-carousels keep their existing record-navigation behavior.
- Existing routes, copy, and the pre-existing unstaged `src/data/roster.json` modification must be preserved.
- Every production behavior is developed from a failing test first where a deterministic unit test is possible.

## File Map

- Create `src/lib/media.js`: media descriptor normalization and Pannellum configuration helpers.
- Create `src/lib/media.test.mjs`: unit tests for the pure media helpers.
- Create `src/components/MediaGallery.astro`: shared gallery markup and serialized normalized items.
- Create `src/components/PanoramaModal.astro`: one modal shell and lazy Pannellum loader.
- Create `src/scripts/media-gallery.js`: gallery index, arrows, and image-only pointer swipe behavior.
- Create `src/scripts/panorama-modal.js`: modal lifecycle, focus/scroll management, metadata, and Pannellum API integration.
- Create `public/vendor/pannellum/pannellum.js`, `public/vendor/pannellum/pannellum.css`, and required Pannellum image assets/license: self-hosted viewer runtime.
- Modify `src/layouts/Layout.astro`: mount the shared panorama modal once.
- Modify `src/content.config.ts`: validate optional crew gallery descriptors.
- Modify `src/lib/roster-merge.js`: normalize explicit crew galleries and preserve portrait fallback.
- Modify `src/lib/roster-merge.test.mjs`: cover gallery merge behavior.
- Modify `src/pages/crew/index.astro`: roster cleanup and shared gallery integration.
- Modify `src/pages/crew/[slug].astro`: dossier gallery and bio ordering.
- Modify `src/pages/travelogue.astro`: migrate entries to multi-media descriptors and shared galleries.
- Modify `src/pages/hangar/index.astro`: migrate ship cards to multi-media descriptors and shared galleries.
- Modify `src/pages/hangar/glorious-chariot.astro`, `src/pages/hangar/cloakshape.astro`, and `src/pages/hangar/banshee.astro`: use shared galleries for ship-file imagery while preserving aspect-ratio-specific presentation.
- Modify `src/styles/global.css`: gallery, modal, roster bio fade, clickable dossier region, and responsive ship-image rules.
- Create `docs/media-authoring.md`: local panorama upload/reference instructions.

---

### Task 1: Add and test pure media descriptor helpers

**Files:**
- Create: `src/lib/media.js`
- Test: `src/lib/media.test.mjs`

**Interfaces:**
- `normalizeMediaItem(item, baseUrl = '/') -> { src, preview, alt, type, title, author }`
- `normalizeMediaItems(items, baseUrl = '/') -> Array<NormalizedMediaItem>`
- `getPanoramaConfig(item) -> object`

- [ ] **Step 1: Write the failing tests**

```js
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
  }, '/the-campaign/');
  assert.equal(item.type, 'panorama');
  assert.equal(item.preview, '/the-campaign/media/panoramas/library-preview.jpg');
  assert.equal(item.title, 'George Peabody Library');
  assert.equal(item.author, 'Matthew Petroff');
});

test('normalizes a list without mutating its input', () => {
  const input = [{ src: 'media/a.jpg', alt: 'A' }];
  const result = normalizeMediaItems(input, '/');
  assert.deepEqual(result[0], { src: '/media/a.jpg', preview: '/media/a.jpg', alt: 'A', type: 'image', title: '', author: '' });
  assert.deepEqual(input, [{ src: 'media/a.jpg', alt: 'A' }]);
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
```

- [ ] **Step 2: Run the focused test and verify the expected failure**

Run: `node --test src/lib/media.test.mjs`

Expected: FAIL because `src/lib/media.js` does not yet export the helpers.

- [ ] **Step 3: Implement the minimal helpers**

Implement path normalization without assuming a trailing slash:

```js
const ensureLeadingSlash = (value) => value.startsWith('/') ? value : `/${value}`;

export function normalizeMediaItem(item, baseUrl = '/') {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const resolve = (value) => `${base}${ensureLeadingSlash(value).slice(1)}`;
  const type = item.type === 'panorama' ? 'panorama' : 'image';
  const src = resolve(item.src);
  return {
    src,
    preview: resolve(item.preview ?? item.src),
    alt: item.alt ?? '',
    type,
    title: item.title ?? '',
    author: item.author ?? '',
  };
}

export function normalizeMediaItems(items = [], baseUrl = '/') {
  return items.map((item) => normalizeMediaItem(item, baseUrl));
}

export function getPanoramaConfig(item) {
  return {
    type: 'equirectangular',
    panorama: item.src,
    preview: item.preview,
    ...(item.title ? { title: item.title } : {}),
    ...(item.author ? { author: item.author } : {}),
    autoLoad: true,
    orientationOnByDefault: true,
    showControls: false,
    compass: false,
  };
}
```

- [ ] **Step 4: Run the focused test and verify it passes**

Run: `node --test src/lib/media.test.mjs`

Expected: PASS with four passing tests.

- [ ] **Step 5: Commit the pure media foundation**

```bash
git add src/lib/media.js src/lib/media.test.mjs
git commit -m "feat: add shared media descriptor helpers"
```

### Task 2: Vendor Pannellum and build the shared panorama modal

**Files:**
- Create: `public/vendor/pannellum/pannellum.js`
- Create: `public/vendor/pannellum/pannellum.css`
- Create: `public/vendor/pannellum/controls.png` (or the exact control image referenced by the vendored CSS)
- Create: `public/vendor/pannellum/LICENSE`
- Create: `src/components/PanoramaModal.astro`
- Create: `src/scripts/panorama-modal.js`
- Modify: `src/layouts/Layout.astro`

**Interfaces:**
- `PanoramaModal.astro` renders one `<dialog data-panorama-modal>` and accepts no props.
- `window` event `campaign:open-panorama` carries `{ item, trigger }`.
- `panorama-modal.js` exposes `openPanorama(item, trigger)` and `closePanorama()` internally; no page imports it directly.

- [ ] **Step 1: Confirm the modal contract in the pure helper tests**

Create a small pure assertion in `src/lib/media.test.mjs` for the event payload shape used by the browser module:

```js
test('a normalized panorama item contains the fields the modal consumes', () => {
  const item = normalizeMediaItem({ src: 'media/pano.jpg', alt: 'Pano', type: 'panorama' });
  assert.deepEqual(Object.keys(item).sort(), ['alt', 'author', 'preview', 'src', 'title', 'type']);
  assert.equal(item.type, 'panorama');
});
```

- [ ] **Step 2: Run the helper test before browser integration**

Run: `node --test src/lib/media.test.mjs`

Expected: PASS. The modal consumes only this already-tested normalized shape; no DOM mock is needed for the browser-only lifecycle.

- [ ] **Step 3: Download the pinned Pannellum 2.5.7 runtime and license**

Use the release or its equivalent package files, then verify the CSS image reference:

```powershell
New-Item -ItemType Directory -Force public/vendor/pannellum | Out-Null
Invoke-WebRequest 'https://cdn.jsdelivr.net/npm/pannellum@2.5.7/build/pannellum.js' -OutFile public/vendor/pannellum/pannellum.js
Invoke-WebRequest 'https://cdn.jsdelivr.net/npm/pannellum@2.5.7/build/pannellum.css' -OutFile public/vendor/pannellum/pannellum.css
Invoke-WebRequest 'https://cdn.jsdelivr.net/npm/pannellum@2.5.7/build/controls.png' -OutFile public/vendor/pannellum/controls.png
Invoke-WebRequest 'https://raw.githubusercontent.com/mpetroff/pannellum/2.5.7/COPYING' -OutFile public/vendor/pannellum/LICENSE
```

If the CSS references a different image filename, download that exact referenced asset instead and keep the CSS/runtime paths relative.

- [ ] **Step 4: Add the modal markup and lazy loader**

Render a `<dialog>` with `data-panorama-modal`, a close button, `data-panorama-stage`, and `data-panorama-meta`. `panorama-modal.js` must:

1. listen for `campaign:open-panorama`;
2. store the trigger and call `showModal()`;
3. add `document.body.dataset.modalOpen = 'true'` to lock scroll;
4. load the local CSS once and append the local JS script once;
5. call `pannellum.viewer(stage, getPanoramaConfig(item))` after the script is ready;
6. render only non-empty title/author metadata in the bottom overlay;
7. report Pannellum `error` events in the stage's live region;
8. close on close button, Escape, and backdrop click;
9. destroy the viewer, clear the stage, restore scroll state, and focus the original trigger.

The mobile CSS must hide all viewer controls and position metadata with `padding-bottom: max(16px, env(safe-area-inset-bottom))`. Do not add Pannellum control buttons to the modal.

- [ ] **Step 5: Mount the modal once in the layout**

Import `PanoramaModal` in `src/layouts/Layout.astro` and render it immediately inside `.site-shell`, before `<main>`, so every page can dispatch the same event.

- [ ] **Step 6: Run the unit suite and commit the viewer foundation**

Run: `npm test`

Expected: all existing and media tests pass.

```bash
git add public/vendor/pannellum src/components/PanoramaModal.astro src/scripts/panorama-modal.js src/layouts/Layout.astro src/lib/media.test.mjs
git commit -m "feat: add minimal self-hosted panorama viewer"
```

### Task 3: Build the reusable media gallery and isolated image gestures

**Files:**
- Create: `src/components/MediaGallery.astro`
- Create: `src/scripts/media-gallery.js`
- Modify: `src/styles/global.css`

**Interfaces:**
- `<MediaGallery items={items} label="Descriptive gallery label" variant="card|detail" />`
- `data-media-gallery` contains normalized JSON from `normalizeMediaItems()`.
- A panorama launch button dispatches `campaign:open-panorama` with the active normalized item and the button as `trigger`.

- [ ] **Step 1: Add a gallery markup contract check to the build-facing test**

Add a test helper assertion documenting the required control names in the component contract:

```js
test('gallery items retain a panorama type for the launch control', () => {
  const items = normalizeMediaItems([
    { src: '/media/a.jpg', alt: 'A' },
    { src: '/media/pano.jpg', alt: 'Pano', type: 'panorama' },
  ]);
  assert.equal(items[0].type, 'image');
  assert.equal(items[1].type, 'panorama');
  assert.ok(items.every((item) => item.src && item.preview && item.alt !== undefined));
});
```

- [ ] **Step 2: Run the test before component implementation**

Run: `node --test src/lib/media.test.mjs`

Expected: PASS for the pure contract; this confirms the component can consume the normalized shape before adding markup.

- [ ] **Step 3: Implement the component markup**

Render one active preview, optional `aria-live` counter, scoped previous/next buttons, and a centered panorama button only when the active item is a panorama. Use `button type="button"`, `aria-label`, and `data-media-action` attributes so no click bubbles to the parent record carousel.

- [ ] **Step 4: Implement gallery browser behavior**

For each `[data-media-gallery]`:

- parse the item JSON;
- update image `src`, `alt`, preview state, counter, and panorama button visibility;
- wrap indices circularly for arrows;
- show arrows on hover/focus through CSS, while keeping them keyboard reachable;
- on `pointerdown` inside the viewport, record x/y and pointer id;
- after horizontal movement exceeds 24px and dominates vertical movement, call `preventDefault()` and set pointer capture;
- on `pointerup`, change one item only when horizontal movement exceeds 48px;
- do not attach the gesture listener to the outer `.carousel-track`;
- dispatch `campaign:open-panorama` with the current item and launch button.

- [ ] **Step 5: Add gallery/modal CSS**

Add styles for `.media-gallery`, `.media-gallery-viewport`, `.media-gallery-control`, `.panorama-launch`, and modal classes. The viewport must use `touch-action: pan-y`; controls must be overlaid inside it; detail galleries must preserve `contain` behavior for ship plans and transparent art; reduced motion must disable transitions.

- [ ] **Step 6: Build and commit the reusable gallery**

Run: `npm run build`

Expected: Astro build succeeds even before page integrations, with the shared modal present in generated layouts.

```bash
git add src/components/MediaGallery.astro src/scripts/media-gallery.js src/styles/global.css src/lib/media.test.mjs
git commit -m "feat: add shared multi-image gallery interactions"
```

### Task 4: Extend crew data and update roster/dossier pages

**Files:**
- Modify: `src/content.config.ts`
- Modify: `src/lib/roster-merge.js`
- Modify: `src/lib/roster-merge.test.mjs`
- Modify: `src/pages/crew/index.astro`
- Modify: `src/pages/crew/[slug].astro`
- Modify: `src/styles/global.css`

**Interfaces:**
- Crew frontmatter accepts `gallery: [{ src, alt, type?, preview?, title?, author? }]`.
- `getRoster()` returns `member.gallery` as normalized source descriptors and keeps `member.portrait` for existing consumers.

- [ ] **Step 1: Write failing roster merge tests**

```js
test('explicit crew gallery is preserved and portrait remains a fallback field', () => {
  const [member] = mergeMembers([entry('tzel', {
    order: 1,
    portrait: 'media/crew/t-zel.png',
    gallery: [{ src: '/media/crew/t-zel.png', alt: 'Tzel', type: 'image' }, { src: '/media/crew/library.jpg', alt: 'Library', type: 'panorama' }],
  })], {});
  assert.equal(member.gallery.length, 2);
  assert.equal(member.gallery[1].type, 'panorama');
});

test('crew gallery falls back to the portrait when gallery is absent', () => {
  const [member] = mergeMembers([entry('tzel', { order: 1, portrait: 'media/crew/t-zel.png' })], {});
  assert.deepEqual(member.gallery, [{ src: 'media/crew/t-zel.png', alt: 'tzel portrait', type: 'image' }]);
});
```

- [ ] **Step 2: Run the roster merge test and verify the new assertions fail**

Run: `node --test src/lib/roster-merge.test.mjs`

Expected: FAIL because `member.gallery` is not returned yet.

- [ ] **Step 3: Extend the schema and merge layer minimally**

Add a reusable Zod media schema to `src/content.config.ts`. In `mergeMembers`, set `gallery` to `data.gallery` when present, otherwise a one-item image descriptor from `data.portrait`, otherwise `[]`. Do not change ordering, bio text, role derivation, or export validation.

- [ ] **Step 4: Run the roster tests and verify they pass**

Run: `node --test src/lib/roster-merge.test.mjs`

Expected: all roster tests pass.

- [ ] **Step 5: Replace the roster card media and remove obsolete actions**

Use `MediaGallery` for each member gallery. Remove the “click a record to unseal” suffix, portrait supplied/withheld paragraph, unseal button, and separate open-file link. Make the right-hand content region an anchor to `/crew/<slug>/`; keep the outer card non-link area available for centering inactive cards.

- [ ] **Step 6: Reorder dossier content and add the gallery**

Use `MediaGallery` in the portrait column. Render the full `<Content />` immediately after the tagline and before `facts`. Remove the lower duplicate `.dossier-body` section, retaining the back link and aptitude sections.

- [ ] **Step 7: Add consistent roster bio fade and clickable-region styles**

Use a fixed `max-height` and `overflow: hidden` on the roster bio with a bottom gradient pseudo-element. Make the right-side anchor fill the content column without making the portrait clickable; preserve visible focus and mobile single-column layout.

- [ ] **Step 8: Run build checks and commit crew integration**

Run: `npm test` and `npm run build`

Expected: all tests pass and every crew static route builds.

```bash
git add src/content.config.ts src/lib/roster-merge.js src/lib/roster-merge.test.mjs src/pages/crew/index.astro src/pages/crew/[slug].astro src/styles/global.css
git commit -m "feat: add crew galleries and simplify roster dossiers"
```

### Task 5: Migrate travelogue and hangar pages to shared galleries

**Files:**
- Modify: `src/pages/travelogue.astro`
- Modify: `src/pages/hangar/index.astro`
- Modify: `src/pages/hangar/glorious-chariot.astro`
- Modify: `src/pages/hangar/cloakshape.astro`
- Modify: `src/pages/hangar/banshee.astro`
- Modify: `src/styles/global.css`

**Interfaces:**
- Each travelogue entry has `gallery: MediaItem[]` instead of one `image` value.
- Each ship card/file declares a `gallery: MediaItem[]` and passes it to `MediaGallery`.

- [ ] **Step 1: Add one-item gallery data without changing page copy**

Convert each current entry from:

```js
image: '/media/corridor_breach.jpg'
```

to:

```js
gallery: [{ src: '/media/corridor_breach.jpg', alt: 'The first bad decision' }]
```

Use descriptive alt text for each current asset. Add no panorama descriptor unless an actual uploaded panorama file exists.

- [ ] **Step 2: Render the shared gallery in travelogue cards**

Replace the single `<img>` with `<MediaGallery items={entry.gallery} label={entry.title} variant="card" />`. Keep the article id, copy-anchor link, text, and author markup unchanged.

- [ ] **Step 3: Render shared galleries in hangar index cards**

Convert `ships` to descriptors with `gallery` arrays, use the first image as the card preview, and render `MediaGallery` inside `.ship-image` or its replacement. Preserve the outer ship carousel controls and open-vessel link.

- [ ] **Step 4: Add galleries to ship-file pages**

Replace each ship-file's single hero/reference image with a shared gallery using its existing image(s). Keep `.banshee-plan`, deck-plan, and Cloakshape art on `contain`/dark backgrounds. The page must continue to support different image aspect ratios without stretching.

- [ ] **Step 5: Verify nested gesture isolation and responsive layout**

Run `npm run build`, then inspect travelogue, crew, hangar index, and all three ship files at desktop and narrow viewport sizes. Confirm swiping the image changes only its gallery and swiping card whitespace changes only the outer carousel.

- [ ] **Step 6: Commit page integrations**

```bash
git add src/pages/travelogue.astro src/pages/hangar/index.astro src/pages/hangar/glorious-chariot.astro src/pages/hangar/cloakshape.astro src/pages/hangar/banshee.astro src/styles/global.css
git commit -m "feat: add shared galleries to travelogue and hangar"
```

### Task 6: Document local media authoring and complete verification

**Files:**
- Create: `docs/media-authoring.md`
- Modify: `src/styles/global.css` if verification exposes responsive issues

- [ ] **Step 1: Write the authoring guide**

Document this exact workflow:

```text
1. Copy ordinary images into public/media/<area>/.
2. Copy equirectangular panorama files into public/media/panoramas/.
3. Add a gallery descriptor with src, alt, type: 'panorama', and optional preview/title/author.
4. Run npm test and npm run build.
5. Test the viewer on a touch device; if gyro permission is denied, use touch drag.
```

Include a complete JavaScript example and note that HDRI files must be browser-readable equirectangular images; conversion/tile generation is outside this site’s build.

- [ ] **Step 2: Run the complete automated verification**

Run:

```bash
npm test
npm run build
git diff --check
```

Expected: all tests pass, Astro generates the site successfully, and no whitespace errors are reported.

- [ ] **Step 3: Inspect generated output for required behavior**

Use `rg` over `dist/` to confirm:

```text
UNSEAL BIO
PHOTO SUPPLIED
OPEN FILE
click a record to unseal
```

are absent from the roster output, while `data-media-gallery`, `data-panorama-modal`, local `pannellum.js`, `pannellum.css`, and the dossier bio text are present.

- [ ] **Step 4: Manually verify interaction acceptance criteria**

Check desktop mouse hover/focus arrows, keyboard arrow buttons, keyboard modal close, backdrop close, focus restoration, mobile image swipes, outer-card swipes outside images, optional metadata placement, safe-area padding, gyro permission/fallback, reduced-motion behavior, and ship aspect-ratio handling.

- [ ] **Step 5: Commit documentation and final verification**

```bash
git add docs/media-authoring.md src/styles/global.css
git commit -m "docs: document local panorama media workflow"
```
