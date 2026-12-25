/* Routing, folio, search and keys. */
const main = $('#main'), folio = $('#folio');
let stopPlay = () => {}, leave = () => {}, fromCover = false;
const has = (id) => !!D.plates[id];
const PLATES = D.views.filter((v) => has(v.id)).map((v) => v.id);
const platesOf = (elementId) => PLATES.filter((id) => V.get(id).members.includes(elementId));

function parseHash() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [a, b, c] = path.split('/');
  return { page: a || 'cover', id: b, step: c ? Number(c) : 0, sel: new URLSearchParams(query).get('sel') };
}
const go = (hash) => { location.hash = hash; };

/* Shared objects glide from their old place to the new one. */
function snapshot() {
  return new Map($$('#main svg .node[data-el]').map((n) => [n.dataset.el, n.getBoundingClientRect()]));
}
function glide(svg, before) {
  if (!state.motion || !before.size) return;
  const scale = svg.getScreenCTM()?.a || 1;
  for (const n of $$('.node[data-el]', svg)) {
    const a = before.get(n.dataset.el);
    if (!a || !a.width) continue;
    const b = n.getBoundingClientRect();
    n.style.animation = 'none';
    n.animate([{ transform: `translate(${(a.left - b.left) / scale}px, ${(a.top - b.top) / scale}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.65,0,.35,1)' });
  }
}

function wireNodes(svg) {
  const near = (id) => {
    const set = new Set([id]);
    for (const e of $$('.edge', svg)) if (e.dataset.from === id || e.dataset.to === id) { e.classList.add('near'); set.add(e.dataset.from); set.add(e.dataset.to); }
    for (const n of $$('.node', svg)) if (set.has(n.dataset.node)) n.classList.add('near');
  };
  const clear = () => { svg.classList.remove('hovering'); $$('.node.near, .edge.near', svg).forEach((x) => x.classList.remove('near')); };
  svg.addEventListener('pointerover', (ev) => {
    const n = ev.target.closest('.node[data-el]');
    clear();
    if (n && $$('.edge', svg).some((e) => e.dataset.from === n.dataset.node || e.dataset.to === n.dataset.node)) { svg.classList.add('hovering'); near(n.dataset.node); }
  });
  svg.addEventListener('pointerleave', clear);
  const pick = (ev) => { const n = ev.target.closest('.node[data-el]'); if (n) select(n.dataset.el); };
  svg.addEventListener('click', pick);
  svg.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(ev); } });
}

function select(id) {
  const r = parseHash();
  if (r.page === 'plate') location.replace(`#/plate/${r.id}?sel=${id}`);
  else if (r.page === 'map') location.replace(`#/map?sel=${id}`);
  else openFolio(id);
}
function openFolio(id) {
  const e = E.get(id);
  $$('.node.sel').forEach((n) => n.classList.remove('sel'));
  if (!e) { folio.classList.remove('open'); return; }
  $$(`.node[data-el="${id}"]`).forEach((n) => n.classList.add('sel'));
  const routes = D.model.relationships.filter((r) => r.from === id || r.to === id);
  const here = platesOf(id);
  folio.innerHTML = `<button class="x" aria-label="Close">✕</button><div class="caps">${esc(e.kind)} · ${esc(e.status)}</div><h3>${esc(nameOf(e))}</h3><p>${esc(e.does)}</p><dl>
    ${e.tech && !state.plain ? `<dt class="caps">Technology</dt><dd>${esc(e.tech)}</dd>` : ''}
    ${e.onFailure ? `<dt class="caps">When it fails</dt><dd>${esc(e.onFailure)}</dd>` : ''}
    ${routes.length ? `<dt class="caps">Routes</dt><dd><ul>${routes.map((r) => { const other = E.get(r.from === id ? r.to : r.from); return `<li>${r.from === id ? '→' : '←'} <button class="link" data-sel="${other.id}">${esc(nameOf(other))}</button>: ${esc(r.carries)}${state.plain ? '' : ` <span class="caps">${esc(r.protocol)}</span>`}</li>`; }).join('')}</ul></dd>` : ''}
    ${!state.plain && e.evidence ? `<dt class="caps">Evidence</dt><dd><ul>${e.evidence.map((v) => `<li><code>${esc(v.file)} · ${esc(v.symbol)}</code>${D.meta.stale.includes(v.file) ? ' <span class="caps accent">changed since verified</span>' : ''}</li>`).join('')}</ul></dd>` : ''}
    ${e.risk ? `<dt class="caps">Risk</dt><dd>${esc(e.risk)}</dd>` : ''}
    ${here.length ? `<dt class="caps">Plates</dt><dd><ul>${here.map((p) => `<li><a class="link" href="#/plate/${p}?sel=${id}">${esc(V.get(p).title)}</a></li>`).join('')}</ul></dd>` : ''}
    ${window.folioExtra ? window.folioExtra(e) : ''}</dl>`;
  folio.classList.add('open');
  $('.x', folio).onclick = closeFolio;
  $$('[data-sel]', folio).forEach((b) => { b.onclick = () => select(b.dataset.sel); });
}
function closeFolio() {
  const r = parseHash();
  folio.classList.remove('open');
  if (r.sel) location.replace(r.page === 'plate' ? `#/plate/${r.id}` : '#/map');
}

function crumbs(parts) {
  $('#crumbs').innerHTML = [['Atlas', '#/index'], ...parts].map(([t, href]) => (href ? `<a href="${href}">${esc(t)}</a>` : esc(t))).join('  ›  ');
}

/* Cover: the name, one line, the motif drawing itself. The motif is a score rule with the five bands. */
function motif() {
  const x = 190;
  let s = `<svg class="motif" viewBox="-70 0 430 640" aria-hidden="true"><line x1="${x}" y1="20" x2="${x}" y2="620" style="--len:600"/>`;
  for (let i = 0; i <= 50; i++) { const y = 620 - i * 12, major = i % 10 === 0; s += `<line x1="${x}" y1="${y}" x2="${x + (major ? 34 : i % 5 ? 8 : 18)}" y2="${y}" style="--len:40;animation-delay:${i * 18}ms"/>`; if (major) s += `<text x="${x + 44}" y="${y + 4}">${(i / 50).toFixed(2)}</text>`; }
  [[0.95, 90, 'government'], [0.9, 90, 'journal'], [0.85, 90, 'fact check'], [0.8, 90, 'news'], [0.7, 90, 'Wikipedia'], [0.3, 90, 'web']].forEach(([w, len, kind], i) => { const y = 620 - w * 600; s += `<path d="M${x - len} ${y}H${x}" style="--len:${len};animation-delay:${600 + i * 200}ms"/><text x="${x - len - 10}" y="${y + 4}" text-anchor="end">${kind} ${w.toFixed(2)}</text>`; });
  s += `<path class="needle" d="M${x - 40} 74H${x + 34}" style="--len:74;animation-delay:1600ms"/></svg>`;
  return s;
}
function cover() {
  const first = D.stories[0];
  main.innerHTML = `<div id="cover"><div><div class="caps">An atlas of the Trust Layer Protocol</div><h1>Credify</h1><p>Highlight a sentence and ask Credify how far it holds, and who says so.</p>
    <nav><a href="#/story/${first.id}/0">Begin the tour</a><a href="#/map">Explore the map</a><a href="#/index">All plates</a></nav></div>${motif()}
    <div class="colophon">Verified against the code on ${esc(D.meta.verified)}${D.meta.commit ? ` at ${esc(D.meta.commit)}` : ''}. ${D.meta.stale.length ? `<b class="accent">${D.meta.stale.length} source files have changed since.</b>` : ''} Press ? for keys.</div></div>`;
}
function index() {
  crumbs([['All plates']]);
  const groups = [...new Set(PLATES.map((id) => V.get(id).group))];
  main.innerHTML = `<div id="index"><h2>All plates</h2><p class="caps">Each answers one question</p>
    ${groups.map((g) => `<section><div class="caps">${esc(g)}</div><ol>${PLATES.filter((id) => V.get(id).group === g).map((id) => `<li><a href="#/plate/${id}"><span class="n">${String(V.get(id).n).padStart(2, '0')}</span><span>${esc(V.get(id).title)}</span></a></li>`).join('')}</ol></section>`).join('')}
    <section><div class="caps">Stories</div><ol>${D.stories.map((s) => `<li><a href="#/story/${s.id}/0"><span class="n">▷</span><span>${esc(s.title)}</span></a></li>`).join('')}</ol></section>
    ${window.indexExtra ? window.indexExtra() : ''}</div>`;
}
function plate(r) {
  if (!has(r.id)) return go('/index');
  const same = main.dataset.plate === r.id;
  if (!same) {
    const before = snapshot();
    const svg = renderPlate(main, r.id);
    main.dataset.plate = r.id;
    wireNodes(svg); glide(svg, before);
    stopPlay = play(svg, $$('.edge', svg).filter((e) => !('still' in e.dataset)));
    window.plateTools?.(r.id, svg);
  }
  const v = V.get(r.id);
  crumbs([[v.group, '#/index'], [v.title]]);
  if (r.sel) openFolio(r.sel); else { folio.classList.remove('open'); $$('.node.sel').forEach((n) => n.classList.remove('sel')); }
}

function route() {
  const r = parseHash();
  fromCover = document.body.classList.contains('cover');
  $$('.node.sel').forEach((n) => n.classList.remove('sel'));
  const keep = r.page === 'plate' && main.dataset.plate === r.id;
  const keepStory = r.page === 'story' && main.dataset.story === r.id;
  const keepMap = r.page === 'map' && main.dataset.map;
  if (!keep && !keepStory && !keepMap) { stopPlay(); stopPlay = () => {}; leave(); leave = () => {}; }
  if (r.page !== 'plate') delete main.dataset.plate;
  if (r.page !== 'story') delete main.dataset.story;
  if (r.page !== 'map') delete main.dataset.map;
  document.body.classList.toggle('cover', r.page === 'cover');
  document.body.classList.toggle('story', r.page === 'story');
  if (r.page !== 'plate' && r.page !== 'map') folio.classList.remove('open');
  if (r.page === 'plate') plate(r);
  else if (r.page === 'map') showMap(r);
  else if (r.page === 'story') showStory(r);
  else if (r.page === 'index') index();
  else if (window.pages?.[r.page]) window.pages[r.page](r);
  else cover();
  document.title = `${r.page === 'plate' && has(r.id) ? V.get(r.id).title + ' · ' : ''}Credify Atlas`;
}

function rerender() { delete main.dataset.plate; delete main.dataset.story; delete main.dataset.map; stopPlay(); stopPlay = () => {}; leave(); leave = () => {}; route(); }
function setTheme(t) { document.documentElement.dataset.theme = t; store.set('theme', t); }
const actions = {
  theme() { setTheme(document.documentElement.dataset.theme === 'ivory' ? 'obsidian' : 'ivory'); },
  motion() { state.motion = !state.motion; store.set('motion', state.motion ? 'on' : 'off'); sync(); rerender(); },
  depth() { state.plain = !state.plain; store.set('depth', state.plain ? 'plain' : 'engineer'); sync(); rerender(); const s = parseHash().sel; if (s) openFolio(s); },
  search() { openSearch(); },
  help() { $('#help').showModal(); },
};
function sync() {
  document.body.classList.toggle('still', !state.motion);
  $('[data-act=motion]').setAttribute('aria-pressed', state.motion);
  $('[data-act=depth]').textContent = state.plain ? 'Plain' : 'Engineer';
}

function openSearch() {
  const d = $('#search'), input = $('input', d), list = $('#results');
  const all = [
    ...PLATES.map((id) => ({ label: V.get(id).title, kind: 'plate', href: `#/plate/${id}` })),
    ...D.stories.map((s) => ({ label: s.title, kind: 'story', href: `#/story/${s.id}/0` })),
    ...(window.modeLinks || []),
    ...D.model.elements.map((e) => ({ label: nameOf(e), kind: e.kind, href: platesOf(e.id).length ? `#/plate/${platesOf(e.id)[0]}?sel=${e.id}` : `#/map?sel=${e.id}`, extra: e.does })),
  ];
  let hits = [], at = 0;
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    hits = all.filter((x) => (x.label + ' ' + (x.extra || '')).toLowerCase().includes(q)).slice(0, 40);
    at = Math.min(at, Math.max(0, hits.length - 1));
    list.innerHTML = hits.map((x, i) => `<li role="option" aria-selected="${i === at}" data-i="${i}"><span>${esc(x.label)}</span><span class="caps">${esc(x.kind)}</span></li>`).join('');
  };
  const open = (i) => { if (hits[i]) { d.close(); location.hash = hits[i].href; } };
  input.value = ''; draw(); d.showModal(); input.focus();
  input.oninput = () => { at = 0; draw(); };
  input.onkeydown = (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); at = (at + (ev.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); draw(); $(`#results [data-i="${at}"]`)?.scrollIntoView({ block: 'nearest' }); }
    if (ev.key === 'Enter') { ev.preventDefault(); open(at); }
  };
  list.onclick = (ev) => { const li = ev.target.closest('li'); if (li) open(Number(li.dataset.i)); };
}

document.addEventListener('keydown', (ev) => {
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openSearch(); return; }
  if (ev.metaKey || ev.ctrlKey || ev.altKey || $('dialog[open]') || ['INPUT', 'SELECT', 'TEXTAREA'].includes(ev.target.tagName)) return;
  const r = parseHash(), k = ev.key.toLowerCase();
  if (r.page === 'story' && storyKey(ev)) return ev.preventDefault();
  if (k === 't') actions.theme();
  else if (k === 'm') actions.motion();
  else if (k === 'd') actions.depth();
  else if (k === '?') actions.help();
  else if (k === 'escape') { if (folio.classList.contains('open')) closeFolio(); else if (r.page !== 'cover') history.length > 1 ? history.back() : go('/'); }
  else if (r.page === 'plate' && (k === 'arrowright' || k === 'arrowleft')) {
    const i = PLATES.indexOf(r.id);
    go(`/plate/${PLATES[(i + (k === 'arrowright' ? 1 : -1) + PLATES.length) % PLATES.length]}`);
  }
});

function boot() {
  setTheme(store.get('theme') || 'obsidian');
  $$('[data-act]').forEach((b) => { b.onclick = () => actions[b.dataset.act](); });
  sync();
  addEventListener('hashchange', route);
  // Paper is always printed in the light theme.
  let screenTheme;
  addEventListener('beforeprint', () => { screenTheme = document.documentElement.dataset.theme; document.documentElement.dataset.theme = 'ivory'; });
  addEventListener('afterprint', () => { document.documentElement.dataset.theme = screenTheme; });
  document.fonts.ready.then(route);
}
