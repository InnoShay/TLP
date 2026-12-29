'use strict';
/* Presentation modes: lenses, impact, trace, set pieces, gallery, handbook and exports. */

/* ---------- lenses ---------- */
const kindIs = (...k) => (e) => k.includes(e.kind);
const among = (...ids) => (e) => ids.includes(e.id);
const LENSES = [
  ['status', 'Status', 'Lit: built only in part, planned or proposed.', (e) => e.status !== 'built'],
  ['data', 'Data sensitivity', 'Lit: applications, stores, tables and outside services that hold or receive the words or the account. Parts inside an application are not marked.', among('app.extension', 'app.api', 'app.studio', 'store.sqlite', 'store.cache', 'store.cloudant', 'store.browser', 'studio.session', 'x.gemini', 'x.ddg', 'x.wikipedia', 'x.factcheck', 'x.nlu', 'x.stt', 'x.tts', 'x.appid', 'table.claims', 'table.verifications', 'table.users', 'table.api_keys', 'table.api_logs')],
  ['trust', 'Trust boundary', 'Lit: outside the product. Whatever reaches it has left the system.', (e) => e.kind === 'external' || e.id === 'store.cloudant'],
  ['tests', 'Test coverage', D.meta.testsNote, kindIs('container')],
  ['failure', 'Failure impact', 'Lit: has a known behaviour when it fails.', (e) => !!e.onFailure],
  ['cost', 'Metered services', 'Lit: a hosted service that can be billed. Plans and bills are not known.', among('x.gemini', 'x.appid', 'x.stt', 'x.tts', 'x.nlu', 'store.cloudant', 'host.render', 'host.vercel')],
  ['owner', 'Who runs it', 'Lit: outside services and hosting run by other companies.', (e) => e.kind === 'external' || e.id === 'store.cloudant' || e.id.startsWith('host.')],
].filter((l) => l[2]);

window.applyLens = (svg) => {
  const lens = LENSES.find((l) => l[0] === state.lens);
  svg.classList.toggle('lensed', !!lens);
  $$('.node', svg).forEach((n) => { const e = E.get(n.dataset.el); n.classList.toggle('lit', !!(lens && e && lens[3](e))); });
  const note = $('#lensnote');
  if (note) {
    const count = $$('.node.lit', svg).length;
    note.textContent = lens ? `${lens[2]} ${count ? '' : 'Nothing on this plate.'}` : '';
  }
};

/* ---------- exports ---------- */
const PAINT = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-transform', 'text-anchor', 'opacity'];
function standalone(svg) {
  const copy = svg.cloneNode(true);
  const from = [svg, ...svg.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((n, i) => { const css = getComputedStyle(n); to[i].setAttribute('style', PAINT.map((p) => `${p}:${css.getPropertyValue(p)}`).join(';')); });
  $$('[data-packets], .focus-rule', copy).forEach((n) => n.remove());
  copy.setAttribute('xmlns', NS);
  copy.setAttribute('width', W);
  copy.setAttribute('height', H);
  const fonts = [...document.styleSheets[0].cssRules].filter((r) => r.cssText.startsWith('@font-face')).map((r) => r.cssText).join('');
  const bg = el('rect', { x: 0, y: 0, width: W, height: H, fill: getComputedStyle(document.body).backgroundColor });
  copy.insertBefore(bg, copy.firstChild);
  el('style', {}, copy).textContent = fonts;
  return new XMLSerializer().serializeToString(copy);
}
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/* The exported image carries the plate's title, question and legend, so it reads on its own. */
function titled(svg) {
  const plate = svg.closest('.plate'), top = 100, height = H + 140;
  const css = getComputedStyle(document.body);
  const card = el('svg', { xmlns: NS, width: W, height, viewBox: `0 0 ${W} ${height}` });
  el('rect', { x: 0, y: 0, width: W, height, fill: css.backgroundColor }, card);
  const line = (x, y, s, size, family, fill) => { el('text', { x, y, style: `font-family:${family};font-size:${size}px;font-weight:500;fill:${fill}` }, card).textContent = s; };
  line(20, 48, $('header h2', plate).textContent, 36, "'Cormorant Garamond'", css.color);
  line(20, 80, $('header p', plate).textContent, 17, "'Hanken Grotesk'", css.color);
  const inner = new DOMParser().parseFromString(standalone(svg), 'image/svg+xml').documentElement;
  inner.setAttribute('y', top);
  card.appendChild(card.ownerDocument.importNode(inner, true));
  const keys = $$('.legend span', plate).map((s) => s.textContent.trim()).filter(Boolean);
  if (keys.length) line(20, height - 14, `Legend: ${keys.join(' · ')}`, 15, "'Hanken Grotesk'", css.color);
  return new XMLSerializer().serializeToString(card);
}
function exportPlate(svg, id, as) {
  const xml = titled(svg);
  if (as === 'svg') return download(new Blob([xml], { type: 'image/svg+xml' }), `credify-${id}.svg`);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => download(b, `credify-${id}.png`));
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}
window.exportSvg = standalone;

