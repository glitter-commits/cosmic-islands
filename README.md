# Personality Islands

An interactive 3D natal chart. `index.html` is the whole app: open it or serve the folder.

## How this repo is built

The original source wasn't available, so `src/base.html` is the deployed production build, imported as is.
`tools/build.py` turns it into `index.html` by:

1. applying small exact-match patches to the minified bundle (sky shader, palette, lighting, bloom, sextiles, hooks), and
2. inlining the readable addon files `src/gothic.css` (HUD) and `src/gothic.js` (astral sea, island details, inspector, Share Chart card, audio, guided tour).

Edit the files in `src/` and run `python3 tools/build.py`. The build stops if any patch no longer matches exactly once.
