/* The map: one canvas, three depths. Camera is [centre x, centre y, visible width] in world units. */
const MAP = D.map;
let mapCam = null, dived = null;

/* van Wijk and Nuij: a smooth zoom-and-pan arc between two cameras. */
function zoomPath([ux0, uy0, w0], [ux1, uy1, w1]) {
  const dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy, rho = Math.SQRT2;
  if (d2 < 1e-6) return (t) => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(Math.log(w1 / w0) * t)];
  const d1 = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (4 * w0 * d1), b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (4 * w1 * d1);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / rho;
  return (t) => {
    const s = t * S, u = (w0 / (2 * d1)) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0));
    return [ux0 + u * dx, uy0 + u * dy, (w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0)];
  };
}

const FAR_NAMES = { 'x.stt': 'Speech to Text', 'x.tts': 'Text to Speech', 'x.factcheck': 'Fact Check', 'store.cloudant': 'Cloudant' };
function drawWorld(svg) {
  const layer = (name) => el('g', { class: `lv lv-${name}` }, svg);
  const districts = el('g', {}, svg), routes = layer('routes'), main_ = layer('far-routes'), nodes = el('g', {}, svg), inner = layer('near'), names = layer('far');
  for (const z of MAP.districts) {
    el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 6, class: 'zone' }, districts);
    text(names, z.x + z.w / 2, z.y - 30, z.label, 'district', { anchor: 'middle' });
  }
  // Far out, the engine carries the motif: the scale every sentence is weighed on.
  const rule = el('g', { class: 'map-rule' }, names), x = MAP.scale.x;
  el('line', { x1: x, y1: MAP.scale.y, x2: x, y2: MAP.scale.y + MAP.scale.h, class: 'rule' }, rule);
  for (let i = 0; i <= 20; i++) { const y = MAP.scale.y + MAP.scale.h * (1 - i / 20); el('line', { x1: x, y1: y, x2: x + (i % 4 ? 30 : 80), y2: y, class: 'rule' }, rule); if (i % 4 === 0) text(rule, x + 110, y + 18, (i / 20).toFixed(2), 'map-scale'); }
  for (const [from, to, pts] of MAP.trunks) edge(main_, pts, null, 'request', { from, to });
  for (const [from, to, label, type, pts, at] of MAP.routes) {
    const id = R.has(`${from}->${to}`) ? `${from}->${to}` : null;
    const g = el('g', { class: `edge ty-${type}`, 'data-edge': id, 'data-from': from, 'data-to': to }, routes);
    el('path', { d: pathData(pts), class: 'line' }, g);
    const [p, q] = pts.slice(-2);
    el('path', { d: 'M0 0L-16 -7L-16 7Z', class: 'head', transform: `translate(${q}) rotate(${Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI})` }, g);
    if (label) text(g, at[0], at[1], label, 'map-sub', { anchor: 'middle' });
  }
  for (const n of MAP.nodes) {
    const e = E.get(n.id);
    const g = el('g', { class: `node st-${e.status}`, 'data-el': n.id, 'data-node': n.id, tabindex: 0, role: 'button', 'aria-label': `${nameOf(e)}. ${e.does}${n.dive ? ' Enter to dive in.' : ''}` }, nodes);
    if (e.kind === 'person') { el('circle', { cx: n.x + n.w / 2, cy: n.y + n.h / 2, r: n.h / 2, class: 'shape main' }, g); icon(g, 'person', n.x + n.w / 2, n.y + n.h / 2); }
    else {
      if (e.kind === 'store') { el('rect', { x: n.x + 14, y: n.y - 14, width: n.w - 14, height: n.h, rx: 4, class: 'shape' }, g); el('rect', { x: n.x + 7, y: n.y - 7, width: n.w - 7, height: n.h, rx: 4, class: 'shape' }, g); }
      el('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 4, class: `shape main${e.kind === 'external' ? ' bare' : ''}` }, g);
    }
    const label = el('g', { class: 'lv lv-mid' }, g);
    if (e.kind === 'person') text(label, n.x + n.w / 2, n.y + n.h + 40, nameOf(e), 'map-name', { anchor: 'middle' });
    else {
      const ty = n.dive ? n.y + 60 : n.y + n.h / 2 + (n.h > 120 ? -6 : 10);
      text(label, n.x + n.w / 2, ty, nameOf(e), 'map-name', { anchor: 'middle' });
      if (e.tech && !state.plain && (n.h > 120 || n.dive)) text(label, n.x + n.w / 2, ty + 38, e.tech.split(',')[0], 'map-sub', { anchor: 'middle' });
      if (n.dive) text(label, n.x + n.w / 2, n.y + n.h - 40, 'Choose to dive in', 'map-sub', { anchor: 'middle' });
    }
    el('rect', { x: n.x - 12, y: n.y - 20, width: n.w + 24, height: n.h + 32, rx: 8, class: 'focus-rule' }, g);
    if (e.kind !== 'external' && e.kind !== 'store') text(names, n.x + n.w / 2, n.dive ? n.y + 150 : e.kind === 'person' ? n.y + n.h + 60 : n.y + n.h / 2 + 12, nameOf(e), 'far', { anchor: 'middle' }).dataset.w = e.kind === 'person' ? 320 : n.w;
    else text(names, n.x + n.w / 2, n.y + n.h / 2 + 14, FAR_NAMES[n.id] || nameOf(e), 'far', { anchor: 'middle' }).dataset.w = n.w;
  }
  for (const c of MAP.inner) {
    const e = E.get(c.id);
    const g = el('g', { class: `node st-${e.status}`, 'data-el': c.id, 'data-node': c.id, tabindex: -1, role: 'button', 'aria-label': `${nameOf(e)}. ${e.does}` }, inner);
    el('rect', { x: c.x, y: c.y, width: c.w, height: c.h, rx: 3, class: 'shape main' }, g);
    text(g, c.x + 16, c.y + 34, nameOf(e), 'map-part');
    if (!state.plain && e.evidence) text(g, c.x + 16, c.y + 62, e.evidence[0].file.split('/').pop(), 'map-code');
    el('rect', { x: c.x - 4, y: c.y - 4, width: c.w + 8, height: c.h + 8, rx: 5, class: 'focus-rule' }, g);
  }
}

