# Local media authoring

The site serves its media from `public/media/`. Use local files only; gallery descriptors are written beside the page or content data that displays them.

## Workflow

1. Copy ordinary images into `public/media/<area>/`.
2. Copy equirectangular panorama files into `public/media/panoramas/`.
3. Add a gallery descriptor with `src`, `alt`, `type: 'panorama'`, and optional `preview`, `title`, and `author`.
4. Run `npm test` and `npm run build`.
5. Test the viewer on a touch device; if gyro permission is denied, use touch drag.

## Gallery descriptor

The descriptor below is illustrative only; its panorama paths are examples, not files provided by this repository. Use a regular image descriptor for standard media, then add a panorama descriptor when a browser-readable equirectangular panorama is available:

```js
const gallery = [
  {
    src: '/media/hangar/glorious-chariot.jpg',
    alt: 'The Glorious Chariot docked in the blacksite hangar',
  },
  {
    src: '/media/panoramas/hangar-observation-deck.jpg',
    alt: 'A full panoramic view from the hangar observation deck',
    type: 'panorama',
    preview: '/media/panoramas/hangar-observation-deck-preview.jpg',
    title: 'Hangar observation deck',
    author: 'Blacksite archive',
  },
];
```

`src` and `preview` are site-root paths, so they begin with `/media/`. `preview` is optional; without it, the panorama source is also used as its gallery preview. `title` and `author` are optional and appear only when provided in the panorama viewer.

The current repository has no real panorama asset or panorama descriptor. End-to-end gyro and physical-device acceptance remains pending until one is added.

## Panorama source files

HDRI files must be browser-readable equirectangular images. Convert unsupported HDRI formats to an equirectangular image before adding them here. Image conversion and tile generation are outside this site's build; do that in your media-authoring toolchain before copying the final files into `public/media/panoramas/`.
