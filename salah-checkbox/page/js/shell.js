/* ---------- screens: four tabs, with small tabs inside each ---------- */
const NAV = { today: ['Today', { plan: 'Plan', now: 'Now', todo: 'To-dos', journal: 'Journal' }], week: ['Week', { plan: 'Plan', review: 'Review', next: 'Next week' }], month: ['Month', { plan: 'Plan', year: 'Year', events: 'Events' }], stats: ['Analytics', { compare: 'Compare', weekly: 'Weekly', monthly: 'Monthly' }], goals: ['Goals', { season: 'Season', projects: 'Projects' }] };
const headDay = n => { const t = `${FULL[wd(n)]} ${dname(n)}`; return t.length > 18 ? `${FULL[wd(n)].slice(0, 3)} ${dname(n)}` : t; }; // the whole date has to fit beside the buttons
const WHEN = { today: () => headDay(TODAY), month: () => S.sub.month === 'events' ? 'Yours and the holidays' : String(mY(S.mon)), stats: () => S.sub.stats === 'weekly' ? weekName(S.rw) : S.sub.stats === 'monthly' ? `${mName(S.rm)} ${mY(S.rm)}` : headDay(TODAY), goals: () => 'This season' };
const HELP = {}; // each feature adds its own ? help beside its screen: a title, short lines, and 1 when Show me has a demonstration
const HOPS = {}; // a small tab that moves in its own way, by 'tab.from.to'
const MOMENTS = []; // and its own entries for the menu's Try a moment: [name, what to do]
function stepDay(d) { // the arrows: a day earlier or later, or a week
  if (S.tab === 'stats') return turnReport(d);
  if (S.tab === 'week') { const w = S.week + d * 7; if (page?.turn) return page.turn(w); S.week = w; go('week', 'plan', true, d); } else if (S.tab === 'month') { if (S.sub.month === 'year') { S.mon += d * 12; return go('month', 'year', true, d); } S.mon += d; if (!monthTurn?.(d)) go('month', 'plan', true, d); } else { const n = S.day + d; const j = S.sub.today === 'journal'; if (j && (n > TODAY || n < S.since)) return; S.day = n; go('today', j ? 'journal' : 'plan', true, d); }
}
const pane = $('#pane'), V = {}; let offPage = null;
const FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ORDER = ['today', 'week', 'month', 'stats', 'goals'], place_ = () => ORDER.indexOf(S.tab) * 10 + Object.keys(NAV[S.tab][1]).indexOf(S.sub[S.tab]);
let touched = [50, 50]; app.addEventListener('pointerdown', e => { const q = pane.getBoundingClientRect(); if (q.width) touched = [(e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100]; }, true);
/* From one screen to another. What stands on both screens stays the same object: a box flies from its old place to its new one and changes shape
   on the way, a day grows out of its column or cell and folds back into it, and only the rest gives way.
   A screen takes part by marking its things: data-b="box id" or data-same="any name" on anything that also stands elsewhere */
const TWIN = '[data-b],[data-same]', NEST = '.mday[data-d],.wc[data-d],.ym[data-m_]', CLIP = '#page,#ng,[data-clip]';
const under = el('<div id="under" aria-hidden="true"></div>'), over_ = el('<div id="over" aria-hidden="true"></div>'); pane.after(under, over_);
const wholeKey = () => S.tab === 'today' ? 'd' + S.day : S.tab === 'month' && S.sub.month === 'plan' ? 'm' + S.mon : ''; // the day or the month that fills the screen
let scene_ = { key: '', whole: '' };
function twins() { // where everything that could stand on two screens is now, the part of it that can be seen
  const F = over_.getBoundingClientRect(), C = new Map(), l = new Map(); if (!F.width) return l;
  for (const n of pane.querySelectorAll(TWIN + ',' + NEST)) {
    const nest = n.matches(NEST), id = nest ? n.dataset.d ? 'd' + n.dataset.d : 'm' + n.dataset.m_ : n.dataset.same || n.dataset.b; if (l.has(id)) continue; const c = n.closest(CLIP) || pane; let q = C.get(c); if (!q) C.set(c, q = c.getBoundingClientRect());
    const r = n.getBoundingClientRect(), x = Math.max(r.left, q.left, F.left), y = Math.max(r.top, q.top, F.top), w = Math.min(r.right, q.right, F.right) - x, h = Math.min(r.bottom, q.bottom, F.bottom) - y; if (w < 3 || h < 2) continue;
    l.set(id, { n, nest, x: x - F.left, y: y - F.top, w, h, X: x, Y: y, sc: n.closest('#page') || pane });
  }
  return l;
}
function skin(t, host = pane) { // how it looks: its colors, its edge and its words, each with its place
  const c = getComputedStyle(t.n), L = []; let o = 1; for (let p = t.n; p && p !== host && p !== app; p = p.parentElement) o *= +getComputedStyle(p).opacity;
  if (!t.nest) for (const n of t.n.querySelectorAll('span,em,small')) { const w = n.textContent.trim(); if (!w || n.childElementCount || L.length > 2) continue; const q = n.getBoundingClientRect(), s = getComputedStyle(n), k = n.offsetHeight ? q.height / n.offsetHeight : 0; if (!k || +s.opacity < .3 || s.visibility === 'hidden') continue; const pl = parseFloat(s.paddingLeft) || 0, pt = parseFloat(s.paddingTop) || 0, pr = parseFloat(s.paddingRight) || 0; L.push({ w, x: q.left - t.X + pl * k, y: q.top - t.Y + pt * k, k, fs: parseFloat(s.fontSize), one: n.offsetHeight - pt < parseFloat(s.lineHeight) * 1.6, st: { width: Math.ceil(n.offsetWidth - pl - pr + 1) + 'px', font: `${s.fontWeight} ${s.fontSize}/${s.lineHeight} ${s.fontFamily}`, color: s.color, textAlign: s.textAlign } }); }
  return { o, r: parseFloat(c.borderRadius) || 0, bg: { backgroundColor: c.backgroundColor, backgroundImage: c.backgroundImage, boxShadow: c.boxShadow, ...(parseFloat(c.borderTopWidth) ? { border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}` } : {}) }, L };
}
const bare_bg = c => /, 0\)$|\/ 0\)$|transparent/.test(c), flock = new Map(), mix_ = (a, b, k) => a + (b - a) * k, unit = v => Math.max(0, Math.min(1, v)); let aloft = false;
class Flier { // one thing on its way from its old place to its new one. Caught half way, it turns to the next place with the speed it has
  constructor() { this.n = el('<div class="fl"><i></i><i></i></div>'); this.q = new Shape(SP.fly); this.q.d.forEach(q => { q.eps = .35; }); this.k = new Spring(0, SP.fly, .004); }
  aim(a, A, b, B) {
    const [i, j] = this.n.children, same = JSON.stringify(A.bg) === JSON.stringify(B.bg); this.b = b; this.A = A; this.B = B; this.s0 = b.sc.scrollTop; if (this.q.key === null) this.q.put(a.x, a.y, a.w, a.h, 0); this.k.set(0).go(1); this.turn = (this.turn || 0) + 1;
    i.style.cssText = j.style.cssText = ''; Object.assign(i.style, same ? B.bg : A.bg); Object.assign(j.style, B.bg); j.style.display = same ? 'none' : ''; this.j = same ? null : j; this.out = !same && bare_bg(B.bg.backgroundColor); while (this.n.children[2]) this.n.lastChild.remove();
    const word = (l, x) => { const n = document.createElement('b'); n.textContent = l.w; Object.assign(n.style, l.st, { whiteSpace: l.one ? 'nowrap' : 'normal' }); this.n.append(n); return { n, ...x }; }, left = [...B.L];
    this.w = A.L.map(l => { const z = left.findIndex(q => q.w === l.w && q.one && l.one && q.st.color === l.st.color); if (z < 0) return word(l, { a: l, b: l, out: 1 }); const [m] = left.splice(z, 1); return word(m, { a: { ...l, k: l.k * l.fs / m.fs }, b: m }); }).concat(left.map(l => word(l, { a: l, b: l, in: 1 }))); // the same words are the same object too
    b.n.style.opacity = 0; this.draw(); return this;
  }
  draw(up = 0) {
    const q = this.q, k = unit(this.k.x), s = this.n.style; q.at(this.turn, this.b.x, this.b.y + up, this.b.w, this.b.h, SP.fly); s.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; s.width = q.w.toFixed(1) + 'px'; s.height = q.h.toFixed(1) + 'px'; s.borderRadius = mix_(this.A.r, this.B.r, k).toFixed(1) + 'px'; s.opacity = (mix_(this.A.o, this.B.o, k) * (this.veil ? 1 - unit((k - .12) / .5) : 1)).toFixed(3); if (this.j) this.j.style.opacity = k.toFixed(3); if (this.out) this.n.firstChild.style.opacity = (1 - k).toFixed(3); // its new look has no fill, so the old fill has to go
    for (const w of this.w) { const p = w.out || w.in ? 1 : k; w.n.style.transform = `translate(${mix_(w.a.x, w.b.x, p).toFixed(1)}px,${mix_(w.a.y, w.b.y, p).toFixed(1)}px) scale(${mix_(w.a.k, w.b.k, p).toFixed(3)})`; if (w.out) w.n.style.opacity = ((w.a.o ?? 1) * unit(1 - k * 3.4)).toFixed(2); if (w.in) w.n.style.opacity = unit(k * 2.4 - 1.2).toFixed(2); }
  }
  look() { // how it looks at this very moment, so that it can turn to another place without a leap in color, edge or words
    const k = unit(this.k.x), { A, B } = this, n = k < .5 ? A : B, L = this.w.map(w => { const p = w.out || w.in ? 1 : k, l = w.a.st && w.out ? w.a : w.b; return { ...l, x: mix_(w.a.x, w.b.x, p), y: mix_(w.a.y, w.b.y, p), k: mix_(w.a.k, w.b.k, p), o: (l.o ?? 1) * (w.out ? unit(1 - k * 3.4) : w.in ? unit(k * 2.4 - 1.2) : 1) }; }).filter(l => l.o > .05);
    return { o: mix_(A.o, B.o, k), r: mix_(A.r, B.r, k), bg: { ...n.bg, backgroundColor: k <= 0 || k >= 1 || A.bg.backgroundColor === B.bg.backgroundColor ? n.bg.backgroundColor : `color-mix(in srgb, ${B.bg.backgroundColor} ${(k * 100).toFixed(1)}%, ${A.bg.backgroundColor})` }, L };
  }
  step(dt) { const up = this.s0 - this.b.sc.scrollTop, a = this.q.step(dt), b = this.k.step(dt); this.up = up; return a || b; }
  land() { this.b.n.style.opacity = ''; if (this.veil !== undefined) return this.n.remove(); const low = $('#main').dataset.way === 'in'; (low ? mv(this.b.n, [{ opacity: 0, offset: 0 }], 150, null) : mv(this.n, [{ opacity: 1 }, { opacity: 0 }], 110, null)).then(() => this.n.remove()); } // what only stands on the new one, like a handle, comes in softly
}
function soar() { if (aloft) return; aloft = true; flow(dt => { const m = [...flock].map(([id, f]) => [id, f, f.step(dt)]); for (const [id, f, on] of m) { if (on) f.draw(f.up); else { flock.delete(id); f.land(); } } return aloft = flock.size > 0; }); }
function depart() { // the old screen steps out of the way as it is, and remembers where its things stood
  if (calm() || globalThis.__still || !pane.childElementCount) return null; under.style.top = over_.style.top = pane.offsetTop + 'px'; const m = twins(), now_ = where(pane), y = pane.scrollTop, a = $('#page', pane), ya = a?.scrollTop, n = pane.cloneNode(false), box_ = [pane.offsetLeft, pane.offsetTop, pane.offsetWidth, pane.offsetHeight];
  for (const [id, f] of flock) { f.b.n.style.opacity = ''; m.set(id, { ...m.get(id), n: f.b.n, x: f.q.x, y: f.q.y, w: f.q.w, h: f.q.h, X: 0, Y: 0, sc: f.b.sc, f }); }
  const S_ = new Map(); let c = 0; for (const [id, t] of m) if (!t.f && ++c < 60) S_.set(id, t); offPage?.(); offPage = null; n.append(...pane.childNodes); n.classList.add('leaving'); n.inert = true; Object.assign(n.style, { left: box_[0] + 'px', top: box_[1] + 'px', width: box_[2] + 'px', height: box_[3] + 'px', opacity: '', transform: '' }); pane.after(n); n.scrollTop = y; if (a) a.scrollTop = ya;
  $$('.leaving', pane.parentNode).slice(2).forEach(q => q.remove()); return { n, m, now: now_, was: scene_ };
}
function arrive(old, how, page_) { // how is a direction, or a point and a scale: going into something, or out of it. page_ is the next or the last one of the same kind
  if (!old) return slide(pane, {}, { from: { o: 0 } }); const { n, m, now: at0, was } = old, W = over_.offsetWidth, gone = (to, s, fade = SP.gone) => slide(n, to, { from: at0, s, fade }).then(ok => ok && n.remove()); let pairs = 0, into = 0, near = 0;
  const main = $('#main'), here = scene_, F = over_.getBoundingClientRect(), full = { n: pane, nest: 1, x: 0, y: 0, w: F.width, h: F.height, X: F.left, Y: F.top, sc: pane }, used = new Set();
  if (!page_ && F.width) {
    const to = twins(), nest = here.whole && m.get(here.whole), cell = was.whole && to.get(was.whole), changed = here.whole !== was.whole, bare = c => bare_bg(c.backgroundColor), plain = { o: 1, r: 0, bg: { backgroundColor: css('--bg'), backgroundImage: 'none', boxShadow: '0 0 0 1px ' + css('--line') }, L: [] }, l = []; let day = null, crowd = 0; const few = new Set([...S.plan[here.day], ...S.plan[was.day] || []].map(b => b.id)); for (const [id, a] of m) if (!a.nest && to.get(id)) crowd++; crowd = crowd > 12; // of a whole week only one day's boxes fly, or it is a swarm
    const row = (was.key === 'week.plan' && here.key === 'month.plan' ? to : was.key === 'month.plan' && here.key === 'week.plan' ? m : null)?.get('d' + TODAY); if (row) { near = here.key === 'week.plan' ? 1 : -1; how = [50, (row.y + row.h / 2) / F.height * 100, 1]; }
    for (const [id, a] of m) { const b = to.get(id); if (b && !a.nest && !b.nest && (few.has(id) || l.length < 8 && !crowd)) { const f = a.f; l.push([id, a, f ? f.look() : skin(a, n), b, skin(b)]); } } // first look at everything, then change everything
    if (changed && nest?.nest) { day = [nest, skin(nest, n), full, plain]; if (bare(day[1].bg)) day[1].bg = plain.bg; into = 1; } // the day grows out of its column or cell
    else if (changed && cell?.nest) { day = [full, plain, cell, skin(cell)]; if (bare(day[3].bg)) day[3].bg = plain.bg; into = -1; } // and folds back into it
    if (day) l.push(['nest', ...day]);
    for (const [id, a, A, b, B] of l) { const f = flock.get(id) || new Flier(); if (id === 'nest') f.veil = into < 0; else a.n.style.opacity = 0; if (!f.n.isConnected) (id === 'nest' ? under : over_).append(f.n); f.aim(a, A, b, B); if (id === 'nest') b.n.style.opacity = ''; flock.set(id, f); used.add(id); pairs++; }
  }
  for (const [id, f] of flock) if (!used.has(id)) { flock.delete(id); f.b.n.style.opacity = ''; mv(f.n, [{ opacity: getComputedStyle(f.n).opacity }, { opacity: 0 }], 110, null).then(() => f.n.remove()); }
  main.dataset.way = S.tab === 'today' ? 'in' : into < 0 ? 'out' : ''; if (pairs) soar(); // on a day, the line for now and the handles stay above the boxes that come
  const z = Array.isArray(how), d = z ? 0 : Math.sign(how); pane.style.transformOrigin = n.style.transformOrigin = z ? `${how[0]}% ${how[1]}%` : '';
  if (page_) { $$('.leaving', main).forEach(q => { if (q === n) return; if (q._page !== d) return q.remove(); slide(q, { x: -2 * d * W }, { s: SP.page }).then(ok => ok && q.remove()); }); n._page = d; gone({ x: -d * W }, SP.page); return slide(pane, {}, { from: { x: at0.x + d * W, y: 0, k: 1, o: 1, v: { x: at0.v.x || 0 } }, s: SP.page }); }
  if (pairs) { gone({ k: 1 + .12 * near, o: 0 }); return slide(pane, {}, { from: { x: 0, y: 0, k: 1 - .07 * near, o: 0, v: {} }, delay: into > 0 ? 70 : 50 }); }
  if (z) { const k = how[2] < 1 ? 1 : -1; gone({ k: 1 + .1 * k, o: 0 }); return slide(pane, {}, { from: { x: 0, y: 0, k: 1 - .07 * k, o: 0, v: {} }, delay: 40 }); }
  gone({ x: -d * 18, o: 0 }); return slide(pane, {}, { from: { x: d * 26, y: 0, k: 1, o: 0, v: {} }, delay: 40 });
}
function go(tab, sub, still, how) {
  onTime(); const from = place_(), move = how !== undefined || !still, tab0 = S.tab;
  S.tab = tab; if (sub) S.sub[tab] = sub; const s = S.sub[tab], [t, subs] = NAV[tab], key = tab + '.' + s; if (key !== 'today.plan' && !(key === 'today.journal' && S.day < TODAY)) S.day = TODAY; if (key !== 'week.plan') S.week = weekOf(TODAY); if (tab !== 'month') S.mon = mi(TODAY); exampleBar();
  dye(); const other_ = S.day !== TODAY; const evs = tab === 'today' ? eventsOn(S.day).sort((a, b) => !!b.off - !!a.off).map(e => e.n) : [], ev = evs.length > 1 ? `${evs[0]} +${evs.length - 1}` : evs[0] || ''; const way = Array.isArray(how) ? 1 : Math.sign(how ?? (place_() - from)) || 1; for (const [q, w] of [['#h', other_ ? FULL[wd(S.day)] : key === 'month.plan' ? mName(S.mon) : key === 'month.year' ? String(mY(S.mon)) : key === 'month.events' ? 'Events' : t], ['#hs', (other_ ? dname(S.day) : tab === 'week' ? shortWeek(S.week + (s === 'next' ? 7 : 0)) : key === 'month.year' ? 'The whole year' : WHEN[tab]()) + (ev ? (ev.length < 25 ? '\n' : ', ') + ev : '')]]) { const n = $(q), put = () => { n.textContent = w; }; if (n.textContent === w) continue; move && n.textContent ? turn(n, put, way) : put(); }
  $('.head').classList.toggle('ev', !!ev); const old = move ? depart() : null;
  $$('.head [data-m=prev],.head [data-m=next]').forEach(b => { b.hidden = !['today.plan', 'today.journal', 'week.plan', 'month.plan', 'month.year', 'stats.weekly', 'stats.monthly'].includes(key); b.disabled = key === 'today.journal' && (b.dataset.m === 'next' ? S.day >= TODAY : S.day <= S.since); });
  const bar = $('#subs'), tabs_ = [...bar.children].filter(n => n.dataset.u); if (tab === tab0 && tabs_.length === Object.keys(subs).length) tabs_.forEach(b => b.setAttribute('aria-selected', b.dataset.u === s)); // the same small tabs stay where they are
  else { const go_ = move && !calm() && tabs_.length, was_ = go_ && el('<div class="was" aria-hidden="true"></div>'); if (go_) { $$('.was', bar).forEach(n => n.remove()); was_.append(...tabs_); was_.inert = true; } bar.innerHTML = Object.entries(subs).map(([k, n]) => `<button role="tab" data-u="${k}" aria-selected="${k === s}">${n}</button>`).join(''); if (go_) { $$('button', bar).forEach(n => mv(n, [{ opacity: 0 }, { opacity: 1 }], 200, null, 50)); bar.append(was_); mv(was_, [{ opacity: 1 }, { opacity: 0 }], 90, null).then(() => was_.remove()); } }
  $$('#tabs button').forEach(b => b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  offPage?.(); offPage = null; pane.className = ''; pane.scrollTop = 0; pane.onclick = null; V[tab + '.' + s](); if (move) pane.getAnimations?.({ subtree: true }).forEach(a => { if (a.transitionProperty) a.finish(); }); // a new screen starts in its state, it doesn't slide into it
  for (const [n, i, c] of [[bar, Object.keys(subs).indexOf(s), Object.keys(subs).length], [$('#tabs'), ORDER.indexOf(tab), 5]]) { n.style.setProperty('--i', i); n.style.setProperty('--n', c); }
  if (!move && flock.size) { const to = twins(); for (const [id, f] of flock) { const b = to.get(id); if (b && !b.nest) { f.b = b; f.s0 = b.sc.scrollTop; f.turn++; b.n.style.opacity = 0; } } }
  const same = scene_.key === key; scene_ = { key, whole: wholeKey(), day: S.day }; if (move) arrive(old, how ?? (place_() - from || 1), same && typeof how === 'number');
}
const items = () => [...pane.children].map(n => ({ n, k: n.dataset.e || (n.querySelector('b,h2,h3,.f') || n).textContent, y: n.offsetTop - pane.scrollTop + where(n).y, v: where(n).v.y, h: n.offsetHeight, w: n.offsetWidth, x: n.offsetLeft }));
/* a part of the screen that stays in its place but says something else: the old words leave while the new ones come */
const OWN_ = new Set(['ng', 'jr', 'nums', 'add', 'by', 'q4']), melt = (o, n) => { // these move what is in them by themselves
  if (o.k === 'ng') { // on Now only a box that is over or gone still has to fade. The others go on in the new strip
    let left = 0; for (const q of $$('[data-b]', o.n)) if ($(`[data-b="${q.dataset.b}"]`, n)) { q.style.display = 'none'; const t = $(`[data-s="${q.dataset.b}"]`, o.n); if (t) t.style.display = 'none'; if (q.classList.contains('cur')) $$('.nln,#grip,[data-end]', o.n).forEach(x => { x.style.display = 'none'; }); } else left++; if (!left) return;
  } else if (OWN_.has(o.k)) return;
  if (o.y > pane.offsetTop - 2 && o.y + Math.min(o.h, 60) < pane.offsetTop + pane.offsetHeight) { const g = o.n; g.inert = true; g.classList.add('was'); Object.assign(g.style, { position: 'absolute', margin: 0, left: o.x + 'px', top: o.y + 'px', width: o.w + 'px', pointerEvents: 'none' }); pane.after(g); mv(g, [{ opacity: 1 }, { opacity: 0 }], 110, null).then(() => g.remove()); } if (o.k !== 'ng') mv(n, [{ opacity: 0 }, { opacity: 1 }], 220, null, 30);
};
function again() {
  const y = pane.scrollTop, was = pane.classList.contains('page') || calm() ? null : items(), on = $$('[aria-pressed=true]', pane).map(n => n.dataset.set).filter(Boolean); go(S.tab, null, true); pane.scrollTop = y; if (!was) return; const l = items(), old = new Map(was.map(q => [q.k, q]));
  for (const q of l) { const o = old.get(q.k); if (o) { old.delete(q.k); if (Math.abs(o.y - q.y) > 1) slide(q.n, {}, { from: { y: o.y - q.y, v: { y: o.v } } }); if (o.n !== q.n && !q.n.matches('.proj') && o.n.textContent !== q.n.textContent) melt(o, q.n); } else mv(q.n, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 300, '--move', 60); }
  for (const o of old.values()) { const n = o.n; Object.assign(n.style, { position: 'absolute', margin: 0, left: o.x + 'px', top: o.y + 'px', width: o.w + 'px', pointerEvents: 'none' }); if (o.y > pane.offsetTop - o.h && o.y < pane.offsetTop + pane.offsetHeight) { pane.after(n); mv(n, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], 170, null).then(() => n.remove()); } }
  $$('[data-set]', pane).forEach(n => { if (on.includes(n.dataset.set) !== (n.getAttribute('aria-pressed') === 'true')) mv(n, [{ scale: .88 }, { scale: 1 }], 360, '--pop'); });
}
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; closeSheet(); const here = b.dataset.t === S.tab, d = here && S.tab === 'today' ? TODAY - S.day : here && S.tab === 'week' && S.sub.week === 'plan' ? weekOf(TODAY) - S.week : here && S.tab === 'month' && S.sub.month === 'plan' ? mi(TODAY) - S.mon : 0;
  if (here && !d) { ($('#page', pane) ? page?.home?.() : pane.scrollTo?.({ top: 0, behavior: calm() ? 'auto' : 'smooth' })); return; } // the tab you are in: back to the top, or to today
  if (here && S.tab === 'week' && page?.turn) return page.turn(weekOf(TODAY)); if (here && S.tab === 'month' && Math.abs(d) === 1 && monthTurn) { S.mon += d; if (monthTurn(d)) return; } if (here) { S.day = TODAY; S.week = weekOf(TODAY); S.mon = mi(TODAY); return go(S.tab, null, true, Math.sign(d)); } S.day = TODAY; go(b.dataset.t); };
$('#subs').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.u !== S.sub[S.tab]) (HOPS[`${S.tab}.${S.sub[S.tab]}.${b.dataset.u}`] || (() => go(S.tab, b.dataset.u)))(); };
