/* ---------- the first day, told as a story ----------
   A new person goes through one day of theirs, from breakfast to the evening. Each scene says one thing and asks for one thing, and whatever they answer
   happens in the real app. Nothing is put on their day that they didn't put there or say.

   One screen carries it all. The words stand in the sky. Under them lies the day as one line, with the boxes made so far, and the light stands over the hour
   the story is at. Answers are below. For something done live, the lower part lifts like a curtain, and the real page is already there under it.

   A scene: { id, hour, h, p, a: html of the answers, f: html of the button, on: { name: (value, button) => ... }, enter, leave, when }
     live scenes add: live: true, see: () => hour that must be on the page, heard: { event: fn }, show: fn for "Do it for me", demo: go => a movement the light repeats
   h, p, a and f may be functions. Buttons carry data-y="name" and data-v="value". on.next goes to the next scene
   Story.play(scenes, { end }) runs any list like this, so the later chapters use the same stage. No AI here: every word is written, and rules pick between them */
const Story = (() => {
const R = el(`<section id="story" aria-label="Your first day"><div class="st-sky"><i></i><i></i></div><div class="st-ground"></div>
  <div class="st-top"><button class="ic" data-y="back" aria-label="Back"><svg width="20" height="20" viewBox="0 0 22 22"><path d="M14 4l-7 7 7 7"/></svg></button><b class="st-k num"></b><button class="link" data-y="skip">Skip</button></div>
  <div class="st-w" aria-live="polite"><div><h2></h2><p></p></div></div><div class="st-row"><button class="st-do" data-y="show">Do it for me</button></div>
  <div class="st-band"></div><div class="st-day"><div class="st-spot"></div><div class="st-ticks num" aria-hidden="true"></div></div><div class="st-a"></div><div class="st-f"></div></section>`);
const bits = el('<div id="st-bits" aria-hidden="true"></div>'), edge = el('<i id="st-edge" aria-hidden="true"></i>'); app.append(R, edge, bits); R.inert = true;
const [sky, ground, top, words, row, band, dayBar, ans, foot] = R.children, spot = $('.st-spot', R), kEl = $('.st-k', R), Q = new Spring(0, SP.soft, .4);
let list = [], at = -1, opt = {}, on = false, live = false, hour = 8, trail = [], busy = false, liveH = 0, turn_ = 0, hands = 0, idleT = 0, drag = null;
const D = {}; // what the person said, for the scenes that come after
const val = x => typeof x === 'function' ? x() : x, cur_ = () => list[at], full = () => app.clientHeight, here = n => { const r = n.getBoundingClientRect(), a = app.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; };

/* ---------- the sky of the hour. Two layers, so one light fades into the next. The words and the answers take their colors from the same hour ---------- */
let face = 0; function paint(h, quick) {
  hour = h; const P = skyPlace(), z = zone(TODAY), l = Sun.light(TODAY, h, P, z), a = Sun.high(TODAY, h, P, z), g = Sun.glow(a, 0), c = k => Sun.hex(l.c[k]);
  for (const k of ['bg', 'raise', 'soft', 'line', 'ink', 'mute']) R.style.setProperty('--' + k, c(k)); for (const n of [R, bits]) { n.style.colorScheme = l.dark ? 'dark' : 'light'; n.style.setProperty('--bg', c('bg')); n.style.setProperty('--soft', c('soft')); n.style.setProperty('--line', c('line')); n.style.setProperty('--mute', c('mute')); }
  face ^= 1; const n = sky.children[face], o = sky.children[face ^ 1]; n.style.background = `radial-gradient(90% 60% at 82% 60%,rgb(${g.c.join(' ')}/${(g.o * .34).toFixed(2)}),transparent 70%),linear-gradient(${c('sky')},${c('sky2')} 62%,${c('bg')})`; n.classList.toggle('night', l.stars > .2);
  sky.append(n); n.style.opacity = 1; mv(n, [{ opacity: 0 }, { opacity: 1 }], quick ? 1 : 900, null).then(() => { if (n === sky.lastChild) o.style.opacity = 0; });
  Light.hour(h); S.now = h; skyPaint('now'); say(clock(h % 24));
}
const say = t => { if (kEl.textContent !== t) { const had = kEl.textContent; kEl.textContent = t; if (had) roll(kEl); } };

/* ---------- the day as one line, and the light above it ---------- */
const from = () => S.who?.salah ? 3 : 4, place_x = h => { const r = here(spot); return r.x + ((h - from()) / 24) * r.w; };
function spotOf(h) { // where the sun stands at that hour, or the moon: how high it really is, as far as the band is high
  const P = skyPlace(), z = zone(TODAY), D_ = Sun.day(TODAY, P, z), a = Sun.high(TODAY, h, P, z), most = Math.max(20, Sun.high(TODAY, D_.noon, P, z)), b = here(band), low = b.y + b.h - 20, tall = b.h - 58, k = a > -4 ? Math.max(0, a) / most : Math.min(1, (-a - 4) / 24) * .72;
  return [place_x(h), low - tall * k];
}
const ticks = () => { $('.st-ticks', R).innerHTML = [6, 12, 18, 24].map(h => `<span style="left:${((h - from()) / 24 * 100).toFixed(2)}%">${h % 24}:00</span>`).join(''); };
const toHour = async (h, ms = 0) => { // the light walks to another hour, and the clock with it
  if (!ms || calm()) { paint(h); return Light.to(...spotOf(h)); } const a = hour, t0 = performance.now(), me = turn_; let k = -1; await new Promise(res => { const f = () => { const u = Math.min(1, (performance.now() - t0) / ms), v = u * u * (3 - 2 * u), x = a + (h - a) * v; Light.to(...spotOf(x), { now: 1 }); Light.hour(x); const q = Math.round(x * 4); if (q !== k) { k = q; kEl.textContent = clock(q / 4 % 24); } u < 1 && me === turn_ ? requestAnimationFrame(f) : res(); }; f(); }); if (me === turn_) paint(h);
};
/* the boxes: pieces on the line, or in their places on the page. The same objects all the way */
const bit = new Map(); let ver = 0, fly = false, landed = null;
function pieces(to = 'line') {
  ver++; const r = here(spot), l = on ? S.boxes : [], have = new Set(l.map(b => b.id)), pg = to === 'page' && $('#page', pane), clip = pg && here(pg);
  for (const b of l) {
    let p = bit.get(b.id), fresh = !p; if (fresh) { p = { n: el('<div class="bx"><span></span></div>'), s: new Shape(SP.move) }; bits.append(p.n); bit.set(b.id, p); }
    const w = Math.max(4, (b.e - b.s) / 24 * r.w - 1.5), t0 = [r.x + (b.s - from()) / 24 * r.w, r.y, w, r.h]; let t = t0, o = 1; if (pg) { const q = $(`[data-b="${b.id}"]`, pane), z = q && here(q); if (z && z.w && z.y < clip.y + clip.h && z.y + z.h > clip.y) t = [z.x, z.y, z.w, z.h]; else o = 0; }
    p.n.className = 'bx ' + kind(b) + (pg ? ' big' : ''); p.n.style.setProperty('--c', hueB(b)); if (b.key) p.n.dataset.q = b.key[0]; $('span', p.n).textContent = nameOf(b);
    if (fresh) { const q = !pg && p.seat; void q; p.s.put(...(pg ? t0 : [t[0] + t[2] / 2, t[1] - 26, 2, t[3]])); p.s.o.set(0); } p.gone = false; p.to = t; p.s.at(ver, ...t, SP.move); p.s.o.go(o);
  }
  for (const [k, p] of bit) if (!have.has(k)) { p.gone = true; p.to = [p.s.x + p.s.w / 2, p.s.y, 1, p.s.h]; p.s.at(ver, ...p.to, SP.move); p.s.o.go(0); } fly_();
}
function seat() { // they start where the page has them, before the curtain comes down again
  const pg = $('#page', pane); if (!pg || S.tab !== 'today') return; const c = here(pg); for (const b of S.boxes) { const q = $(`[data-b="${b.id}"]`, pane), z = q && here(q); if (!z?.w) continue; let p = bit.get(b.id); if (!p) { p = { n: el('<div class="bx"><span></span></div>'), s: new Shape(SP.move) }; bits.append(p.n); bit.set(b.id, p); } p.s.put(z.x, z.y, z.w, z.h); p.s.o.set(z.y < c.y + c.h && z.y + z.h > c.y ? 1 : 0); }
}
function fly_() {
  if (fly) return; fly = true; flow(dt => { let m = false; for (const [k, p] of bit) { const s = p.s; m = s.step(dt) || m; s.at(ver, ...p.to); const o = s.o.x, y = p.n.style; if (p.gone && o < .02) { p.n.remove(); bit.delete(k); continue; } y.visibility = o > .02 ? 'visible' : 'hidden'; y.opacity = o.toFixed(2); y.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; y.width = s.w.toFixed(1) + 'px'; y.height = s.h.toFixed(1) + 'px'; } fly = !!m; if (!m && landed) { const f = landed; landed = null; f(); } return fly; });
}
const page_ = on_ => { app.classList.toggle('landing', !on_); bits.classList.toggle('off', on_); }; // either the page has the boxes, or the pieces have them

/* ---------- the curtain ---------- */
let cur_run = false; const cut = () => { const H = full(), q = Q.x; R.style.clipPath = q > H - .5 ? '' : `inset(0 0 ${(H - q).toFixed(1)}px 0)`; edge.style.transform = `translateY(${q.toFixed(1)}px)`; edge.style.opacity = q > H - 1 || q < 1 ? 0 : 1; };
const curtain = to => new Promise(res => { Q.go(to); if (calm()) Q.set(to); if (cur_run) { cur_run.push(res); return; } const w = cur_run = [res]; flow(dt => { const m = Q.step(dt); cut(); if (!m) { cur_run = false; w.forEach(f => f()); } return !!m; }); });
if (globalThis.ResizeObserver) new ResizeObserver(() => { if (!on) return; const t = full() < 520; if (t !== R.classList.contains('tight')) { R.classList.toggle('tight', t); if (live) fit(); } if (!live) { Q.set(full()); cut(); ver++; for (const [k, p] of bit) p.s.key = null; place(); } else cut(); }).observe(app);
const place = () => { pieces('line'); if (!drag) Light.to(...lightAt()); }, lightAt = () => cur_()?.big ? [app.clientWidth / 2, here(ground).y] : spotOf(hour), park = () => { const r = here(kEl); return [r.x - 22, r.y + r.h / 2]; };

/* ---------- one scene after another ---------- */
const keepNow = () => ({ at, plan: Object.fromEntries(daysFrom(TODAY).map(n => [n, S.plan[n].map(b => ({ ...b }))])), tasks: TASKS.map(t => ({ ...t })), who: S.who && { ...S.who }, d: { ...D }, day: S.day });
const next = () => { let i = at + 1; while (i < list.length && list[i].when && !list[i].when()) i++; if (i >= list.length) return finish(true); trail.push(list[at]?.live && entry || keepNow()); scene(i, 1); }; // back into a live scene finds it as it was before the box was made
const back = () => { const t = trail.pop(); if (!t) return; closeSheet(); [other, ask].forEach(n => { if (n.classList.contains('on')) { n.classList.remove('on', 'ask'); n.inert = true; } }); run++; I.f = null; I.size = ''; isle.style.visibility = 'hidden'; TASKS.splice(0, 99, ...t.tasks); S.who = t.who; for (const k in D) delete D[k]; Object.assign(D, t.d); for (const n in t.plan) S.plan[n] = t.plan[n]; S.day = t.day; scene(t.at, -1); };
function part(n, html, dir) { // what was there leaves, what comes comes from the way you go
  if (n._h === html && !n.childElementCount === !html) return; n._h = html; if (n.childElementCount && !calm() && n.offsetWidth) { const g = n.cloneNode(true), r = here(n); g.inert = true; g.className += ' st-old'; Object.assign(g.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); R.append(g); g.scrollTop = n.scrollTop; mv(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-26 * dir}px)` }], 160, null).then(() => g.remove()); }
  n.innerHTML = html; n.scrollTop = 0; if (html) mv(n, [{ opacity: 0, transform: `translateX(${26 * dir}px)` }, { opacity: 1, transform: 'none' }], 400, '--move', 40);
}
function speak(h, p, dir = 1) { const w = words.firstChild, k = h + '|' + p; if (w._k === k) return; const had = w._k; w._k = k; const put = () => { $('h2', w).innerHTML = h; $('p', w).innerHTML = p || ''; }; if (had) turn(w, put, dir); else put(); if (live && Q.to < full()) fit(); }
async function scene(i, dir) {
  const was = list[at], s = list[i], me = ++turn_, wasLive = live; if (was) was.leave?.(); at = i; busy = auto = false; Light.still(); clearTimeout(idleT); unhint(); live = !!s.live; drag = null;
  if (wasLive && !live) { closeSheet(); seat(); page_(false); } R.classList.toggle('live', live); R.classList.toggle('hello', !!s.big); R.classList.toggle('low', !!s.low); R.dataset.s = s.id; top.children[0].style.visibility = trail.length ? 'visible' : 'hidden'; $('[data-y=skip]', R).style.visibility = s.big ? 'hidden' : 'visible'; row.inert = !live; $('.st-do', R).hidden = !s.show; if (opt.key === 'day' && !s.big) store('dw-story', draft());
  s.before?.(); entry = live ? keepNow() : null; speak(val(s.h), val(s.p), dir); const h = val(s.hour); if (h != null && Math.abs(h - hour) > 1e-6 || dir === 0) paint(h ?? hour, dir === 0);
  if (!live) { part(ans, val(s.a) || '', dir); part(foot, val(s.f) || '', dir); ticks(); pieces('line'); if (!s.free) Light.to(...lightAt(), { k: s.big ? 2.6 : 1, now: dir === 0 }); if (Q.to !== full()) curtain(full()); s.enter?.(); return; }
  /* live: the page gets ready under the curtain first */
  measure(); const setH = () => app.style.setProperty('--ch', liveH + 'px'), stays = wasLive && s.see && S.tab === 'today' && S.sub.today === 'plan' && page && !s.fresh; stays ? glideMain(setH) : setH();
  if (s.see) { if (!stays) { S.at = val(s.see); S.whole = false; go('today', 'plan', true); } else if (dir < 0) page.sync(); } s.under?.(); part(ans, '', dir); part(foot, '', dir);
  if (s.see && !wasLive) { page_(false); landed = () => me === turn_ && page_(true); pieces('page'); setTimeout(() => landed && me === turn_ && (landed(), landed = null), 900); } else page_(true);
  const o = curtain(liveH); s.enter?.();
  if (stays) { await wait(60); if (me !== turn_) return; if (look_(val(s.see))) { hop(); await wait(calm() ? 0 : 480); if (me !== turn_) return; } } // the page first takes its new height, which would stop a scroll that has begun
  s.demo && s.see ? Light.to(...onPage(val(s.see) + .4)) : hop(); await Promise.race([o, wait(700)]); if (me !== turn_) return; demo();
}
/* aside, beside the clock. It goes out here and comes up there, so it never crosses the words */
let hopT = 0, auto = false, autoT = 0, entry = null; // auto: the app is doing it for them, so nothing needs showing
 const hop = () => { clearTimeout(hopT); Light.away(); const me = turn_; hopT = setTimeout(() => on && live && me === turn_ && !Light.on && Light.to(...park(), { k: .55 }), 200); };
const measure = () => { row.style.top = words.offsetTop + words.offsetHeight + 'px'; return liveH = row.offsetTop + row.offsetHeight; }, fit = () => { const was = liveH; if (measure() === was) return; glideMain(() => app.style.setProperty('--ch', liveH + 'px')); curtain(liveH); };
const look_ = h => { const P = $('#page', pane), g = page?.geometry(); if (!P || !g || g.whole) return false; const y = Math.max(0, Math.min(g.T - g.H, g.at(h) - g.H * .3)), far = Math.abs(y - P.scrollTop) > 30; P.scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' }); return far; };
/* the light shows what to do until the person does something themselves. When nothing happens for a while, it shows it again */
function demo(after = 0) { clearTimeout(idleT); const s = cur_(), me = turn_; if (auto) return; idleT = setTimeout(() => { if (auto || me !== turn_ || !live || !s.demo || hands) return; Light.loop(ok => s.demo(() => ok() && me === turn_), 1500); }, after); }
app.addEventListener('pointerdown', e => { if (!on || !live || R.contains(e.target)) return; hands = 1; Light.still(); clearTimeout(idleT); hop(); }, true);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (!hands) return; hands = 0; if (on && live) demo(4200); }, true);
/* a place on the page, as the finger would find it */
const onPage = (h, u = .56) => { const P = $('#page', pane), g = page?.geometry(); if (!P || !g) return park(); const r = here(P); return [r.x + r.w * u, r.y + g.at(h) - P.scrollTop]; };
/* what the page says: a double tap, a box, an answer */
const heard = (ev, d) => { const s = cur_(); if (ev === 'made') { Light.still(); clearTimeout(idleT); hop(); } if (ev === 'cancel' || ev === 'removed') auto = false; if (ev === 'removed' && live && !s.heard?.removed) { speak(val(s.h), val(s.p)); demo(900); } return s?.heard?.[ev]?.(d); }; // true: the scene does the rest itself
{ const a = fire; fire = (ev, d) => on ? heard(ev, d) : a(ev, d); }

R.addEventListener('click', e => {
  const b = e.target.closest('[data-y]'); if (!b || b.closest('.st-old') || !on) return; const k = b.dataset.y, s = cur_(); if (k === 'back') return back(); if (k === 'skip') return opt.skip ? opt.skip() : finish(false); if (k === 'show') { if (auto && performance.now() - autoT < 4000) return; auto = true; autoT = performance.now(); Light.still(); clearTimeout(idleT); return s.show?.(); }
  if (busy) return; if (s.on?.[k]) return s.on[k](b.dataset.v, b); if (k === 'next') next();
});
const pickOne = (b, then) => { // an answer lights up, then the story goes on. Until then another one can be picked
  $$('.opt', ans).forEach(n => n.setAttribute('aria-pressed', n === b)); hum(10); clearTimeout(pickOne.t); const me = turn_; pickOne.t = setTimeout(() => me === turn_ && (then ? then() : next()), calm() ? 120 : 420);
};
/* the light can be pulled along the day. o: { lo, hi, by, set(h) } */
const pull = o => { const pt = e => { const r = here(spot), a = app.getBoundingClientRect(), h = from() + (e.clientX - a.left - r.x) / r.w * 24; return Math.max(o.lo, Math.min(o.hi, Math.round(h / o.by) * o.by)); };
  const move = e => { if (!drag) return; const h = pt(e); if (h !== drag.h) { drag.h = h; hum(5); o.set(h); say(clock(h)); Light.hour(h); } Light.to(...spotOf(h)); }; const el_ = [band, dayBar]; el_.forEach(n => { n.onpointerdown = e => { drag = { h: null }; try { n.setPointerCapture(e.pointerId); } catch {} move(e); }; n.onpointermove = move; n.onpointerup = n.onpointercancel = () => { if (!drag) return; const h = drag.h; drag = null; if (h != null) paint(h); }; }); return () => el_.forEach(n => { n.onpointerdown = n.onpointermove = n.onpointerup = n.onpointercancel = null; }); };

/* ---------- beginning and end ---------- */
const draft = () => JSON.stringify({ at: list[at]?.id, day: S.day, d: D, who: S.who, boxes: S.boxes.filter(b => b.k !== 'pray'), tasks: TASKS }); // an unfinished day waits on the phone, until it's done or skipped
function play(l, o = {}) {
  list = l; opt = o; at = -1; trail = []; on = true; live = false; quiet(); lesson = null; LIST = [{ id: 'story' }]; S.tour = 0; hands = 0; app.classList.add('telling'); R.classList.add('on'); R.inert = false; bits.classList.remove('off'); app.classList.add('landing');
  if (o.from === undefined) { Q.set(full()); cut(); if (!o.first) mv(R, [{ opacity: 0 }, { opacity: 1 }], 300, null); } hour = o.hour ?? hour; let i = o.at ? Math.max(0, l.findIndex(s => s.id === o.at)) : 0; while (l[i].when && !l[i].when()) i++; scene(i, 0);
}
async function finish(done) { // the sky lifts, and the app is there with the day in it
  if (!on) return; const me = ++turn_, o = opt; cur_()?.leave?.(); clearTimeout(idleT); Light.still(); closeSheet(); [other, ask].forEach(n => { n.classList.remove('on', 'ask'); n.inert = true; }); S.tour = -1; on = false; onTime(); await o.before?.(done); S.at = o.see?.() ?? S.at; S.whole = !!o.whole;
  live = false; app.classList.remove('telling'); app.style.setProperty('--ch', '0px'); skyPaint('now'); go(o.tab?.[0] || 'today', o.tab?.[1] || 'plan', true); if (S.tab === 'today' && S.sub.today === 'plan' && !S.whole) { on = true; landed = () => { page_(true); on = false; clear(); }; pieces('page'); on = false; setTimeout(() => { if (landed) { const f = landed; landed = null; f(); } }, 1000); } else { page_(true); clear(); }
  R.inert = true; Light.home($('.head [data-m=help]')); await curtain(0); if (me !== turn_) return; R.classList.remove('on'); minute(); o.end?.(done);
}
const clear = () => { for (const p of bit.values()) p.n.remove(); bit.clear(); };
return { play, next, back, finish, scene: id => scene(list.findIndex(s => s.id === id), 1), speak, paint, toHour, pieces, demo, onPage, pickOne, pull, park, part, D, R, here, spotOf, get on() { return on; }, cur: () => cur_(), get key() { return opt.key; }, get id() { return cur_()?.id; }, get live() { return live; }, get hour() { return hour; }, get day() { return S.day; } };
})();
