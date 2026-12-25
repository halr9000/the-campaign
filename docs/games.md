# Campaign browser games

Games are developed in the separate **dodgames** project. This repository is the
publication target for completed games, not the development workspace.

## Export contract

1. Produce a self-contained static web distribution whose entry point is
   `index.html`. Use relative asset URLs (for example, `./assets/player.png`)
   so the game works under GitHub Pages' `/the-campaign/` base. No backend,
   API credentials, private player data, or raw Discord exports.
2. Copy the distribution to `public/games/<slug>/`. Use a lowercase slug with
   hyphen-separated words. Keep source and unapproved reference art in dodgames.
3. Optionally include a landscape preview image, e.g. `cover.webp`, inside that
   folder. Only publish art, names, and materials cleared for the site.
4. Add the release to `src/data/games.json`. Each entry requires a unique
   `slug`, `title`, and one-sentence `description`. An optional `thumbnail`
   is a filename in the corresponding game folder.

Example manifest entry (illustrative, not a published game):

```json
{
  "slug": "example-game",
  "title": "Example game",
  "description": "A short description of what the player does.",
  "thumbnail": "cover.webp"
}
```

5. Run `npm test` and `npm run build`, then test the full game through
   `npm run preview`. The gallery lives at
   `/the-campaign/games/`; each game's launch URL is
   `/the-campaign/games/<slug>/`. Test keyboard and touch if supported.
6. Commit approved publication changes and push through the existing GitHub
   Pages workflow. No new hosting infrastructure is needed.

The build rejects duplicate slugs, missing exported entry points, and missing
manifest thumbnails rather than publishing broken game links. An empty manifest
shows an honest empty gallery.
