// Validates the model against the code. Exit 1 on any failure.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inventory, ROOT } from './inventory.mjs';

const dir = join(ROOT, 'docs/diagrams');
const load = (p) => JSON.parse(readFileSync(join(dir, p), 'utf8'));

export function check({ model, views, stories }) {
  const fails = [];
  const statuses = new Set(['built', 'partial', 'planned', 'proposed']);
  const ids = new Set();
  for (const e of [...model.elements, ...model.relationships]) {
    if (!e.id) fails.push('element without an id');
    if (ids.has(e.id)) fails.push(`duplicate id ${e.id}`);
    ids.add(e.id);
    if (!statuses.has(e.status)) fails.push(`${e.id}: missing or unknown status`);
    if (!e.evidence?.length) fails.push(`${e.id}: no evidence`);
    for (const ev of e.evidence ?? []) {
      const file = join(ROOT, ev.file);
      if (!existsSync(file)) fails.push(`${e.id}: missing file ${ev.file}`);
      else if (!readFileSync(file, 'utf8').includes(ev.symbol)) fails.push(`${e.id}: "${ev.symbol}" not in ${ev.file}`);
    }
  }
  const elements = new Set(model.elements.map((e) => e.id));
  for (const r of model.relationships) {
    for (const end of [r.from, r.to]) if (!elements.has(end)) fails.push(`${r.id}: unknown end ${end}`);
  }
  const found = new Set(inventory().map((i) => i.key));
  const claimed = new Set(model.elements.flatMap((e) => e.inventory ?? []));
  for (const k of found) if (!claimed.has(k)) fails.push(`inventory item not in the model: ${k}`);
  for (const k of claimed) if (!found.has(k)) fails.push(`model claims an item the code does not have: ${k}`);

  const shown = new Set(views.flatMap((v) => v.members));
  for (const v of views) for (const m of v.members) if (!elements.has(m)) fails.push(`view ${v.id}: unknown member ${m}`);
  for (const e of model.elements) if (e.inventory && !shown.has(e.id)) fails.push(`${e.id}: in no view`);

  const byView = new Map(views.map((v) => [v.id, new Set(v.members)]));
  const edges = new Set(model.relationships.map((r) => r.id));
  for (const s of stories) for (const c of s.chapters) c.steps.forEach((step, n) => {
    const at = `story ${s.id} / ${c.title} / step ${n + 1}`;
    const members = byView.get(step.view);
    if (!members) return fails.push(`${at}: unknown view ${step.view}`);
    for (const f of step.focus) if (!members.has(f)) fails.push(`${at}: ${f} is not on plate ${step.view}`);
    for (const p of step.packets) if (!edges.has(p.edge)) fails.push(`${at}: unknown route ${p.edge}`);
    const words = step.caption.split(/\s+/).length;
    if (words > 25) fails.push(`${at}: caption has ${words} words`);
  });
  return fails;
}

export function hashes(model) {
  const files = [...new Set([...model.elements, ...model.relationships].flatMap((e) => e.evidence.map((v) => v.file)))].sort();
  return Object.fromEntries(files.map((f) => [f, createHash('sha256').update(readFileSync(join(ROOT, f))).digest('hex').slice(0, 16)]));
}

if (process.argv[1]?.endsWith('check.mjs')) main();

function main() {
const data = { model: load('model/model.json'), views: load('model/views.json'), stories: load('model/stories.json') };
const fails = check(data);
if (process.argv.includes('--verify-evidence') && !fails.length) {
  writeFileSync(join(dir, 'model/evidence-hashes.json'), JSON.stringify(hashes(data.model), null, 1) + '\n');
  const commit = execSync('git rev-parse --short origin/main', { cwd: ROOT }).toString().trim();
  writeFileSync(join(dir, 'model/verified.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), commit }) + '\n');
}
if (fails.length) { console.log(fails.join('\n')); console.log(`CHECK FAILED (${fails.length})`); process.exit(1); }
console.log(`CHECK PASSED: ${data.model.elements.length} elements, ${data.model.relationships.length} routes, ${data.views.length} plates, ${data.stories.length} stories, ${inventory().length} inventory items`);
}
