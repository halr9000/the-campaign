# Local Discord attachment gallery

This small standard-library tool turns a DiscordChatExporter CSV into a standalone gallery for local review. It reads only the CSV and writes only the requested output; it does not download attachments or send anything to Discord.

```powershell
python tools/discord-gallery/generate_gallery.py `
  "artifacts/discord_shell_dawn-of-defiance/Shell Family Game Night - Dawn of Defiance - ⚔️chat [1284679896790077462] (after 2024-01-01).csv" `
  --output artifacts/discord-gallery/index.html
python tools/discord-gallery/serve_gallery.py
```

Open `http://127.0.0.1:8766/`. The server binds to loopback and serves the generated directory only. Expired CDN URLs show a clear load failure and remain available through the original attachment link. The CSV has no Discord message IDs, so message links cannot be generated. Favorites are stored in this browser's local storage and can be exported as a small JSON selection.

Keep `artifacts/discord-gallery/` private and out of commits and public assets; this output is generated data from a private Discord export.
