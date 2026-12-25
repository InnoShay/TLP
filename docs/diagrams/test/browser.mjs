// Opens the built file with no network and measures what is really on screen.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(join(dir, process.env.ATLAS_FILE || 'index.html')).href;
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const SIZES = [[1280, 720], [1440, 900], [1920, 1080]];
const fails = [];
const browser = await chromium.launch({ executablePath: process.env.ATLAS_CHROMIUM || undefined });

async function open(size, theme) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, reducedMotion: 'reduce' });
  page.on('console', (m) => { if (m.type() === 'error') fails.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => fails.push(`page error: ${e.message}`));
  page.on('request', (r) => { if (!/^(file|data):/.test(r.url())) fails.push(`network request: ${r.url()}`); });
  await page.addInitScript((t) => localStorage.setItem('atlas-theme', t), theme);
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const visit = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(80); };

function measure(minText) {
  const out = [];
  const svg = document.querySelector('#map > svg') || document.querySelector('.stage svg');
  if (!svg) return out;
  const hidden = (n) => n.closest('.off') || !n.getClientRects().length || getComputedStyle(n).display === 'none';
  const rect = (n) => n.getBoundingClientRect();
  const hit = (a, b, m = 1) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  const view = rect(svg);
  const boxes = [...svg.querySelectorAll('.node')].filter((n) => !hidden(n)).map((n) => ({ id: n.dataset.node, n, r: n.querySelector('.shape.main') && rect(n.querySelector('.shape.main')) })).filter((b) => b.r);
  const contains = (a, b) => a.left <= b.left && a.top <= b.top && a.right >= b.right && a.bottom >= b.bottom;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (hit(boxes[i].r, boxes[j].r) && !contains(boxes[i].r, boxes[j].r) && !contains(boxes[j].r, boxes[i].r)) out.push(`boxes overlap: ${boxes[i].id} / ${boxes[j].id}`);
  const labels = [...svg.querySelectorAll('.edge text, text.t-district')].filter((t) => !hidden(t));
  for (let i = 0; i < labels.length; i++) {
    const a = rect(labels[i]);
    for (const b of boxes) if (hit(a, b.r, 2)) out.push(`label "${labels[i].textContent}" covers ${b.id}`);
    for (let j = i + 1; j < labels.length; j++) if (hit(a, rect(labels[j]), 2)) out.push(`labels overlap: "${labels[i].textContent}" / "${labels[j].textContent}"`);
  }
  for (const b of boxes) for (const t of b.n.querySelectorAll('text')) {
    if (hidden(t) || b.n.classList.contains('k-person') || b.n.querySelector('circle.shape.main')) continue;
    const r = rect(t);
    if (r.left < b.r.left - 1 || r.right > b.r.right + 1 || r.bottom > b.r.bottom + 1) out.push(`text "${t.textContent}" spills out of ${b.id}`);
  }
  for (const path of svg.querySelectorAll('.edge path.line')) {
    if (hidden(path)) continue;
    const len = path.getTotalLength(), m = path.getScreenCTM(), e = path.parentNode.dataset;
    for (let s = 0; s <= len; s += 6) {
      const p = path.getPointAtLength(s).matrixTransform(m);
      const inside = boxes.find((b) => p.x > b.r.left + 3 && p.x < b.r.right - 3 && p.y > b.r.top + 3 && p.y < b.r.bottom - 3);
      if (inside) { out.push(`line ${e.from}->${e.to} runs through ${inside.id}`); break; }
    }
  }
  for (const t of svg.querySelectorAll('text')) {
    if (hidden(t) || !t.textContent.trim()) continue;
    const r = rect(t);
    if (r.right < view.left || r.left > view.right || r.bottom < view.top || r.top > view.bottom) continue;
    const size = parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a;
    if (size < minText) out.push(`text "${t.textContent}" is ${size.toFixed(1)}px`);
    if (!svg.closest('#map') && (r.left < view.left - 1 || r.right > view.right + 1 || r.top < view.top - 1 || r.bottom > view.bottom + 1)) out.push(`text "${t.textContent}" leaves the plate`);
  }
  return [...new Set(out)];
}
const signature = () => [...document.querySelectorAll('#stage .node, #stage .edge, #stage text, #caption p, #where')].map((n) => `${n.tagName} ${n.getAttribute('class')} ${n.tagName === 'g' ? '' : n.textContent}`).join('\n');

