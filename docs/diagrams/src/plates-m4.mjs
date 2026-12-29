// M4 layouts: the supporting views. Facts from the code and its git history.
const n = (id, x, y, w, h, extra = {}) => ({ id, x, y, w, h, ...extra });
const box = (id, x, y, w, h, name, sub = '', shape = 'component') => ({ id, x, y, w, h, shape, name, sub });
const note = (id, x, y, w, h, name, sub = '') => ({ id, x, y, w, h, shape: 'note', name, sub });
const graph = (nodes, edges = [], extra = {}) => ({ type: 'graph', nodes, edges, ...extra });

const domain = graph([
  n('table.claims', 60, 250, 340, 220, { sub: 'text\nsubject, predicate, object\ntemporal\nsource address' }),
  n('table.verifications', 550, 250, 340, 220, { sub: 'truth score\nclassification\nconfidence\noriginal text' }),
  n('table.evidence', 1040, 250, 340, 220, { sub: 'source and its kind\nexcerpt and address\nstance, relevance, weight' }),
  note('labels', 550, 540, 340, 110, 'Classification', 'Verified, Likely True, Uncertain, Likely False, False. Not Verifiable is returned but never saved'),
  note('stances', 1040, 540, 340, 90, 'Stance', 'supports, contradicts or neutral'),
  note('kinds', 1040, 80, 340, 110, 'Kind of source', 'government, journal, fact check, news, Wikipedia, web'),
], [
  ['table.claims', 'table.verifications', '1 to many', 'rel', { sides: 'rl', at: [475, 360] }],
  ['table.verifications', 'table.evidence', '1 to many', 'rel', { sides: 'rl', at: [965, 360] }],
]);

const LANES = [['person.reader', 'Reader'], ['app.extension', 'Extension'], ['app.api', 'API'], ['x.gemini', 'Gemini'], ['x.ddg', 'DuckDuckGo']];
const STEPS = [[0, 'Selects a sentence'], [1, 'Sends it'], [2, 'Finds no cached answer'], [3, 'Splits out claims'], [4, 'Searches, here first'], [3, 'Judges each excerpt'], [2, 'Scores and saves'], [1, 'Shows the verdict']];
const laneY = (i) => 20 + i * 146;
const stepX = (i) => 290 + i * 142;
const swimlane = graph(
  [
    ...LANES.map(([id], i) => (i === 0 ? n(id, 80, laneY(i) + 6, 100, 130, { sub: '' }) : n(id, 20, laneY(i) + 30, 230, 86, { sub: '' }))),
    ...STEPS.map(([lane, name], i) => note(`step${i}`, stepX(i), laneY(lane) + 24, 128, 80, `${i + 1} · ${name}`)),
  ],
  STEPS.slice(1).map(([lane], i) => [`step${i}`, `step${i + 1}`, '', 'flow', { sides: lane > STEPS[i][0] ? 'rt' : 'rb' }]),
  { zones: LANES.map((_, i) => ({ x: 0, y: laneY(i), w: 1430, h: 146 })) },
);

const cell = (el, ...cells) => ({ el, cells });
const environments = {
  type: 'table',
  rowH: 74,
  cols: [{ w: 330, label: 'Used for' }, { w: 930, label: 'Names the API reads, or what a platform does' }],
  rows: [
    { key: 'r.core', cells: ['The model', 'GEMINI_API_KEY'] },
    { key: 'r.store', cells: ['Storage and cache', 'DATABASE_URL, REDIS_URL, IBM_CLOUDANT_URL, IBM_CLOUDANT_APIKEY'] },
    { key: 'r.auth', cells: ['Sign-in', 'IBM_APPID_CLIENT_ID, _TENANT_ID, _SECRET, _OAUTH_SERVER_URL, JWT_SECRET, ADMIN_EMAILS'] },
    { key: 'r.ibm', cells: ['Speech and language', 'IBM_STT_, IBM_TTS_ and IBM_NLU_ pairs of API_KEY and URL'] },
    { key: 'r.web', cells: ['Addresses', 'FRONTEND_URL, PORT'] },
    cell('env.compose', '@name', 'Reads the local environment file; API on 8001, static files on 8000'),
    cell('host.render', '@name', 'Runs the API'),
    cell('host.vercel', '@name', 'Serves the site and Studio'),
  ],
};

// Areas are proportional to first-party lines (comments and blanks included), 8,700 in all.
const repo = graph([
  n('app.site', 20, 40, 440, 660, { sub: 'landing/src · about 2,800 lines' }),
  n('app.studio', 474, 40, 376, 660, { sub: 'platform · about 2,400 lines; a served copy adds 1,800' }),
  n('app.api', 864, 40, 556, 392, { sub: 'backend · about 2,100 lines' }),
  n('app.extension', 864, 446, 556, 254, { sub: 'extension · about 1,400 lines' }),
]);

const history = graph([
  note('h1', 30, 80, 300, 170, '14 March 2026', 'First version: an extension and an API that scores a claim'),
  note('h2', 390, 80, 300, 170, '2 April', 'Renamed Credify; Studio and a README appear'),
  note('h3', 750, 80, 300, 170, '30 April to 1 May', 'Deployed to Render; the marketing site arrives'),
  note('h4', 1110, 80, 300, 170, '7 to 8 May', 'IBM sign-in, speech, language and Cloudant; Docker'),
  n('app.api', 30, 420, 300, 100, { sub: '' }), n('app.extension', 30, 560, 300, 100, { sub: '' }),
  n('app.studio', 390, 420, 300, 100, { sub: '' }), n('app.site', 750, 420, 300, 100, { sub: '' }),
], [], {
  lines: [[[[30, 330], [1410, 330]], '', 'flow'], ...[180, 540, 900, 1260].map((x) => [[[x, 262], [x, 330]], '', 'rel'])],
});

export const platesM4 = { domain, swimlane, environments, repo, history };
