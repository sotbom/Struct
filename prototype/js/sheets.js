/* ---------- sheets ---------- */
const sheet = $('#sheet'), card = $('#card'), scrim = $('#scrim'); let onSheet = {}, onCard = {};
/* A sheet that comes from a box starts as that box and grows into place. Closing it is the same movement home. Without a box it rises from the bottom.
   The box's picture goes with its sheet: it only ever inherits being seen, so it can't stay once the sheet is gone.
   The sheet itself has the box's outline on the way (a clip), and the box lies over it and gives way. A finger can pull it down, at any moment */
const hero = { p: new Spring(0, SP.move, .003), b: null, A: null, B: null, n: null }, veil = $('#hero'); sheet.append(veil);
const nodeOf = b => b && $(`[data-b="${b.id}"]:not([inert])`, pane), rectOf = b => { const n = nodeOf(b), q = n?.getBoundingClientRect(), a = app.getBoundingClientRect(); return q?.width > 4 && q.bottom > a.top + 20 && q.top < a.bottom - 20 ? { x: q.left - a.left, y: q.top - a.top, w: q.width, h: q.height, n, X: q.left, Y: q.top } : null; };
const sheetRect = sh => ({ x: 0, y: app.clientHeight - sh.offsetHeight, w: app.clientWidth, h: sh.offsetHeight });
function dressAs(b) { // the box's own look, laid over the sheet
  const i = veil.firstChild, k = skin(hero.A, app); if (hero.fresh) Object.assign(k.bg, { backgroundColor: 'color-mix(in srgb,var(--now) 20%,var(--bg))', backgroundImage: 'none', boxShadow: 'inset 0 0 0 2px var(--now)' }); // a box just drawn still has the color of the finger
  i.className = ''; i.style.cssText = ''; Object.assign(i.style, k.bg, { borderRadius: 'inherit' }); if (/, 0\)$|transparent/.test(k.bg.backgroundColor)) i.style.backgroundColor = css('--bg'); hero.r = k.r;
  i.replaceChildren(...k.L.map(l => { const n = document.createElement('b'); n.textContent = l.w; Object.assign(n.style, l.st, { whiteSpace: l.one ? 'nowrap' : 'normal', transform: `translate(${l.x}px,${l.y}px) scale(${l.k})` }); return n; }));
}
const bare_ = (n, fade) => { if (!n) return; n.style.opacity = ''; if (fade) mv(n, [{ opacity: 0 }, { opacity: 1 }], 180, null); }, hide_ = b => { const n = nodeOf(b); if (n === hero.n && n?.style.opacity === '0') return; if (hero.n !== n) bare_(hero.n); hero.n = n; if (n) n.style.opacity = 0; };
function drawSheet(sh) {
  const y = sh._y.x, on = sh === sheet && hero.b && hero.A && hero.B, p = on ? hero.p.x : 1, moving = on && p !== 1;
  if (moving) { const { A, B } = hero, m = k => A[k] + (B[k] - A[k]) * p, w = Math.max(4, m('w')), h = Math.max(4, m('h')), r = hero.r + (24 - hero.r) * Math.max(0, p), i = veil.firstChild.style, body = $('.body', sh).style, q = v => v.toFixed(1) + 'px'; sh.style.transform = `translateY(${q(m('y') - B.y + y)})`; sh.style.clipPath = `inset(0 ${q(B.w - m('x') - w)} ${q(B.h - h)} ${q(m('x'))} round ${q(r)} ${q(r)} ${q(hero.r * Math.max(0, 1 - p))} ${q(hero.r * Math.max(0, 1 - p))})`; veil.style.visibility = 'inherit'; i.transform = `translateX(${q(m('x'))})`; i.width = q(w); i.height = q(h); i.borderRadius = q(r); i.opacity = unit(1 - (p - .06) / .4).toFixed(3); body.transform = `translateX(${q(Math.max(0, m('x')))})`; body.opacity = unit((p - .14) / .38).toFixed(3); sh.style.opacity = sh.inert && !hero.n ? unit(p * 2).toFixed(3) : ''; } // a removed box has nowhere to go, so it fades
  else { sh.style.transform = y ? `translateY(${y.toFixed(1)}px)` : ''; if (sh === sheet) { const body = $('.body', sh).style; body.transform = body.opacity = sh.style.clipPath = sh.style.opacity = ''; veil.style.visibility = 'hidden'; } }
  if (sh === sheet) scrim.style.opacity = unit(Math.min(p, 1 - Math.max(0, y - (sh._g || 0)) / (sh._h || 500))).toFixed(3);
}
function sheetFlow(sh) {
  if (sh._run) return; sh._run = true; flow(dt => {
    const y = sh._y.step(dt), on = sh === sheet && hero.b, h = on ? hero.p.step(dt) : false; if (on && (h || sh.inert) && nodeOf(hero.b) !== hero.n) hide_(hero.b); drawSheet(sh);
    if (y || h) return true; sh._run = false; sh._g = 0; if (sh.inert) { sh.classList.remove('on'); if (sh === sheet) { hero.b = null; bare_(hero.n); hero.n = null; veil.style.visibility = 'hidden'; } } else if (on && hero.n?.style.opacity === '0') bare_(hero.n, 1); sh._done?.(); return false;
  });
}
/* a sheet that is up already says something else. What is the same stays where it is or moves there, the rest changes over */
function change(sh, html) {
  const body = $('.body', sh), g = el('<div class="body was" aria-hidden="true"></div>'), y = body.scrollTop, y0 = body.offsetTop, was = [...body.children].map(n => ({ n, h: n.outerHTML, y: n.offsetTop - y })); Object.assign(g.style, { position: 'absolute', left: body.offsetLeft + 'px', top: y0 + 'px', width: body.offsetWidth + 'px', maxHeight: body.offsetHeight + 'px', overflow: 'hidden', zIndex: 1, pointerEvents: 'none' });
  g.inert = true; g.append(...body.childNodes); $$('.body.was', sh).forEach(n => n.remove()); body.after(g); g.scrollTop = y; body.innerHTML = html; body.scrollTop = 0;
  for (const n of body.children) { const i = was.findIndex(q => q.h === n.outerHTML), o = i >= 0 && was.splice(i, 1)[0]; if (o) { o.n.style.visibility = 'hidden'; if (Math.abs(o.y - n.offsetTop) > 1) slide(n, {}, { from: { y: o.y - n.offsetTop } }); continue; }
    const j = was.findIndex(q => q.n.tagName === n.tagName && q.n.className === n.className && q.n.textContent === n.textContent && $('[aria-pressed]', q.n)), p = j >= 0 && was.splice(j, 1)[0], a = p && $$('[aria-pressed]', p.n), b = p && $$('[aria-pressed]', n);
    if (p && a.length === b.length) { // the same choices with another one picked: the color moves over, as if the sheet had stayed
      p.n.style.visibility = 'hidden'; const to = b.map(q => q.getAttribute('aria-pressed')); b.forEach((q, i) => { q.style.transition = 'none'; q.setAttribute('aria-pressed', a[i].getAttribute('aria-pressed')); }); n.offsetWidth; b.forEach((q, i) => { q.style.transition = ''; q.setAttribute('aria-pressed', to[i]); }); if (Math.abs(p.y - n.offsetTop) > 1) slide(n, {}, { from: { y: p.y - n.offsetTop } });
    } else mv(n, [{ opacity: 0 }, { opacity: 1 }], 200, null, 40); }
  $$('[id],[data-a]', g).forEach(n => { n.removeAttribute('id'); n.removeAttribute('data-a'); }); mv(g, [{ opacity: 1 }, { opacity: 0 }], 110, null).then(() => g.remove());
}
function swap(sh, html, box_) {
  const body = $('.body', sh), was = sh.classList.contains('on') && !(sh.inert && sh === sheet && hero.b) ? Math.max(0, sh.offsetHeight - (sh._y?.x || 0)) : 0; sh.style.setProperty('--vh', app.clientHeight + 'px'); sh._y ??= new Spring(0, SP.move);
  const A = !was && box_ && !calm() && rectOf(box_), back = A && hero.b === box_ && hero.p.x > 0; if (A) { hero.A = A; if (!back) dressAs(box_); }
  const melts = was && !calm() && body.offsetWidth && body.childElementCount && !(sh === sheet && hero.b && hero.p.x < 1); if (melts) change(sh, html); else { $$('.body.was', sh).forEach(n => n.remove()); body.innerHTML = html; body.scrollTop = 0; } sh.classList.add('on'); sh.inert = false; const H = sh._h = sh.offsetHeight || 500;
  if (A) { hero.b = box_; hero.B = sheetRect(sh); if (!back) { hero.p.set(0); sh._y.set(0); } hero.p.go(1); sh._y.go(0); hide_(box_); }
  else { if (sh === sheet && hero.b) { hero.B = sheetRect(sh); hero.p.go(1); } sh._g = was && Math.abs(sh._y.x) < 1 ? Math.max(0, H - was) : 0; sh._y.x = was ? H - was : H * 1.05; sh._y.go(0); /* _g: a sheet that only grows keeps the page behind it dark */ if (was) { if (!melts) roll(body, .6); if (sh === sheet && hero.b && box_ === undefined) hero.b = hero.p.x < 1 ? hero.b : null; } }
  drawSheet(sh); sheetFlow(sh);
}
function hideSheet(sh) {
  if (!sh.classList.contains('on')) return Promise.resolve(); sh.inert = true; sh._g = 0; const A = sh === sheet && hero.b && !calm() && rectOf(hero.b); if (A) { const n = A.n; if (hero.p.x === 1) n.style.opacity = ''; hero.A = A; if (hero.p.x === 1) dressAs(hero.b); hero.B = sheetRect(sh); hero.p.go(0); sh._y.go(0); hide_(hero.b); } else { if (sh === sheet) { hero.b = null; bare_(hero.n); hero.n = null; } sh._y.go((sh.offsetHeight || 500) * 1.05); }
  sheetFlow(sh); return new Promise(res => { sh._done = res; });
}
/* pulling the sheet down. It follows the finger, and leaves with the speed of the finger or springs back */
{ let d = null, dragged = 0; const S0 = performance, begin = (x, y, t) => { d = sheet.inert || !sheet._y || t.closest?.('.puck,input,textarea,[data-own]') ? null : { x, y, b: t.closest?.('.body'), l: [] }; };
  const go_ = (x, y, e) => {
    if (!d) return; if (!d.on) { const a = x - d.x, b = y - d.y; if (Math.hypot(a, b) < 7) return; if (b < Math.abs(a) || d.b?.scrollTop > 0) { d = null; return; } d.on = true; d.y = y; d.o = sheet._y.x; }
    if (e.cancelable) e.preventDefault(); const v = d.o + y - d.y, u = v < 0 || S.tour >= 0 ? v / 5 : v; sheet._y.set(u); d.l.push([S0.now(), u]); if (d.l.length > 6) d.l.shift(); if (!sheet._run) drawSheet(sheet);
  };
  const end = () => { if (!d?.on) { d = null; return; } const l = d.l, a = l[0], z = l.at(-1), v = S0.now() - z[0] > 90 ? 0 : (z[1] - a[1]) / Math.max(8, z[0] - a[0]) * 1000, y = z[1]; d = null; dragged = S0.now(); sheet._y.v = v; if (S.tour < 0 && y > 6 && (v > 650 || y + v * .1 > sheet._h * .42)) closeSheet(); else { sheet._y.go(0); sheetFlow(sheet); } };
  sheet.addEventListener('touchstart', e => { e.touches.length === 1 ? begin(e.touches[0].clientX, e.touches[0].clientY, e.target) : end(); }, { passive: true }); sheet.addEventListener('touchmove', e => go_(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false }); for (const t of ['touchend', 'touchcancel']) sheet.addEventListener(t, end);
  sheet.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') begin(e.clientX, e.clientY, e.target); }); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && d) go_(e.clientX, e.clientY, e); }); addEventListener('pointerup', e => { if (e.pointerType === 'mouse') end(); }); sheet.addEventListener('click', e => { if (S0.now() - dragged < 80) { e.stopPropagation(); e.preventDefault(); } }, true); }
let opened = 0;
addEventListener('resize', () => [sheet, card].forEach(sh => sh.style.setProperty('--vh', app.clientHeight + 'px'))); // the keyboard takes half of the screen, and the sheet stays whole
const sheetOpen = () => sheet.classList.contains('on') && !sheet.inert;
function openSheet(html, acts, box_) { opened = performance.now(); if (!sheetOpen()) toast.bye?.(); // a note never lies over the answers of a sheet that comes up
 onSheet = { x: closeSheet, ...acts }; scrim.classList.add('on'); swap(sheet, html, box_ || (onSheet.keep && hero.b) || undefined); }
function closeSheet() { const bye = onSheet.bye; onSheet.bye = null; bye?.(); scrim.classList.remove('on'); return hideSheet(sheet); }
scrim.onclick = () => { if (S.tour < 0 && performance.now() - opened > 350) closeSheet(); };
/* a tap that opens a sheet ends on whatever the sheet has under the finger. Only a press that began in a sheet counts there */
let began = true; app.addEventListener('pointerdown', e => { began = !!e.target.closest?.('.sheet'); }, true);
for (const s of [sheet, card]) s.addEventListener('click', e => { if (e.isTrusted && e.detail && !began) { e.stopPropagation(); e.preventDefault(); } }, true);
sheet.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onSheet[b.dataset.a]?.(b); };
card.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onCard[b.dataset.a]?.(b); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.tour < 0) closeSheet(); });
const top_ = (h, s = '', x = 'Close') => `<div class="top"><div><h2>${h}</h2>${s ? `<p class="s num">${s}</p>` : ''}</div>${x ? `<button class="link" data-a="x">${x}</button>` : ''}</div>`;
const taskBtn = (t, extra = '') => `<button class="opt" data-a="t" data-id="${t.id}" style="--c:${toneT(t)}"><i class="sw${t.c ? '' : ' bare'}"></i>${esc(t.n)}${extra}</button>`;
const span = b => `${clock(b.s)} to ${clock(b.e)}, ${dur(b.e - b.s)}`;

