/* Story player. Everything on screen follows from (story, step), so back, jump and links are exact. */
let story = null, auto = 0, speaker = false, started = 0, clock = 0;
function frames(s) {
  return s.chapters.flatMap((c, ci) => [{ card: 'q', c, ci }, ...c.steps.map((step) => ({ step, c, ci })), { card: 'a', c, ci }]);
}
const frameText = (f) => (f.card === 'q' ? f.c.question : f.card === 'a' ? f.c.answer : f.step.caption);
const stepTo = (i) => { if (story && i >= 0 && i < story.list.length) location.replace(`#/story/${story.s.id}/${i}`); };
const chapterStart = (ci) => story.list.findIndex((f) => f.ci === ci);

function showStory(r) {
  const s = D.stories.find((x) => x.id === r.id);
  if (!s) return go('/index');
  if (main.dataset.story !== r.id) {
    story = { s, list: frames(s), view: null };
    started = Date.now();
    main.dataset.story = r.id;
    main.innerHTML = `<div id="story"><div id="stage"></div><div id="caption"><div class="caps" id="where"></div><p aria-live="polite"></p><div class="ctl">
      <button class="tool" data-s="prev" aria-label="Previous step">←</button><button class="tool" data-s="next" aria-label="Next step">→</button><button class="tool" data-s="sheet">Overview</button><button class="tool" data-s="exit">Close</button></div></div>
      <div id="progress">${s.chapters.map((c, ci) => `<span style="flex:${c.steps.length + 2}" title="${esc(c.title)}"><i data-c="${ci}"></i></span>`).join('')}</div></div>`;
    $$('[data-s]', main).forEach((b) => { b.onclick = () => storyDo(b.dataset.s); });
    let x0 = null;
    const root = $('#story');
    root.onpointerdown = (ev) => { x0 = ev.clientX; };
    root.onpointerup = (ev) => { if (x0 != null && Math.abs(ev.clientX - x0) > 60) storyDo(ev.clientX < x0 ? 'next' : 'prev'); x0 = null; };
    leave = () => { clearTimeout(auto); auto = 0; $('#sheet')?.remove(); hush(); speaker = false; story = null; };
  }
  paint(Math.max(0, Math.min(story.list.length - 1, r.step)));
}

function paint(i) {
  story.i = i;
  const f = story.list[i], stage = $('#stage');
  stopPlay(); stopPlay = () => {};
  if (f.card) {
    story.view = null;
    stage.innerHTML = `<div class="card">${motif()}<div class="caps">${esc(story.s.title)} · Chapter ${f.ci + 1} of ${story.s.chapters.length}</div><h2 class="enter">${esc(f.card === 'q' ? f.c.title : f.c.answer)}</h2><p class="enter">${esc(f.c.question)}</p></div>`;
  } else {
    const st = f.step;
    if (story.view !== st.view) {
      const before = snapshot();
      glide(renderPlate(stage, st.view), before);
      story.view = st.view;
    }
    const svg = $('.stage svg', stage), focus = new Set(st.focus), done = st.focus.includes('svc.consensus') || st.focus.includes('store.sqlite'), marks = new Set(st.mark || []), sent = new Set((st.packets || []).map((p) => p.edge));
    $$('.node', svg).forEach((n) => n.classList.toggle('on', focus.has(n.dataset.el) || marks.has(n.dataset.node)));
    const edges = $$('.edge', svg);
    // Named routes light by name; unnamed ones (calls made inside one service) light when both ends are in focus.
    const on = edges.filter((e) => (sent.size && e.dataset.edge ? sent.has(e.dataset.edge) : focus.has(e.dataset.from) && focus.has(e.dataset.to)));
    edges.forEach((e) => e.classList.toggle('on', on.includes(e)));
    on.forEach((e) => { focus.add(e.dataset.from); focus.add(e.dataset.to); });
    svg.classList.toggle('dim', focus.size + marks.size > 0);
    $$('.node', svg).forEach((n) => { if (focus.has(n.dataset.el)) n.classList.add('on'); });
    svg.dataset.stage = done ? 'done' : 'working';
    $$('[data-el="ext.loading"], [data-el="ext.result"]', svg).forEach((n) => n.classList.toggle('on', st.view === 'heartbeat' ? done === (n.dataset.el === 'ext.result') : focus.has(n.dataset.el)));
    stopPlay = play(svg, on);
  }
  $('#where').innerHTML = `<span>${esc(f.c.title)}</span><span>${i + 1} / ${story.list.length}</span>`;
  $('#caption p').innerHTML = f.card ? '' : esc(f.step.caption) + (f.step.file ? `<code>${esc(f.step.file)}</code>` : '');
  $$('#progress i').forEach((b) => {
    const ci = Number(b.dataset.c), a = chapterStart(ci), n = story.s.chapters[ci].steps.length + 2;
    b.style.width = `${Math.max(0, Math.min(1, (i - a + 1) / n)) * 100}%`;
  });
  if (speaker) notes();
  if (auto) schedule();
}