window.plateTools = (id, svg) => {
  const host = $('.plate header', main);
  if (!host || $('.tools', host)) return;
  const box = h(`<div class="tools"><label class="caps">Lens <select data-lens><option value="">None</option>${LENSES.map((l) => `<option value="${l[0]}">${l[1]}</option>`).join('')}</select></label>
    <button class="tool" data-x="svg">SVG</button><button class="tool" data-x="png">PNG</button><p id="lensnote" aria-live="polite"></p></div>`);
  host.appendChild(box);
  const pick = $('[data-lens]', box);
  pick.value = state.lens || '';
  pick.onchange = () => { state.lens = pick.value || null; window.applyLens(svg); };
  $$('[data-x]', box).forEach((b) => { b.onclick = () => exportPlate(svg, id, b.dataset.x); });
  window.applyLens(svg);
};

/* ---------- shared page furniture ---------- */
function stagePage(title, line, controls = '') {
  main.innerHTML = `<div class="mode"><header><h2>${esc(title)}</h2><p>${esc(line)}</p><div class="tools">${controls}</div></header><div class="mbody"></div></div>`;
  return $('.mbody', main);
}
const blank = (host, label) => el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': label }, host);
const stops = [];
function setLeave() { leave = () => { stops.splice(0).forEach((f) => f()); }; }
const after = (ms, f) => { const t = setTimeout(f, ms); stops.push(() => clearTimeout(t)); };
window.pages = {};
function page(name, label, group, draw) {
  window.pages[name] = (r) => {
    const had = document.activeElement?.getAttribute?.('href');
    stops.splice(0).forEach((f) => f()); setLeave(); crumbs([[group, '#/index'], [label]]); draw(r);
    if (had) $(`a[href="${had}"]`, main)?.focus();
  };
  return [name, label, group];
}

