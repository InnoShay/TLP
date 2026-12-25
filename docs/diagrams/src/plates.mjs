// Hand-placed layouts. Positions only: names and facts come from the model.
const n = (id, x, y, w, h, extra = {}) => ({ id, x, y, w, h, ...extra });

const overview = {
  type: 'graph',
  nodes: [
    n('person.reader', 60, 150, 120, 130), n('person.developer', 60, 470, 120, 130),
    n('app.extension', 360, 140, 280, 120), n('app.site', 360, 300, 280, 110), n('app.studio', 360, 460, 280, 120),
    n('app.api', 960, 260, 300, 220),
    { id: 'words', shape: 'note', x: 1290, y: 275, w: 150, h: 200, name: 'The label', sub: 'Verified\nLikely True\nUncertain\nLikely False\nFalse\nNot Verifiable' },
  ],
  edges: [
    ['person.reader', 'app.extension', 'a selected sentence', 'request', { sides: 'rl', fo: 16, at: [270, 180] }],
    ['person.developer', 'app.studio', 'test claims', 'request', { sides: 'rl', fo: 16, at: [270, 500] }],
    ['person.reader', 'app.site', 'visits', 'request', { sides: 'bl', at: [210, 335] }],
    ['app.site', 'app.studio', 'link to Studio', 'request', { sides: 'bt', at: [575, 436] }],
    ['app.extension', 'app.api', 'POST /api/verify', 'request', { sides: 'rl', to: -60, mid: 880, at: [760, 182] }],
    ['app.studio', 'app.api', 'POST /api/verify', 'request', { sides: 'rl', to: 60, mid: 880, at: [760, 502] }],
    ['app.api', 'app.extension', 'verdict, score, sources', 'response', { sides: 'tt', mid: 80, at: [805, 80] }],
  ],
};

const EXT = ['x.gemini', 'x.ddg', 'x.wikipedia', 'x.factcheck', 'x.appid', 'x.stt', 'x.tts', 'x.nlu'];
const CARRIES = ['claim and excerpts', 'first eight words', 'the claim', 'the claim', 'sign-in code', 'audio', 'reasoning text', 'claim text'];
const containers = {
  type: 'graph',
  nodes: [
    n('person.reader', 30, 130, 110, 130), n('person.developer', 30, 420, 110, 130),
    n('app.site', 220, 14, 230, 84), n('app.extension', 220, 150, 230, 90), n('store.browser', 236, 300, 198, 76), n('app.studio', 220, 440, 230, 100),
    n('app.api', 640, 130, 250, 370),
    n('store.sqlite', 270, 620, 180, 90), n('store.cache', 480, 620, 180, 90), n('store.cloudant', 690, 620, 260, 90, { sub: '' }),
    ...EXT.map((id, i) => n(id, 1190, 20 + i * 90, 240, 64)),
  ],
  edges: [
    ['person.reader', 'app.site', 'visits', 'request', { sides: 'tl', at: [130, 40] }],
    ['person.reader', 'app.extension', 'selects', 'request', { sides: 'rl', fo: 31, at: [180, 182] }],
    ['person.developer', 'app.studio', 'tests', 'request', { sides: 'rl', fo: 36, at: [180, 472] }],
    ['app.extension', 'store.browser', 'last result', 'write', { sides: 'bt', at: [390, 268] }],
    ['app.extension', 'app.api', 'POST /api/verify', 'request', { sides: 'rl', to: -120, at: [545, 177] }],
    ['app.studio', 'app.api', 'sign-in, keys, verify', 'request', { sides: 'rl', to: 175, at: [545, 472] }],
    ['app.api', 'store.sqlite', 'claim, verdict', 'write', { sides: 'bt', via: [[765, 560], [360, 560]], at: [360, 586] }],
    ['app.api', 'store.cache', 'response, 1 h', 'write', { sides: 'bt', via: [[765, 560], [570, 560]], at: [570, 586] }],
    ['app.api', 'store.cloudant', 'result copy', 'write', { sides: 'bt', via: [[765, 560], [820, 560]], at: [820, 586] }],
    ...EXT.map((id, i) => ['app.api', id, CARRIES[i], 'request', { sides: 'rl', via: [[1020, 315], [1020, 52 + i * 90]], at: [1105, 38 + i * 90] }]),
  ],
};

const SVC = ['svc.apikey', 'svc.cache', 'svc.extractor', 'svc.aggregator', 'svc.analyzer', 'svc.consensus', 'svc.cloudant'];
const CALLS = ['get_optional_api_key', 'cache.get', 'extract_claims', 'search_all_sources', 'analyze_evidence', 'calculate_consensus', 'save_verification_to_cloudant'];
const backend = {
  type: 'graph',
  zones: [{ x: 10, y: 150, w: 270, h: 410, label: 'Other routers' }],
  nodes: [
    n('api.router.auth', 40, 200, 210, 90), n('api.router.speech', 40, 320, 210, 90), n('api.router.nlu', 40, 440, 210, 90),
    n('api.router.verify', 360, 20, 240, 710),
    ...SVC.map((id, i) => n(id, 960, 20 + i * 104, 330, 82, id === 'svc.cache' ? { sub: 'Redis or in-process' } : {})),
    { id: 'order', shape: 'note', x: 1320, y: 330, w: 110, h: 120, name: 'In order', sub: 'One call after another' },
  ],
  edges: SVC.map((id, i) => ['api.router.verify', id, CALLS[i], 'request', { n: i + 1, sides: 'rl', fo: 61 + i * 104 - 375, at: [780, 43 + i * 104] }]),
};

