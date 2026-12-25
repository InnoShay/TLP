# Audit: Credify (Trust Layer Protocol)

Audited at `66f6fa0` on `main`. There are no other branches. The full list of components, routes, tables, screens and integrations, each with its evidence file and symbol, is `model/model.json`; `model/inventory.json` is what `scripts/inventory.mjs` finds in the code, and `scripts/check.mjs` fails if the two disagree.

## The product in plain words

A reader highlights a sentence on a web page and asks Credify about it. The API asks Gemini to pull out the factual claims, searches DuckDuckGo, Wikipedia and Google Fact Check for the first claim, asks Gemini whether each excerpt supports or contradicts it, and weighs the answers into a score from 0 to 1 with a label. Developers can do the same from Studio with an API key.

**Users:** readers (extension) and developers (Studio and API).

## Parts

| Part | Where | Status |
|---|---|---|
| Verification API (FastAPI: verify, auth, speech, language) | `backend/` | Built |
| Browser extension (Manifest V3) | `extension/` | Built |
| Studio (static console) | `platform/`, copied to `landing/public/platform/` | Partial |
| Marketing site (Next.js) | `landing/` | Built; some pages Partial |
| SQLite (six tables) | `backend/database.py` | Built |
| Cache: Redis if `REDIS_URL` is set, else in-process memory | `backend/services/cache.py` | Built |
| Cloudant copy of scored results | `backend/services/cloudant_db.py` | Partial: off unless configured; SQLite remains the record that history reads |

## The score, exactly

- Source weight: government 0.95, scientific journal 0.90, fact check 0.85, news 0.80, Wikipedia 0.70, other web 0.30 (`backend/config.py`).
- Stance value: supports 1, neutral 0.5, contradicts 0. Each counts `weight × relevance`.
- Base score = weighted average. If anything supports, cap at `0.85 + 0.12 × mean weight of supporting sources`. Then multiply by 0.98.
- Confidence = `min(n / 5, 1) × agreement × 0.95`.
- Labels: Verified ≥ 0.80, Likely True ≥ 0.60, Uncertain ≥ 0.40, Likely False ≥ 0.20, else False.
- No claims, or no evidence: **Not Verifiable**, score 0. The function's own empty case (0.5, Uncertain) is not reachable from `/api/verify`.

## Five actions, hop by hop

1. **Right-click verify.** `background.js` `contextMenus.onClicked` → `content.js` `showLoadingTooltip` → `verifyText` → `POST /api/verify` → `verify.py` `verify_claim` → `cache.get` → `extract_claims` → `search_all_sources` → `analyze_evidence` → `calculate_consensus` → SQLite → `cache.set` → `save_verification_to_cloudant` → `showFloatingResult` → `showSidebar` on request.
2. **Popup verify.** `popup.js` `handleVerify` → `POST /api/verify` (no page address) → `displayResult`; speaker button → `POST /api/speech/tts`.
3. **Playground.** `app.js` `simulatePlaygroundRequest` → `POST /api/nlu/analyze` and, in parallel, `POST /api/verify` with a bearer key → `get_optional_api_key` → pipeline → `ApiLog` row → `fetchLogs`, `fetchApiKeys`.
4. **Sign-in.** `app.js` IBM button → `appid_login` → IBM App ID → `appid_callback` → code exchange → user row and role → seven-day token → Studio.
5. **Key lifecycle.** `generateKey` → `create_api_key`; `regenerateKey` → `regenerate_api_key`; `deleteKey` → `delete_api_key` (logs first, then the key).

## What was run

Baseline on a clean copy, before any change:

| Check | Result |
|---|---|
| `landing`: `npm ci`, `npm run build`, `tsc --noEmit` | Pass |
| `landing`: `npm run lint` | **Fails already**: 29 errors, 10 warnings |
| `backend` with Python 3.11 and every outside service stubbed | Starts; 16 routes, matching the inventory |
| Automated tests | None exist. `backend/test_*.py` are manual probes of live services and were not run |

Seen while running it: on Apple-silicon macOS `requirements.txt` does not pull in `greenlet`, which the database layer needs, so it was added by hand.

## Claims the code does not support

| Claim | Where | What the code does | Status |
|---|---|---|---|
| Endpoints `/v1/verify`, `/v1/claim/:id`, `/v1/batch`, webhooks, `strict_mode` | site docs, Studio docs | Routes are under `/api`; none of the others exist | Proposed |
| Cryptographically signed results and logs | site | Nothing is signed | Proposed |
| Live uptime, latency and 90-day history | status page | Fixed text and a random opacity | Partial |
| Globally distributed Redis, sub-50 ms | site | Optional single Redis URL, else memory | Proposed |
| Extension settings, API key, history, keyboard shortcuts | extension page | None of these exist; the extension sends no key | Proposed |
| "Decentralized" engine, third-party nodes | README | One server | Planned (README roadmap) |
| Recency weighs the score; "Truth Vector" | README | No recency term | Proposed |
| Human-in-the-loop logs, multi-model consensus | README | One model; no review step | Proposed |
| Only the selected text is sent | extension page | The right-click path also sends the page address, which is stored with the claim | Contradiction |
| Studio account sync for the extension | extension page | The extension has no account and sends no key | Proposed |
| Three or more independent sources; "hallucination consensus" guardrails; sub-500 ms extraction; SDK for mobile and third parties | README | None is enforced, measured or present | Proposed |
| MIT licence | README badge | No licence file | Contradiction |
| API on port 8000 | README | Studio on localhost and Docker Compose expect 8001 | Contradiction |
| Gemini 2.5 Flash | site boot screen | The configured model is `gemini-2.5-flash-lite` | Contradiction |
| Every claim in a text is verified | site | Only the first claim | Partial |
| Label bands 0.85 / 0.70 / 0.50 / 0.30 | site classification table | 0.80 / 0.60 / 0.40 / 0.20 | Contradiction |
| PostgreSQL, OpenAI, NewsAPI, government data feed | `sequence-diagram.html` | SQLite, Gemini, DuckDuckGo, Fact Check | Contradiction |
| `GET /api/status/{id}` | `hld-diagram.html` | No such route | Proposed |
| React and Tailwind in the extension | `hld-diagram.html` | Plain JavaScript | Contradiction |

## Other gaps and dead code

- Studio's three analytics headline figures never change (the script writes to ids the page does not have; the slot labelled Error Rate would receive a success rate), and Last Used shows Today for any used key. Settings saves nothing.
- The popup labels a Not Verifiable result Uncertain.
- No client in the repository calls `/api/auth/signup`, `/api/auth/login` or `/api/history`.
- Studio exists twice (`platform/` and `landing/public/platform/`); the scripts and pages are identical, the stylesheets differ only in spacing.
- The downloadable zip is older than `extension/` (no read-aloud button).
- `Nav.tsx` declares a `links` array it never uses; `test_*.py` import a setting `config.py` no longer defines.
- The `.docx` and `.txt` prompt files are build instructions, not product documentation.

## Open questions

1. Which host is the Studio API meant to run on long term? Code names a Render address; the docs name `api.credify.dev`.
2. Is Cloudant meant to replace SQLite, or only to mirror it?
3. Do Render and Vercel redeploy on every merge? The repository does not say (it has no Vercel configuration); the Atlas treats it as assumed.

## Live site (looked, not touched)

`credify.innoshay.com` serves the same site and Studio sign-in screen as the code, at desktop and mobile widths, with no console errors on the home page. Signed-in Studio screens, the API host and the extension in a browser were not exercised.