/* ---------- impact: take a dependency away ---------- */
const UNPLUG = ['x.gemini', 'x.ddg', 'x.wikipedia', 'x.factcheck', 'x.appid', 'x.stt', 'x.tts', 'x.nlu', 'store.sqlite', 'store.cloudant', 'app.api'];
const VERDICT = { 'app.api': 'Extension and Studio requests fail; nothing is queued or retried.', 'x.gemini': 'A score still comes back, but stances come from word matching, not a model.', 'store.sqlite': 'Verdicts can still return, but nothing is saved, and sign-in and API keys fail.', 'store.cloudant': 'Verdicts are unchanged; only the extra copy is lost.', 'x.appid': 'New sign-ins fail; verification still answers.', 'x.stt': 'The microphone stops working; typing still does.', 'x.tts': 'Reading aloud stops; the verdict still shows.', 'x.nlu': 'The language reading is empty; the verdict still shows.' };
function impact(r) {
  const off = UNPLUG.includes(r.id) ? r.id : 'x.gemini';
  const view = platesOf(off).includes('context') ? 'context' : 'containers';
  const e = E.get(off);
  const host = stagePage('Pull the plug', 'Take one part offline and see what still works.', UNPLUG.map((id) => `<a class="chip" href="#/impact/${id}" ${id === off ? 'aria-current="true"' : ''}>${esc(E.get(id).name)}</a>`).join(''));
  host.innerHTML = '<div class="split"><div class="left"></div><aside class="side"></aside></div>';
  const svg = renderPlate($('.left', host), view);
  wireNodes(svg);
  const cut = $$('.edge', svg).filter((x) => x.dataset.from === off || x.dataset.to === off);
  $(`.node[data-el="${off}"]`, svg)?.classList.add('down');
  cut.forEach((x) => x.classList.add('cut'));
  const node = $(`.node[data-el="${off}"] .shape`, svg);
  if (node) { const b = node.getBBox(); el('path', { d: `M${b.x + 8} ${b.y + 8}L${b.x + b.width - 8} ${b.y + b.height - 8}M${b.x + b.width - 8} ${b.y + 8}L${b.x + 8} ${b.y + b.height - 8}`, class: 'cross-out' }, svg); }
  const rest = $$('.edge', svg).filter((x) => !cut.includes(x));
  stops.push(play(svg, off === 'app.api' ? [] : rest));
  const dependents = D.model.relationships.filter((x) => x.to === off).map((x) => E.get(x.from).name);
  $('.side', host).innerHTML = `<div class="caps">Offline</div><h3>${esc(e.name)}</h3><p>${esc(e.onFailure || 'No behaviour recorded.')}</p>
    <div class="caps">Feels it first</div><p>${esc([...new Set(dependents)].join(', ') || 'Its callers')}</p><div class="caps">Outcome</div><p>${esc(VERDICT[off] || 'It carries on with less to go on.')}</p>`;
}

/* ---------- trace: one action, hop by hop ---------- */
const TRACES = [
  ['verify', 'Verify a sentence', [['person.reader', 'A sentence is selected and Verify is chosen'], ['app.extension', 'The extension captures it'], ['app.api', 'It reaches the API'], ['svc.cache', 'The cache is asked'], ['svc.extractor', 'Claims are split out'], ['svc.aggregator', 'Sources are searched'], ['svc.analyzer', 'Each excerpt is judged'], ['svc.consensus', 'Stances are weighed'], ['store.sqlite', 'The verdict is saved'], ['ext.result', 'The score appears']]],
  ['signin', 'Sign in to Studio', [['studio.auth', 'The developer chooses IBM sign-in', 'signin'], ['api.router.auth', 'The API redirects', 'signin', 'ep.get.auth.appid.login'], ['x.appid', 'App ID proves who they are', 'signin'], ['table.users', 'The person is saved', 'signin'], ['studio.session', 'Studio keeps the token']]],
  ['key', 'Create an API key', [['studio.apikeys', 'The developer asks for a key'], ['table.api_keys', 'The route makes one', 'apikey', 'ep.post.auth.keys'], ['table.api_keys', 'It is stored', 'er']]],
];
function plateWith(id) {
  const order = ['heartbeat', 'backend', 'containers', 'journey', 'signin', 'apikey', 'screens', 'er', ...PLATES];
  const drawn = (v) => { const p = D.plates[v]; return (p.nodes || []).some((n) => (n.el || n.id) === id) || (p.parts || []).some((x) => x[0] === id) || (p.rows || []).some((x) => x.el === id) || (v === 'heartbeat' && id.startsWith('ext.')); };
  return order.find((v) => D.plates[v] && drawn(v));
}
function trace(r) {
  const t = TRACES.find((x) => x[0] === r.id) || TRACES[0];
  const hops = t[2].filter(([id]) => E.has(id));
  const at = Math.max(0, Math.min(hops.length - 1, r.step || 0));
  const [id, what, on, from] = hops[at], e = E.get(from || id), view = on || plateWith(id);
  const host = stagePage(`Trace: ${t[1]}`, `Hop ${at + 1} of ${hops.length}: ${what}.`, TRACES.map((x) => `<a class="chip" href="#/trace/${x[0]}" ${x === t ? 'aria-current="true"' : ''}>${x[1]}</a>`).join(''));
  host.innerHTML = `<div class="split"><div class="left"></div><aside class="side"><ol>${hops.map(([hid, w], i) => `<li><a href="#/trace/${t[0]}/${i}" ${i === at ? 'aria-current="step"' : ''}>${i + 1}. ${esc(w)}</a></li>`).join('')}</ol>
    ${!state.plain && e.evidence ? `<div class="caps">In the files</div>${e.evidence.map((v) => `<code>${esc(v.file)} · ${esc(v.symbol)}</code>`).join('')}` : ''}</aside></div>`;
  if (view) {
    const svg = renderPlate($('.left', host), view);
    wireNodes(svg);
    svg.classList.add('dim');
    $$(`.node[data-el="${id}"]`, svg).forEach((n) => n.classList.add('on'));
    const edges = $$('.edge', svg).filter((x) => x.dataset.to === id);
    edges.forEach((x) => x.classList.add('on'));
    stops.push(play(svg, edges.slice(0, 1)));
  }
  const key = (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || $('dialog[open]') || ['INPUT', 'SELECT'].includes(ev.target.tagName) || (ev.key === ' ' && ev.target.closest('a,button'))) return;
    const d = ev.key === 'ArrowRight' || ev.key === ' ' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (d) ev.preventDefault(); if (d) location.replace(`#/trace/${t[0]}/${Math.max(0, Math.min(hops.length - 1, at + d))}`); };
  addEventListener('keydown', key); stops.push(() => removeEventListener('keydown', key));
}

