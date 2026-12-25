'use strict';
const D = window.ATLAS;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const E = new Map(D.model.elements.map((e) => [e.id, e]));
const R = new Map(D.model.relationships.map((r) => [r.id, r]));
const V = new Map(D.views.map((v, i) => [v.id, { ...v, n: i + 1 }]));
const store = { get(k) { try { return localStorage.getItem('atlas-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('atlas-' + k, v); } catch { /* private mode */ } } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { plain: store.get('depth') === 'plain', motion: !reduced && store.get('motion') !== 'off', lens: null };
const nameOf = (e) => (state.plain && e.plain) || e.name;
const EASE_CAM = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* One animation loop for every moving thing; idle when nothing subscribes or the tab is hidden. */
const ticks = new Set();
let raf = 0, last = 0;
function loop(now) {
  const dt = Math.min(64, now - (last || now)); last = now;
  for (const f of ticks) if (f(dt, now) === false) ticks.delete(f);
  raf = ticks.size && !document.hidden ? requestAnimationFrame(loop) : 0;
  if (!raf) last = 0;
}
function tick(f) { ticks.add(f); if (!raf) raf = requestAnimationFrame(loop); return () => ticks.delete(f); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && ticks.size && !raf) raf = requestAnimationFrame(loop); });
