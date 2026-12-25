// M3 layouts. Words here are facts read from the code; the model supplies the names.
const n = (id, x, y, w, h, extra = {}) => ({ id, x, y, w, h, ...extra });
const box = (id, x, y, w, h, name, sub = '', shape = 'component') => ({ id, x, y, w, h, shape, name, sub });
const note = (id, x, y, w, name, sub = '') => ({ id, x, y, w, h: 90, shape: 'note', name, sub });
const graph = (nodes, edges = [], extra = {}) => ({ type: 'graph', nodes, edges, ...extra });
const table = (cols, rows, extra = {}) => ({ type: 'table', cols, rows, ...extra });
const seq = (parts, msgs) => ({ type: 'sequence', parts, msgs });
const row = (el, ...cells) => ({ el, cells });
const plain = (...cells) => ({ cells });
const m = (f, t, l, extra = {}) => ({ f, t, l, ...extra });
const straight = { sides: 'rl' };

const journey = graph([
  n('person.reader', 30, 270, 120, 130),
  n('ext.loading', 290, 250, 240, 120, { sub: 'The sentence is held' }),
  n('ext.result', 660, 250, 240, 120, { sub: 'Score and label' }),
  n('ext.sidebar', 1040, 250, 260, 120, { sub: 'One card per source' }),
  n('ext.error', 660, 500, 240, 120, { sub: 'Closes after five seconds' }),
], [
  ['person.reader', 'ext.loading', 'right-click', 'request', { sides: 'rl', fo: 6, to: -0, at: [222, 292] }],
  ['ext.loading', 'ext.result', 'answer', 'response', { sides: 'rl', at: [595, 292] }],
  ['ext.result', 'ext.sidebar', 'View Details', 'request', { sides: 'rl', at: [970, 292] }],
  ['ext.loading', 'ext.error', 'call fails', 'error', { sides: 'bl', at: [500, 540] }],
]);

const column = (ids, x, y0 = 110) => ids.map((id, i) => n(id, x, y0 + i * 86, 280, 66, { sub: '' }));
const screens = graph([
  box('h-site', 20, 10, 280, 60, 'Marketing site', '', 'note'),
  box('h-studio', 370, 10, 280, 60, 'Studio', '', 'note'),
  box('h-ext', 720, 10, 280, 60, 'Extension', '', 'note'),
  box('h-shared', 1110, 10, 280, 60, 'Shared and session', '', 'note'),
  ...column(['site.home', 'site.docs', 'site.extension', 'site.status'], 20),
  ...column(['studio.auth', 'studio.apikeys', 'studio.playground', 'studio.logs', 'studio.analytics', 'studio.docs', 'studio.settings'], 370),
  ...column(['ext.popup', 'ext.details', 'ext.loading', 'ext.result', 'ext.sidebar', 'ext.error'], 720),
  ...column(['site.nav', 'studio.session', 'role.admin'], 1110),
]);

const claims = table(
  [{ w: 500, label: 'What is shown' }, { w: 240, label: 'Where' }, { w: 660, label: 'What the code does' }],
  [
    row('site.status', 'Live uptime, latency and 90-day history', 'Status page', 'Fixed text; nothing is measured'),
    row('site.docs', 'A /v1 API with batch and webhooks', 'Site and Studio docs', 'Routes live under /api; no batch or webhooks'),
    plain('Cryptographically signed results', 'Site', 'Results are not signed'),
    plain('Every claim in a text is verified', 'Site', 'Only the first claim is checked'),
    plain('Label bands 0.85, 0.70, 0.50, 0.30', 'Site', 'The bands are 0.80, 0.60, 0.40, 0.20'),
    row('site.extension', 'Extension settings, key, history, shortcuts', 'Extension page', 'None of these exist'),
    row('studio.analytics', 'Three headline analytics figures', 'Studio', 'They never change'),
    row('studio.settings', 'A settings form', 'Studio', 'Save does nothing'),
    row('studio.docs', 'An embedded API guide', 'Studio', 'Written for the /v1 API'),
    plain('Third-party nodes; image and video analysis', 'README roadmap', 'Planned: not built'),
  ],
);

