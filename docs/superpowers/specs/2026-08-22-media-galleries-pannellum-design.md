# Shared Media Galleries and Pannellum Panorama Viewer

## Goal

Add a reusable media-gallery system to the static Astro site so travelogue entries, crew records, crew dossiers, hangar cards, and ship files can display multiple images and equirectangular panorama images. Panorama assets are added as local files under `public/media/` and referenced by page/content data; no runtime upload service is required.

The experience should preserve the site's existing visual language while making image interaction predictable: page carousels change records, and image galleries change only the media inside the current record. Panorama viewing must be especially clean on mobile.

## Requirements

- Support ordinary images and Pannellum equirectangular panoramas in one gallery model.
- Support multiple media items per travelogue entry, crew member, and ship.
- Show previous/next image arrows within the image viewport. They appear on desktop hover and keyboard focus, and remain usable on touch devices.
- Handle horizontal touch swipes on the image viewport only. Swipes elsewhere on a page carousel continue to change the record/card.
- Use a center panorama launch affordance on panorama thumbnails.
- Open panoramas in an accessible, full-viewport modal.
- On mobile, the panorama view must have no control chrome except optional title, author, and accessible description. Those labels sit subtly at the bottom so the panorama keeps maximum viewport area.
- On desktop, retain the same minimal viewer treatment; do not show unnecessary Pannellum controls, compass, or fullscreen/zoom chrome.
- Enable device orientation control when supported, while preserving touch and pointer navigation as fallback.
- Close the panorama with a visible accessible close affordance, Escape, and backdrop click where safe.
- Keep all media paths local and compatible with Astro `BASE_URL` deployments.
- Keep the existing page carousel keyboard and button behavior working.

## Existing context

The site is Astro 5 in static output mode, with hand-authored page data for travelogue and hangar pages and an Astro content collection for crew overlays. Existing page carousels use horizontally scrolling `.carousel-track` elements with centered active cards. There is no frontend framework or upload backend.

The current working tree contains a pre-existing modification to `src/data/roster.json`; it is outside this feature and must not be overwritten.

## Design

### Media model

Create a small shared media descriptor contract:

```js
{
  src: '/media/crew/t-zel.png',
  alt: 'T’zel in the archive portrait',
  type: 'image', // `image` or `panorama`
  title: 'Optional panorama title',
  author: 'Optional panorama author',
  preview: '/media/panoramas/library-preview.jpg'
}
```

`src` and `alt` are required. `type` defaults to `image`. `title`, `author`, and `preview` are optional and apply to panorama presentation. The `preview` field allows a smaller conventional image to be used as the gallery thumbnail while `src` remains the full panorama. The model must normalize leading slashes and base paths at render time rather than storing deployment-specific URLs.

Crew Markdown frontmatter will gain an optional `gallery` array. Existing `portrait` fields remain supported as a compatibility fallback and become the first gallery item when no explicit gallery exists. Travelogue and hangar data will use the same descriptor shape, with their current single image values migrated to one-item galleries.

### Shared gallery component

Add a framework-free Astro component that renders:

- an image viewport with one active media item;
- semantic image alt text;
- optional caption/metadata;
- previous/next buttons scoped to the viewport;
- a panorama launch button centered over panorama thumbnails;
- stable data attributes consumed by one small browser module.

The browser module owns active-index changes, arrow actions, pointer swipe detection, focus state, and cleanup. The viewport uses a vertical page-scroll-friendly touch policy and captures only horizontal gestures after a threshold, preventing nested gallery swipes from changing the parent record carousel. Buttons and links stop propagation so existing carousel delegation does not treat them as record-selection clicks.

Use the component in:

- the travelogue cards;
- the crew roster cards;
- the crew dossier portrait area;
- the hangar index cards;
- each ship-file hero/gallery area and relevant existing image galleries.

### Panorama viewer

Vendor the minified Pannellum 2.5.7 JavaScript and CSS assets under `public/vendor/pannellum/`. Load them only when a panorama is opened. The viewer uses the Pannellum API with an equirectangular configuration, `autoLoad: true`, `orientationOnByDefault: true`, `showControls: false`, `compass: false`, and no auto-rotation. If device orientation is unavailable or permission is denied, ordinary pointer/touch dragging remains available.

The modal has a close button with an accessible label and an `aria-live` loading/error region. Its content area fills the viewport. Optional title and author are rendered in a low-contrast, bottom-aligned overlay with safe-area padding; absent metadata produces no empty panel. The modal locks page scrolling while open and restores focus to the panorama launch button on close.

### Crew roster cleanup

Remove the “click a record to unseal” kicker suffix, portrait-supplied/withheld copy, unseal button, and separate open-file link. Render the bio directly in every card. Keep the card's right content region as a single link to the dossier, preserving the existing outer carousel behavior. Give the bio a consistent height with overflow clipping and a bottom gradient fade so short and long bios do not destabilize card layout.

### Crew dossier layout

Render the member gallery in the portrait column. In the detail column, render heading, role, tagline, then the full rendered Markdown bio, followed by the information table. Remove the duplicated lower bio section. Keep the aptitude and skill sections below the hero.

### Hangar and travelogue data

Migrate current single-image values to gallery arrays without changing existing copy or routes. Ship cards and travelogue cards will display their first gallery item and support in-card image navigation. Ship-file hero and deck/reference areas will use the shared component where there are multiple visual assets, keeping aspect-ratio-aware `object-fit: contain` treatment for ship plans and transparent/irregular ship art.

Add a short media-authoring note documenting the convention:

1. Copy a panorama and optional preview into `public/media/panoramas/`.
2. Add a `{ type: 'panorama', src, preview, alt, title, author }` descriptor to the relevant data/frontmatter.
3. Run the build and inspect the target page on desktop and mobile.

## Error handling and accessibility

- Missing or unsupported media displays a styled fallback with the alt text rather than breaking the page.
- Panorama load errors close only the viewer content state and show a readable retry/failure message with a close action.
- All controls have accessible names, visible focus styles, and sufficient contrast.
- The gallery is usable without hover, and swipe is an enhancement rather than the only navigation method.
- `prefers-reduced-motion` disables smooth gallery transitions and modal animation.
- Viewer metadata is not duplicated when absent, and the bottom overlay respects mobile safe-area insets.

## Testing and verification

- Add unit tests for media descriptor normalization and panorama configuration generation.
- Add tests covering default image type, explicit panorama type, preview fallback, optional metadata, and base-path URL handling.
- Run the existing Node test suite.
- Run `npm run build` and verify all generated routes build successfully.
- Inspect generated HTML for the cleaned roster strings, dossier bio ordering, gallery controls, panorama launch metadata, and local Pannellum asset references.
- Manually verify keyboard navigation, mouse hover arrows, touch swipe isolation, modal close/focus restoration, and gyro fallback behavior on a mobile-capable browser.

## Out of scope

- Browser-based file uploads or a CMS/backend.
- Panorama authoring, HDR-to-equirectangular conversion, or multiresolution tile generation.
- Hotspots, multi-scene tours, annotations, or persistent viewer state.
- Rewriting unrelated page copy or replacing the existing page carousel architecture.