function showMap(r) {
  crumbs([['Map']]);
  if (main.dataset.map) { if (r.sel) openFolio(r.sel); else { folio.classList.remove('open'); $$('.node.sel').forEach((n) => n.classList.remove('sel')); } return; }
  main.dataset.map = '1';
  main.innerHTML = `<div id="map"><div id="here"></div><svg role="group" aria-label="Map of the whole product"></svg><svg id="inset" viewBox="0 0 ${MAP.w} ${MAP.h}" aria-hidden="true"></svg>
    <div id="hint">Drag to move · scroll to zoom · 0 shows everything</div><div id="maptools"><button class="tool" data-z="in" aria-label="Zoom in">+</button><button class="tool" data-z="out" aria-label="Zoom out">−</button><button class="tool" data-z="fit">Everything</button></div></div>`;
  const box = $('#map'), svg = $('#map > svg'), inset = $('#inset');
  drawWorld(svg);
  for (const n of [...MAP.districts, ...MAP.nodes]) el('rect', { x: n.x, y: n.y, width: n.w, height: n.h, class: 'mini' }, inset);
  const eye = el('rect', { class: 'eye' }, inset);
  const size = () => [svg.clientWidth || 1, svg.clientHeight || 1];
  const fit = (x, y, w, ht, pad = 1.04) => { const [bw, bh] = size(); return [x + w / 2, y + ht / 2, Math.max(w, ht * bw / bh) * pad]; };
  const all = () => fit(0, 0, MAP.w, MAP.h);
  let cam = mapCam || all(), fly = () => {}, vel = [0, 0];
  const apply = () => {
    const [bw, bh] = size(), [cx, cy, w] = cam, ht = w * bh / bw, k = bw / w;
    // Far names stay readable but never wider than their box; far arrowheads keep their direction visible.
    $$('.t-far', svg).forEach((t) => {
      t.style.fontSize = `${Math.max(11.2 / k, Math.min(14 / k, (t.dataset.w - 24) / (t.textContent.length * 0.56)))}px`;
      // A narrow window has no room for every name: keep the engine and the district names, and name the rest on zooming in.
      t.style.display = bw < 700 && k < 0.2 && t.textContent !== nameOf(E.get('app.api')) ? 'none' : '';
    });
    $$('.lv-far-routes .head', svg).forEach((a) => { a.dataset.base ||= a.getAttribute('transform'); a.setAttribute('transform', `${a.dataset.base} scale(${Math.max(1, 0.75 / k)})`); });
    const inside = k >= 0.52 && MAP.districts.find((z) => cx > z.x && cx < z.x + z.w && cy > z.y && cy < z.y + z.h && z.w * k > bw * 0.5 && z.x < cx - w / 2);
    $('#here').textContent = inside ? inside.label : '';
    svg.setAttribute('viewBox', `${cx - w / 2} ${cy - ht / 2} ${w} ${ht}`);
    for (const [name, on] of [['far', k < 0.52], ['far-routes', k < 0.52], ['routes', k >= 0.52], ['mid', k >= 0.52], ['near', k >= 0.52]]) $$(`.lv-${name}`, svg).forEach((g) => g.classList.toggle('off', !on));
    $$('.lv-near .node', svg).forEach((n) => n.setAttribute('tabindex', k >= 0.52 ? 0 : -1));
    $$('.t-map-code', svg).forEach((t) => { t.style.display = k >= 1.1 ? '' : 'none'; });
    box.dataset.depth = k < 0.52 ? 'far' : k < 1.1 ? 'mid' : 'near';
    Object.entries({ x: cx - w / 2, y: cy - ht / 2, width: w, height: ht }).forEach(([a, v]) => eye.setAttribute(a, v));
    mapCam = cam;
  };
  const stopFly = () => { fly(); fly = () => {}; vel = [0, 0]; };
  const flyTo = (to, ms = 1100, done) => {
    stopFly();
    if (!state.motion) { cam = to; apply(); done?.(); return; }
    const path = zoomPath(cam, to);
    let t = 0;
    fly = tick((dt) => { t = Math.min(1, t + dt / ms); cam = path(EASE_CAM(t)); apply(); if (t === 1) { done?.(); return false; } return true; });
  };
  const zoomAt = (factor, px, py) => {
    const [bw, bh] = size(), [cx, cy, w] = cam;
    const nw = Math.max(bw / 2.4, Math.min(all()[2] * 1.6, w * factor)), s = nw / w;
    const wx = cx + (px - bw / 2) * (w / bw), wy = cy + (py - bh / 2) * (w / bw);
    cam = [wx + (cx - wx) * s, wy + (cy - wy) * s, nw]; apply();
  };
  const panBy = (dx, dy) => { const k = cam[2] / size()[0]; cam = [cam[0] - dx * k, cam[1] - dy * k, cam[2]]; apply(); };

  let down = null, moved = 0;
  const fingers = new Map(); // two fingers pinch to zoom
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  box.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button,#inset')) return; stopFly(); fingers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (fingers.size > 1) { down = null; moved = 10; return; } down = [ev.clientX, ev.clientY, performance.now()]; moved = 0; });
  box.addEventListener('pointermove', (ev) => {
    if (fingers.size === 2 && fingers.has(ev.pointerId)) {
      const before = spread(); fingers.set(ev.pointerId, [ev.clientX, ev.clientY]);
      const [a, b] = [...fingers.values()], r = box.getBoundingClientRect();
      zoomAt(before / spread(), (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
      return;
    }
    if (!down) return;
    const dx = ev.clientX - down[0], dy = ev.clientY - down[1], now = performance.now(), dt = Math.max(1, now - down[2]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 4) { box.classList.add('drag'); box.setPointerCapture(ev.pointerId); }
    vel = [dx / dt, dy / dt]; down = [ev.clientX, ev.clientY, now]; panBy(dx, dy);
  });
  const release = () => {
    if (!down) return;
    const fresh = performance.now() - down[2] < 80;
    down = null; box.classList.remove('drag');
    if (state.motion && fresh && Math.hypot(...vel) > 0.3) fly = tick((dt) => { panBy(vel[0] * dt, vel[1] * dt); const f = Math.exp(-dt / 220); vel = [vel[0] * f, vel[1] * f]; return Math.hypot(...vel) > 0.02; });
  };
  const lift = (ev) => { fingers.delete(ev.pointerId); release(); };
  box.addEventListener('pointerup', lift);
  box.addEventListener('pointercancel', lift);
  box.addEventListener('wheel', (ev) => { ev.preventDefault(); stopFly(); const b = box.getBoundingClientRect(); zoomAt(Math.exp(ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0016)), ev.clientX - b.left, ev.clientY - b.top); }, { passive: false });
  const choose = (ev) => {
    if (moved > 4) { moved = 0; return; }
    const n = ev.target.closest('.node[data-el]');
    if (!n) return;
    const spec = MAP.nodes.find((x) => x.id === n.dataset.el);
    if (spec?.dive && has(spec.dive) && box.dataset.depth !== 'near') { dived = { from: cam, spec }; flyTo(fit(spec.x, spec.y, spec.w, spec.h, 1), 1000, () => go(`/plate/${spec.dive}`)); } else select(n.dataset.el);
  };
  svg.addEventListener('click', choose);
  svg.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); moved = 0; choose(ev); } });
  svg.addEventListener('focusin', (ev) => {
    const n = ev.target.closest('.node[data-el]'), s = n && MAP.nodes.find((x) => x.id === n.dataset.el);
    if (s && ev.target.matches(':focus-visible')) flyTo([s.x + s.w / 2, s.y + s.h / 2, size()[0] / 0.7], 700);
  });
  $$('[data-z]', box).forEach((b) => { b.onclick = () => { const [bw, bh] = size(); if (b.dataset.z === 'fit') flyTo(all()); else { stopFly(); zoomAt(b.dataset.z === 'in' ? 0.7 : 1 / 0.7, bw / 2, bh / 2); } }; });
  inset.addEventListener('click', (ev) => { const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(inset.getScreenCTM().inverse()); flyTo([p.x, p.y, cam[2]], 700); });
  const keys = (ev) => {
    if ($('dialog[open]') || ev.metaKey || ev.ctrlKey) return;
    const [bw, bh] = size(), pan = { ArrowLeft: [120, 0], ArrowRight: [-120, 0], ArrowUp: [0, 120], ArrowDown: [0, -120] }[ev.key];
    if (pan) { ev.preventDefault(); stopFly(); panBy(...pan); }
    else if (ev.key === '+' || ev.key === '=') zoomAt(0.7, bw / 2, bh / 2);
    else if (ev.key === '-') zoomAt(1 / 0.7, bw / 2, bh / 2);
    else if (ev.key === '0') flyTo(all());
  };
  document.addEventListener('keydown', keys);
  const resize = () => apply();
  addEventListener('resize', resize);
  leave = () => { stopFly(); document.removeEventListener('keydown', keys); removeEventListener('resize', resize); };
  apply();
  const alive = play(svg, $$('.lv-far-routes .edge, .lv-routes .edge', svg), 1.8);
  const stopAll = leave;
  leave = () => { alive(); stopAll(); };
  // Arriving from the cover, its score rule becomes the engine's and the map opens around it.
  if (fromCover && state.motion) { const to = all(); box.classList.add('flying'); cam = [MAP.scale.x, MAP.scale.y + MAP.scale.h / 2, size()[0] / 0.5]; apply(); flyTo(to, 1400, () => box.classList.remove('flying')); }
  if (dived) { const { from, spec } = dived; dived = null; cam = fit(spec.x, spec.y, spec.w, spec.h, 1); apply(); flyTo(from, 900); }
  if (r.sel) openFolio(r.sel);
}