const heartbeat = {
  type: 'sequence',
  parts: [['ext.content', 'Page'], ['ext.background', 'Worker'], ['api.router.verify', 'Router'], ['svc.cache', 'Cache'], ['svc.extractor', 'Extractor'], ['x.gemini', 'Gemini'], ['svc.aggregator', 'Searcher'], ['x.ddg', 'Duck-\nDuckGo'], ['x.wikipedia', 'Wikipedia'], ['x.factcheck', 'Fact Check'], ['svc.analyzer', 'Judge'], ['svc.consensus', 'Scorer'], ['store.sqlite', 'Database']],
  msgs: [
    { f: 'ext.background', t: 'ext.content', l: 'show loading', type: 'event' },
    { f: 'ext.background', t: 'api.router.verify', l: 'POST /api/verify' },
    { f: 'api.router.verify', t: 'svc.cache', l: 'seen before?' },
    { f: 'api.router.verify', t: 'svc.extractor', l: 'extract claims' },
    { f: 'svc.extractor', t: 'x.gemini', l: 'split the text' },
    { f: 'api.router.verify', t: 'svc.aggregator', l: 'search the first claim' },
    { f: 'svc.aggregator', t: 'x.ddg', l: 'eight words', slot: 'search' },
    { f: 'svc.aggregator', t: 'x.wikipedia', l: 'the claim', slot: 'search' },
    { f: 'svc.aggregator', t: 'x.factcheck', l: 'the claim', slot: 'search' },
    { f: 'api.router.verify', t: 'svc.analyzer', l: 'judge each source' },
    { f: 'svc.analyzer', t: 'x.gemini', l: 'stance, one at a time' },
    { f: 'api.router.verify', t: 'svc.consensus', l: 'weigh the stances' },
    { f: 'api.router.verify', t: 'store.sqlite', l: 'keep claim and verdict', type: 'write' },
    { f: 'api.router.verify', t: 'ext.background', l: 'score and sources', type: 'response' },
    { f: 'ext.background', t: 'ext.content', l: 'show result', type: 'event', unlinked: true },
  ],
};

export const plates = { overview, containers, backend, heartbeat, wireframes: { type: 'wireframes' } };

/* The map: world 3400 by 2100. */
const at = (id, x, y, w, h, extra) => n(id, x, y, w, h, extra);
const outer = ['x.gemini', 'x.ddg', 'x.wikipedia', 'x.factcheck', 'x.appid', 'x.stt', 'x.tts', 'x.nlu'];
const stores = ['store.sqlite', 'store.cache', 'store.cloudant'];
const routers = ['api.router.verify', 'api.router.auth', 'api.router.speech', 'api.router.nlu'];
export const map = {
  w: 3400, h: 2100,
  scale: { x: 1950, y: 500, h: 1100 },
  districts: [
    { label: 'People', x: 60, y: 330, w: 380, h: 1100 },
    { label: 'Three front doors', x: 700, y: 330, w: 600, h: 1620 },
    { label: 'One engine', x: 1600, y: 130, w: 960, h: 1820 },
    { label: 'Outside services', x: 2860, y: 130, w: 500, h: 1220 },
    { label: 'Kept records', x: 2860, y: 1480, w: 500, h: 470 },
  ],
  trunks: [
    ['person.reader', 'app.extension', [[440, 880], [700, 880]]],
    ['app.extension', 'app.api', [[1300, 1040], [1600, 1040]]],
    ['app.api', 'x.gemini', [[2560, 740], [2860, 740]]],
    ['app.api', 'store.sqlite', [[2560, 1715], [2860, 1715]]],
  ],
  nodes: [
    at('person.reader', 170, 510, 160, 160), at('person.developer', 170, 1010, 160, 160),
    at('app.extension', 780, 500, 440, 180), at('app.studio', 780, 1000, 440, 180), at('app.site', 780, 1420, 440, 180), at('store.browser', 780, 1760, 440, 130),
    at('app.api', 1680, 220, 800, 1640, { dive: 'backend' }),
    ...outer.map((id, i) => at(id, 2920, 190 + i * 142, 380, 104)),
    ...stores.map((id, i) => at(id, 2920, 1540 + i * 135, 380, 100)),
  ],
  routes: [
    ['person.reader', 'app.extension', 'selects a sentence', 'request', [[330, 590], [780, 590]], [560, 566]],
    ['person.developer', 'app.studio', 'tests claims', 'request', [[330, 1090], [780, 1090]], [560, 1066]],
    ['person.reader', 'app.site', 'visits', 'request', [[250, 720], [250, 760], [560, 760], [560, 1510], [780, 1510]], [640, 1486]],
    ['app.extension', 'store.browser', null, 'write', [[780, 640], [730, 640], [730, 1825], [780, 1825]]],
    ['app.extension', 'app.api', 'POST /api/verify', 'request', [[1220, 590], [1680, 590]], [1450, 566]],
    ['app.studio', 'app.api', 'keys, logs, verify', 'request', [[1220, 1090], [1680, 1090]], [1450, 1066]],
    ...outer.map((id, i) => ['app.api', id, null, 'request', [[2480, 740], [2700, 740], [2700, 242 + i * 142], [2920, 242 + i * 142]]]),
    ...stores.map((id, i) => ['app.api', id, null, 'write', [[2480, 1700], [2700, 1700], [2700, 1590 + i * 135], [2920, 1590 + i * 135]]]),
  ],
  inner: [
    ...routers.map((id, i) => at(id, 1710, 380 + i * 190, 340, 100)),
    ...['svc.apikey', 'svc.cache', 'svc.extractor', 'svc.aggregator', 'svc.analyzer', 'svc.consensus', 'svc.cloudant'].map((id, i) => at(id, 2110, 380 + i * 190, 340, 100)),
  ],
};
