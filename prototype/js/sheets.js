/* ---------- sheets ---------- */
const sheet = $('#sheet'), card = $('#card'), scrim = $('#scrim'); let onSheet = {}, onCard = {};
/* A sheet that comes from a box starts as that box and grows into place. Closing it is the same movement home. Without a box it rises from the bottom */
const hero = { p: new Spring(0, SP.move, .003), b: null, A: null, B: null };
const rectOf = b => { const n = b && $(`[data-b="${b.id}"]`, pane), q = n?.getBoundingClientRect(), a = app.getBoundingClientRect(); return q?.width > 4 && q.bottom > a.top + 20 && q.top < a.bottom - 20 ? { x: q.left - a.left, y: q.top - a.top, w: q.width, h: q.height } : null; };
const sheetRect = sh => ({ x: 0, y: app.clientHeight - sh.offsetHeight, w: app.clientWidth, h: sh.offsetHeight + 24 });
const cut = v => Math.max(0, Math.min(1, v)); // the sheet shows only inside the growing box, so there is one shape and not two
function sheetFlow(sh) {
  if (sh._run) return; sh._run = true; flow(dt => {
    const y = sh._y.step(dt), h = sh === sheet && hero.b ? hero.p.step(dt) : false, H = $('#hero'), p = hero.p.x; sh.style.transform = sh._y.x ? `translateY(${sh._y.x.toFixed(1)}px)` : '';
    if (sh === sheet && hero.b) { const { A, B } = hero, m = k => A[k] + (B[k] - A[k]) * p; if (h && A && B) { H.style.visibility = 'visible'; H.style.transform = `translate(${m('x').toFixed(1)}px,${m('y').toFixed(1)}px)`; H.style.width = Math.max(4, m('w')).toFixed(1) + 'px'; H.style.height = Math.max(4, m('h')).toFixed(1) + 'px'; H.style.borderRadius = (10 + 14 * Math.max(0, p)).toFixed(0) + 'px'; H.style.opacity = cut(p / .12).toFixed(2); H.firstChild.style.opacity = cut(1 - p * 1.7).toFixed(2); sh.style.opacity = cut((p - .3) / .35).toFixed(2); const top = B.y + (sh._y.x || 0), near = cut((p - .85) / .15), out = near * 40; sh.style.clipPath = `inset(${(m('y') - top - out).toFixed(1)}px ${(B.w - m('x') - m('w') - out).toFixed(1)}px ${(top + B.h - 24 - m('y') - m('h') - near * 200).toFixed(1)}px ${(m('x') - out).toFixed(1)}px round ${(10 + 14 * cut(p)).toFixed(0)}px)`; } else { H.style.visibility = 'hidden'; sh.style.opacity = sh.style.clipPath = ''; } }
    if (y || h) return true; sh._run = false; if (sh.inert) { sh.classList.remove('on'); sh.style.opacity = sh.style.clipPath = ''; if (sh === sheet) hero.b = null; } sh._done?.(); return false;
  });
}
function fadeOld(sh, body) { // what the sheet said before fades out over the new words
  const o = body.cloneNode(true); o.className = 'body gone'; o.inert = true; $$('[id]', o).forEach(n => n.removeAttribute('id')); body.after(o); o.scrollTop = body.scrollTop; mv(o, [{ opacity: 1 }, { opacity: 0 }], 90, null).then(() => o.remove());
}
function swap(sh, html, box_) {
  const body = $('.body', sh), was = sh.classList.contains('on') && !(sh.inert && sh === sheet && hero.b) ? Math.max(0, sh.offsetHeight - (sh._y?.x || 0)) : 0; sh.style.setProperty('--vh', app.clientHeight + 'px'); sh._y ??= new Spring(0, SP.move); if (was && !calm()) fadeOld(sh, body);
  body.innerHTML = html; body.scrollTop = 0; sh.classList.add('on'); sh.inert = false; const H = sh.offsetHeight || 500, A = !was && box_ && !calm() && rectOf(box_);
  if (A) { const back = hero.b === box_ && hero.p.x > 0; hero.b = box_; hero.A = A; hero.B = sheetRect(sh); if (!back) hero.p.set(0); hero.p.go(1); sh._y.set(0); const f = $('#hero').firstChild; f.className = 'bx ' + kind(box_); f.style.setProperty('--c', hueB(box_)); }
  else { if (sh === sheet && hero.b) { hero.B = sheetRect(sh); hero.p.go(1); } sh._y.x = was ? H - was : H * 1.05; sh._y.go(0); sh.style.transform = `translateY(${sh._y.x.toFixed(1)}px)`; if (was) { mv(body, [{ opacity: 0 }, { opacity: 0, offset: .25 }, { opacity: 1 }], 240, null); if (sh === sheet && hero.b && box_ === undefined) hero.b = hero.p.x < 1 ? hero.b : null; } }
  sheetFlow(sh);
}
function hideSheet(sh) {
  if (!sh.classList.contains('on')) return Promise.resolve(); sh.inert = true; const A = sh === sheet && hero.b && !calm() && rectOf(hero.b); if (A) { hero.A = A; hero.B = sheetRect(sh); hero.p.go(0); const f = $('#hero').firstChild; f.className = 'bx ' + kind(hero.b); f.style.setProperty('--c', hueB(hero.b)); } else { if (sh === sheet) hero.b = null; sh.style.opacity = sh.style.clipPath = ''; $('#hero').style.visibility = 'hidden'; sh._y.go((sh.offsetHeight || 500) * 1.05); }
  sheetFlow(sh); return new Promise(res => { sh._done = res; });
}
let opened = 0;
const sheetOpen = () => sheet.classList.contains('on') && !sheet.inert;
function openSheet(html, acts, box_) { opened = performance.now(); onSheet = { x: closeSheet, ...acts }; scrim.classList.add('on'); swap(sheet, html, box_ || (onSheet.keep && hero.b) || undefined); }
function closeSheet() { scrim.classList.remove('on'); return hideSheet(sheet); }
scrim.onclick = () => { if (S.tour < 0 && performance.now() - opened > 350) closeSheet(); };
/* a tap that opens a sheet ends on whatever the sheet has under the finger. Only a press that began in a sheet counts there */
let began = true; app.addEventListener('pointerdown', e => { began = !!e.target.closest?.('.sheet'); }, true);
for (const s of [sheet, card]) s.addEventListener('click', e => { if (e.isTrusted && e.detail && !began) { e.stopPropagation(); e.preventDefault(); } }, true);
sheet.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onSheet[b.dataset.a]?.(b); };
card.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onCard[b.dataset.a]?.(b); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.tour < 0) closeSheet(); });
const top_ = (h, s = '', x = 'Close') => `<div class="top"><div><h2>${h}</h2>${s ? `<p class="s num">${s}</p>` : ''}</div>${x ? `<button class="link" data-a="x">${x}</button>` : ''}</div>`;
const taskBtn = (t, extra = '') => `<button class="opt" data-a="t" data-id="${t.id}" style="--c:${hue(t)}"><i class="sw" ${t.c ? '' : 'style="background:none;border:2px dotted var(--mute)"'}></i>${esc(t.n)}${extra}</button>`;
const span = b => `${clock(b.s)} to ${clock(b.e)}, ${dur(b.e - b.s)}`;

