// Builds the self-contained Atlas. `--check` fails when the committed files are stale.
// `--overlay <file> --out <dir>` builds the internal edition with private notes, outside the repository.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { outside } from './scripts/outside.mjs';
import { fileURLToPath } from 'node:url';
import { check, hashes } from './scripts/check.mjs';
import { map, plates } from './src/plates.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(dir, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };

const model = json('model/model.json');
const views = json('model/views.json');
const allStories = json('model/stories.json');
const fails = check({ model, views, stories: allStories });

// Layouts must only name things the model has.
const ids = new Set(model.elements.map((e) => e.id));
for (const [view, p] of Object.entries(plates)) {
  const v = views.find((x) => x.id === view);
  if (!v) fails.push(`layout for unknown view ${view}`);
  for (const node of p.nodes ?? []) if (!node.shape && (!ids.has(node.id) || !v.members.includes(node.id))) fails.push(`layout ${view}: ${node.id} is not a member`);
  for (const r of p.rows ?? []) if (r.el && !v.members.includes(r.el)) fails.push(`layout ${view}: ${r.el} is not a member`);
  for (const [id] of p.parts ?? []) if (!v.members.includes(id)) fails.push(`layout ${view}: ${id} is not a member`);
}
for (const node of [...map.nodes, ...map.inner]) if (!ids.has(node.id)) fails.push(`map: unknown element ${node.id}`);
if (fails.length) { console.log(fails.join('\n')); console.log('BUILD FAILED'); process.exit(1); }

const verified = json('model/evidence-hashes.json');
const now = hashes(model);
const meta = { verified: json('model/verified.json').date, commit: json('model/verified.json').commit, stale: Object.keys(now).filter((f) => now[f] !== verified[f]),
  testsNote: 'No application has automated tests, nor do the parts inside them. Only the applications are lit.' };
const stories = allStories.filter((s) => s.chapters.every((c) => c.steps.every((step) => plates[step.view])));

const FONTS = [['Cormorant Garamond', 'cormorant-garamond', [500, 600]], ['Hanken Grotesk', 'hanken-grotesk', [400, 500, 600]], ['IBM Plex Mono', 'ibm-plex-mono', [400]]];
const fonts = FONTS.flatMap(([family, pkg, weights]) => weights.map((w) => `@font-face{font-family:'${family}';font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync(join(dir, `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`)).toString('base64')}) format('woff2')}`)).join('');
const js = ['10-core', '20-draw', '30-plates', '40-app', '50-story', '60-map', '70-modes', '90-boot'].map((f) => read(`src/js/${f}.js`).replace(/^'use strict';\n/, '')).join('\n');
const css = read('src/atlas.css');
const shell = read('src/shell.html');

function html(data) {
  const payload = JSON.stringify(data).replace(/</g, '\\u003c');
  return shell.replace('/*fonts*/', () => fonts).replace('/*css*/', () => css).replace('/*data*/', () => `window.ATLAS=${payload};`).replace('/*js*/', () => `'use strict';\n${js}`);
}

// Outsiders get no open risks and no internal names: these plates and words are left out.
const PRIVATE_VIEWS = ['claims', 'quality', 'environments', 'release'];
const PLAIN = [
  ['get_optional_api_key', 'check the key'], ['cache.get', 'look in the cache'], ['extract_claims', 'split claims'], ['search_all_sources', 'search sources'],
  ['analyze_evidence', 'judge excerpts'], ['calculate_consensus', 'weigh stances'], ['save_verification_to_cloudant', 'copy the result'], ['verify_claim', 'the verify handler'],
  ['credify_verifications', 'Cloudant copy'], ['The claim, no key', 'The claim'], ['. The popup badge says Uncertain', ''], [' A Not Verifiable answer is labelled Uncertain.', ''],
  [' Answers healthy without checking anything.', ' Answers healthy.'], ['Answers healthy without checking anything.', 'Answers healthy.'], [' Called with no API key.', ''], ['; no client calls it', ''], [', which no client calls', ''], ['ADMIN_EMAILS', 'a configured list'], ['if REDIS_URL is set', 'if configured'],
  [' No tests stand in the way.', ''],
  ['Describes a /v1 API that the backend does not serve.', 'Describes the public API.'],
  ['Fixed uptime and latency figures written in the source; nothing is measured.', 'Shows uptime and latency figures.'],
  ['; the three headline figures and Last Used are not measured.', '.'],
  ['A form with sample values; Save does nothing.', 'A settings form.'],
  ['The downloadable zip is built by hand and is behind the source.', 'The site offers it as a zip download.'],
  ['The API rejects anything else; the popup checks only the minimum, and the right-click route checks nothing', 'The API rejects anything else'],
  ['The whole text is one claim; the answer is not marked as degraded and is cached as usual', 'The whole text is treated as one claim'],
  ['The three headline figures are fixed text; only per-key usage is counted', 'Usage is counted per key'],
  ['One row per answered request; a rejected or crashed one is not logged', 'One row per answered request'],
  [', though the popup labels it Uncertain.', '.'],
  ['. Not Verifiable is returned but never saved', ''],
];
const BANNED = new RegExp([...PLAIN.map(([from]) => from.replace(/[.]/g, '\\.')), 'automated test', 'no tests', 'not measured', 'nothing is measured', 'does nothing', 'does not serve', 'built by hand', 'behind the source', 'checks nothing', 'fixed text', 'not logged', 'promises', 'no key', 'no api key', 'no tests run', 'without checking', 'no workflow', 'no migration', 'never re-checked', 'nothing re-checks', '_SECRET', '_API_KEY', '_APIKEY', 'ADMIN_EMAILS', 'DATABASE_URL', 'REDIS_URL'].join('|'), 'i');

