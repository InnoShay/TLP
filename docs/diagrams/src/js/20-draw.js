/* Drawing primitives: shapes say what a thing is, routes say what moves. */
const measure = document.createElement('canvas').getContext('2d');
const FONT = { name: "600 21px 'Hanken Grotesk'", sub: "400 17.5px 'Hanken Grotesk'", label: "400 17.5px 'Hanken Grotesk'", mono: "400 17.5px 'IBM Plex Mono'", caps: "600 17.5px 'Hanken Grotesk'", serif: "500 34px 'Cormorant Garamond'" };
function textWidth(s, style) { measure.font = FONT[style] || FONT.label; return measure.measureText(s).width * (style === 'caps' ? 1.28 : 1); }
function wrap(s, width, style, max = 9) {
  const lines = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const next = line ? line + ' ' + w : w;
      if (textWidth(next, style) > width && line) { lines.push(line); line = w; } else line = next;
    }
    lines.push(line);
  }
  if (lines.length > max) { lines.length = max; lines[max - 1] += ' …'; }
  return lines;
}
function text(g, x, y, s, style = 'label', extra = {}) {
  const t = el('text', { x, y, class: `t-${style} ${extra.cls || ''}`, 'text-anchor': extra.anchor }, g);
  t.textContent = s;
  return t;
}
function para(g, x, y, s, width, style = 'label', extra = {}) {
  const lines = wrap(s, width, style, extra.max), lh = extra.lh || (style === 'name' ? 24 : 21);
  lines.forEach((l, i) => text(g, x, y + i * lh, l, style, extra));
  return lines.length * lh;
}
const ICONS = {
  person: 'M0-4a4 4 0 1 0 .01 0M-8 10c1-7 15-7 16 0', component: 'M-8-8h16v16h-16zM-8-2h16M-2-2v10', container: 'M-9-7h18v14h-18zM-9-3h18',
  store: 'M-8-6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0v-12M-8 0c0 4 16 4 16 0', table: 'M-9-8h18v16h-18zM-9-3h18M-3-3v11', external: 'M-2-7h-7v16h16v-7M1-9h8v8M9-9l-10 10',
  screen: 'M-10-8h20v14h-20zM-4 10h8M0 6v4', endpoint: 'M-9 0h12M-1-5l6 5-6 5M9-8v16', environment: 'M-9 4a5 5 0 0 1 2-9a7 7 0 0 1 13 1a4 4 0 0 1 1 8z', library: 'M-8-8v16M-3-8v16M2-7l5 15',
};
function icon(g, kind, x, y) { if (ICONS[kind]) el('path', { d: ICONS[kind], class: 'icon', transform: `translate(${x} ${y})` }, g); }
const STATUS_WORD = { partial: 'Partial', planned: 'Planned', proposed: 'Proposed' };

