/* Plate renderers. A plate holds layout only; every name and fact comes from the model. */
const W = 1440, H = 760;
const DRAW = {};

function graph(svg, p) {
  const root = p.dy ? el('g', { transform: `translate(0 ${p.dy})` }, svg) : svg;
  const zones = el('g', {}, root), routes = el('g', {}, root), nodes = el('g', {}, root);
  for (const z of p.zones || []) {
    el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 4, class: 'zone' }, zones);
    if (z.label) text(zones, z.x + 14, z.y + 24, z.label, 'caps');
  }
  const boxes = new Map();
  p.nodes.forEach((s, i) => {
    const e = E.get(s.el || s.id);
    const spec = { ...s, kind: s.shape || e?.kind };
    boxes.set(s.id, spec);
    const g = node(nodes, spec);
    g.classList.add('enter'); g.style.animationDelay = `${i * 45}ms`;
  });
  for (const [from, to, label, type = 'request', o = {}] of p.edges || []) {
    const a = boxes.get(from), b = boxes.get(to);
    const id = o.rel || (R.has(`${from}->${to}`) ? `${from}->${to}` : null);
    const { g } = edge(routes, routePoints(a, b, o), o.n ? `${o.n} · ${label}` : label, type, { id, from, to, at: o.at });
    if (o.slot) g.dataset.slot = o.slot;
    g.classList.add('enter');
    if (o.still) g.dataset.still = '';
  }
  // Routes to a group of things, drawn once instead of as a shared trunk.
  for (const [pts, label, type, from, to, at] of p.lines || []) edge(routes, pts, label, type, { from, to, at }).g.classList.add('enter');
}

function sequence(svg, p) {
  const left = p.screen ? 390 : 20;
  const n = p.parts.length, gap = (W - 20 - left) / n;
  const xs = new Map(p.parts.map(([id], i) => [id, left + gap * i + gap / 2]));
  const top = 0, headH = 66, step = Math.min(68, (H - headH - 40) / p.msgs.length);
  const life = el('g', {}, svg), routes = el('g', {}, svg), heads = el('g', {}, svg);
  p.parts.forEach(([id, label], i) => {
    const e = E.get(id), x = xs.get(id);
    el('line', { x1: x, y1: headH, x2: x, y2: Math.min(H - 8, headH + 66 + (p.msgs.length - 1) * step), class: 'hair' }, life);
    const g = el('g', { class: `node st-${e?.status || 'built'}`, 'data-el': e ? id : null, 'data-node': id, tabindex: e ? 0 : null, role: e ? 'button' : null, 'aria-label': e ? `${nameOf(e)}. ${e.does}` : label }, heads);
    const w = gap - 8;
    el('rect', { x: x - w / 2, y: top + 4, width: w, height: headH - 8, rx: 3, class: e?.kind === 'external' ? 'shape main bare' : 'shape main' }, g);
    const lines = wrap((label || nameOf(e)) + (e && STATUS_WORD[e.status] ? ` · ${STATUS_WORD[e.status]}` : ''), w - 12, 'label', 2);
    lines.forEach((l, k) => text(g, x, top + headH / 2 + 5 + (k - (lines.length - 1) / 2) * 20, l, 'label', { anchor: 'middle' }));
    el('rect', { x: x - w / 2 - 4, y: top, width: w + 8, height: headH, rx: 4, class: 'focus-rule' }, g);
    g.classList.add('enter'); g.style.animationDelay = `${i * 40}ms`;
  });
  if (p.screen) screen(el('g', {}, svg));
  p.msgs.forEach((m, i) => {
    const y = headH + 36 + i * step, x1 = xs.get(m.f), x2 = xs.get(m.t);
    const self = m.f === m.t;
    const pts = self ? [[x1, y - 14], [x1 + 34, y - 14], [x1 + 34, y + 10], [x1 + 2, y + 10]] : [[x1, y], [x2, y]];
    const lab = `${i + 1} · ${m.l}`, w = textWidth(lab, 'label');
    let at;
    if (self) at = [x1 + 46 + w / 2 > W ? x1 - 14 - w / 2 : x1 + 46 + w / 2, y - 2];
    else at = [Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, (x1 + x2) / 2)), y - 15];
    const { g } = edge(routes, pts, null, m.type || 'request', { id: m.unlinked ? null : m.rel || (R.has(`${m.f}->${m.t}`) ? `${m.f}->${m.t}` : null), from: m.f, to: m.t });
    el('rect', { x: at[0] - w / 2 - 4, y: at[1] - 12, width: w + 8, height: 20, class: 'label-bg' }, g);
    text(g, at[0], at[1] + 4, lab, 'label', { anchor: 'middle' });
    if (m.slot) g.dataset.slot = m.slot;
    g.classList.add('enter'); g.style.animationDelay = `${200 + i * 60}ms`;
  });
}

