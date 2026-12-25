/* Plate renderers. A plate holds layout only; every name and fact comes from the model. */
const W = 1440, H = 760;
const DRAW = {};

function graph(svg, p) {
  const zones = el('g', {}, svg), routes = el('g', {}, svg), nodes = el('g', {}, svg);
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
}

function sequence(svg, p) {
  const n = p.parts.length, gap = (W - 40) / n;
  const xs = new Map(p.parts.map(([id], i) => [id, 20 + gap * i + gap / 2]));
  const top = 0, headH = 66, step = Math.min(56, (H - headH - 40) / p.msgs.length);
  const life = el('g', {}, svg), routes = el('g', {}, svg), heads = el('g', {}, svg);
  p.parts.forEach(([id, label], i) => {
    const e = E.get(id), x = xs.get(id);
    el('line', { x1: x, y1: headH, x2: x, y2: H - 8, class: 'hair' }, life);
    const g = el('g', { class: `node st-${e?.status || 'built'}`, 'data-el': e ? id : null, 'data-node': id, tabindex: e ? 0 : null, role: e ? 'button' : null, 'aria-label': e ? `${nameOf(e)}. ${e.does}` : label }, heads);
    const w = gap - 8;
    el('rect', { x: x - w / 2, y: top + 4, width: w, height: headH - 8, rx: 3, class: e?.kind === 'external' ? 'shape main bare' : 'shape main' }, g);
    const lines = wrap(label || nameOf(e), w - 12, 'label', 2);
    lines.forEach((l, k) => text(g, x, top + headH / 2 + 5 + (k - (lines.length - 1) / 2) * 20, l, 'label', { anchor: 'middle' }));
    el('rect', { x: x - w / 2 - 4, y: top, width: w + 8, height: headH, rx: 4, class: 'focus-rule' }, g);
    g.classList.add('enter'); g.style.animationDelay = `${i * 40}ms`;
  });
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

/* The extension's real tooltip and side panel, redrawn as line drawings. Example values are labelled. */
DRAW.wireframes = (svg) => {
  const frame = (id, x, y, w, ht, title) => {
    const g = el('g', { class: 'node st-built', 'data-el': id, 'data-node': id, tabindex: 0, role: 'button', 'aria-label': `${nameOf(E.get(id))}. ${E.get(id).does}` }, svg);
    el('rect', { x, y, width: w, height: ht, rx: 4, class: 'shape main' }, g);
    text(g, x + 18, y + 30, title, 'caps');
    el('line', { x1: x, y1: y + 46, x2: x + w, y2: y + 46, class: 'hair' }, g);
    el('rect', { x: x - 6, y: y - 6, width: w + 12, height: ht + 12, rx: 6, class: 'focus-rule' }, g);
    return g;
  };
  const claim = '“The moon orbits the Earth every 27 days.”';
  text(svg, 20, 24, 'On the page · example sentence and values', 'caps');
  let g = frame('ext.loading', 20, 50, 320, 190, 'Credify');
  text(g, 38, 130, 'Verifying claim…', 'name'); para(g, 38, 165, claim, 284, 'sub');
  g = frame('ext.result', 20, 280, 320, 230, 'Credify');
  text(g, 38, 396, '91%', 'figure'); text(g, 190, 384, 'Verified', 'name'); text(g, 38, 436, 'Confidence 57%', 'sub');
  el('rect', { x: 38, y: 458, width: 284, height: 4, class: 'hair' }, g); el('rect', { x: 38, y: 458, width: 258, height: 4, fill: 'var(--accent)' }, g);
  text(g, 38, 494, 'View Details', 'label', { cls: 'accent' });
  g = frame('ext.sidebar', 400, 50, 420, 660, 'Credify analysis');
  text(g, 420, 150, '91%', 'figure'); text(g, 572, 140, 'Verified', 'name');
  [['nasa.gov', 'Government', 'Supports'], ['Wikipedia', 'Wikipedia', 'Supports'], ['a web page', 'Web search', 'Neutral']].forEach(([src, kind, stance], i) => {
    const y = 200 + i * 160;
    el('line', { x1: 420, y1: y, x2: 800, y2: y, class: 'rule' }, g);
    text(g, 420, y + 30, src, 'name'); text(g, 800, y + 30, stance, 'label', { anchor: 'end', cls: stance === 'Supports' ? '' : 'muted' });
    text(g, 420, y + 56, kind, 'caps');
    for (let k = 0; k < 2; k++) el('line', { x1: 420, y1: y + 84 + k * 18, x2: 800 - k * 120, y2: y + 84 + k * 18, class: 'hair' }, g);
    text(g, 420, y + 138, 'View details →', 'sub');
  });
  g = frame('ext.popup', 880, 50, 320, 470, 'Credify · popup');
  el('rect', { x: 898, y: 116, width: 284, height: 80, rx: 3, class: 'hair' }, g); para(g, 910, 144, claim, 262, 'sub');
  el('rect', { x: 898, y: 210, width: 284, height: 40, rx: 3, class: 'shape' }, g); text(g, 1040, 236, 'Verify claim', 'label', { anchor: 'middle' });
  text(g, 898, 320, '91%', 'figure'); text(g, 898, 356, 'Sources checked', 'caps');
  ['nasa.gov · High auth', 'Wikipedia · Med auth', 'a web page · Low auth'].forEach((s, i) => text(g, 898, 388 + i * 28, s, 'sub'));
  text(g, 898, 498, 'View Details', 'label', { cls: 'accent' });
  g = frame('ext.error', 880, 560, 320, 150, 'Credify');
  text(g, 898, 642, 'Verification failed', 'name', { cls: 'accent' }); text(g, 898, 674, 'Closes after five seconds', 'sub');
  para(svg, 1240, 80, 'The verdict grows: a sentence held, a score, then every source behind it.', 190, 'sub');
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
  const types = { request: 'Request', response: 'Response', event: 'Event', write: 'Write', error: 'Failure' };
  const dash = { request: '', response: '12 7', event: '2 6', write: '', error: '8 4 2 4' };
  const out = Object.entries(types).filter(([t]) => $(`.edge.ty-${t}`, svg)).map(([t, label]) =>
    `<span><svg viewBox="0 0 30 10"><line x1="0" y1="5" x2="30" y2="5" style="stroke:var(--${t});stroke-width:2;stroke-dasharray:${dash[t]}"/></svg>${label}</span>`);
  const st = [['partial', 'Half-ruled: partial', '18 4'], ['planned', 'Dashed: planned', '8 6'], ['proposed', 'Dotted: proposed', '2 5']].filter(([s]) => $(`.st-${s}`, svg));
  for (const [, label, d] of st) out.push(`<span><svg viewBox="0 0 30 10"><line x1="0" y1="5" x2="30" y2="5" style="stroke:var(--muted);stroke-width:1.5;stroke-dasharray:${d}"/></svg>${label}</span>`);
  box.innerHTML = out.join('');
}