const OUT = [['x.gemini', 'text and excerpts'], ['x.ddg', 'first eight words'], ['x.wikipedia', 'the claim'], ['x.factcheck', 'the claim'], ['x.appid', 'sign-in code'], ['x.stt', 'audio'], ['x.tts', 'reasoning text'], ['x.nlu', 'claim text']];
const context = graph([
  n('person.reader', 40, 190, 120, 130), n('person.developer', 40, 450, 120, 130),
  n('app.api', 480, 20, 300, 720),
  ...OUT.map(([id], i) => n(id, 1100, 24 + i * 91, 300, 72, { sub: '' })),
], [
  ['person.reader', 'app.api', 'a sentence', 'request', { sides: 'rl', to: -156, at: [320, 207] }],
  ['person.developer', 'app.api', 'keys and claims', 'request', { sides: 'rl', to: 104, at: [320, 467] }],
  ...OUT.map(([id, what], i) => ['app.api', id, what, 'request', { sides: 'rl', fo: 60 + i * 91 - 380, at: [940, 43 + i * 91] }]),
]);

const deployment = graph([
  n('host.render', 110, 80, 340, 76, { sub: '' }), n('host.vercel', 590, 80, 340, 76, { sub: '' }), n('env.compose', 1060, 80, 340, 76, { sub: '' }),
  n('app.api', 130, 230, 300, 110), n('store.sqlite', 130, 480, 300, 100, { sub: 'A file beside the API' }),
  n('app.site', 610, 230, 300, 110), n('app.studio', 610, 480, 300, 110),
  note('local', 1060, 240, 340, 'On a laptop', 'API on port 8001; static files through nginx on port 8000'),
], [
  ['app.api', 'store.sqlite', 'reads and writes', 'write', { sides: 'bt', at: [280, 410] }],
  ['app.studio', 'app.api', 'HTTPS /api', 'request', { sides: 'lr', mid: 520, at: [520, 420] }],
], { zones: [{ x: 60, y: 50, w: 440, h: 590 }, { x: 540, y: 50, w: 440, h: 590 }, { x: 1040, y: 50, w: 380, h: 590 }] });

const WEIGHTS = [['Government', '0.95'], ['Scientific journal', '0.90'], ['Fact check', '0.85'], ['News agency', '0.80'], ['Wikipedia', '0.70'], ['Any other web page', '0.30']];
const weights = table(
  [{ w: 300, label: 'Kind of source' }, { w: 140, label: 'Weight' }, { w: 640, label: 'On the scale', bar: 1 }],
  WEIGHTS.map(([k, w]) => plain(k, w, '')),
  {
    y: 190, x: 180, rowH: 66,
    nodes: [n('svc.aggregator', 180, 20, 300, 90, { sub: 'Sorts each source by address' }), n('svc.analyzer', 640, 20, 300, 90, { sub: 'Gives stance and relevance' }), n('svc.consensus', 1100, 20, 300, 90, { sub: 'Weight × relevance' })],
    edges: [['svc.aggregator', 'svc.analyzer', 'excerpts', 'request', straight], ['svc.analyzer', 'svc.consensus', 'stances', 'request', straight]],
  },
);

const score = graph([
  n('svc.consensus', 40, 20, 300, 90, { sub: 'calculate_consensus' }),
  box('avg', 40, 230, 300, 140, 'Weighted average', 'supports 1, neutral 0.5, contradicts 0; each counts weight × relevance'),
  { id: 'q', shape: 'diamond', x: 460, y: 220, w: 240, h: 160, name: 'Any source supports?' },
  box('cap', 850, 80, 320, 130, 'Cap it', '0.85 + 0.12 × mean weight of the supporting sources'),
  box('cut', 850, 240, 320, 120, 'Multiply by 0.98', 'The last haircut'),
  note('bands', 1240, 190, 190, 'Label', 'Verified from 0.80\nLikely True from 0.60\nUncertain from 0.40\nLikely False from 0.20\nFalse below'),
  note('conf', 40, 520, 660, 'Confidence, kept apart', 'min(sources ÷ 5, 1) × agreement × 0.95'),
  note('none', 850, 520, 420, 'No claim or no evidence', 'Not Verifiable, score 0'),
], [
  ['svc.consensus', 'avg', 'starts with', 'request', { sides: 'bt', at: [250, 170] }],
  ['avg', 'q', '', 'request', straight],
  ['q', 'cap', 'yes', 'request', { sides: 'tl', at: [700, 122] }],
  ['cap', 'cut', '', 'request', { sides: 'bt' }],
  ['q', 'cut', 'no', 'request', { sides: 'rl', at: [775, 278] }],
]);