/* ---------- the weighing: the real formula, with example sources ---------- */
const SOURCES = [['Government page', 0.95, 0.9, 1], ['Encyclopaedia entry', 0.7, 0.8, 1], ['News agency report', 0.8, 0.7, 0.5], ['Fact-check rating', 0.85, 0.9, 1], ['Personal blog', 0.3, 0.6, 0]];
function consensus(list) {
  if (!list.length) return null;
  let sum = 0, total = 0;
  for (const [, w, rel, s] of list) { sum += w * rel * s; total += w * rel; }
  let score = total > 0 ? sum / total : 0.5;
  const pro = list.filter((x) => x[3] === 1);
  if (pro.length) score = Math.min(score, 0.85 + 0.12 * (pro.reduce((a, x) => a + x[1], 0) / pro.length));
  return score * 0.98;
}
const labelFor = (v) => (v >= 0.8 ? 'Verified' : v >= 0.6 ? 'Likely True' : v >= 0.4 ? 'Uncertain' : v >= 0.2 ? 'Likely False' : 'False');
const STANCE = { 1: 'supports', 0.5: 'neutral', 0: 'contradicts' };
const chosen = SOURCES.map((s) => [...s]);
function weigh() {
  const rows = chosen;
  let landed = state.motion ? 0 : rows.length;
  const host = stagePage('The weighing', 'Example sources, scored by the product’s own formula. Choose a stance to change it.', '<button class="tool" data-again>Replay</button>');
  host.innerHTML = '<div class="weigh"><ul></ul><div class="rulebox"></div></div>';
  const svg = el('svg', { viewBox: '0 0 500 660', role: 'img', 'aria-label': 'Score rule' }, $('.rulebox', host));
  const y = (v) => 620 - v * 580;
  el('line', { x1: 150, y1: y(0), x2: 150, y2: y(1), class: 'rule' }, svg);
  for (let i = 0; i <= 20; i++) { el('line', { x1: 150, y1: y(i / 20), x2: i % 4 ? 160 : 176, y2: y(i / 20), class: 'rule' }, svg); if (!(i % 4)) text(svg, 184, y(i / 20) + 6, (i / 20).toFixed(2), 'label'); }
  const needle = el('g', { class: 'needle' }, svg);
  el('line', { x1: 40, y1: 0, x2: 182, y2: 0, style: 'stroke:var(--accent);stroke-width:3' }, needle);
  const big = text(svg, 260, 300, '', 'serif'), word = text(svg, 260, 336, '', 'label');
  const show = () => {
    const v = consensus(rows.slice(0, landed));
    needle.style.transform = `translateY(${y(v ?? 0)}px)`;
    needle.style.opacity = v == null ? 0 : 1;
    big.textContent = v == null ? '' : `${Math.round(v * 100)} / 100`;
    word.textContent = v == null ? 'No source yet' : labelFor(v);
    $('ul', host).innerHTML = rows.map((s, i) => `<li class="${i < landed ? 'in' : ''}"><b>${esc(s[0])}</b><span>weight ${s[1].toFixed(2)} · relevance ${s[2].toFixed(1)}</span><button class="chip" data-i="${i}">${STANCE[s[3]]}</button></li>`).join('');
    $$('[data-i]', host).forEach((b) => { b.onclick = () => { const s = rows[b.dataset.i]; s[3] = s[3] === 1 ? 0.5 : s[3] === 0.5 ? 0 : 1; show(); $(`[data-i="${b.dataset.i}"]`, host).focus(); }; });
  };
  const run = () => { show(); if (landed < rows.length) after(1100, () => { landed++; run(); }); };
  run();
  $('[data-again]', main).onclick = () => { stops.splice(0).forEach((f) => f()); landed = state.motion ? 0 : rows.length; run(); };
}

