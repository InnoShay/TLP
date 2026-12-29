# Working on this repository

## Keep the Atlas true
`docs/diagrams/` draws this product. A change to architecture, data schema, API, a user flow or the release process updates the model, views and stories there in the same change.

```
cd docs/diagrams && npm ci && npm run build && npm run check && npm test
```

After re-reading the facts a changed file supports, run `node scripts/check.mjs --verify-evidence`, then `npm run build`.