const failures = table(
  [{ w: 360, label: 'When this fails' }, { w: 1040, label: 'What happens' }],
  [
    row('svc.extractor', 'Gemini, while splitting', 'The whole text is treated as one factual claim'),
    row('svc.analyzer', 'Gemini, while judging', 'Shared words and a list of denial words stand in for judgment'),
    row('svc.aggregator', 'A search source', 'It adds nothing; with no evidence at all the answer is Not Verifiable'),
    row('svc.cache', 'Redis, at start-up', 'The cache is kept in memory instead'),
    row('store.sqlite', 'Saving to the database', 'The save is rolled back and logged; the answer is still returned'),
    row('svc.cloudant', 'The Cloudant writer', 'The error is logged and the run carries on'),
    row('store.cloudant', 'Cloudant not configured', 'No copy is made; the database remains the record'),
    row('ext.error', 'The API call itself', 'Verification Failed is shown; nothing is queued or retried'),
  ],
  { rowH: 72 },
);

const INT = [['x.gemini', 'Whole text, excerpts', 'Splits claims and judges stance', 'Falls back to simple rules'], ['x.ddg', 'First eight words', 'News and web results', 'No results from it'], ['x.wikipedia', 'The claim', 'Snippets and one summary', 'No results from it'], ['x.factcheck', 'The claim, no key', 'Meant for published ratings', 'Silently ignored'], ['x.appid', 'Sign-in code', 'Signs developers in', 'Sign-in returns an error'], ['x.stt', 'Recorded audio', 'Transcribes the microphone', 'The request fails'], ['x.tts', 'Reasoning text', 'Reads it aloud', 'The request fails'], ['x.nlu', 'Claim text', 'Tone, keywords, entities', 'Empty insights with a message']];
const integrations = table(
  [{ w: 300, label: 'Service' }, { w: 280, label: 'Sent' }, { w: 420, label: 'Used for' }, { w: 400, label: 'When it is down' }],
  INT.map(([el, ...c]) => ({ el, cells: ['@name', ...c] })),
  { rowH: 74 },
);

const EP = [['get.root', 'GET /', 'Names the service'], ['get.health', 'GET /api/health', 'Answers healthy'], ['post.verify', 'POST /api/verify', 'Text in; score and evidence out'], ['get.history', 'GET /api/history', 'Recent verifications'], ['get.auth.appid.login', 'GET /api/auth/appid/login', 'Redirects to IBM App ID'], ['get.auth.appid.callback', 'GET /api/auth/appid/callback', 'Finishes sign-in'], ['post.auth.signup', 'POST /api/auth/signup', 'Email account; no client calls it'], ['post.auth.login', 'POST /api/auth/login', 'Password to token; no client calls it'], ['get.auth.keys', 'GET /api/auth/keys', 'Your keys with usage'], ['post.auth.keys', 'POST /api/auth/keys', 'New key'], ['delete.auth.keys.key_id', 'DELETE /api/auth/keys/{id}', 'Removes key and logs'], ['post.auth.keys.key_id.regenerate', 'POST /api/auth/keys/{id}/regenerate', 'Replaces the key string'], ['get.auth.logs', 'GET /api/auth/logs', 'Last 50 log rows'], ['post.speech.stt', 'POST /api/speech/stt', 'Audio to transcript'], ['post.speech.tts', 'POST /api/speech/tts', 'Text to audio'], ['post.nlu.analyze', 'POST /api/nlu/analyze', 'Language reading']];
const endpoints = table(
  [{ w: 560, label: 'Route', mono: true }, { w: 840, label: 'What it does' }],
  EP.map(([id, route, does]) => row(`ep.${id}`, route, does)),
  { rowH: 42 },
);