/* ---------- where one sentence goes ---------- */
const SENT = 'The Great Wall of China is visible from the Moon with the naked eye, many guides say.';
function leaves() {
  const first8 = SENT.split(' ').slice(0, 8).join(' ');
  const rows = [['Google Gemini', SENT, 'The whole selection, to split it into claims; then the first claim with each excerpt.'], ['DuckDuckGo', first8, 'The first eight words of the first claim.'], ['Wikipedia', SENT, 'The first claim (its first eight words if long), plus one keyword for an article summary.'], ['Google Fact Check', SENT, 'The first claim.'], ['The database', SENT, 'The whole selection, the verdict and every source.'], ['Watson Cloudant, if set up', SENT, 'The whole selection, the verdict and source links.'], ['Your browser', SENT, 'The selection, page address and title.']];
  const host = stagePage('Where one sentence goes', 'An example sentence. Here the first claim is taken to be the whole of it.');
  host.innerHTML = `<div class="leaves"><blockquote>${esc(SENT)}</blockquote>${rows.map(([to, what, why], i) => `<div class="enter" style="animation-delay:${i * 350}ms"><div class="caps">${esc(to)}</div><p class="sent">${esc(what)}</p><p>${esc(why)}</p></div>`).join('')}</div>`;
}

/* ---------- ride the request: the camera follows one packet ---------- */
function ride() {
  const host = stagePage('Ride the request', 'One verification, followed from the sentence to the verdict.', '<button class="tool" data-again>Replay</button>');
  const svg = renderPlate(host, 'swimlane');
  const nodes = $$('.node[data-node^="step"]', svg), edges = $$('.edge', svg);
  // The camera keeps the lane names in frame, pulling back as the packet travels right.
  const view = (i) => { const b = nodes[i].querySelector('.focus-rule').getBBox(); const w = Math.min(W, Math.max(720, b.x + b.width + 40)), tall = w * H / W; return [0, Math.max(0, Math.min(H - tall, b.y + b.height / 2 - tall / 2)), w, tall]; };
  let stop = () => {};
  const step = (i) => {
    svg.classList.add('dim');
    nodes.forEach((n, k) => n.classList.toggle('on', k <= i));
    edges.forEach((x, k) => x.classList.toggle('on', k < i));
    $('.mode > header p', main).textContent = i < nodes.length ? nodes[i].getAttribute('aria-label') : 'One verification, followed from the sentence to the verdict.';
    stop(); stop = i ? play(svg, [edges[i - 1]]) : () => {};
    const from = svg.getAttribute('viewBox').split(' ').map(Number), to = i < nodes.length ? view(i) : [0, 0, W, H];
    if (!state.motion) svg.setAttribute('viewBox', to.join(' '));
    else { let t = 0; const off = tick((dt) => { t += dt; const p = EASE_CAM(Math.min(1, t / 1100)); svg.setAttribute('viewBox', from.map((v, k) => v + (to[k] - v) * p).join(' ')); if (t >= 1100) off(); }); stops.push(off); }
    if (i + 1 < nodes.length) after(2200, () => step(i + 1));
    else after(2600, () => { stop(); svg.classList.remove('dim'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); });
  };
  stops.push(() => stop());
  if (state.motion) step(0);
  $('[data-again]', main).onclick = () => { stops.splice(0).forEach((f) => f()); stops.push(() => stop()); step(0); };
}