/* A ruled table whose rows are objects: they can be chosen, lit and dimmed like any node. */
DRAW.table = (svg, p) => {
  if (p.nodes) graph(svg, p);
  const total = p.cols.reduce((a, c) => a + c.w, 0), x0 = p.x ?? (W - total) / 2, rowH = p.rowH ?? 60;
  let y = p.y ?? 30, x = x0;
  for (const c of p.cols) { text(svg, x + 12, y, c.label, 'caps'); x += c.w; }
  y += 14;
  el('line', { x1: x0, y1: y, x2: x0 + total, y2: y, class: 'rule' }, svg);
  p.rows.forEach((r, i) => {
    const e = r.el && E.get(r.el), top = y + i * rowH;
    const g = el('g', { class: `node st-${e?.status || 'built'} row`, 'data-el': e ? r.el : null, 'data-node': r.el || r.key || `row${i}`, tabindex: e ? 0 : null, role: e ? 'button' : null, 'aria-label': r.cells.map((c) => (c === '@name' ? nameOf(e) : c)).join(', ') }, svg);
    el('rect', { x: x0, y: top + 2, width: total, height: rowH - 4, class: 'shape main bare' }, g);
    let cx = x0;
    p.cols.forEach((col, k) => {
      const value = r.cells[k] === '@name' ? nameOf(e) + (STATUS_WORD[e.status] ? ` · ${STATUS_WORD[e.status]}` : '') : r.cells[k];
      if (col.bar != null) { const v = Number(r.cells[col.bar]); el('rect', { x: cx + 12, y: top + rowH / 2 - 2, width: col.w - 24, height: 4, class: 'hair' }, g); el('rect', { x: cx + 12, y: top + rowH / 2 - 2, width: (col.w - 24) * v, height: 4, fill: 'var(--accent)' }, g); }
      else if (value) {
        const style = col.mono ? 'mono' : k === 0 ? 'name' : 'label';
        const lines = wrap(value, col.w - 24, k === 0 && !col.mono ? 'name' : 'label', 2);
        lines.forEach((l, j) => text(g, cx + 12, top + rowH / 2 + 6 + (j - (lines.length - 1) / 2) * 21, l, style));
      }
      cx += col.w;
    });
    el('rect', { x: x0 - 4, y: top, width: total + 8, height: rowH, rx: 4, class: 'focus-rule' }, g);
    el('line', { x1: x0, y1: top + rowH, x2: x0 + total, y2: top + rowH, class: 'hair' }, svg);
  });
};

DRAW.retention = (svg, p) => {
  DRAW.table(svg, p);
  const x0 = 330, full = 700, top = 500;
  text(svg, 60, top, 'After a check · not to scale', 'caps');
  p.spans.forEach(([, label, part, end], i) => {
    const y = top + 50 + i * 48, x1 = x0 + full * part;
    text(svg, 60, y + 6, label, 'name');
    el('line', { x1: x0, y1: y, x2: x1, y2: y, style: 'stroke:var(--accent);stroke-width:4' }, svg);
    if (part < 1) el('line', { x1, y1: y - 10, x2: x1, y2: y + 10, style: 'stroke:var(--accent);stroke-width:2' }, svg);
    else el('path', { d: `M${x1} ${y - 8}l14 8l-14 8z`, style: 'fill:var(--accent)' }, svg);
    text(svg, x1 + 28, y + 6, end, 'sub');
  });
};