const lifecycle = table(
  [{ w: 360, label: 'Copy' }, { w: 560, label: 'What it holds' }, { w: 480, label: 'How long it lives' }],
  [
    row('store.cache', 'Result cache', 'The whole response, found by a hash of the lower-cased text', 'One hour'),
    row('store.sqlite', 'SQLite database', 'Claim, verdict and evidence', 'While the file lasts; no persistent disk is declared'),
    row('store.cloudant', 'Cloudant, if set up', 'A copy of each scored result', 'Kept'),
    row('store.browser', 'Browser storage', 'Last selection, page address, title and result', 'Until the next one replaces it'),
  ],
  { rowH: 100, y: 120 },
);

const quality = table(
  [{ w: 360, label: 'Part' }, { w: 280, label: 'Automated tests' }, { w: 760, label: 'What exists instead' }],
  [
    row('app.api', '@name', 'None', 'Manual scripts that call real services'),
    row('app.site', '@name', 'None', 'Build and type check pass; the lint step fails'),
    row('app.studio', '@name', 'None', 'Nothing'),
    row('app.extension', '@name', 'None', 'Nothing'),
  ],
  { rowH: 100, y: 120 },
);

const release = graph([
  note('commit', 40, 310, 260, 'A merge to main', 'No workflow runs checks'),
  n('host.render', 520, 160, 300, 110, { sub: 'Builds and starts the API' }), n('host.vercel', 520, 480, 300, 110, { sub: 'Builds the site; serves a copied Studio' }),
  n('app.api', 1060, 160, 320, 110), n('app.site', 1060, 480, 320, 110),
], [
  ['commit', 'host.render', 'deploy (assumed)', 'event', { sides: 'rl', mid: 420, at: [420, 200] }],
  ['commit', 'host.vercel', 'deploy (assumed)', 'event', { sides: 'rl', mid: 420, at: [420, 520] }],
  ['host.render', 'app.api', 'releases', 'request', straight],
  ['host.vercel', 'app.site', 'releases', 'request', straight],
]);

const er = graph([
  n('table.claims', 20, 90, 300, 210, { sub: 'id · text · subject · predicate · object · temporal · source_url · created_at' }),
  n('table.verifications', 520, 90, 300, 210, { sub: 'id · claim_id · truth_score · classification · confidence · original_text · created_at' }),
  n('table.evidence', 1020, 90, 300, 210, { sub: 'id · verification_id · source_name · source_type · content · url · stance · relevance_score · weight' }),
  n('table.users', 20, 460, 300, 190, { sub: 'id · email · password_hash · role · created_at' }),
  n('table.api_keys', 520, 460, 300, 190, { sub: 'id · user_id · key · name · is_active · created_at' }),
  n('table.api_logs', 1020, 460, 300, 220, { sub: 'id · api_key_id · endpoint · request_payload · response_status · score · latency · created_at' }),
  n('store.sqlite', 520, 345, 300, 76, { sub: 'All six, in one file' }),
], [
  ['table.claims', 'table.verifications', 'has many', 'request', straight],
  ['table.verifications', 'table.evidence', 'has many', 'request', straight],
  ['table.users', 'table.api_keys', 'has many', 'request', straight],
  ['table.api_keys', 'table.api_logs', 'has many', 'request', { sides: 'rl', to: -10 }],
]);

const DOUT = [['x.gemini', 'text and excerpts'], ['x.ddg', 'first eight words'], ['x.wikipedia', 'the claim'], ['x.factcheck', 'the claim']];
const dataflow = graph([
  n('person.reader', 20, 180, 110, 130),
  n('app.extension', 250, 160, 220, 110, { sub: '' }), n('store.browser', 250, 440, 220, 90),
  n('app.api', 690, 40, 230, 370, { sub: '' }),
  ...DOUT.map(([id], i) => n(id, 1180, 40 + i * 100, 250, 72, { sub: '' })),
  n('store.sqlite', 560, 600, 200, 90, { sub: '' }), n('store.cache', 800, 600, 200, 90, { sub: '' }), n('store.cloudant', 1040, 600, 290, 90, { sub: '' }),
], [
  ['person.reader', 'app.extension', 'selects', 'request', { sides: 'rl', fo: 1, at: [190, 196] }],
  ['app.extension', 'store.browser', 'text, address, title', 'write', { sides: 'bt', at: [360, 360] }],
  ['app.extension', 'app.api', 'text, address', 'request', { sides: 'rl', to: -10, at: [580, 196] }],
  ...DOUT.map(([id, what], i) => ['app.api', id, what, 'request', { sides: 'rl', fo: 76 + i * 100 - 225, at: [1050, 57 + i * 100] }]),
  ['app.api', 'store.sqlite', 'claim, evidence', 'write', { sides: 'bt', fo: -70, mid: 500, at: [660, 555] }],
  ['app.api', 'store.cache', 'response', 'write', { sides: 'bt', fo: 10, mid: 530, at: [900, 562] }],
  ['app.api', 'store.cloudant', 'result copy', 'write', { sides: 'bt', fo: 80, mid: 470, at: [1185, 520] }],
]);