function chooseTask(b, fresh) {
  hero.fresh = !!fresh;
  openSheet(top_('What is this time for?', span(b), S.tour < 0 ? 'Later' : '') + Meets.row(b) + `<div class="tasks">${tasksAt(b.s).map(t => taskBtn(t)).join('')}<button class="opt" data-a="new"><i class="sw plus">+</i>New task</button></div><div class="row" style="margin-top:8px"><button class="btn f" data-a="rm">Remove box</button><button class="btn f" data-a="cols">Change colors</button></div>`, {
    cols: () => taskColors(() => chooseTask(b, fresh)), way: x => { Meets.pick(x, $('.wyr p', sheet)); const n = $('.top p', sheet), t = span(b); if (n.textContent !== t) { n.textContent = t; roll(n); } },
    rm: () => removeBox(b, fresh), x: () => { closeSheet(); if (fresh) toast(`Added ${clock(b.s)} to ${clock(b.e)}.`, () => removeBox(b, Meets.last?.b === b)); },
    t: x => { const from = x.getBoundingClientRect(), t = task(x.dataset.id); unrole(b); b.t = t.id; b.deep = t.deep || 0; page?.sync(); fire('task', t); t.rest ? done(b) : depth(b, fresh, from); },
    new: () => newTask(t => { unrole(b); b.t = t.id; page?.sync(); fire('task', t); depth(b, fresh); }, () => chooseTask(b, fresh))
  }, b); hero.fresh = false;
}
function newTask(then, back) {
  let c = freeHue();
  openSheet(top_('New task', '', 'Back') + `<input class="in" id="nt" placeholder="Name" aria-label="Name of the task" autocomplete="off"><p class="s" style="margin:14px 0 8px">Its color</p>${palette(c)}<button class="btn go wide" style="margin-top:18px" data-a="ok">Add task</button>`, {
    c: x => { c = x.dataset.c; pickColor(c); },
    ok: () => { const n = $('#nt').value.trim(); if (!n) return $('#nt').focus(); then(addTask(n, c)); }, x: back
  }); $('#nt').focus();
}
/* deep or shallow: pull the task down to go deep, or tap a half */
const padHtml = b => `<div class="pad" id="pad"><button data-a="d" data-d="0" aria-pressed="${!b.deep}"><b>Shallow</b><small>Easy to pause</small></button><button data-a="d" data-d="1" aria-pressed="${!!b.deep}"><b>Deep</b><small>Needs your full focus</small></button><div class="puck bx" id="puck" aria-hidden="true" style="--c:${tone(b)}">${esc(nameOf(b))}</div></div>`;
function padOn(b) {
  const p = $('#puck'), H = 79.5; let d = null;
  const set = (v, y) => { b.deep = v; p.classList.toggle('deep', !!v); p.classList.toggle('shallow', !v); p.style.transform = `translateY(${y ?? v * H}px)`; $$('#pad button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.d === v)); page?.sync(); };
  p.style.transition = 'none'; set(b.deep); p.offsetWidth; p.style.transition = ''; // it lies there from the start, and only moves when you move it
  p.onpointerdown = e => { d = { y: e.clientY, o: b.deep * H }; p.classList.add('drag'); try { p.setPointerCapture(e.pointerId); } catch {} };
  p.onpointermove = e => { if (!d) return; const y = Math.max(0, Math.min(H, d.o + e.clientY - d.y)), v = y > H / 2 ? 1 : 0; if (v !== b.deep) set(v, y); else p.style.transform = `translateY(${y}px)`; };
  p.onpointerup = p.onpointercancel = () => { if (!d) return; d = null; p.classList.remove('drag'); set(b.deep); };
  return x => set(+x.dataset.d);
}
function flyIn(p, from, b) { // the task you tapped becomes the box you pull to deep
  if (calm() || !from?.width) return; const s = sheet.getBoundingClientRect(), a = app.getBoundingClientRect(); p.style.transition = 'none'; const r = p.getBoundingClientRect(); p.style.transition = ''; if (!r.width) return;
  const n = el(`<div class="puck bx fly ${kind(b)}" aria-hidden="true" style="--c:${tone(b)};left:${r.left - s.left}px;top:${r.top - s.top}px;right:auto;width:${r.width}px;transition:none">${esc(nameOf(b))}</div>`), dx = from.left - r.left, dy = from.top - (a.top + app.clientHeight - sheet.offsetHeight + sheet._y.x + r.top - s.top); sheet.append(n); p.style.visibility = 'hidden';
  mv(n, [{ transform: `translate(${dx}px,${dy}px)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], 430, '--move').then(() => { p.style.visibility = ''; n.remove(); });
}
function depth(b, fresh, from) {
  openSheet(top_('Deep or shallow?', `${esc(nameOf(b))}, ${clock(b.s)} to ${clock(b.e)}`, '') + padHtml(b) + `<div class="row">${fresh ? '<button class="btn f" data-a="rm">Remove</button>' : ''}<button class="btn go f" data-a="ok">Done</button></div>`, { d: x => set(x), rm: () => removeBox(b, fresh), ok: () => { fire('depth', b); done(b); } }, b); const set = padOn(b); flyIn($('#puck'), from, b);
}
function done(b) { closeSheet(); Meets.last = null; page?.sync(); if (S.tab !== 'today' && !weekView) again(); fire('saved', b); }
/* a start on any 5 minutes, a length in 30-minute steps */
const hhmm = h => clock(h).padStart(5, '0'), unclock = (v, was) => { const [a, b] = v.split(':').map(Number); return v ? sameDay(r5(a + b / 60)) : was; };
const showS = h => { const n = $('#st'), t = clock(h), d = unclock(n.textContent, h) > h ? -1 : 1; $('#s').value = hhmm(h); if (n.textContent !== t) { n.textContent = t; roll(n, d); } }, showLen = l => { const n = $('#len'), t = dur(l); if (n.textContent !== t) { n.textContent = t; roll(n); } }, pickS = () => { try { $('#s').showPicker?.(); } catch {} }; // the phone's own clock opens, and the page shows the time the way it does everywhere
const whyNot = (s, e, b) => s < dayFrom() || e > dayFrom() + 24 ? dayFrom() ? 'That runs into another day.' : 'That runs past midnight.' : e - s < least(b) - 1e-6 ? b?.role ? `This is at least ${dur(least(b))}.` : 'A box is at least 30 minutes.' : prayerAt(s, e) || 'Another box is already there.';
const timeRows = (s, e, by = 30) => `<div class="stack"><div class="row sp"><span>Starts</span><div class="step"><button data-a="s" data-v="-1" aria-label="5 minutes earlier">−</button><label class="tin"><b class="num" id="st">${clock(s)}</b><input type="time" step="300" id="s" aria-label="Start" value="${hhmm(s)}"></label><button data-a="s" data-v="1" aria-label="5 minutes later">+</button></div></div><div class="row sp"><span>Length</span><div class="step"><button data-a="len" data-v="-1" aria-label="${by} minutes shorter">−</button><b class="num" id="len">${dur(e - s)}</b><button data-a="len" data-v="1" aria-label="${by} minutes longer">+</button></div></div></div>${clashRow()}`;
function editBox(b) {
  if (!b) return; if (b.k === 'pray') return praySheet(b); fire('tapped'); const t = task(b.t), by = least(b); if (!t && !b.role && b.t !== 'away' && S.tour < 0) return chooseTask(b); // a box from a routine has a name already
  Meets.gone(); const mt = new Meeting(+Object.keys(S.plan).find(k => S.plan[k].includes(b)), b), home = [b.s, b.e]; let want = null; // the others are measured from where they were when the sheet opened, so going back brings them back
  const turn = (ds, dl) => { const s = r5(b.s + ds), e = r5(b.e + ds + dl); want = [s, e, ds ? undefined : s]; put_(ds); };
  const put_ = (ds, clip) => { let [s, e, from] = want, r = e - s > least(b) - 1e-6 ? mt.try(s, e, from) : { why: 'short' }; if (clip) while (!r.ok && from !== undefined && e - by > home[1] + 1e-6) r = mt.try(s, e = r5(e - by), from); // another way may not reach as far
    if (!r.ok) { showS(b.s); const other = r.b && WAYS.some(w => mt.try(s, e, from, w).ok); clash(r.b ? meetWords(r) + '.' : whyNot(s, e, b), other); return mv($(ds ? '#s' : '#len'), [{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200); } b.s = s; b.e = e; mt.show(r); clash(r.moves.length ? meetWords(r) + '.' : '', r.moves.length); showS(s); showLen(e - s); $('.top p', sheet).textContent = span(b); page?.sync(); };
  openSheet(top_(esc(nameOf(b)), span(b), '') + (t && !t.rest ? padHtml(b) : '') + colorRow(b) + timeRows(b.s, b.e, Math.round(by * 60)) + `<div class="row" style="margin-top:6px"><button class="btn f" data-a="rm">Remove</button><button class="btn f" data-a="ch">${b.role ? 'Choose a task' : 'Change task'}</button></div><button class="pinr" role="switch" data-a="pin" data-own aria-checked="${!!b.fix}"><b>Keep at this time</b><i class="swt"></i></button><button class="btn go wide" style="margin-top:8px" data-a="ok">Done</button>`,
    { way: x => { setWay(x.dataset.w); Meets.slide(x.parentNode, x.dataset.w); if (want) { mt.show(null); [b.s, b.e] = home; put_(want[2] === undefined, true); } }, pin: x => { const on = !b.fix; if (on) b.fix = 1; else delete b.fix; x.setAttribute('aria-checked', on); hum(on ? 14 : 6); page?.sync(); }, bye: () => { if (mt.on && S.tour < 0) toast(meetWords(mt.r) + '.', () => { mt.show(null); [b.s, b.e] = home; page?.sync(); }); },
     d: x => set?.(x), s: x => turn(x.dataset.v / 12, 0), len: x => turn(0, x.dataset.v * by), rm: () => { mt.show(null); removeBox(b); fire('closed'); }, ch: () => chooseTask(b), col: () => colorSheet(paintOf(b), () => editBox(b)), ok: () => { done(b); fire('closed'); } }, b);
  const set = t && !t.rest ? padOn(b) : null; $('#s').onclick = pickS; $('#s').onchange = () => turn(unclock($('#s').value, b.s) - b.s, 0);
}
function addByHand() {
  page?.drop(); const o = dayFrom(); let s = Math.max(9, o); while (s < o + 23.5 && !free(s, s + .5)) s = r5(s + 1 / 12); let n = free(s, s + 1) ? 1 : .5;
  const mt = new Meeting(S.day), look = w => { const r = mt.try(s, r5(s + n), undefined, w); return r.ok ? { s, e: r5(s + n), r } : { no: r }; };
  const set = (a, l) => { s = r5(Math.max(o, Math.min(o + 23.5, a))); n = Math.max(.5, l); showS(s); showLen(n); const q = look(way_()), r = q.r || q.no; $('#okb').disabled = !r.ok; clash(r.ok ? r.moves.length ? meetWords(r) + '.' : '' : r.b ? meetWords(r) + '.' : whyNot(s, s + n), r.moves.length || r.b && WAYS.some(w => look(w).r)); };
  openSheet(top_('Add a box', 'The same as a glide, by hand') + timeRows(s, s + n) + `<button class="btn go wide" id="okb" data-a="ok">Choose the task</button><button class="btn wide" style="margin-top:8px" data-a="fill">Fill my day for me</button>`,
    { s: x => set(s + x.dataset.v / 12, n), len: x => set(s, n + x.dataset.v / 2), way: x => { setWay(x.dataset.w); Meets.slide(x.parentNode, x.dataset.w); set(s, n); }, ok: () => { const b = box(s, s + n, null, 0), l = Object.fromEntries(WAYS.map(w => [w, look(w)])); mt.show(l[way_()].r); S.boxes.push(b); Meets.offer(mt, b, l, () => { S.plan[mt.n] = S.plan[mt.n].filter(x => x !== b); }); page?.sync(); chooseTask(b, true); }, fill: () => { const was = S.boxes, d = S.day, l = fillPlan(d).filter(n => free(n.s, n.e)); closeSheet(); if (!l.length) return toast(d === TODAY ? 'Nothing more fits in the workday that’s left.' : 'The workday is already full.'); S.boxes = was.concat(l); page?.sync(); toast('Deep work first, then the rest.', () => { S.plan[d] = was; page?.sync(); }); } });
  $('#s').onclick = pickS; $('#s').onchange = () => set(unclock($('#s').value, s), n);
}