for (const size of SIZES) for (const theme of ['obsidian', 'ivory']) {
  const page = await open(size, theme);
  const tag = `${size[0]}x${size[1]} ${theme}`;
  const shoot = async (name) => { if (shots) await page.screenshot({ path: join(shots, `${name}-${size[0]}-${theme}.png`) }); };
  const assess = async (name, min) => { for (const f of await page.evaluate(measure, min)) fails.push(`${tag} ${name}: ${f}`); await shoot(name); };
  await shoot('cover');
  const data = await page.evaluate(() => ({ plates: Object.keys(window.ATLAS.plates), stories: window.ATLAS.stories.map((s) => ({ id: s.id, n: s.chapters.reduce((a, c) => a + c.steps.length + 2, 0) })) }));
  for (const p of data.plates) { await visit(page, `/plate/${p}`); await assess(`plate-${p}`, 11); }
  for (const m of ['weigh', 'ride', 'impact/x.gemini', 'impact/app.api', 'exploded', 'assembly', 'timelapse/3', 'leaves', 'trace/verify/4', 'trace/signin/2', 'trace/key/1', 'handbook', 'filmstrip/pitch', 'outline']) {
    await visit(page, `/${m}`);
    const bad = await page.evaluate(() => {
      const out = [], mode = document.querySelector('.mode');
      if (!mode) return ['mode did not open'];
      const stage = mode.querySelector('.mbody svg, .leaves, .outline');
      if (!stage || stage.getBoundingClientRect().height < 100) out.push('nothing drawn');
      if (mode.scrollWidth > mode.clientWidth + 2) out.push('scrolls sideways');
      const side = mode.querySelector('.side'), left = mode.querySelector('.split .left svg');
      if (side && left && left.getBoundingClientRect().right > side.getBoundingClientRect().left + 1) out.push('plate runs under the side panel');
      return out;
    });
    for (const f of bad) fails.push(`${tag} ${m}: ${f}`);
    await shoot(`mode-${m.replaceAll('/', '-')}`);
  }
  await visit(page, '/map'); await assess('map-far', 11);
  for (const depth of ['mid', 'near']) {
    for (let i = 0; i < 9 && (await page.getAttribute('#map', 'data-depth')) !== depth; i++) await page.click('[data-z=in]');
    await assess(`map-${depth}`, 11);
  }
  for (const s of data.stories) {
    const forward = [];
    for (let i = 0; i < s.n; i++) {
      await visit(page, `/story/${s.id}/${i}`);
      await assess(`story-${s.id}-${i}`, size[0] >= 1440 ? 16 : 11);
      forward.push(await page.evaluate(signature));
      const clash = await page.evaluate(() => {
        const card = document.querySelector('.card'), where = [...document.querySelectorAll('#where span')];
        if (where.some((s) => s.scrollWidth > s.clientWidth + 1 && /\d+ \/ \d+/.test(s.textContent))) return 'step counter cut off';
        const art = card?.querySelector('.motif')?.getBBox && card.querySelector('.motif').getBoundingClientRect();
        if (!art) return '';
        const marks = [...card.querySelectorAll('.motif path, .motif line, .motif text')].map((m) => m.getBoundingClientRect());
        const range = document.createRange();
        for (const t of card.querySelectorAll('h2, p')) { range.selectNodeContents(t); for (const r of range.getClientRects()) if (marks.some((m) => r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top)) return `card text crosses the score rule: ${t.textContent}`; }
        return '';
      });
      if (clash) fails.push(`${tag} story ${s.id}/${i}: ${clash}`);
      const missing = await page.evaluate(([id, i]) => {
        const s = window.ATLAS.stories.find((x) => x.id === id);
        const step = s.chapters.flatMap((c) => [null, ...c.steps, null])[i];
        const has = (k) => document.querySelector(`#stage [data-el="${k}"], #stage [data-node="${k}"]`);
        return step ? [...step.focus, ...(step.mark || [])].filter((k) => !has(k)) : [];
      }, [s.id, i]);
      if (missing.length) fails.push(`${tag} story ${s.id}/${i}: not drawn: ${missing.join(', ')}`);
      if (await page.evaluate(() => { const svg = document.querySelector('#stage .stage svg'); return svg && !svg.querySelector('.node.on, .edge.on'); })) fails.push(`${tag} story ${s.id}/${i}: nothing is lit`);
      const caption = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.card p') || document.querySelector('#caption p')).fontSize));
      if (caption < 24) fails.push(`${tag} story ${s.id}/${i}: caption ${caption}px`);
    }
    for (let i = s.n - 2; i >= 0; i--) {
      await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(80);
      if ((await page.evaluate(signature)) !== forward[i]) fails.push(`${tag} story ${s.id}: step ${i} differs going backwards`);
    }
    await visit(page, '/index');
  }
  const low = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const lum = (name) => { const h = css.getPropertyValue(name).trim().slice(1); const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    return ['--rule', '--text', '--muted', '--accent', '--response', '--event', '--write', '--error'].flatMap((f) => ['--canvas', '--surface'].filter((b) => ratio(f, b) < 4.5).map((b) => `${f} on ${b} is ${ratio(f, b).toFixed(2)}`));
  });
  low.forEach((f) => fails.push(`${theme}: ${f}`));
  await page.close();
}
// Behaviour of the modes: each of these was once broken.
{
  const page = await open(SIZES[1], 'obsidian');
  const expect = (ok, what) => { if (!ok) fails.push(`behaviour: ${what}`); };
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await visit(page, '/timelapse');
  const arrived = await page.waitForFunction(() => document.querySelector('.mode > header p').textContent.startsWith('By 7 to 8 May'), null, { timeout: 30000, polling: 250 }).then(() => true, () => false);
  expect(arrived, 'time-lapse does not reach its last frame');
  await visit(page, '/exploded');
  await page.hover('.node[data-el="app.api"]');
  expect(await page.locator('.riser.near').count() > 0, 'exploded view hover lights no route');
  expect(await page.locator('.riser[data-to="store.browser"]').count() > 0, 'browser storage has no route');
  await visit(page, '/plate/containers');
  const box = await page.locator('.node[data-el="x.wikipedia"] .shape').boundingBox();
  await page.mouse.click(box.x + 6, box.y + 6);
  await page.waitForTimeout(200);
  expect((await page.url()).includes('sel=x.wikipedia'), 'an outside service cannot be clicked');
  await visit(page, '/plate/containers');
  await page.focus('[data-lens]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('t');
  expect((await page.url()).includes('/plate/containers') && (await page.getAttribute('html', 'data-theme')) === 'obsidian', 'keys in the lens menu act on the page');
  await visit(page, '/trace/verify/0');
  await page.focus('a.chip[href="#/trace/key"]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.activeElement.getAttribute('href') === '#/trace/key'), 'focus is lost after choosing a chip');
  await page.close();
}
await browser.close();
const unique = [...new Set(fails)];
const grouped = new Map();
for (const f of unique) { const k = f.replace(/^\S+ \S+ /, ''); grouped.set(k, [...(grouped.get(k) || []), f.split(':')[0].split(' ').slice(0, 1)[0]]); }
console.log([...grouped].slice(0, 80).map(([k, v]) => `${k}  (x${v.length}, ${[...new Set(v)].join(' ')})`).join('\n'));
console.log(unique.length ? `BROWSER TEST FAILED (${unique.length})` : 'BROWSER TEST PASSED');
process.exit(unique.length ? 1 : 0);