/* ---------- assembly and time-lapse ---------- */
function assembly() {
  const host = stagePage('The assembly', 'The product builds itself, one part at a time.', '<button class="tool" data-again>Replay</button>');
  const run = () => {
    stops.splice(0).forEach((f) => f());
    const svg = renderPlate(host, 'containers');
    wireNodes(svg);
    if (!state.motion) return;
    const nodes = $$('.node', svg), edges = $$('.edge', svg);
    [...nodes, ...edges].forEach((n) => { n.classList.remove('enter'); n.classList.add('unbuilt'); });
    [...nodes, ...edges].forEach((n, i) => after(400 + i * 420, () => { n.classList.remove('unbuilt'); n.classList.add('enter'); n.style.animationDelay = '0ms'; }));
  };
  run();
  $('[data-again]', main).onclick = run;
}
const BURSTS = [['14 March 2026', ['person.reader', 'app.extension', 'app.api', 'x.gemini', 'x.ddg', 'x.wikipedia', 'x.factcheck', 'store.sqlite', 'store.cache']], ['2 April', ['app.studio', 'person.developer']], ['1 May', ['app.site']], ['7 to 8 May', ['x.appid', 'x.stt', 'x.tts', 'x.nlu', 'store.cloudant']]];
function timelapse(r) {
  const first = Math.max(0, Math.min(BURSTS.length - 1, r.id ? Number(r.id) : 0));
  const host = stagePage('Time-lapse', '', BURSTS.map((b, i) => `<a class="chip" href="#/timelapse/${i}">${b[0]}</a>`).join(''));
  let stop = () => {};
  const draw = (at) => {
    const have = new Set(BURSTS.slice(0, at + 1).flatMap((b) => b[1]));
    $('.mode > header p', main).textContent = `By ${BURSTS[at][0]}. Dates from the git history; which part arrived when is read from it at the level of whole parts. Route labels show today’s system.`;
    $$('.mode .chip', main).forEach((c, i) => (i === at ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')));
    const svg = renderPlate(host, 'containers');
    wireNodes(svg);
    const known = new Set(BURSTS.flatMap((b) => b[1]));
    const gone = new Set();
    $$('.node', svg).forEach((n) => { if (known.has(n.dataset.el) && !have.has(n.dataset.el)) { n.classList.add('unbuilt'); gone.add(n.dataset.node); } });
    $$('.edge', svg).forEach((x) => { if (gone.has(x.dataset.from) || gone.has(x.dataset.to)) x.classList.add('unbuilt'); });
  };
  draw(first);
  if (state.motion && !r.id) BURSTS.slice(1).forEach((_, i) => after(2600 * (i + 1), () => draw(i + 1)));
}

/* ---------- exploded view: floors in isometric ---------- */
const FLOORS = [['People', ['person.reader', 'person.developer']], ['Applications', ['app.extension', 'app.studio', 'app.site']], ['Service', ['app.api']], ['Outside services', ['x.gemini', 'x.ddg', 'x.wikipedia', 'x.factcheck', 'x.appid', 'x.stt', 'x.tts', 'x.nlu']], ['Data', ['store.browser', 'store.cache', 'store.sqlite', 'store.cloudant']]];
function exploded() {
  const host = stagePage('Exploded view', 'The same parts, lifted into floors. Move the pointer to tilt; fold to lay them flat.', '<button class="tool" data-fold>Fold flat</button>');
  const svg = blank(host, 'Exploded architecture');
  let open = true;
  const pos = new Map(), groups = [];
  const slabs = el('g', {}, svg), lines = el('g', {}, svg);
  FLOORS.forEach(([name, ids], f) => {
    const under = el('g', { class: 'floor' }, slabs), g = el('g', { class: 'floor' }, svg);
    el('path', { d: 'M250 0H1420L1300 112H130Z', class: 'slab' }, under);
    name.split(' ').forEach((word, k, all) => text(g, 10, 62 + (k - (all.length - 1) / 2) * 20, word, 'caps'));
    const w = Math.min(230, 1060 / ids.length - 12);
    ids.forEach((id, i) => {
      const x = 200 + i * (w + 12), e = E.get(id);
      const n = el('g', { class: `node st-${e.status}`, 'data-el': id, 'data-node': id, tabindex: 0, role: 'button', 'aria-label': `${e.name}. ${e.does}` }, g);
      el('rect', { x, y: 24, width: w, height: 64, rx: 3, class: 'shape main' }, n);
      const ls = wrap(e.name, w - 10, 'label', 3);
      ls.forEach((l, k) => text(n, x + w / 2, 62 + (k - (ls.length - 1) / 2) * 20, l, 'label', { anchor: 'middle' }));
      el('rect', { x: x - 4, y: 20, width: w + 8, height: 72, rx: 4, class: 'focus-rule' }, n);
      pos.set(id, { f, x: x + w / 2 });
    });
    groups.push([under, g]);
  });
  const place = () => {
    const top = (f) => (open ? 10 + f * 148 : 110 + f * 108);
    groups.forEach((pair, f) => pair.forEach((g) => { g.style.transform = `translateY(${top(f)}px)`; }));
    lines.replaceChildren();
    for (const r of D.model.relationships) {
      const at = (id) => (pos.has(id) ? id : id.startsWith('ext.') ? 'app.extension' : E.get(id)?.parent); // a part's link belongs to its application
      const from = at(r.from), to = at(r.to), a = pos.get(from), b = pos.get(to);
      if (!a || !b || a.f === b.f || $(`[data-from="${from}"][data-to="${to}"]`, lines)) continue;
      const down = b.f > a.f;
      const aside = to === 'store.browser' ? -90 : 0; // kept clear of the box it passes behind
      el('path', { d: `M${a.x + aside} ${top(a.f) + (down ? 88 : 24)}L${b.x + aside} ${top(b.f) + (down ? 24 : 88)}`, class: 'riser', 'data-from': from, 'data-to': to }, lines);
    }
  };
  place();
  svg.addEventListener('pointerover', (ev) => { const n = ev.target.closest('.node'); $$('.riser', lines).forEach((l) => l.classList.toggle('near', !!n && (l.dataset.from === n.dataset.el || l.dataset.to === n.dataset.el))); });
  svg.addEventListener('pointermove', (ev) => { if (!state.motion) return; const b = svg.getBoundingClientRect(); svg.style.transform = `perspective(1400px) rotateY(${((ev.clientX - b.left) / b.width - 0.5) * 4}deg) rotateX(${(0.5 - (ev.clientY - b.top) / b.height) * 3}deg)`; });
  wireNodes(svg);
  $('[data-fold]', main).onclick = (ev) => { open = !open; ev.target.textContent = open ? 'Fold flat' : 'Lift apart'; place(); };
}

/* ---------- gallery: real flows, one after another, until touched ---------- */
const REEL = ['heartbeat', 'dataflow', 'popup', 'playground', 'signin', 'containers'];
function gallery() {
  let i = 0, paused = false, stop = () => {};
  main.innerHTML = '<div class="mode gallery"><div class="mbody"></div><p class="caps">Gallery · Space pauses · any other key or a click leaves</p></div>';
  const show = () => {
    stop();
    const svg = renderPlate($('.mbody', main), REEL[i % REEL.length]);
    stop = play(svg, $$('.edge', svg).filter((x) => !('still' in x.dataset)));
  };
  const beat = () => after(11000, () => { if (!paused) { i++; show(); } beat(); });
  const out = (ev) => {
    if (ev.type === 'keydown' && ev.key === ' ') { ev.preventDefault(); paused = !paused; return; }
    ev.stopImmediatePropagation(); ev.preventDefault(); location.replace('#/index');
  };
  show(); beat();
  after(300, () => { addEventListener('keydown', out, true); addEventListener('pointerdown', out, true); });
  stops.push(() => { stop(); removeEventListener('keydown', out, true); removeEventListener('pointerdown', out, true); });
}

/* ---------- handbook and filmstrip, for paper or PDF ---------- */
function handbook() {
  const host = stagePage('Handbook', 'Every plate with its question. Print it, or save it as a PDF.', '<button class="tool" data-print>Print</button>');
  host.classList.add('sheets');
  for (const id of PLATES) {
    const v = V.get(id), box = host.appendChild(h(`<section><h3>${String(v.n).padStart(2, '0')}. ${esc(v.title)}</h3><p>${esc(v.question)}</p><div></div></section>`));
    renderPlate($('div', box), id);
  }
  $$('.enter', host).forEach((n) => n.classList.remove('enter'));
  $('[data-print]', main).onclick = () => print();
}
function filmstrip(r) {
  const s = D.stories.find((x) => x.id === r.id) || D.stories[0];
  const host = stagePage(`Filmstrip: ${s.title}`, 'One frame for every step.', `${D.stories.map((x) => `<a class="chip" href="#/filmstrip/${x.id}" ${x === s ? 'aria-current="true"' : ''}>${esc(x.title)}</a>`).join('')}<button class="tool" data-print>Print</button>`);
  host.classList.add('strip');
  frames(s).forEach((f, i) => {
    const fig = host.appendChild(h(`<figure><div></div><figcaption><span class="caps">${i + 1}</span> ${esc(frameText(f))}</figcaption></figure>`));
    if (f.card) { $('div', fig).appendChild(h(`<div class="mini-card">${esc(f.card === 'q' ? f.c.title : 'Answer')}</div>`)); return; }
    const svg = renderPlate($('div', fig), f.step.view);
    const lit = new Set([...f.step.focus, ...(f.step.mark || [])]);
    svg.classList.add('dim');
    $$('.node', svg).forEach((n) => { n.classList.remove('enter'); n.classList.toggle('on', lit.has(n.dataset.el) || lit.has(n.dataset.node)); });
    $$('.edge', svg).forEach((x) => { x.classList.remove('enter'); x.classList.toggle('on', lit.has(x.dataset.from) && lit.has(x.dataset.to)); });
  });
  $('[data-print]', main).onclick = () => print();
}

/* ---------- text outline: every plate and story as words ---------- */
function outline() {
  const host = stagePage('Text outline', 'Every plate and story as plain words, for screen readers and search.');
  const partsOf = (id) => V.get(id).members.map((x) => E.get(x)).filter(Boolean);
  host.innerHTML = `<div class="outline">${PLATES.map((id) => `<details><summary>${String(V.get(id).n).padStart(2, '0')}. ${esc(V.get(id).title)}</summary><ul>${partsOf(id).map((e) => `<li><b>${esc(nameOf(e))}</b> (${esc(e.status)}): ${esc(e.does)}</li>`).join('')}</ul></details>`).join('')}
    ${D.stories.map((s) => `<details><summary>Story: ${esc(s.title)}</summary><ol>${frames(s).map((f) => `<li>${esc(frameText(f))}</li>`).join('')}</ol></details>`).join('')}</div>`;
}

const MODES = [
  page('outline', 'Text outline', 'Modes', outline),
  page('weigh', 'The weighing', 'Set pieces', weigh),
  page('ride', 'Ride the request', 'Set pieces', ride),
  page('impact', 'Pull the plug', 'Set pieces', impact),
  page('exploded', 'Exploded view', 'Set pieces', exploded),
  page('assembly', 'The assembly', 'Set pieces', assembly),
  page('timelapse', 'Time-lapse', 'Set pieces', timelapse),
  page('leaves', 'Where one sentence goes', 'Set pieces', leaves),
  page('trace', 'Trace an action', 'Modes', trace),
  page('gallery', 'Gallery', 'Modes', gallery),
  page('handbook', 'Handbook for print', 'Modes', handbook),
  page('filmstrip', 'Filmstrips', 'Modes', filmstrip),
];
window.indexExtra = () => ['Set pieces', 'Modes'].map((g) => `<section><div class="caps">${g}</div><ol>${MODES.filter((m) => m[2] === g).map((m) => `<li><a href="#/${m[0]}"><span class="n">▷</span><span>${esc(m[1])}</span></a></li>`).join('')}</ol></section>`).join('');
window.modeLinks = MODES.map(([name, label, group]) => ({ label, kind: group === 'Modes' ? 'mode' : 'set piece', href: `#/${name}` }));