/* A node is an object, not a card. spec: {id,x,y,w,h,name,sub,shape,status,kind} */
function node(parent, spec) {
  const e = E.get(spec.el || spec.id);
  const kind = spec.shape || spec.kind || e?.kind || 'component';
  const status = spec.status || e?.status || 'built';
  const name = spec.name ?? (e ? nameOf(e) : spec.id);
  let sub = spec.sub ?? (e ? (state.plain ? '' : e.tech || '') : '');
  if (STATUS_WORD[status]) sub = sub ? `${STATUS_WORD[status]} · ${sub}` : STATUS_WORD[status];
  const { x, y, w, h: ht } = spec;
  const g = el('g', { class: `node st-${status} k-${kind}`, 'data-el': spec.el || (e ? spec.id : null), 'data-node': spec.id, tabindex: e ? 0 : null, role: e ? 'button' : null, 'aria-label': e ? `${name}, ${kind}, ${status}. ${e.does}` : name }, parent);
  const rect = (dx, dy, dw, dh, cls, r = 3) => el('rect', { x: x + dx, y: y + dy, width: dw, height: dh, rx: r, class: cls }, g);
  let tx = x + 18, tw = w - 32, anchor, ic = true;
  if (kind === 'person') {
    el('circle', { cx: x + w / 2, cy: y + 34, r: 32, class: 'shape main' }, g); el('circle', { cx: x + w / 2, cy: y + 34, r: 27, class: 'hair' }, g);
    icon(g, 'person', x + w / 2, y + 32); anchor = 'middle'; tx = x + w / 2; ic = false;
    text(g, tx, y + 90, name, 'name', { anchor });
    if (sub) para(g, tx, y + 112, sub, w, 'sub', { anchor, max: 2 });
  } else if (kind === 'diamond') {
    el('path', { d: `M${x + w / 2} ${y}L${x + w} ${y + ht / 2}L${x + w / 2} ${y + ht}L${x} ${y + ht / 2}Z`, class: 'shape main' }, g);
    const lines = wrap(name, w * 0.62, 'label', 3);
    lines.forEach((l, i) => text(g, x + w / 2, y + ht / 2 + 5 + (i - (lines.length - 1) / 2) * 20, l, 'label', { anchor: 'middle' }));
  } else if (kind === 'note') {
    el('line', { x1: x, y1: y, x2: x + w, y2: y, class: 'rule' }, g);
    const used = name ? para(g, x, y + 26, name, w, 'name') : 0;
    if (sub) para(g, x, y + 26 + used, sub, w, 'sub');
  } else {
    if (kind === 'external') { rect(0, 0, w, ht, 'shape main bare'); rect(5, 5, w - 10, ht - 10, 'hair', 2); }
    else if (kind === 'store' || kind === 'table') { rect(6, -6, w - 6, ht, 'shape', 2); rect(3, -3, w - 3, ht, 'shape', 2); rect(0, 0, w, ht, 'shape main'); el('line', { x1: x + 8, y1: y, x2: x + 8, y2: y + ht, class: 'hair' }, g); tx += 4; tw -= 4; }
    else if (kind === 'screen') { rect(0, 0, w, ht, 'shape main'); el('line', { x1: x, y1: y + 14, x2: x + w, y2: y + 14, class: 'rule' }, g); for (let i = 0; i < 3; i++) el('circle', { cx: x + 10 + i * 9, cy: y + 7, r: 2, class: 'hair' }, g); }
    else rect(0, 0, w, ht, 'shape main');
    const names = wrap(name, tw - 30, 'name', 2);
    const subs = sub ? wrap(sub, tw, 'sub', Math.max(0, Math.floor((ht - 22 - names.length * 24) / 21))) : [];
    const block = names.length * 24 + subs.length * 21;
    let ty = y + (ht - block) / 2 + 18 + (kind === 'screen' ? 6 : 0);
    names.forEach((l) => { text(g, tx, ty, l, 'name'); ty += 24; });
    subs.forEach((l) => { text(g, tx, ty, l, 'sub'); ty += 21; });
    if (ic) icon(g, kind, x + w - 20, y + (kind === 'screen' ? 32 : 20));
  }
  const pad = kind === 'person' ? { x: x + w / 2 - 40, y: y - 6, width: 80, height: 80 } : { x: x - 6, y: y - 9, width: w + 14, height: ht + 15 };
  el('rect', { ...pad, rx: 4, class: 'focus-rule' }, g);
  return g;
}

