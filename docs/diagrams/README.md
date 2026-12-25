# Credify Atlas

Open `index.html` in a browser. It needs no network. `shareable.html` is the same Atlas without file evidence.

```
npm ci
npm run build   # model + layouts -> index.html and shareable.html
npm run check   # model against the code, and built files not stale
npm test        # browser test (set ATLAS_CHROMIUM to reuse an installed Chromium)
```

Facts live in `model/`, positions in `src/plates.mjs`, design tokens at the top of `src/atlas.css`.
After changing product code, re-read the affected facts, then run `node scripts/check.mjs --verify-evidence` and `npm run build`.