function schedule() {
  clearTimeout(auto);
  const words = frameText(story.list[story.i]).split(' ').length;
  auto = setTimeout(() => { if (story.i + 1 < story.list.length) stepTo(story.i + 1); else auto = 0; }, 3200 + words * 260);
}
/* Speaker notes open in their own window, to keep them off the presented screen; over the page if pop-ups are blocked. */
let desk = null;
const deskOpen = () => desk && !desk.closed;
function hush() { if (deskOpen()) desk.close(); desk = null; $('#speaker')?.remove(); clearInterval(clock); }
function notes() {
  const markup = '<aside id="speaker"><div class="caps">Speaker notes · <span id="timer"></span></div><p id="note"></p><div class="caps">Next</div><p id="next"></p></aside>';
  if (!deskOpen() && !$('#speaker')) {
    desk = window.open('', 'atlas-speaker', 'width=520,height=640');
    if (desk) {
      desk.document.title = 'Speaker notes';
      desk.document.body.innerHTML = markup;
      desk.document.body.style.cssText = 'margin:0;padding:24px;font:18px/1.5 system-ui,sans-serif;background:#0C0B0A;color:#F1EBDF';
      desk.document.addEventListener('keydown', (ev) => { if (ev.key.toLowerCase() === 's') { speaker = false; hush(); } else storyKey(ev); });
    } else document.body.appendChild(h(markup));
  }
  const doc = deskOpen() ? desk.document : document, part = (id) => doc.getElementById(id);
  const f = story.list[story.i], n = story.list[story.i + 1];
  part('note').textContent = (f.step && f.step.notes) || frameText(f);
  part('next').textContent = n ? frameText(n) : 'End of story';
  const time = () => { const s = Math.floor((Date.now() - started) / 1000); if (part('timer')) part('timer').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  time(); clearInterval(clock); clock = setInterval(time, 1000);
}
function sheet() {
  if ($('#sheet')) return $('#sheet').remove();
  const box = document.body.appendChild(h(`<div id="sheet" role="dialog" aria-label="All steps">${story.list.map((f, i) => `<a href="#/story/${story.s.id}/${i}" ${i === story.i ? 'aria-current="step"' : ''}><span class="caps">${i + 1} · ${esc(f.card ? (f.card === 'q' ? 'Question' : 'Answer') : V.get(f.step.view).title)}</span><b>${esc(frameText(f))}</b></a>`).join('')}</div>`));
  box.onclick = (ev) => { if (ev.target.closest('a')) box.remove(); };
  $('[aria-current]', box)?.focus();
}

function storyDo(what) {
  if (!story) return false;
  const f = story.list[story.i];
  if (what === 'next') stepTo(story.i + 1);
  else if (what === 'prev') stepTo(story.i - 1);
  else if (what === 'down') stepTo(chapterStart(Math.min(story.s.chapters.length - 1, f.ci + 1)));
  else if (what === 'up') stepTo(chapterStart(story.i === chapterStart(f.ci) ? Math.max(0, f.ci - 1) : f.ci));
  else if (what === 'sheet') sheet();
  else if (what === 'speaker') { speaker = !speaker; if (speaker) notes(); else hush(); }
  else if (what === 'auto') { if (auto) { clearTimeout(auto); auto = 0; } else schedule(); }
  else if (what === 'replay') { story.view = null; paint(story.i); }
  else if (what === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }
  else if (what === 'deeper') { const v = f.step && f.step.view; if (v) go(`/plate/${v}`); }
  else if (what === 'exit') { if ($('#sheet')) $('#sheet').remove(); else go('/index'); }
  return true;
}
const STORY_KEYS = { arrowright: 'next', ' ': 'next', pagedown: 'next', arrowleft: 'prev', pageup: 'prev', arrowdown: 'down', arrowup: 'up', o: 'sheet', s: 'speaker', a: 'auto', r: 'replay', f: 'full', enter: 'deeper', escape: 'exit' };
function storyKey(ev) {
  const what = STORY_KEYS[ev.key.toLowerCase()];
  if (!what || ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('button,a'))) return false;
  return storyDo(what);
}
