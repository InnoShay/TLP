# Credify Atlas

## Modes and exports

The index lists the set pieces (weighing, ride the request, pull the plug, exploded view, assembly, time-lapse, where a sentence goes) and the modes (trace, gallery, handbook for print or PDF, filmstrips, text outline). Each plate has a lens menu and SVG and PNG buttons. To record a story as MP4: `node scripts/record.mjs <folder outside the repo>`.

Open `index.html` in a browser. It needs no network. `shareable.html` is the same Atlas for outsiders: no file evidence, no open-risk plates and no internal names.

```
npm ci
npm run build   # model + layouts -> index.html and shareable.html
npm run check   # model against the code, and built files not stale
npm test        # browser test (set ATLAS_CHROMIUM to reuse an installed Chromium)
```

Facts live in `model/`, positions in `src/plates.mjs`, design tokens at the top of `src/atlas.css`.
After changing product code, re-read the affected facts, then run `node scripts/check.mjs --verify-evidence` and `npm run build`.