function chooseTask(b, fresh) {
  openSheet(top_('What is this time for?', span(b), S.tour < 0 ? 'Later' : '') + `<div class="tasks">${TASKS.map(t => taskBtn(t)).join('')}<button class="opt" data-a="new"><i class="sw plus">+</i>New task</button></div><button class="btn wide" style="margin-top:8px" data-a="rm">Remove this box</button>`, {
    rm: () => removeBox(b, fresh), x: () => { closeSheet(); if (fresh) toast(`Added ${clock(b.s)} to ${clock(b.e)}.`, () => removeBox(b)); },
    t: x => { const from = x.getBoundingClientRect(), t = task(x.dataset.id); b.t = t.id; b.deep = t.deep || 0; page?.sync(); fire('task', t); t.rest ? done(b) : depth(b, fresh, from); },
    new: () => newTask(t => { b.t = t.id; page?.sync(); fire('task', t); depth(b, fresh); }, () => chooseTask(b, fresh))
  }, b);
}
function newTask(then, back) {
  const used = TASKS.map(t => t.c); let c = Object.keys(HUES).find(k => !used.includes(k)) || 'slate';
  openSheet(top_('New task', '', 'Back') + `<input class="in" id="nt" placeholder="Name" aria-label="Name of the task" autocomplete="off"><p class="s" style="margin:14px 0 8px">Its color</p><div class="row w">${Object.entries(HUES).map(([k, v]) => `<button class="ic" data-a="c" data-c="${k}" aria-label="${k}" aria-pressed="${k === c}" style="background:${v};color:#fff">${k === c ? '✓' : ''}</button>`).join('')}</div><button class="btn go wide" style="margin-top:18px" data-a="ok">Add task</button>`, {
    c: x => { c = x.dataset.c; $$('[data-c]', sheet).forEach(y => { y.textContent = y === x ? '✓' : ''; y.setAttribute('aria-pressed', y === x); }); },
    ok: () => { const n = $('#nt').value.trim(); if (!n) return $('#nt').focus(); const t = { id: 't' + ++uid, n, c, deep: 0 }; TASKS.splice(-2, 0, t); then(t); }, x: back
  }); $('#nt').focus();
}
/* deep or shallow: pull the task down to go deep, or tap a half */
const padHtml = b => `<div class="pad" id="pad"><button data-a="d" data-d="0" aria-pressed="${!b.deep}"><b>Shallow</b><small>Easy to pause</small></button><button data-a="d" data-d="1" aria-pressed="${!!b.deep}"><b>Deep</b><small>Needs your full focus</small></button><div class="puck bx" id="puck" aria-hidden="true" style="--c:${hueB(b)}">${esc(nameOf(b))}</div></div>`;
function padOn(b) {
  const p = $('#puck'), H = 79.5; let d = null;
  const set = (v, y) => { b.deep = v; p.classList.toggle('deep', !!v); p.classList.toggle('shallow', !v); p.style.transform = `translateY(${y ?? v * H}px)`; $$('#pad button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.d === v)); page?.sync(); };
  set(b.deep);
  p.onpointerdown = e => { d = { y: e.clientY, o: b.deep * H }; p.classList.add('drag'); try { p.setPointerCapture(e.pointerId); } catch {} };
  p.onpointermove = e => { if (!d) return; const y = Math.max(0, Math.min(H, d.o + e.clientY - d.y)), v = y > H / 2 ? 1 : 0; if (v !== b.deep) set(v, y); else p.style.transform = `translateY(${y}px)`; };
  p.onpointerup = p.onpointercancel = () => { if (!d) return; d = null; p.classList.remove('drag'); set(b.deep); };
  return x => set(+x.dataset.d);
}
function flyIn(p, from, b) { // the task you tapped becomes the box you pull to deep
  if (calm() || !from?.width) return; const s = sheet.getBoundingClientRect(), a = app.getBoundingClientRect(); p.style.transition = 'none'; const r = p.getBoundingClientRect(); p.style.transition = ''; if (!r.width) return;
  const n = el(`<div class="puck bx fly ${kind(b)}" aria-hidden="true" style="--c:${hueB(b)};left:${r.left - s.left}px;top:${r.top - s.top}px;right:auto;width:${r.width}px;transition:none">${esc(nameOf(b))}</div>`), dx = from.left - r.left, dy = from.top - (a.top + app.clientHeight - sheet.offsetHeight + sheet._y.x + r.top - s.top); sheet.append(n); p.style.visibility = 'hidden';
  mv(n, [{ transform: `translate(${dx}px,${dy}px)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], 430, '--move').then(() => { p.style.visibility = ''; n.remove(); });
}
function depth(b, fresh, from) {
  openSheet(top_('Deep or shallow?', `${esc(nameOf(b))}, ${clock(b.s)} to ${clock(b.e)}`, '') + padHtml(b) + `<div class="row">${fresh ? '<button class="btn f" data-a="rm">Remove</button>' : ''}<button class="btn go f" data-a="ok">Done</button></div>`, { d: x => set(x), rm: () => removeBox(b, fresh), ok: () => { fire('depth', b); done(b); } }, b); const set = padOn(b); flyIn($('#puck'), from, b);
}
function done(b) { closeSheet(); page?.sync(); if (S.tab !== 'today' && !weekView) again(); fire('saved', b); }
/* a start on any 5 minutes, a length in 30-minute steps */
const hhmm = h => clock(h).padStart(5, '0'), unclock = (v, was) => { const [a, b] = v.split(':').map(Number); return v ? r5(a + b / 60) : was; };
const showS = h => { const n = $('#st'), t = clock(h), d = unclock(n.textContent, h) > h ? -1 : 1; $('#s').value = hhmm(h); if (n.textContent !== t) { n.textContent = t; roll(n, d); } }, showLen = l => { const n = $('#len'), t = dur(l); if (n.textContent !== t) { n.textContent = t; roll(n); } }, pickS = () => { try { $('#s').showPicker?.(); } catch {} }; // the phone's own clock opens, and the page shows the time the way it does everywhere
const whyNot = (s, e) => s < 0 || e > 24 ? 'That runs past midnight.' : e - s < .5 - 1e-6 ? 'A box is at least 30 minutes.' : 'Another box is already there.';
const timeRows = (s, e) => `<div class="stack"><div class="row sp"><span>Starts</span><div class="step"><button data-a="s" data-v="-1" aria-label="5 minutes earlier">−</button><label class="tin"><b class="num" id="st">${clock(s)}</b><input type="time" step="300" id="s" aria-label="Start" value="${hhmm(s)}"></label><button data-a="s" data-v="1" aria-label="5 minutes later">+</button></div></div><div class="row sp"><span>Length</span><div class="step"><button data-a="len" data-v="-1" aria-label="30 minutes shorter">−</button><b class="num" id="len">${dur(e - s)}</b><button data-a="len" data-v="1" aria-label="30 minutes longer">+</button></div></div></div><p class="s" id="clash" aria-live="polite" style="min-height:22px;margin-top:8px"></p>`;
function editBox(b) {
  if (!b) return; fire('tapped'); const t = task(b.t); if (!t && b.t !== 'away' && S.tour < 0) return chooseTask(b);
  const turn = (ds, dl) => { const s = r5(b.s + ds), e = r5(b.e + ds + dl); if (!free(s, e, b)) { showS(b.s); $('#clash').textContent = whyNot(s, e); return mv($(dl ? '#len' : '#s'), [{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200); } b.s = s; b.e = e; $('#clash').textContent = ''; showS(s); showLen(e - s); $('.top p', sheet).textContent = span(b); page?.sync(); };
  openSheet(top_(esc(nameOf(b)), span(b), '') + (t && !t.rest ? padHtml(b) : '') + timeRows(b.s, b.e) + `<div class="row" style="margin-top:6px"><button class="btn f" data-a="rm">Remove</button><button class="btn f" data-a="ch">Change task</button></div><button class="btn go wide" style="margin-top:8px" data-a="ok">Done</button>`,
    { d: x => set?.(x), s: x => turn(x.dataset.v / 12, 0), len: x => turn(0, x.dataset.v / 2), rm: () => { removeBox(b); fire('closed'); }, ch: () => chooseTask(b), ok: () => { done(b); fire('closed'); } }, b);
  const set = t && !t.rest ? padOn(b) : null; $('#s').onclick = pickS; $('#s').onchange = () => turn(unclock($('#s').value, b.s) - b.s, 0);
}
function addByHand() {
  page?.drop(); let s = 9; while (s < 23.5 && !free(s, s + .5)) s = r5(s + 1 / 12); let n = free(s, s + 1) ? 1 : .5;
  const set = (a, l) => { s = r5(Math.max(0, Math.min(23.5, a))); n = Math.max(.5, l); showS(s); showLen(n); const ok = free(s, s + n); $('#okb').disabled = !ok; $('#clash').textContent = ok ? '' : whyNot(s, s + n); };
  openSheet(top_('Add a box', 'The same as a glide, by hand') + timeRows(s, s + n) + `<button class="btn go wide" id="okb" data-a="ok">Choose the task</button><button class="btn wide" style="margin-top:8px" data-a="fill">Fill my day for me</button>`,
    { s: x => set(s + x.dataset.v / 12, n), len: x => set(s, n + x.dataset.v / 2), ok: () => { const b = box(s, s + n, null, 0); S.boxes.push(b); page?.sync(); chooseTask(b, true); }, fill: () => { const was = S.boxes, d = S.day; S.boxes = was.concat(sample().filter(n => free(n.s, n.e))); closeSheet(); page?.sync(); toast('Deep work first, then the rest.', () => { S.plan[d] = was; page?.sync(); }); } });
  $('#s').onclick = pickS; $('#s').onchange = () => set(unclock($('#s').value, s), n);
}