/* Right-angled route between two boxes, with 8px corners. */
function anchorPoint(b, side, off = 0) {
  const bh = b.kind === 'person' ? 68 : b.h;
  if (b.kind === 'person' && (side === 'l' || side === 'r')) return [b.x + b.w / 2 + (side === 'l' ? -34 : 34), b.y + 34 + off];
  return { l: [b.x, b.y + bh / 2 + off], r: [b.x + b.w, b.y + bh / 2 + off], t: [b.x + b.w / 2 + off, b.y - (b.kind === 'person' ? 2 : 0)], b: [b.x + b.w / 2 + off, b.y + b.h] }[side];
}
function routePoints(a, b, o = {}) {
  let sides = o.sides;
  if (!sides) {
    const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)), gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
    sides = gapX >= gapY ? (b.x > a.x ? 'rl' : 'lr') : (b.y > a.y ? 'bt' : 'tb');
  }
  const p = anchorPoint(a, sides[0], o.fo), q = anchorPoint(b, sides[1], o.to);
  if (o.via) return [p, ...o.via, q];
  const hz = (s) => s === 'l' || s === 'r';
  if (hz(sides[0]) && hz(sides[1])) { const m = o.mid ?? (sides[0] === sides[1] ? (sides[0] === 'r' ? Math.max(p[0], q[0]) + 30 : Math.min(p[0], q[0]) - 30) : (p[0] + q[0]) / 2); return [p, [m, p[1]], [m, q[1]], q]; }
  if (!hz(sides[0]) && !hz(sides[1])) { const m = o.mid ?? (sides[0] === sides[1] ? (sides[0] === 'b' ? Math.max(p[1], q[1]) + 30 : Math.min(p[1], q[1]) - 30) : (p[1] + q[1]) / 2); return [p, [p[0], m], [q[0], m], q]; }
  return hz(sides[0]) ? [p, [q[0], p[1]], q] : [p, [p[0], q[1]], q];
}
function pathData(pts) {
  const clean = pts.filter((p, i) => !i || Math.abs(p[0] - pts[i - 1][0]) + Math.abs(p[1] - pts[i - 1][1]) > 0.5);
  let d = `M${clean[0]}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const [a, b, c] = [clean[i - 1], clean[i], clean[i + 1]];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(8, l1 / 2, l2 / 2);
    d += `L${b[0] - ((b[0] - a[0]) / l1) * r},${b[1] - ((b[1] - a[1]) / l1) * r}Q${b} ${b[0] + ((c[0] - b[0]) / l2) * r},${b[1] + ((c[1] - b[1]) / l2) * r}`;
  }
  return d + `L${clean[clean.length - 1]}`;
}
function edge(parent, pts, label, type = 'request', o = {}) {
  const g = el('g', { class: `edge ty-${type}`, 'data-edge': o.id, 'data-from': o.from, 'data-to': o.to }, parent);
  const line = el('path', { d: pathData(pts), class: 'line' }, g);
  const [p, q] = [pts[pts.length - 2], pts[pts.length - 1]];
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
  if (type !== 'rel') el('path', { d: 'M0 0L-10 -4.5L-10 4.5Z', class: 'head', transform: `translate(${q}) rotate(${a})` }, g);
  if (type === 'write') el('circle', { cx: pts[0][0], cy: pts[0][1], r: 4.5, class: 'head' }, g);
  if (type === 'error') { const m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2]; el('path', { d: 'M-6-6L6 6M6-6L-6 6', class: 'head', style: 'stroke:var(--error);stroke-width:2', transform: `translate(${m})` }, g); }
  if (label) {
    let best = 0, len = -1;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * (pts[i][1] === pts[i - 1][1] ? 1.4 : 1); if (l > len) { len = l; best = i; } }
    const at = o.at || [(pts[best][0] + pts[best - 1][0]) / 2, (pts[best][1] + pts[best - 1][1]) / 2];
    const lines = String(label).split('\n'), w = Math.max(...lines.map((l) => textWidth(l, 'label'))) + 12;
    const x = at[0], y = at[1] - (lines.length - 1) * 10;
    el('rect', { x: x - w / 2, y: y - 11, width: w, height: lines.length * 20 + 2, class: 'label-bg' }, g);
    lines.forEach((l, i) => text(g, x, y + 5 + i * 20, l, 'label', { anchor: 'middle' }));
  }
  return { g, line };
}

/* Packets: request diamond, response ring, write disc, event triangle, error cross. */
function packetShape(parent, type) {
  const cls = `packet ty-${type}`;
  if (type === 'response') return el('circle', { r: 6, class: cls + ' ring' }, parent);
  if (type === 'write') return el('circle', { r: 6, class: cls }, parent);
  const d = { request: 'M0-7L7 0L0 7L-7 0Z', event: 'M-6-6L7 0L-6 6Z', error: 'M-6-6L6 6M6-6L-6 6' }[type];
  return el('path', { d, class: cls + (type === 'error' ? ' cross' : '') }, parent);
}
/* Plays routes one after another (parallel ones share a slot), looping until stopped. */
function play(svg, groups, size = 1) {
  if (!state.motion || !groups.length) return () => {};
  const layer = el('g', { 'data-packets': '' }, svg);
  const slots = [];
  for (const g of groups) { const key = g.dataset.slot || Symbol(); let s = slots.find((x) => x.key === key); if (!s) slots.push(s = { key, items: [] }); s.items.push(g); }
  let i = 0, t = 0, live = [];
  const start = () => {
    live.forEach((x) => { x.shape.remove(); x.trail.remove(); });
    live = slots[i].items.map((g) => {
      const line = $('path.line', g), type = g.classList[1].slice(3);
      const trail = el('path', { d: line.getAttribute('d'), class: `trail ty-${type}` }, layer);
      return { line, len: line.getTotalLength(), shape: packetShape(layer, type), trail };
    });
  };
  start();
  const stop = tick((dt) => {
    t += dt;
    const p = Math.min(1, t / 1500);
    for (const x of live) {
      const at = x.len * EASE_CAM(p), pt = x.line.getPointAtLength(at), tail = Math.min(44, at);
      x.shape.setAttribute('transform', `translate(${pt.x} ${pt.y}) scale(${size})`);
      x.trail.setAttribute('stroke-dasharray', `0 ${at - tail} ${tail} ${x.len}`);
    }
    if (t > 2000) { t = 0; i = (i + 1) % slots.length; start(); }
  });
  return () => { stop(); layer.remove(); };
}
