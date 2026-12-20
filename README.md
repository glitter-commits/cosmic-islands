# Personality Islands

An interactive 3D natal chart. `index.html` is the whole app: open it or serve the folder.

## How this repo is built

The original source wasn't available, so `src/base.html` is the deployed production build, imported as is.
`tools/build.py` turns it into `index.html` by:

1. applying small exact-match patches to the minified bundle (sky shader, palette, lighting, bloom, sextiles, hooks), and
2. inlining the readable addon files `src/gothic.css` (HUD) and `src/gothic.js` (astral sea, island details, inspector, Share Chart card, audio, guided tour), and
3. inlining `src/stars.css` and `src/stars.js`, the Reading panel that folds in Written in the Stars: 2D wheel with Equal, Placidus or Whole Sign houses, plain-words placements with North Node and Midheaven, Today (Moon phase, number of the day, Sky now transits), Traditions (Vedic, numerology, Chinese year, Maya day sign, tarot birth card), Where they agree, Practice, Ask (on claude.ai) and an FAQ. It reads the chart and planet positions from the bundle through `window.__PIcore`, which is set up before the 3D renderer so the 2D reading also works when WebGL doesn't. The panel's house switch never moves the 3D islands.

Edit the files in `src/` and run `python3 tools/build.py`. The build stops if any patch no longer matches exactly once.