function shareable(data) {
  const clean = ({ evidence, inventory, risk, ...rest }) => rest;
  const bare = ({ file, ...rest }) => rest; // step file paths stay out of the shareable edition
  const open = (step) => !PRIVATE_VIEWS.includes(step.view) && !/automated test|promises|no tests run|no workflow|without checking/i.test(step.caption);
  data = { ...data, views: data.views.filter((v) => !PRIVATE_VIEWS.includes(v.id)), plates: Object.fromEntries(Object.entries(data.plates).filter(([id]) => !PRIVATE_VIEWS.includes(id))),
    stories: data.stories.map((s) => ({ ...s, chapters: s.chapters.map((c) => ({ ...c, steps: c.steps.filter(open).map(bare) })).filter((c) => c.steps.length) })) };
  const out = { ...data, model: { elements: data.model.elements.map(clean), relationships: data.model.relationships.map(clean) }, meta: { verified: data.meta.verified, commit: '', stale: [] } };
  out.plates = Object.fromEntries(Object.entries(out.plates).map(([id, p]) => [id, p.nodes ? { ...p, nodes: p.nodes.filter((n) => !n.id.startsWith('risk-')) } : p]));
  return JSON.parse(PLAIN.reduce((text, [from, to]) => text.split(from).join(to), JSON.stringify(out)));
}

const data = { model: { elements: model.elements, relationships: model.relationships }, views, stories, plates, map, meta };
const overlay = arg('--overlay');
if (overlay) {
  const out = arg('--out');
  if (!out || !outside(resolve(dir, '../..'), out)) { console.log('--out must be a folder outside the repository'); process.exit(1); }
  // The overlay holds what may not be committed: notes on elements, and whole private views with their layouts.
  const file = JSON.parse(readFileSync(overlay, 'utf8'));
  const { notes = {}, views: extra = [], plates: drawn = {} } = file.notes || file.views ? file : { notes: file };
  const elements = model.elements.map((e) => (notes[e.id] ? { ...e, risk: notes[e.id] } : e));
  const all = [...views, ...extra];
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'index.html'), html({ ...data, model: { elements, relationships: model.relationships }, views: all, plates: { ...plates, ...drawn } }));
  console.log('BUILT internal edition');
} else {
  const outputs = { 'index.html': html(data), 'shareable.html': html(shareable(data)) };
  const stale = [];
  for (const [name, body] of Object.entries(outputs)) {
    if (process.argv.includes('--check')) { let have = ''; try { have = read(name); } catch { /* missing */ } if (have !== body) stale.push(name); } else writeFileSync(join(dir, name), body);
  }
  const share = outputs['shareable.html'];
  const files = [...new Set(model.elements.flatMap((e) => e.evidence.map((v) => v.file)))];
  const body = share.replace(/url\(data:[^)]*\)/g, '');
  const leaked = [...files.filter((f) => body.includes(f)), ...(body.match(/\b(backend|extension|platform|landing)\/[\w./*-]+\.\w+/g) ?? []), ...(body.match(/\b[a-z_][\w*-]*\.(py|tsx?|ya?ml|json|css)\b/g) ?? [])];
  const word = JSON.stringify(shareable(data)).match(BANNED);
  if (word) { console.log(`shareable edition still says: ${word[0]}`); process.exit(1); }
  if (leaked.length) { console.log(`shareable edition names files: ${leaked.join(', ')}`); process.exit(1); }
  if (stale.length) { console.log(`STALE: ${stale.join(', ')}. Run the build.`); process.exit(1); }
  console.log(`BUILD OK: ${Object.keys(plates).length} plates laid out, ${stories.length} stories, ${Math.round(outputs['index.html'].length / 1024)} kB`);
}