/* The extension's tooltip, side panel and popup, redrawn as simplified line drawings. Example values are labelled. */
const CLAIM = '“The moon orbits the Earth every 27 days.”';
function frame(svg, id, x, y, w, ht, title, close = true, cls = '') {
  const g = el('g', { class: `node st-built ${cls}`.trim(), 'data-el': id, 'data-node': id, tabindex: 0, role: 'button', 'aria-label': `${nameOf(E.get(id))}. ${E.get(id).does}` }, svg);
  el('rect', { x, y, width: w, height: ht, rx: 4, class: 'shape main' }, g);
  text(g, x + 18, y + 30, title, 'caps');
  if (close) text(g, x + w - 18, y + 30, '✕', 'sub', { anchor: 'end' });
  el('line', { x1: x, y1: y + 44, x2: x + w, y2: y + 44, class: 'hair' }, g);
  el('rect', { x: x - 6, y: y - 6, width: w + 12, height: ht + 12, rx: 6, class: 'focus-rule' }, g);
  return g;
}
const bar = (g, x, y, w, part) => { el('rect', { x, y, width: w, height: 4, class: 'hair' }, g); el('rect', { x, y, width: w * part, height: 4, fill: 'var(--accent)' }, g); };
/* A page with the sentence held. */
function page(svg, y) {
  text(svg, 20, y, 'Orbits are regular. Readers often ask', 'sub');
  el('rect', { x: 16, y: y + 14, width: 328, height: 52, fill: 'var(--select)' }, svg);
  para(svg, 24, y + 36, CLAIM, 310, 'label');
  text(svg, 20, y + 90, 'and want to know who says so.', 'sub');
}
function loading(svg, y) {
  const g = frame(svg, 'ext.loading', 20, y, 340, 140, 'Credify');
  el('path', { d: `M38 ${y + 74}a10 10 0 1 1 10 10`, class: 'icon' }, g);
  text(g, 72, y + 80, 'Verifying Claim...', 'name'); text(g, 38, y + 120, '“The moon orbits the Earth ev…”', 'sub');
}
function result(svg, y, cls) {
  const g = frame(svg, 'ext.result', 20, y, 340, 220, 'Credify', true, cls);
  text(g, 38, y + 112, '91%', 'figure'); text(g, 196, y + 100, 'Verified', 'name');
  text(g, 38, y + 158, 'Confidence 57%', 'sub'); text(g, 342, y + 158, 'View Details', 'label', { anchor: 'end', cls: 'accent' });
  bar(g, 38, y + 188, 304, 0.91);
}
/* The screen beside the heartbeat: what the reader sees while the system answers. */
function screen(g) {
  text(g, 20, 20, 'On the page · example', 'caps');
  page(g, 60);
  loading(g, 190);
  result(g, 380, 'late');
}
DRAW.wireframes = (svg) => {
  const button = (g, x, y, w, label) => { el('rect', { x, y, width: w, height: 34, rx: 3, class: 'shape' }, g); text(g, x + w / 2, y + 23, label, 'label', { anchor: 'middle' }); };
  text(svg, 20, 28, 'On the page · simplified, with example values', 'caps');
  page(svg, 58);
  loading(svg, 176);
  result(svg, 340);
  let g = frame(svg, 'ext.error', 20, 584, 340, 130, 'Credify');
  text(g, 38, 662, 'Verification Failed', 'name', { cls: 'accent' }); text(g, 38, 696, 'API error: 500', 'sub');
  text(svg, 20, 748, 'The error closes itself after five seconds.', 'sub');

  g = frame(svg, 'ext.sidebar', 400, 50, 410, 690, 'Credify Analysis');
  text(g, 418, 124, 'Credibility Breakdown', 'sub'); text(g, 418, 190, '91%', 'figure'); text(g, 571, 180, 'Verified', 'name');
  bar(g, 418, 208, 374, 0.67);
  text(g, 418, 244, 'Why this result?', 'name');
  para(g, 418, 270, 'Based on cross-source consensus analysis.\nConfidence is derived from weighted source reliability.', 374, 'sub');
  [['a web page', 'Web search', 'Neutral', '“Lunar cycles, explained…”'], ['nasa.gov', 'Government', 'Supports', '“The Moon orbits about every 27 days…”'], ['Wikipedia', 'Wikipedia', 'Supports', '“Its orbital period is 27.3 days…”']].forEach(([src, kind, stance, quote], i) => {
    const y = 362 + i * 124;
    el('line', { x1: 418, y1: y, x2: 792, y2: y, class: 'rule' }, g);
    text(g, 418, y + 28, src, 'name'); text(g, 792, y + 28, stance, 'label', { anchor: 'end', cls: stance === 'Supports' ? '' : 'muted' });
    text(g, 418, y + 52, kind, 'caps');
    text(g, 418, y + 78, quote, 'sub');
    text(g, 418, y + 104, 'View Details →', 'label', { cls: 'accent' });
  });

  g = frame(svg, 'ext.popup', 850, 50, 330, 690, 'Credify', false);
  text(g, 868, 120, 'TLP — Trust Layer Protocol', 'sub');
  el('rect', { x: 868, y: 136, width: 294, height: 68, rx: 3, class: 'hair' }, g); para(g, 880, 162, CLAIM, 272, 'sub');
  button(g, 868, 216, 294, 'Verify Claim');
  para(g, 868, 280, CLAIM, 250, 'sub'); el('path', { d: 'M1142 284h6l7-6v20l-7-6h-6zM1159 282q6 6 0 12', class: 'icon' }, g);
  text(g, 868, 346, 'Credibility Score', 'sub'); text(g, 1162, 346, '91%', 'name', { anchor: 'end' });
  bar(g, 868, 360, 294, 0.91);
  text(g, 868, 392, 'Verified', 'name'); text(g, 1162, 392, 'Confidence: 57%', 'sub', { anchor: 'end' });
  text(g, 868, 446, 'Sources Checked', 'caps');
  ['a web page · Low Auth', 'nasa.gov · High Auth', 'Wikipedia · Med Auth'].forEach((s, i) => text(g, 868, 480 + i * 30, s, 'sub'));
  button(g, 868, 580, 294, 'View Details');
  para(g, 868, 660, 'Credify analyzes claims using trusted sources', 294, 'sub');

  g = frame(svg, 'ext.details', 1196, 50, 240, 690, 'Credify');
  para(g, 1214, 124, 'Based on strict cross-source consensus analysis.\nConfidence is derived from weighted source reliability.', 208, 'sub');
  para(g, 1214, 284, 'Source Analysis Breakdown', 208, 'name');
  [['a web page', 'Neutral', 'web search'], ['nasa.gov', 'Supports', 'government'], ['Wikipedia', 'Supports', 'wikipedia']].forEach(([src, stance, kind], i) => {
    const y = 344 + i * 128;
    el('line', { x1: 1214, y1: y, x2: 1418, y2: y, class: 'rule' }, g);
    text(g, 1214, y + 28, src, 'name'); text(g, 1214, y + 52, stance, 'label'); text(g, 1214, y + 76, kind, 'caps');
    text(g, 1214, y + 102, 'View Source →', 'label', { cls: 'accent' });
  });
};