const popup = seq(
  [['store.browser', 'Storage'], ['ext.popup', 'Popup'], ['api.router.verify', 'Verify'], ['api.router.speech', 'Speech'], ['x.tts', 'Watson']],
  [
    m('store.browser', 'ext.popup', 'last selection', { type: 'response' }),
    m('ext.popup', 'api.router.verify', 'POST /api/verify {text}'),
    m('api.router.verify', 'ext.popup', 'score and sources', { type: 'response' }),
    m('ext.popup', 'store.browser', 'save result', { type: 'write' }),
    m('ext.popup', 'api.router.speech', 'POST /api/speech/tts'),
    m('api.router.speech', 'x.tts', 'reasoning text'),
    m('api.router.speech', 'ext.popup', 'audio', { type: 'response' }),
  ],
);

const playground = seq(
  [['studio.playground', 'Playground'], ['app.api', 'API'], ['x.stt', 'Speech to Text'], ['api.router.nlu', 'Language'], ['x.nlu', 'Watson NLU'], ['x.tts', 'Text to Speech'], ['studio.logs', 'Logs']],
  [
    m('studio.playground', 'app.api', 'spoken claim'),
    m('app.api', 'x.stt', 'audio'),
    m('studio.playground', 'app.api', 'verify, with key', { slot: 'pair' }),
    m('studio.playground', 'api.router.nlu', 'analyze', { slot: 'pair' }),
    m('api.router.nlu', 'x.nlu', 'claim text'),
    m('studio.playground', 'app.api', 'read reasoning aloud'),
    m('app.api', 'x.tts', 'reasoning text'),
    m('studio.logs', 'app.api', 'fetch last 50'),
  ],
);

const signin = seq(
  [['studio.auth', 'Studio'], ['api.router.auth', 'Auth router'], ['x.appid', 'IBM App ID'], ['table.users', 'User table']],
  [
    m('studio.auth', 'api.router.auth', 'log in with IBM'),
    m('api.router.auth', 'studio.auth', 'redirect to App ID', { type: 'response' }),
    m('studio.auth', 'x.appid', 'person signs in'),
    m('x.appid', 'api.router.auth', 'returns with a code', { type: 'response' }),
    m('api.router.auth', 'x.appid', 'exchange the code'),
    m('x.appid', 'api.router.auth', 'identity tokens', { type: 'response' }),
    m('api.router.auth', 'table.users', 'save person and role', { type: 'write' }),
    m('api.router.auth', 'studio.auth', 'seven-day token', { type: 'response' }),
  ],
);

const apikey = graph([
  n('ep.post.auth.keys', 40, 300, 320, 110, { sub: 'A new sk_live_ string' }),
  n('table.api_keys', 560, 290, 320, 130, { sub: 'Active' }),
  n('ep.delete.auth.keys.key_id', 1080, 300, 340, 110, { sub: 'Logs go first, then the key' }),
  n('ep.post.auth.keys.key_id.regenerate', 540, 560, 360, 110, { sub: 'The old string stops matching' }),
], [
  ['ep.post.auth.keys', 'table.api_keys', 'creates', 'write', straight],
  ['ep.delete.auth.keys.key_id', 'table.api_keys', 'deletes', 'write', { sides: 'lr' }],
  ['ep.post.auth.keys.key_id.regenerate', 'table.api_keys', 'new string', 'write', { sides: 'tb', at: [800, 490] }],
]);

export const platesM3 = { journey, screens, claims, context, deployment, weights, score, failures, integrations, endpoints, lifecycle, quality, release, er, dataflow, popup, playground, signin, apikey };