function renderPlate(host, id, { header = true } = {}) {
  const v = V.get(id), p = D.plates[id];
  host.innerHTML = `<div class="plate"><header><div class="caps">Plate ${String(v.n).padStart(2, '0')} · ${esc(v.group)}</div><h2>${esc(v.title)}</h2><p>${esc(v.question)}</p></header>
    <div class="stage"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${esc(v.title)}"></svg></div><div class="legend"></div></div>`;
  const svg = $('.stage svg', host);
  if (p.type === 'graph') graph(svg, p);
  else if (p.type === 'sequence') sequence(svg, p);
  else DRAW[p.type](svg, p);
  legend($('.legend', host), svg);
  return svg;
}

function legend(box, svg) {
  // Routes are shown as they look at rest: shape tells them apart, colour appears only in motion.
  const types = { request: 'Request', response: 'Response', event: 'Event', write: 'Write', error: 'Failure' };
  const dash = { request: '', response: '12 7', event: '2 6', write: '', error: '8 4 2 4' };
  const out = Object.entries(types).filter(([t]) => $(`.edge.ty-${t}`, svg)).map(([t, label]) =>
    `<span><svg viewBox="0 0 30 10"><line x1="0" y1="5" x2="30" y2="5" style="stroke:var(--rule);stroke-width:1.5;stroke-dasharray:${dash[t]}"/>${t === 'write' ? '<circle cx="4" cy="5" r="4" style="fill:var(--rule)"/>' : ''}</svg>${label}</span>`);
  const st = [['partial', 'Half-ruled: partial', '18 4'], ['planned', 'Dashed: planned', '8 6'], ['proposed', 'Dotted: proposed', '2 5']].filter(([s]) => $(`.st-${s}:not(.row)`, svg));
  for (const [, label, d] of st) out.push(`<span><svg viewBox="0 0 30 10"><line x1="0" y1="5" x2="30" y2="5" style="stroke:var(--muted);stroke-width:1.5;stroke-dasharray:${d}"/></svg>${label}</span>`);
  box.innerHTML = out.join('');
}
