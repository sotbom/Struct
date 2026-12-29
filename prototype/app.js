{
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, app = $('#app');
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
const dur = h => { const m = Math.round(h * 60), a = Math.floor(m / 60), b = m % 60; return a ? a + 'hr' + (b ? ' ' + b + 'min' : '') : b + 'min'; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const osCalm = matchMedia('(prefers-reduced-motion: reduce)'); let calmSet = null;
const calm = () => calmSet ?? osCalm.matches;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();
function mv(node, frames, ms = 470, ease = '--settle', delay = 0) { // every scripted movement passes here, so reduced motion has one switch
  if (!node?.animate) return Promise.resolve();
  if (calm()) { if (!frames.some(f => 'opacity' in f)) return Promise.resolve(); frames = frames.map(f => ({ opacity: f.opacity ?? 1 })); ms = 120; delay = 0; ease = null; }
  return node.animate(frames, { duration: ms, delay, easing: ease ? css(ease) || 'ease-out' : 'ease-out', fill: 'backwards' }).finished.then(() => {}, () => {});
}
const appear = (n, step = 0) => n.forEach((x, i) => mv(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 380, '--settle', i * step));
const TICK = '<svg width="14" height="14" viewBox="0 0 14 14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
let toastT;
/* one object changes its words: they roll in, and nothing around them jumps */
const roll = (n, dir = 1) => mv(n, [{ opacity: .15, transform: `translateY(${7 * dir}px)` }, { opacity: 1, transform: 'none' }], 170, null);
function flow(step) { let last = 0; const f = ts => { const dt = Math.min(.034, (ts - (last || ts - 16)) / 1000); last = ts; if (step(dt)) requestAnimationFrame(f); }; requestAnimationFrame(f); }
class Label { // a floating label that reshapes to fit its words
  constructor(n) { this.n = n; n.innerHTML = '<div></div>'; this.w = new Spring(0, SP.snap); this.h = new Spring(0, SP.snap); this.t = ''; this.on = false; }
  set(html) { if (html === this.t) return false; const had = this.t && this.on; this.t = html; if (!html) return this.show(false); const d = this.n.firstChild; d.innerHTML = html; const w = (d.offsetWidth || 172) + 28, h = (d.offsetHeight || 34) + 12; if (!had) { this.w.set(w * .8); this.h.set(h * .8); } else roll(d); this.w.go(w); this.h.go(h); this.show(true); return true; }
  show(v) { this.on = v; this.n.style.visibility = v ? 'visible' : 'hidden'; if (!v) this.t = ''; return true; }
  step(dt) { const m = this.w.step(dt) | this.h.step(dt); if (this.on || m) { this.n.style.width = this.w.x.toFixed(1) + 'px'; this.n.style.height = this.h.x.toFixed(1) + 'px'; } return !!m; }
}
function toast(t, undo) {
  let d = $('#toast>div:not(.bye)'); const had = !!d; if (!had) { d = el('<div></div>'); $('#toast').replaceChildren(d); } d.innerHTML = `<span>${esc(t)}</span>${undo ? '<button>Undo</button>' : ''}`;
  const bye = () => { d.classList.add('bye'); mv(d, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.96)' }], 200, null).then(() => d.classList.contains('bye') && d.remove()); }; if (undo) $('button', d).onclick = () => { undo(); d.remove(); };
  had ? roll(d.firstChild) : mv(d, [{ opacity: 0, transform: 'translateY(16px) scale(.94)' }, { opacity: 1, transform: 'none' }]); clearTimeout(toastT); toastT = setTimeout(bye, 3600);
}
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

/* ---------- sample data ---------- */
const HUES = { blue: '#1f65a8', plum: '#9a4795', teal: '#0b7270', ochre: '#8a5a00', indigo: '#5f59c2', pink: '#b0346b', green: '#3d6e2c', slate: '#566a7a' };
const TASKS = [
  { id: 'prop', n: 'Client proposal', c: 'blue', deep: 1 }, { id: 'web', n: 'Website plan', c: 'plum', deep: 1 }, { id: 'form', n: 'Order form test', c: 'teal', deep: 0 },
  { id: 'calls', n: 'Client calls', c: 'ochre', deep: 0 }, { id: 'small', n: 'Small tasks', c: 'green', deep: 0 }, { id: 'inv', n: 'Invoices', c: 'pink', deep: 0 }, { id: 'read', n: 'Read a hard book', c: 'indigo', deep: 1 },
  { id: 'lunch', n: 'Lunch', rest: 1 }, { id: 'break', n: 'Break', rest: 1 }];
const task = id => TASKS.find(t => t.id === id), hue = t => t?.c ? HUES[t.c] : 'transparent';
const kind = b => { if (b.t === 'away') return 'rest'; const t = task(b.t); return !t ? 'none' : t.rest ? 'rest' : b.deep ? 'deep' : 'shallow'; };
let uid = 0;
const box = (s, e, t, deep) => ({ id: 'b' + ++uid, s: r5(s), e: r5(e), t, deep: deep ?? task(t)?.deep ?? 0 });
const sample = () => [box(9, 11, 'prop'), box(11, 11.5, 'break'), box(11.5, 12, 'small'), box(12, 13, 'web'), box(13, 14, 'lunch'), box(14, 15, 'calls'), box(15, 16.5, 'form'), box(16.5, 17, 'inv')];
const FIN = 17.5, WORK = [9, 18];
const HIST = [[9, 11, 'prop'], [11, 11.5, 'break'], [11.5, 12, null, 'Urgent request'], [12, 13, 'web'], [13, 14, 'lunch'], [14, 15, 'calls'], [15, 16, 'form'], [16, 16.5, null, ''], [16.5, 17, 'inv']];
const LINES = { 9: 'Pricing table still needs the shipping cost.', 11.5: 'A client needed a quote today.', 12: 'Page list is settled. The home page text comes next.', 15: 'Works on the phone. Check it on the PC.' };
/* days are numbered through 2027: 1 is 1 January, a Friday, and 365 is 31 December. Every day has its own boxes. S.boxes is the
   day being looked at, and every screen but the page looks at today. S.done holds the deep hours of the days that have passed */
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], M0 = ML.map((_, i) => ML.slice(0, i).reduce((a, b) => a + b, 0));
const doy = (m, d) => M0[m] + d, dm = n => { if (n < 1) return n > -31 ? [n + 31, 11] : n > -61 ? [n + 61, 10] : [n + 92, 9]; let m = 11; while (M0[m] >= n) m--; return [n - M0[m], m]; }, dnum = n => dm(n)[0], dname = n => `${dnum(n)} ${MN[dm(n)[1]]}`, wd = n => ((n + 3) % 7 + 7) % 7, weekOf = n => n - wd(n), weekName = w => `${dm(w)[1] === dm(w + 6)[1] ? dnum(w) : dname(w)} to ${dname(w + 6)}`;
let TODAY = 7; const LATER = doy(4, 27), AHEAD = [[0, 1, 2, 4], [0, 2, 3], [1, 3], [2]];
const early = (i, j) => Object.assign(box(9, 10.5, (i + j) % 2 ? 'web' : 'prop', 1), { ahead: 1 });
const offDay = n => FIXED.some(e => e[5] && n >= doy(e[2], e[3]) && n < doy(e[2], e[3]) + e[4]);
function month() {
  const m = {}, w0 = weekOf(TODAY); for (let d = 1; d <= 365; d++) { const w = wd(d); m[d] = w > 4 || d === 1 || offDay(d) || d > w0 + 6 ? [] : [box(9, 10.5, 'prop'), box(10.5, 11.5, 'web'), box(11.5, 12, 'small'), box(13, 14, 'lunch'), box(14, 15 + w % 2, w % 2 ? 'form' : 'calls'), ...(w % 3 ? [] : [box(16 + 1 / 12, 16 + 7 / 12, 'inv')])]; }
  m[TODAY] = sample(); m[w0 + 5] = [box(10, 11, 'small')]; AHEAD.forEach((a, i) => a.forEach(j => m[w0 + 7 + i * 7 + j].push(early(i, j)))); m[w0 + 8].push(box(14 + 35 / 60, 16 + 5 / 60, 'calls')); m[w0 + 9].push(box(11, 12, 'form')); m[w0 + 25].push(Object.assign(box(9, 10.5, 'read', 1), { ahead: 1 })); return m;
}
function past() { // sample deep hours. The three days before today match the Hours screen
  const o = {}, w0 = weekOf(TODAY), free = offDay; for (let n = 4; n < w0; n++) { if (free(n)) continue; const q = (n * 37 + n % 5 * 3) % 11; if (wd(n) > 4) { if (n % 17 === 0) o[n] = { indigo: 1 }; continue; } if (q > 1) o[n] = { blue: q > 6 ? 1.5 : q > 3 ? 1 : .5, plum: q > 8 ? 1.5 : q > 4 ? .5 : 0, indigo: n % 6 === 0 ? .5 : 0 }; }
  for (let n = -60; n < 1; n++) { const q = (-n * 29 + (-n) % 6 * 5) % 11; if (n === -6 || n > -3 || wd(n) > 4) { if (wd(n) === 5 && -n % 3 === 0) o[n] = { indigo: 1 }; continue; } if (q > 2) o[n] = { blue: q > 6 ? 1.5 : 1, plum: q > 8 ? 1 : q > 4 ? .5 : 0, indigo: n % 7 === 0 ? .5 : 0 }; } // November and December before it, for the comparisons
  Object.assign(o, { [-3]: { blue: 1.5 }, [-2]: { blue: 1.5, plum: .5 }, [-1]: { blue: 1.5, plum: 1 }, 0: { blue: 1, indigo: .5 } }); o[w0] = { blue: 1.5, plum: 1 }; o[w0 + 1] = { blue: 1.5 }; o[w0 + 2] = { blue: 2, plum: 1 }; return o;
}
const S = { day: TODAY, week: 4, mon: 0, sets: { pk: 1, is: 1, in: 1 }, events: [], done: {}, at: null, arm: false, whole: false, plan: {}, threads: false, get boxes() { return this.plan[this.day]; }, set boxes(v) { this.plan[this.day] = v; }, tab: 'today', sub: { today: 'plan', week: 'plan', month: 'plan', stats: 'compare', goals: 'season' }, cmp: 'week', rw: 4, rm: 0, since: -60, now: 14.5, acts: [], lines: { ...LINES }, notes: [], todos: [], show: [1, 0, 0, 0], draft: { n: '', imp: 0, urg: 0 }, tby: 'q', tdone: false, hold: null, nk: null, tour: -1, share: [3, 2, 1] };
const history = upto => HIST.filter(h => h[0] < upto).map(([s, e, t, n]) => ({ s, e: Math.min(e, upto), t, n, deep: task(t)?.deep || 0 }));
const cur = () => S.boxes.find(b => S.now >= b.s && S.now < b.e), sortB = () => S.boxes.sort((a, b) => a.s - b.s);
const free = (s, e, not) => s >= 0 && e <= 24 && e - s > .5 - 1e-6 && !S.boxes.some(b => b !== not && s < b.e - 1e-6 && e > b.s + 1e-6);
const total = f => S.boxes.filter(f).reduce((a, b) => a + b.e - b.s, 0);
const nameOf = b => b.n || (task(b.t) ? task(b.t).n + (b.part ? ', the rest' : '') : 'No job yet');

/* ---------- screens: four tabs, with small tabs inside each ---------- */
const NAV = { today: ['Today', { plan: 'Plan', now: 'Now', todo: 'To-dos', journal: 'Journal' }], week: ['Week', { plan: 'Plan', review: 'Review', next: 'Next week' }], month: ['Month', { plan: 'Plan', year: 'Year', events: 'Events' }], stats: ['Analytics', { compare: 'Compare', weekly: 'Weekly', monthly: 'Monthly' }], goals: ['Goals', { season: 'Season', projects: 'Projects' }] };
const WHEN = { today: () => `${FULL[wd(TODAY)]} ${dname(TODAY)}`, month: () => '2027', stats: () => S.sub.stats === 'weekly' ? weekName(S.rw) : S.sub.stats === 'monthly' ? `${mName(S.rm)} ${S.rm < 0 ? 2026 : 2027}` : `${FULL[wd(TODAY)]} ${dname(TODAY)}`, goals: () => 'This season' };
const HELP = {
  'today.plan': ['The page is your day', ['<b>Scroll</b> through the hours as usual.', '<b>Double tap</b> anywhere to switch to planning. Then <b>glide</b> down for whole hours. The page scrolls again once the box is made, or when you tap <b>Back to scrolling</b>.', 'For an exact start, <b>keep still</b> where you begin. The hour opens into four quarters. Keep still on one, and three 5-minute blocks open. Move right a little to use them, up or down to pick, and left a little to go back.', '<b>Changed your mind?</b> Slide down to <b>Let go here to cancel</b> before you lift. After that, tap the box and choose <b>Remove</b>.', '<b>Glide from the box</b> to make it longer, 30 minutes at a time. The start and end show in orange-red on the left. It stops at the next task, and the phone buzzes once.', '<b>Whole day</b>, or a pinch, puts the day on one sheet. Tap an hour to go back in.', 'Tap a box to change it. Keep still on it to pick it up, then move it, or drop it on <b>Let go here to remove</b>. Solid is deep, an outline is shallow.']],
  'week.plan': ['Your week hangs from one line', ['The more work a day holds, the lower it hangs. Below the dashed line is more than a full day.', 'A solid date has deep work. A ring has only shallow work.', '<b>Keep still on a box</b> to pick it up, then carry it to another day. It finds the nearest free place, and the line moves with it.', '<b>Double tap</b> to switch to planning, then glide down a day to add whole hours. Keep still instead to go into that day for an exact start.', 'To cancel or remove a box, slide it down to the strip at the bottom and let go.', 'Glide across to look. Tap a day to open it.', 'The bar at the top shows your deep hours. Tap it to set your targets.'], 1],
  'month.plan': ['Your month in boxes', ['Every day shows its boxes from morning to evening, as in Week. Solid is deep, an outline is shallow.', 'Glide over the days to read them. Tap one to open it, or <b>double tap</b> to start planning it.', 'Pinch in for the whole year.', 'Goal threads are off unless you switch them on in the menu.'], 1],
  'month.plan.threads': ['Goal threads', ['Each goal has a colored <b>thread</b>. A knot is a day with deep work booked.', '<b>Tap a goal</b> to pick up its thread, then draw from one day to another. Each workday between them gets the first free 90 minutes. Slide back to take days off again. Rest days and days off are skipped, but you can tap one to add it.', 'Your days and their boxes stay behind the threads. Switch the threads off in the menu.'], 1],
  'month.year': ['The year at a glance', ['Days that have passed are moons, by deep work alone. A <b>full moon</b> met the day’s goal, a partly filled one met part of it, and a pale one had no deep work.', 'Days ahead are dots: <b>orange-red</b> when something is planned, small and grey when the day is free.', 'Today has a ring, a yellow square is a day off, and a line under a day is your own event.', 'Glide to read any day. Tap a month, or spread two fingers on it, to go in.']],
  'month.events': ['Your days and holidays', ['Add your own events, for one day or several.', 'Switch a set on or off. Everything is built into the app, so nothing goes online.', 'Dates that depend on the moon say <b>expected</b>. Tap one to move it by a day once the moon is sighted.']],
  'today.now': ['One thing at a time', ['The box you’re in is on top, enlarged. The faded part has passed.', '<b>Drag the handle</b> on its lower edge if it takes longer, or ends sooner. The boxes after it move, and nothing counts against you.', '<b>Stop here</b> keeps what you did and saves the rest for later today, tomorrow, or whenever you pick it up.', 'If something fixed comes in the middle, the box pauses and the rest starts again after it.', 'Steps for this task are your to-dos that belong to it. In breaks, small to-dos that fit show here too. In deep work, none do.']],
  'today.todo': ['Small things, out of your head', ['Type a to-do and tap <b>Add</b>. Mark it urgent, important, both or neither.', '<b>Keep still</b> on a to-do, then carry it to one of the four groups. Drop it at the bottom to remove it.', 'The group decides when it may show up. All of them show in breaks and free time. <b>Do first</b> may also show during shallow work, and <b>Change</b> lets you choose. Deep work is never interrupted.', 'Tap a to-do to make it part of a task. It then shows as a step when you work on that task.', '<b>Four groups</b> shows them on one sheet, and <b>By task</b> sorts them by what they belong to.']],
  'today.journal': ['What really happened', ['Your plan is on the left, and what you did is on the right.', '<b>Drag a small handle</b> to when you really stopped.', '<b>Tap a box</b> to write a line, or to change what it was.', 'The percent on top is the share of planned time that went as planned.']],
  'week.review': ['Ten quiet minutes a week', ['Look at the numbers, then write what helped and what got in the way.']],
  'week.next': ['Goals get time first', ['Share out next week’s deep hours between your goals. The app books them before anything else.']],
  'stats.compare': ['Fair comparisons', ['The number on top is your deep work so far. Tap <b>Today</b>, <b>This week</b> or <b>This month</b> to change it.', 'A period that is still running is compared with the same part of the one before. On a Tuesday, that is last week up to Tuesday, at the same time of day.', 'Glide across the columns to read them. Dark is now, grey is before, and the outline is what still came after this point.']],
  'stats.weekly': ['Your week in deep hours', ['The arrows at the top go to other weeks.', 'Your best hours are the two hours in a row that held the most deep work.', '<b>One change to try</b> is a simple rule: the workday with the least deep work, at your best hours, on the next day they are free.', 'Everything is counted on this phone.']],
  'stats.monthly': ['Your month in deep hours', ['The arrows at the top go to other months.', 'The target is your weekly one, shared over the month’s workdays without the days off.']],
  'goals.season': ['Two or three goals', ['These lead everything else. Tick a step when it’s done.']],
  'goals.projects': ['Three at a time', ['Only three projects can be active. The rest wait, so nothing is forgotten and nothing piles up.']]
};
function stepDay(d) { // the arrows: a day earlier or later, or a week
  if (S.tab === 'stats') { if (S.sub.stats === 'weekly') { const w = S.rw + d * 7; if (w < weekOf(S.since) || w > TODAY) return; S.rw = w; } else { const m = S.rm + d; if (m1(m) + mLen(m) <= S.since || m1(m) > TODAY) return; S.rm = m; } return go('stats', S.sub.stats, true, d); }
  if (S.tab === 'week') { const w = S.week + d * 7; if (w < 4 || w > 354) return; S.week = w; go('week', 'plan', true, d); } else if (S.tab === 'month') { const n = S.mon + d; if (n < 0 || n > 11) return; S.mon = n; go('month', 'plan', true, d); } else { const n = S.day + d; if (n < 1 || n > 365) return; S.day = n; go('today', 'plan', true, d); }
}
const pane = $('#pane'), V = {}; let offPage = null;
const FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ORDER = ['today', 'week', 'month', 'stats', 'goals'], place_ = () => ORDER.indexOf(S.tab) * 10 + Object.keys(NAV[S.tab][1]).indexOf(S.sub[S.tab]);
let touched = [50, 50]; app.addEventListener('pointerdown', e => { const q = pane.getBoundingClientRect(); if (q.width) touched = [(e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100]; }, true);
function depart() { // what was on the screen, kept for a moment so it can move away
  if (calm() || globalThis.__still || !pane.childElementCount) return null; $$('.leaving', pane.parentNode).forEach(n => n.remove()); const n = pane.cloneNode(true), a = $('#page', pane), b = $('#page', n); n.classList.add('leaving'); n.inert = true; Object.assign(n.style, { left: pane.offsetLeft + 'px', top: pane.offsetTop + 'px', width: pane.offsetWidth + 'px', height: pane.offsetHeight + 'px' }); pane.after(n); n.scrollTop = pane.scrollTop; if (a) b.scrollTop = a.scrollTop; return n;
}
function arrive(old, how) { // how is a direction, or a point and a scale: going into something, or out of it
  const z = Array.isArray(how), at = z ? `${how[0]}% ${how[1]}%` : '50% 50%', k = z ? how[2] : 1, d = z ? 0 : Math.sign(how) * 34; pane.style.transformOrigin = at; if (old) { old.style.transformOrigin = at; mv(old, [{ transform: 'none', opacity: 1 }, { transform: z ? `scale(${Math.max(.4, Math.min(2.4, 1 / k))})` : `translateX(${-d}px)`, opacity: 0 }], z ? 300 : 200, z ? '--settle' : null).then(() => old.remove()); }
  mv(pane, [{ transform: z ? `scale(${k})` : `translateX(${d}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], z ? 460 : 380, '--move').then(() => { pane.style.transformOrigin = ''; });
}
function go(tab, sub, still, how) {
  const from = place_(), old = how !== undefined || !still ? depart() : null, title = $('#h').textContent;
  S.tab = tab; if (sub) S.sub[tab] = sub; const s = S.sub[tab], [t, subs] = NAV[tab], key = tab + '.' + s; if (key !== 'today.plan') S.day = TODAY; if (key !== 'week.plan') S.week = weekOf(TODAY); if (tab !== 'month') S.mon = dm(TODAY)[1];
  const other_ = S.day !== TODAY; const ev = tab === 'today' ? evNames(S.day) : ''; $('#h').textContent = other_ ? FULL[wd(S.day)] : key === 'month.plan' ? MN[S.mon] : key === 'month.year' ? '2027' : t; $('#hs').textContent = (other_ ? dname(S.day) : tab === 'week' ? weekName(S.week) : key === 'month.year' ? 'The whole year' : WHEN[tab]()) + (ev ? ', ' + ev : '');
  $$('.head [data-m=prev],.head [data-m=next]').forEach(b => { b.hidden = !['today.plan', 'week.plan', 'month.plan', 'stats.weekly', 'stats.monthly'].includes(key); });
  $('#subs').innerHTML = Object.entries(subs).map(([k, n]) => `<button role="tab" data-u="${k}" aria-selected="${k === s}">${n}</button>`).join('');
  $$('#tabs button').forEach(b => b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  offPage?.(); offPage = null; pane.className = ''; pane.scrollTop = 0; pane.onclick = null; V[tab + '.' + s]();
  for (const [n, i, c] of [[$('#subs'), Object.keys(subs).indexOf(s), Object.keys(subs).length], [$('#tabs'), ORDER.indexOf(tab), 5]]) { n.style.setProperty('--i', i); n.style.setProperty('--n', c); }
  if (title && title !== $('#h').textContent) roll($('#h').parentNode, Math.sign(place_() - from) || 1); if (how !== undefined || !still) arrive(old, how ?? (place_() - from || 1));
}
const items = () => [...pane.children].map(n => ({ n, k: n.dataset.e || (n.querySelector('b,h2,h3,.f') || n).textContent, y: n.offsetTop - pane.scrollTop, h: n.offsetHeight, w: n.offsetWidth, x: n.offsetLeft }));
function again() {
  const y = pane.scrollTop, was = pane.classList.contains('page') || calm() ? null : items(), on = $$('[aria-pressed=true]', pane).map(n => n.dataset.set).filter(Boolean); go(S.tab, null, true); pane.scrollTop = y; if (!was) return; const l = items(), old = new Map(was.map(q => [q.k, q]));
  for (const q of l) { const o = old.get(q.k); if (o) { old.delete(q.k); if (Math.abs(o.y - q.y) > 1) mv(q.n, [{ transform: `translateY(${o.y - q.y}px)` }, { transform: 'none' }], 400, '--move'); } else mv(q.n, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 300, '--move', 60); }
  for (const o of old.values()) { const n = o.n; Object.assign(n.style, { position: 'absolute', left: pane.offsetLeft + o.x + 'px', top: pane.offsetTop + o.y + 'px', width: o.w + 'px', pointerEvents: 'none' }); if (o.y > -o.h && o.y < pane.offsetHeight) { pane.after(n); mv(n, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], 170, null).then(() => n.remove()); } }
  $$('[data-set]', pane).forEach(n => { if (on.includes(n.dataset.set) !== (n.getAttribute('aria-pressed') === 'true')) mv(n, [{ scale: .88 }, { scale: 1 }], 360, '--pop'); });
}
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { closeSheet(); S.day = TODAY; go(b.dataset.t); } };
$('#subs').onclick = e => { const b = e.target.closest('button'); if (b) go(S.tab, b.dataset.u); };

/* ---------- Plan: the notebook page ---------- */
const M = 44, L = 56; // the margin line, and where boxes begin
V['today.plan'] = () => {
  pane.className = 'page';
  pane.innerHTML = '<div id="sum"><span class="s num" id="sums"></span><span class="row"><button class="pill" data-m="add">Add by hand</button><button class="pill" id="zoom" data-m="zoom">Whole day</button></span></div><div id="pagew"></div>'; pageView($('#pagew'));
};
let page = null;
const ROW = 76; // an hour is this tall when you plan. The whole-day sheet squeezes all 24 onto the screen
function pageView(wrap) {
  /* The page scrolls until a double tap arms it. Then one finger draws: g is the first touch (a glide or a hold), st is the
     second glide, pend is a start that waits for its length. moving drags a box that was picked up with a hold. */
  wrap.innerHTML = '<div id="page"><div id="day">' + Array.from({ length: 25 }, () => '<i class="ln"></i>').join('') + Array.from({ length: 24 }, (_, i) => `<b class="lb num" aria-hidden="true" style="font-weight:500"><span>${i}:00</span></b>`).join('')
    + [0, 1, 2, 3].map(i => `<i class="qb num" aria-hidden="true" style="--h:${35 + i * 25}"><span></span></i>`).join('') + [0, 1, 2].map(i => `<i class="qb fb num" aria-hidden="true" data-k="${i}"><span></span></i>`).join('') + '<i id="ring" aria-hidden="true"></i>'
    + '<svg aria-hidden="true"><polyline/></svg><div id="empty"><span>Double tap to start planning</span></div><div id="nowl"><b>Now</b></div><div id="tms" aria-hidden="true"></div><div id="sel" class="num"><b></b></div><div id="say" class="num" aria-live="off"></div><div id="ghost"></div></div></div><i id="wake"></i><div id="pend" hidden><p>Glide down from the box to make it longer.</p><div class="row"><button class="btn f" data-pe="no">Cancel</button><button class="btn go f" data-pe="ok">Keep 30min</button></div></div><div id="note" role="status" hidden><p></p><button class="btn" data-pe="no">Back to scrolling</button></div>';
  const P = $('#page', wrap), day = $('#day', P), bar = $('#pend', wrap), note = $('#note', wrap), ln = $$('.ln', P), lb = $$('.lb', P), qb = $$('.qb:not(.fb)', P), fb = $$('.fb', P), poly = $('polyline', P), sel = $('#sel', P), say = $('#say', P), nowl = $('#nowl', P), empty = $('#empty', P), tms = $('#tms', P), tm = new Map(), ringEl = $('#ring', P), label = new Label(say);
  /* the box being drawn has four edges, each on its own spring. The quarters, the 5-minute blocks and the one outline are shapes that flow */
  const SL = { l: new Spring(0, SP.pop), r: new Spring(0, SP.pop), a: new Spring(0, SP.pop), b: new Spring(0, SP.pop), o: new Spring(0, SP.fade, .01) }, qs = [0, 1, 2, 3].map(() => new Shape()), fs = [0, 1, 2].map(() => new Shape()), ring = new Shape(), WP = [1, 2, 3].map(i => new Spring(i / 4, SP.snap, .0004)), LV = new Float64Array(25), zoomS = new Spring(0, [440, 42], .0006);
  let H = P.clientHeight || 520, T = 0, W = P.clientWidth || 340, g = null, st = null, pend = null, was = null, idle, lines, amp = 0, fy = 0, reach = 40, raf = 0, last = 0, se = [0, 0], own = false, hold = null, moving = null, dead = false, open = null, stage = null, bumped = 0,
    fv = 0, armed = false, woke = null, off = false, tap = null, lastTap = null, pinch = null, fin = { x: 0, cy: 0, cy0: 0 }, zooming = 0, hintT = 0, step_ = 0, rigid = false, adopt = null, first_ = true;
  const nodes = new Map(), now = () => performance.now(), sc = () => P.scrollTop, big = () => Math.max(24 * ROW, H * 1.6), whole = () => T < H * 1.3;
  const geo = () => { const t = Math.min(1, Math.max(0, (T - H) / (big() - H))); return { P: T, boxes: S.boxes, work: WORK, tall: 1.6 - .6 * t, low: .7 + .3 * t, view: [sc() + 6, sc() + H - 6], W, left: L, reach }; };
  const settle = () => { idle = new Lines(geo()); };
  const at = v => { // in an open hour the held quarter is taller, so a time sits where its block sits
    const i = Math.min(23, Math.max(0, Math.floor(v + 1e-6))); let t = Math.max(0, v - i); if (open?.R === i) { const q = Math.min(3, Math.floor(t * 4 + 1e-6)), a = q ? WP[q - 1].x : 0, b = q < 3 ? WP[q].x : 1; t = a + (b - a) * (t * 4 - q); } return lines[i] + (lines[i + 1] - lines[i]) * t; };
  const bell = y => amp < .004 ? 0 : amp * reach * Math.exp(-(((y - fy) / 52) ** 2));
  const buzz = (ms, sure) => { try { if (hold || sure) navigator.vibrate?.(ms); } catch {} };
  const picking = () => g && (g.stage === 'quarters' || g.stage === 'fives');

  /* how close you look: one page, any height between the whole day and tall hours */
  function setT(t, v, cy) { rigid = true; T = t; day.style.height = T + 'px'; settle(); lines = [...idle.b]; P.scrollTop = Math.max(0, idle.pos(v) - cy); wrap.classList.toggle('whole', whole()); const z = $('#zoom'); if (z) z.textContent = whole() ? 'Hours' : 'Whole day'; LV.fill(0); ui(); draw(); rigid = false; }
  function zoomTo(t, v, cy) {
    const me = ++zooming; if (calm() || !globalThis.requestAnimationFrame) return setT(t, v, cy); arm(false); zoomS.x = Math.log(T); zoomS.go(Math.log(t));
    flow(dt => { if (dead || me !== zooming) return false; const m = zoomS.step(dt); setT(m ? Math.exp(zoomS.x) : t, v, cy); return m; }); // caught half way, it turns round from where it is
  }
  const look = v => { const w = whole(); v ??= S.day === TODAY ? S.now : (S.boxes[0]?.s ?? 9); if (w) zoomTo(big(), v, H * .3); else zoomTo(H, idle.inv(sc() + H / 2), H / 2); fire(w ? 'closer' : 'whole'); };

  function sync() { // one button for each box
    if (pend && !new Lines(geo()).startAt(pend.s).ok) pend = null;
    const keep = new Set(S.boxes.map(b => b.id));
    for (const [id, n] of nodes) if (!keep.has(id)) { nodes.delete(id); n.inert = true; mv(n.firstChild, [{ opacity: 1 }, { opacity: 0 }], 110, null); mv(n, [{ scale: 1, opacity: 1 }, { scale: '.94 .2', opacity: 0 }], 210, null).then(() => n.remove()); }
    for (const b of sortB()) {
      let n = nodes.get(b.id); if (!n) { n = el('<button></button>'); n.dataset.b = b.id; n._x = 0; n._l = new Spring(0, SP.pop, .01); const m = (b.s + b.e) / 2; n._a = new Spring(first_ ? b.s : adopt ? adopt.s : m, SP.snap, .002); n._b = new Spring(first_ ? b.e : adopt ? adopt.e : m, SP.snap, .002); if (adopt) { n._x = adopt.x; carryTags(b.id); } else if (!first_) mv(n, [{ opacity: 0 }, { opacity: 1 }], 160, null); nodes.set(b.id, n); }
      const k = kind(b), nm = nameOf(b); n._k = 'bx ' + k; n.style.setProperty('--c', hue(task(b.t)));
      n.innerHTML = `<span>${esc(nm)}</span><small>${k === 'deep' ? 'Deep' : k === 'none' ? 'Tap to choose' : ''}</small>`;
      n.setAttribute('aria-label', `${nm}, ${clock(b.s)} to ${clock(b.e)}${k === 'deep' || k === 'shallow' ? ', ' + k : ''}. Arrow keys move it by 5 minutes.`); day.append(n);
    }
    const d = total(b => kind(b) === 'deep'), s = total(b => kind(b) === 'shallow'); $('#sums').innerHTML = S.boxes.length ? `Deep ${dur(d)}<br>Shallow ${dur(s)}` : 'Nothing<br>planned yet';
    first_ = false; adopt = null; nowl.hidden = S.day !== TODAY || S.tour >= 0 || S.now >= 24; ui(); run_(); draw();
  }
  function ui() { // what the page says it is waiting for
    settle(); const m = armed || pend; bar.hidden = !pend; if (!m || pend) note.hidden = true; wrap.classList.toggle('armed', !!m); empty.hidden = !!S.boxes.length || !!m || S.tour >= 0 || whole();
    if (hold || g || st) return; sel.className = 'num'; if (pend) sel.firstChild.textContent = '30min'; sel.classList.toggle('waits', !!pend); if (!pend) SL.o.go(0);
  }
  /* armed, and the finger is gone: say so beside the line that was tapped. It stays until a glide or Back to scrolling, because the page can't scroll until then */
  const AWAKE = '<b>Now glide over the hours to add a time block.</b> Scrolling is paused.', GONE = '<b>Cancelled. Nothing was added.</b> You’re still planning, so you can glide again.';
  function tell(cy, words = AWAKE) {
    if (!armed || pend || S.tour >= 0) return; const was_ = note.hidden; note.firstChild.innerHTML = words; note.hidden = false; const h = note.offsetHeight || 126, y = cy - h - 26; note.style.top = (y >= 4 ? y : Math.min(H - h - 4, cy + 34)) + 'px';
    if (!was_) roll(note.firstChild);
  }
  function arm(on) { if (on === armed) return; armed = on; if (!on) pend = null; ui(); run_(); }
  const PW = () => W - 14, mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), num = v => v.toFixed(1);
  const tOf = y => { let i = 0; while (i < 23 && lines[i + 1] <= y) i++; return i + (y - lines[i]) / (lines[i + 1] - lines[i]); };
  function draw() {
    const top = sc(), end = top + H, own_ = q => at(q.x);
    for (let i = 0; i < 25; i++) ln[i].style.transform = `translate(${num(bell(lines[i]))}px,${num(lines[i])}px)`;
    for (const b of S.boxes) { const n = nodes.get(b.id); if (!n) continue; n._a.go(b.s); n._b.go(b.e); n._l.go(moving?.b === b ? 1 : 0); if (rigid) { n._a.set(b.s); n._b.set(b.e); } else if (n._a.step(step_) | n._b.step(step_) | n._l.step(step_)) slack = true; }
    const tags = times();
    for (let i = 0; i < 24; i++) { // a plain hour steps aside for a time that comes close
      const h = lines[i + 1] - lines[i], y = mix((lines[i] + lines[i + 1]) / 2 - 9, lines[i], (h - 28) / 22), k = reach ? bell(y + 9) / reach : 0, r = 9 * (1 + .4 * k), o = Math.min(bell(y + 9 - r), bell(y + 9 + r)), n = lb[i];
      n.style.transform = `translate(${num(o)}px,${num(y)}px) scale(${(1 + .4 * k).toFixed(3)})`;
      n.style.opacity = h < 8 || h < 14 && i % 2 && k < .5 || tags.some(t => Math.abs(t.c - y - 9) < t.r + r - 2) ? 0 : 1; n.classList.toggle('near', k > .55);
    }
    let p = `${M},0 `; if (amp > .004) for (let y = Math.max(0, fy - 170); y <= Math.min(T, fy + 170); y += 9) p += num(M + bell(y)) + ',' + num(y) + ' '; poly.setAttribute('points', p + `${M},${T}`);
    for (const b of S.boxes) { // the curve pushes a box right by its own height at the nearest point, so they never touch
      const n = nodes.get(b.id); if (!n) continue; const y = own_(n._a) + 1, z = own_(n._b) - 1, h = Math.max(3, z - y), want = bell(Math.max(y, Math.min(z, fy))); n._x = calm() ? 0 : want >= n._x ? want : n._x + (want - n._x) * .16; if (want < .1 && n._x < .4) n._x = 0; else if (n._x > want + .1) slack = true;
      const l = n._l.x; n.style.transform = `translate(${num(n._x)}px,${num(y)}px)${l ? ` scale(${(1 + .02 * l).toFixed(4)})` : ''}`; n.style.height = num(h) + 'px';
      const k = Math.max(.8, Math.min(1, h / 24)), ty = Math.min(13, (h - 19 * k) / 2), o = Math.max(0, Math.min(1, (h - 11) / 4)); if (n._h !== h || n._w !== n._x) { n._h = h; n._w = n._x; n.firstChild.style.cssText = `transform:translateY(${num(ty)}px) scale(${k.toFixed(3)});opacity:${o.toFixed(2)}`; n.lastChild.style.cssText = `transform:translate(${num(-n._x)}px,${num(ty)}px) scale(${k.toFixed(3)});opacity:${o.toFixed(2)}`; }
      const c = n._k + (moving?.b === b ? ' held' : '') + (moving?.b === b && off ? ' off' : ''); if (n._c !== c) n.className = n._c = c;
    }
    nowl.style.transform = `translateY(${num(at(S.now))}px)`; empty.style.transform = `translateY(${num(at(9.5))}px)`;
    const so = SL.o.x; sel.style.visibility = so > .02 ? 'visible' : 'hidden'; if (so > .02) { const x = L + bell(Math.max(se[0], Math.min(se[1], fy))) + SL.l.x; sel.style.transform = `translate(${num(x)}px,${num(se[0])}px)`; sel.style.width = num(Math.max(8, PW() - L + SL.r.x - SL.l.x)) + 'px'; sel.style.height = num(Math.max(4, se[1] - se[0])) + 'px'; sel.style.opacity = so.toFixed(2); }
    if (open) shapes(); if (label.on) { // always above the thumb. With no room above it, it moves to the other side
      const o = open && picking(), m = g || st, py = m ? m.py : fy, by = m ? m.stop > 0 ? Math.min(m.y, py) : m.stop < 0 ? py : m.y : fy, hi = o ? Math.min(g.top, g.stage === 'fives' ? g.ftop : 1e9) - 50 : by - 80, w = label.w.x, tight = hi < top + 4, x = tight && !o ? (fin.x > W / 2 ? 4 + w / 2 : W - w / 2) : W / 2; label.X ??= new Spring(x, SP.snap); label.X.go(x); if (label.X.step(step_)) slack = true; say.style.transform = `translate(${num(label.X.x - w / 2)}px,${num(Math.max(top + 4, Math.min(end - 44, hi)))}px)`;
    } else if (label.X) label.X = undefined;
  }
  /* the open hour. The hour's own row splits into four, a quarter's three blocks grow out of it, and folding back is the same way home */
  function shapes() {
    const on = picking(), five = on && g.stage === 'fives', R = open.R, y0 = lines[R], rh = (lines[R + 1] - lines[R]) / 4, near = (y, h) => L + bell(Math.max(y, Math.min(y + h, fy))), B = 64, sc_ = on ? (lines[R + 1] - y0) / (4 * g.Q) : 1, rows = on && g.rows().map(r => ({ y: r.y * sc_, h: r.h * sc_ }));
    qs.forEach((q, i) => { on ? q.at('q' + (five ? g.five : ''), near, y0 + rows[i].y, B, rows[i].h - 4, SP.snap) : q.at('row', L, y0 + i * rh, PW() - L, rh, SP.move); q.o.go(on && !off ? 1 : on ? .35 : 0); });
    if (five && open.home !== g.five || five && !open.out) { if (!open.out || fs[0].o.x < .1) { const q = qs[g.five]; fs.forEach((f, k) => { f.put(q.x, q.y + k * q.h / 3, q.w, q.h / 3, 'h'); f.o.set(.2); }); } open.home = g.five; } open.out = five;
    const ends = qs.map(q => [q.y, q.y + q.h + 4, q.x + q.w]); fs.forEach((f, k) => { const q = qs[open.home || 0]; five ? f.at('f' + g.five + g.spot, (y, h) => (g.fx ?? Math.max(near(y, h) + B, ...ends.filter(e => e[0] < y + h && e[1] > y).map(e => e[2])) + 6), g.ftop + k * g.F, B, g.F - 4, SP.snap) : f.at('h', q.x, q.y + k * q.h / 3, q.w, q.h / 3, SP.move); f.o.go(five ? off ? .35 : 1 : 0); });
    if (on) { const i = five ? g.five : g.q, c = five && g.side ? fs[g.k] : qs[i]; ring.at(five && g.side ? 'f' + g.k : 'q' + i, c.x, c.y, c.w, c.h, SP.snap); } ring.o.go(on && !off ? 1 : 0);
    const put = (n, q) => { const o = q.o.x; n.style.visibility = o > .02 ? 'visible' : 'hidden'; n.style.opacity = o.toFixed(2); n.style.transform = `translate(${num(q.x)}px,${num(q.y)}px)`; n.style.width = num(q.w) + 'px'; n.style.height = num(q.h) + 'px'; }; qs.forEach((q, i) => put(qb[i], q)); fs.forEach((q, i) => put(fb[i], q)); put(ringEl, ring);
    if (!on && ![...qs, ...fs, ring].some(q => q.o.x > .02) && !WP.some(q => q.v || q.x !== q.to)) open = null;
  }
  /* the start and end of every box, on the hour column at their true height. Two boxes that meet share one time */
  function times() {
    const l = [], add = (v, y, live, key) => { const s = l.find(t => Math.abs(t.v - v) < 1e-6); if (!s) l.push({ v, y, live, key }); else if (live) { s.y = y; s.live = 1; } }, small = whole();
    const q = off || g?.stage === 'press' ? null : g ? g.sel() : st ? { ok: true, s: st.s, e: st.end() } : pend ? { ok: true, s: pend.s, e: r5(pend.s + .5) } : null;
    if (q?.ok) { if (q.pick) add(q.s, fy, 1, 'ls'); else { add(q.s, se[0], 1, 'ls'); add(q.e, se[1], 1, 'le'); } }
    for (const b of S.boxes) { const n = nodes.get(b.id), m = moving?.b === b; if (m && off) continue; add(b.s, n ? at(n._a.x) : at(b.s), m, b.id + 's'); add(b.e, n ? at(n._b.x) : at(b.e), m, b.id + 'e'); }
    l.sort((a, b) => a.v - b.v); for (const t of l) { const k = reach ? bell(t.y) / reach : 0; t.k = k; t.r = 9 * (1 + .4 * k); t.c = Math.max(t.r, Math.min(T - t.r, t.y)); }
    if (small) for (let i = 1, p = l[0]; i < l.length; i++) { if (l[i].c - p.c < 13) l[i].off = 1; else p = l[i]; } // on the whole-day sheet a crowded time keeps only its mark
    const v = l.filter(t => !t.off); for (let n = 0; n < 4; n++) for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], d = a.r + b.r - 3 - (b.c - a.c); if (d > 0) { const w = a.live === b.live ? .5 : a.live ? 0 : 1; a.c -= d * w; b.c += d * (1 - w); } } // very short gaps: the words part, the marks stay
    const used = new Set(); for (const t of l) { // each time belongs to one edge of one box, so it travels with it
      used.add(t.key); let n = tm.get(t.key); if (!n) { n = el('<span class="tm num"><i></i><b><span></span></b></span>'); n._d = new Spring(t.c - t.y, SP.snap); tms.append(n); tm.set(t.key, n); } clearTimeout(n._t); n._t = 0; n.hidden = false; const w = clock(t.v), [m, b] = n.children, c = 'tm num' + (t.live ? ' live' : '');
      if (b.textContent !== w) { const up = n._v > t.v; b.firstChild.textContent = w; if (n._v !== undefined && !rigid) roll(b.firstChild, up ? -1 : 1); } n._v = t.v; if (n._c !== c) n.className = n._c = c; b.hidden = !!t.off; n._d.go(t.c - t.y); if (rigid) n._d.set(t.c - t.y); else if (n._d.step(step_)) slack = true; const C = t.y + n._d.x;
      m.style.transform = `translate(${num(bell(t.y))}px,${num(t.y)}px)`; b.style.transform = `translate(${num(Math.min(bell(C - t.r), bell(C + t.r)))}px,${num(C - 9)}px) scale(${(1 + .4 * t.k).toFixed(3)})`;
    }
    for (const [k, n] of tm) if (!used.has(k) && !n._t) { n.hidden = true; n._t = setTimeout(() => { n.remove(); tm.delete(k); }, 240); }
    return v;
  }
  function carryTags(id) { for (const [a, b] of [['ls', 's'], ['le', 'e']]) { const n = tm.get(a); if (n) { tm.delete(a); tm.set(id + b, n); } } } // the times of a new box stay the same objects
  function blocks() { // names, colors, and which one is picked
    const on = picking(), five = on && g.stage === 'fives', say_ = (n, t) => { const q = n.firstChild; if (q.textContent !== t) q.textContent = t; };
    if (on && (!open || open.R !== g.R)) { const y = lines[g.R], h = (lines[g.R + 1] - y) / 4, big_ = SL.o.x > .2 && !pend; qs.forEach((q, i) => { q.put(L, y + i * h, PW() - L, h, 'row'); q.o.set(.15); }); if (big_) ring.put(L + SL.l.x, se[0], PW() - L, se[1] - se[0], 'row'); else ring.put(L, y, PW() - L, h * 4, 'row'); ring.o.set(0); open = { R: g.R, home: 0, out: false }; WP.forEach((q, j) => q.set((j + 1) / 4)); } if (on) SL.o.go(0);
    qb.forEach((n, i) => { const c = 'qb num' + (on ? ' on' : '') + (on && i === (five ? g.five : g.q) ? five && g.side ? ' from' : ' me' : '') + (on && !g.startAt(r5(g.R + i / 4)).ok ? ' no' : ''); if (n._c !== c) n.className = n._c = c; if (on) say_(n, clock(g.R + i / 4)); });
    fb.forEach((n, k) => { const c = 'qb fb num' + (five ? ' on' : '') + (five && g.side && k === g.k ? ' me' : '') + (five && !g.startAt(r5(g.R + g.five / 4 + k / 12)).ok ? ' no' : ''); if (n._c !== c) n.className = n._c = c; if (five) { n.style.setProperty('--h', 35 + g.five * 25); say_(n, clock(g.R + g.five / 4 + k / 12)); } });
  }
  /* the finger takes charge of an hour: the box springs out from under it to the full width */
  function seize() { const y = g.y, b = bell(y), x = fin.x; if (SL.o.x < .3) { SL.l.set(x - 30 - L - b); SL.r.set(x + 30 - PW() - b); SL.a.set(y - 13); SL.b.set(y + 13); SL.o.set(.35); se = [y - 13, y + 13]; } for (const k of ['l', 'r', 'a', 'b']) SL[k].s = SP.pop; }
  let slack = false;
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(50, ts - (last || ts - 16)), ds = dt / 1000; last = ts; slack = false; step_ = ds;
    if (g && !off) g.tick(now()); if (!off && st?.held(now())) again_(); if (!off) edge(dt);
    const goal = picking() ? g.lines() : idle.b, k2 = calm() ? 1 : 1 - Math.exp(-dt / 38); let still = true;
    for (let i = 0; i < 25; i++) { if (calm()) { lines[i] = goal[i]; continue; } if (lines[i] === goal[i] && !LV[i]) continue; const m = Math.ceil(ds / .006), h = ds / m; for (let n = 0; n < m; n++) { LV[i] += ((goal[i] - lines[i]) * 520 - LV[i] * 46) * h; lines[i] += LV[i] * h; } if (Math.abs(goal[i] - lines[i]) > .15 || Math.abs(LV[i]) > 3) still = false; else { lines[i] = goal[i]; LV[i] = 0; } }
    const want = (g || st || moving) && !calm() ? 1 : 0; amp += (want - amp) * (1 - Math.exp(-dt / 70)); if (Math.abs(want - amp) > .004) still = false; else amp = want;
    if (moving) { const d = moving.py - fy; fy += d * k2; if (Math.abs(d) > .2) still = false; }
    if (g || st) read(); const draws = g ? g.stage === 'glide' : st || pend, r = draws && (g ? range(g.sel()) : st ? [st.s, st.end()] : [pend.s, pend.s + .5]); let i = 1;
    if (r) { // the edge you pull sits at the top of the curve. It leans a little toward the finger, then flows to the next time
      const y = [at(r[0]) + 1, at(r[1]) - 1]; if (g || st) { i = g && Math.floor(g.v) < g.row ? 0 : 1; y[i] += Math.max(-6, Math.min(6, ((g || st).py - y[i]) * .2)); }
      SL.a.go(y[0]); SL.b.go(y[1]); SL.l.go(off ? 16 : 0); SL.r.go(off ? -16 : 0); SL.o.go(1); if (Math.abs(SL.l.x) < 1 && SL.a.s === SP.pop) SL.a.s = SL.b.s = SP.snap; }
    const se0 = se; for (const k in SL) if (SL[k].step(ds)) still = false; se = [SL.a.x, SL.b.x]; if (open) for (const q of [...qs, ...fs, ring]) if (q.step(ds)) still = false; if (label.step(ds)) still = false;
    if (open) { const w = picking() && g.stage === 'fives' ? g.rows() : null; WP.forEach((q, j) => { q.go(w ? w[j + 1].y / (4 * g.Q) : (j + 1) / 4); if (q.step(ds)) still = false; }); }
    if (picking()) { // the peak belongs to the chosen time, wherever the thumb is. It leaves the finger with the speed it had
      const p = at(g.sel().s), n = Math.max(1, Math.ceil(ds / .006)), h = ds / n; if (calm()) { fy = p; fv = 0; } else for (let j = 0; j < n; j++) { fv += ((p - fy) * SP.snap[0] - fv * SP.snap[1]) * h; fy += fv * h; } if (Math.abs(p - fy) > .15 || Math.abs(fv) > 3) still = false; else { fy = p; fv = 0; } }
    else if (g || st) { const peak = draws ? se[i] : g ? g.y : fy, was_ = fy, go_ = draws && amp > .15 ? se[i] - se0[i] : 0, d = peak - fy - go_; fy += go_ + d * (amp > .15 ? k2 : 1); // it rides the edge you pull
      fv = ds ? Math.max(-1500, Math.min(1500, (fy - was_) / ds)) : 0; if (Math.abs(d) > .2) still = false; }
    draw(); step_ = 0; if (g || st || moving || open || !still || slack) raf = requestAnimationFrame(frame); else last = 0;
  }
  const run_ = () => { if (!raf) raf = requestAnimationFrame(frame); };
  /* near the top or bottom of the screen the page rolls on, unless the box has to stop */
  function edge(dt) {
    if (!(g?.stage === 'glide' || st?.moved || moving)) return; const E = 60, d = fin.cy < E ? fin.cy - E : fin.cy > H - E ? fin.cy - (H - E) : 0, dir = Math.sign(d); if (!d || dir !== Math.sign(fin.cy - fin.cy0) || dir === ((g || st)?.stop || bumped)) return;
    const s = sc(); P.scrollTop = s + dir * Math.min(1, Math.abs(d) / E) ** 2 * .4 * dt; if (sc() !== s) follow(); // up to five hours a second
  }
  const range = q => q.pick ? [q.s, q.s + q.pick / 60] : [q.s, q.e];
  let said = '';
  /* the box can't go further: one buzz, a nudge on the box in the way, and the words why */
  const inWay = (t, up) => S.boxes.find(b => b !== moving?.b && Math.abs((up ? b.e : b.s) - t) < .5 - 1e-6 && (up ? b.e <= t + 1e-6 : b.s >= t - 1e-6));
  function bump(d, b) { if (d !== bumped) { bumped = d; sel.classList.toggle('stop', !!d); if (d) { buzz(28); const n = b && nodes.get(b.id); if (n) mv(n, [{ translate: '0 0' }, { translate: `0 ${d * 5}px` }, { translate: '0 0' }], 260, null); } } }
  const reason = q => q.why === 'taken' ? ['A box is already there', ''] : q.why === 'midnight' ? ['Too close to midnight', 'A box needs 30 minutes'] : [`Only ${q.left} min free here`, 'A box needs 30 minutes'];
  function read() {
    const quiet_ = g?.stage === 'press'; if (off || quiet_) { if (quiet_) label.show(false); else if (said !== 'off') { said = 'off'; label.set('Let go to cancel'); } bump(0); return blocks(); } // nothing shows until the finger glides or holds
    bin.on('Let go here to cancel'); let t = '', n = '', no = false; const d = (g || st).stop, q = g ? g.sel() : { ok: true, s: st.s, e: st.end() }, w = d && inWay(d > 0 ? q.e : q.s, d < 0);
    if (!q.ok) { [t, n] = reason(q); no = true; } else if (q.pick) n = q.pick === 5 ? '' : g.stage === 'fives' ? g.ftop - sc() < 60 ? '' : 'Move right a little for 5-minute blocks' : 'Keep still for 5-minute blocks'; else t = dur(q.e - q.s);
    bump(d, w); const key = `${q.s} ${q.e} ${t}${n}`; // the length alone: the times stand on the hour column
    sel.classList.toggle('no', no); if (key !== said) { said = key; label.set(t + (n ? `<small>${esc(n)}</small>` : '')); buzz(4); }
    if (g && g.stage !== stage) { if (picking()) buzz(12); else if (stage !== 'glide') seize(); stage = g.stage; } blocks();
  }

  /* drawing, once the page is armed */
  const press = (x, cy) => {
    const t = now(), y = cy + sc(); fin = { x, cy, cy0: cy }; reach = Math.max(18, Math.min(52, x - M - 30)); settle(); if (pend) { st = new Stretch({ ...geo(), s: pend.s }); st.down(x, y, t); } else { const n = new Glide(geo()); if (!n.down(x, y, t)) return false; g = n; }
    fy = y; sel.classList.remove('waits'); said = ''; stage = null; bump(0); wrap.classList.add('touch'); read(); run_(); return true;
  };
  function again_() { // held still while a start waits: pick another one
    const n = new Glide(geo()), t = now(); if (!n.down(st.x, st.y, t - n.HOLD)) { st.t0 = Infinity; return; } g = n; g.tick(t); was = pend; pend = null; st = null;
  }
  const follow = () => { const y = fin.cy + sc(); if (g) g.move(fin.x, y, now()); else if (st) st.move(fin.x, y); else if (moving) carry(y); };
  const slide = (x, cy, Y) => {
    fin.x = x; fin.cy = cy; const o = bin.over(Y); if (o !== off) { off = o; bin.set(o); buzz(14); sel.classList.toggle('off', o); said = ''; if (g) g.still0 = now(); if (moving) label.set(o ? 'Let go to remove' : dur(moving.b.e - moving.b.s)); }
    if (!off) follow(); run_();
  };
  const calmDown = () => { hold = null; own = off = false; bin.off(); sel.classList.remove('off'); bump(0); label.show(false); wrap.classList.remove('touch'); };
  const lift = keep => {
    const q = g?.up(), z = st, c = off && keep; g = st = null; calmDown(); blocks(); run_();
    if (c) { const m = (se[0] + se[1]) / 2; SL.a.go(m - 6); SL.b.go(m + 6); SL.l.go(60); SL.r.go(-60); SL.o.go(0); pend = was = null; ui(); tell(fin.cy, GONE); return fire('cancel'); }
    if (z) { if (keep && (z.moved || z.y > at(z.s) - 6 && z.y < at(z.s + .5) + 6)) return commit(z.s, z.end()); return ui(); }
    if (!keep || q.kind === 'none') { pend = was; was = null; ui(); tell(fin.cy); if (keep) toast(reason(q).filter(Boolean).join('. ') + '.'); return; }
    if (q.tap) { ui(); return tell(fin.cy); } // a tap makes nothing. A box needs a glide or a hold
    was = null; if (q.kind === 'box') return commit(q.s, q.e);
    { const b = bell(Math.max(ring.y, Math.min(ring.y + ring.h, fy))); SL.l.set(ring.x - L - b); SL.r.set(ring.x + ring.w - PW() - b); SL.a.set(ring.y); SL.b.set(ring.y + ring.h); SL.o.set(1); for (const k of ['l', 'r', 'a', 'b']) SL[k].s = SP.move; se = [ring.y, ring.y + ring.h]; ring.o.set(0); } // the picked block opens into the box
    pend = { s: q.s }; ui(); P.scrollTo?.({ top: Math.max(0, idle.pos(q.s) - H * .25), behavior: calm() ? 'auto' : 'smooth' }); fire('start');
  };
  function commit(s, e) { adopt = { s: tOf(SL.a.x - 1), e: tOf(SL.b.x + 1), x: Math.max(0, bell(fy) + SL.l.x) }; arm(false); if (!free(s, e)) { adopt = null; return; } const n = box(s, e, null, 0); S.boxes.push(n); sync(); fire('made', n); chooseTask(n, true); }
  function drop() { if (g || st || !armed) return; if (pend) { pend = null; ui(); run_(); tell(H * .5, GONE); } else arm(false); fire('cancel'); }
  function wake(x, cy) { // the double tap: the page goes from scrolling to planning, and nothing else happens
    arm(true); buzz(12, true); tell(cy); const n = $('#wake', wrap); n.style.left = x + 'px'; n.style.top = cy + 'px'; mv(n, [{ transform: 'scale(.2)', opacity: .5 }, { transform: 'scale(16)', opacity: 0 }], 620); fire('awake');
  }

  /* moving a box that was picked up */
  function pickUp(b, x, cy) { const y = cy + sc(); fin = { x, cy, cy0: cy }; settle(); moving = { b, py: y, off: idle.inv(y) - b.s, was: [b.s, b.e] }; own = true; hold = true; buzz(18); fy = y; reach = 40; bin.on('Let go here to remove'); label.set(dur(b.e - b.s)); wrap.classList.add('touch'); run_(); }
  function carry(y) {
    const b = moving.b, len = b.e - b.s, s = r5(moving.was[0] + Math.round((idle.inv(y) - moving.off - moving.was[0]) * 2) / 2), ok = free(s, s + len, b); if (ok) { b.s = s; b.e = r5(s + len); }
    moving.py = Math.max(0, Math.min(T, ok ? y : idle.pos(Math.min(24, Math.max(0, b.s + moving.off))))); const d = ok ? 0 : s > b.s ? 1 : -1, w = d && S.boxes.find(q => q !== b && s < q.e - 1e-6 && s + len > q.s + 1e-6); if (d && !bumped) bump(d, w); else if (!d) bump(0);
  }
  function putDown(keep) { const m = moving, c = off && keep; moving = null; calmDown(); run_(); if (c) { [m.b.s, m.b.e] = m.was; return removeBox(m.b); } if (!keep) { [m.b.s, m.b.e] = m.was; return; } sync(); if (m.was[0] !== m.b.s) { fire('moved'); if (S.tour < 0) toast('Moved to ' + clock(m.b.s), () => { [m.b.s, m.b.e] = m.was; page?.sync(); }); } }

  /* one finger. Unarmed it scrolls, taps a box, or picks one up with a hold */
  const XY = e => { const r = P.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const forget = () => { clearTimeout(tap?.timer); tap = null; };
  P.onpointerdown = e => {
    if (hold || moving || g || st || tap || pinch || woke !== null || e.button > 0) return; const [x, cy] = XY(e), id = e.pointerId, t = now(), hit = e.target.closest?.('.bx'), b = hit && S.boxes.find(q => q.id === hit.dataset.b); clearTimeout(hintT);
    const grab = () => { try { P.setPointerCapture(id); } catch {} };
    if (armed) { own = true; hold = { id }; if (!press(x, cy)) { hold = null; own = false; toast('That time is taken. Start on an empty line.'); } else grab(); return; }
    if (!whole() && lastTap && t - lastTap.t < 340 && Math.hypot(x - lastTap.x, cy - lastTap.cy) < 44) { lastTap = null; own = true; woke = id; grab(); return wake(x, cy); } // this touch does nothing more, even if it moves
    tap = { id, x, cy, t, b, mouse: e.pointerType === 'mouse' }; if (b && !whole()) tap.timer = setTimeout(() => { if (tap?.id !== id) return; const p = tap; tap = null; hold = { id }; grab(); pickUp(b, p.x, p.cy); hold = { id }; }, 450);
  };
  P.onpointermove = e => {
    const [x, cy] = XY(e); if (hold?.id === e.pointerId) return slide(x, cy, e.clientY);
    if (tap?.id === e.pointerId && Math.hypot(x - tap.x, cy - tap.cy) > 8) { const p = tap; forget(); if (p.mouse && p.b && !whole()) { pickUp(p.b, p.x, p.cy); hold = { id: e.pointerId }; try { P.setPointerCapture(e.pointerId); } catch {} } }
  };
  P.onpointerup = e => {
    if (woke === e.pointerId) { woke = null; own = false; return; }
    if (hold?.id === e.pointerId) return moving ? putDown(true) : lift(true);
    if (tap?.id !== e.pointerId) return; const p = tap; forget(); if (now() - p.t > 600) return;
    if (whole()) return look(idle.inv(p.cy + sc())); if (p.b) return editBox(p.b);
    lastTap = { x: p.x, cy: p.cy, t: now() }; hintT = setTimeout(() => { if (!armed && !dead && page) toast('Double tap to start planning.'); }, 420);
  };
  P.onpointercancel = e => { if (woke === e.pointerId) { woke = null; own = false; } if (tap?.id === e.pointerId) forget(); if (hold?.id === e.pointerId) moving ? putDown(false) : lift(false); };
  P.oncontextmenu = e => e.preventDefault();
  /* the browser scrolls unless the finger is ours, and two fingers change how close you look */
  const two = e => { const [a, b] = e.touches, r = P.getBoundingClientRect(); return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, cy: (a.clientY + b.clientY) / 2 - r.top }; };
  P.addEventListener('touchstart', e => { if (e.touches.length === 2 && !g && !st && !moving) { forget(); zooming++; const p = two(e); pinch = { ...p, T, v: idle.inv(p.cy + sc()) }; if (e.cancelable) e.preventDefault(); } else if (own && e.cancelable) e.preventDefault(); }, { passive: false });
  P.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { if (e.cancelable) e.preventDefault(); const p = two(e); setT(Math.max(H, Math.min(24 * 130, pinch.T * p.d / pinch.d)), pinch.v, p.cy); } else if (own && e.cancelable) e.preventDefault(); }, { passive: false });
  P.addEventListener('touchend', e => { if (!pinch || e.touches.length > 1) return; const p = pinch, w = T < Math.max(H * 1.5, 24 * 38); pinch = null; if (w) zoomTo(H, p.v, p.cy); else if (T < 24 * 50) zoomTo(24 * 50, p.v, p.cy); if (w !== p.T < H * 1.3) fire(w ? 'whole' : 'closer'); });
  wrap.onclick = e => { const w = e.target.closest('[data-pe]')?.dataset.pe; if (w === 'no') return drop(); if (w === 'ok' && pend) return commit(pend.s, pend.s + .5); const n = e.target.closest('.bx'); if (n && e.detail === 0 && !armed) editBox(S.boxes.find(b => b.id === n.dataset.b)); }; // detail 0 is a keyboard press
  P.onkeydown = e => {
    if (e.key === 'Escape') return drop(); const b = S.boxes.find(q => q.id === e.target.dataset?.b), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!b) return;
    if (d) { e.preventDefault(); const s = r5(e.shiftKey ? b.s : b.s + d / 12), t = r5(b.e + (e.shiftKey ? d / 2 : d / 12)); if (free(s, t, b)) { b.s = s; b.e = t; sync(); nodes.get(b.id).focus(); fire('moved'); } }
    if (e.key === 'Delete') removeBox(b);
  };
  const first = S.at ?? (S.tour >= 0 ? 9.3 : S.day === TODAY ? S.now : Math.max(9, S.boxes[0]?.s ?? 9)); S.at = null; setT(S.whole ? H : big(), first, H * .3); if (S.arm) { S.arm = false; setTimeout(() => { if (!dead) { arm(true); tell(H * .3); } }, 60); }
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const h = P.clientHeight, w = P.clientWidth; if (!h || h === H && w === W || g || st || moving) return; const wh = whole(), v = idle.inv(sc()); H = h; W = w; setT(wh ? H : Math.max(T, H * 1.6), v, 0); }) : null; ro?.observe(P);

  async function finger(v, path) { // the guide's own finger uses the very same rules
    if (g || st || moving || dead) return; if (whole()) { setT(big(), v, H * .3); } const want = idle.pos(v) - H * .35; if (Math.abs(sc() - want) > H * .3 || idle.pos(v) < sc() + 20 || idle.pos(v) > sc() + H - 80) { P.scrollTo?.({ top: Math.max(0, want), behavior: calm() ? 'auto' : 'smooth' }); await wait(calm() ? 30 : 450); }
    const G = $('#ghost', P); let x = W * .52, cy = idle.pos(v) - sc(); const put = () => G.style.transform = `translate(${x}px,${cy + sc()}px)`;
    put(); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null);
    if (!armed) { await mv(G, [{ scale: 1 }, { scale: .7 }, { scale: 1 }], 200, null); await wait(calm() ? 10 : 90); if (dead || armed) return; wake(x, cy); await wait(calm() ? 10 : 500); }
    if (!dead && press(x, cy)) {
      for (const [to, ms] of path) { const a = [x, cy], z = to ? to(x, cy) : a, t0 = now(); if (to) await new Promise(res => { const f = () => { const q = Math.min(1, (now() - t0) / ms); x = a[0] + (z[0] - a[0]) * q; cy = a[1] + (z[1] - a[1]) * q; put(); if (!dead) slide(x, cy); q < 1 && !dead ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }); else await wait(ms); if (dead) return; }
      lift(true);
    } G.style.visibility = 'hidden';
  }
  page = {
    sync, look, drop: () => arm(false), pending: () => !!pend, armed: () => armed, busy: () => !!(g || st), geometry: () => ({ H, T, W, lines, amp, fy, pend, se, g, sc: sc(), whole: whole(), shifts: [...nodes].map(([id, n]) => [id, n._x]), SL, qs, fs, ring, open, nodes, off, fy, amp, at, label, T }),
    show: (a, b) => finger(a, [[null, 80], [(x, cy) => [x, cy + idle.pos(b) - idle.pos(a)], 850], [null, 200]]),
    showStart: h => finger(h + .5, [[null, 950], [x => [x, g.top + g.Q * 2.5 - sc()], 500], [null, 1050], [x => [x + 24, g.top + g.rows()[g.q].y + g.rows()[g.q].h / 2 - sc()], 400], [(x, y) => [x, y + g.F], 400], [null, 450]]),
    showLonger: () => pend && finger(pend.s + .5, [[null, 80], [(x, cy) => [x, cy + idle.pos(pend.s + 1) - idle.pos(pend.s)], 900], [null, 250]])
  };
  offPage = () => { dead = true; S.whole = whole(); clearTimeout(hintT); forget(); ro?.disconnect(); page = null; };
  sync();
}
/* the way out while a finger is down: a strip where the tabs are, so a thumb finds it below the page */
const bin = {
  on(t) { const n = $('#bin'); if (n._t === t) return; n._t = t; n.querySelector('span').textContent = t; n.classList.add('on'); },
  off() { const n = $('#bin'); n._t = null; n.classList.remove('on', 'over'); }, set(o) { $('#bin').classList.toggle('over', o); },
  over(y) { const n = $('#bin'); if (y === undefined || !n._t) return false; const r = n.getBoundingClientRect(); return r.height > 0 && y > r.top + 8; }
};
function removeBox(b, fresh) { const d = Object.keys(S.plan).find(k => S.plan[k].includes(b)); if (!d) return; S.plan[d] = S.plan[d].filter(x => x !== b); closeSheet(); page?.sync(); if (fresh) fire('removed'); toast(fresh && S.tab === 'today' ? 'Removed. The page scrolls again.' : 'Removed.', () => { if (!S.plan[d].some(x => b.s < x.e - 1e-6 && b.e > x.s + 1e-6)) { S.plan[d].push(b); page?.sync(); } }); }

/* ---------- sheets ---------- */
const sheet = $('#sheet'), card = $('#card'), scrim = $('#scrim'); let onSheet = {}, onCard = {};
/* A sheet that comes from a box starts as that box and grows into place. Closing it is the same movement home. Without a box it rises from the bottom */
const hero = { p: new Spring(0, SP.move, .003), b: null, A: null, B: null };
const rectOf = b => { const n = b && $(`[data-b="${b.id}"]`, pane), q = n?.getBoundingClientRect(), a = app.getBoundingClientRect(); return q?.width > 4 && q.bottom > a.top + 20 && q.top < a.bottom - 20 ? { x: q.left - a.left, y: q.top - a.top, w: q.width, h: q.height } : null; };
const sheetRect = sh => ({ x: 0, y: app.clientHeight - sh.offsetHeight, w: app.clientWidth, h: sh.offsetHeight + 24 });
function sheetFlow(sh) {
  if (sh._run) return; sh._run = true; flow(dt => {
    const y = sh._y.step(dt), h = sh === sheet && hero.b ? hero.p.step(dt) : false, H = $('#hero'), p = hero.p.x; sh.style.transform = sh._y.x ? `translateY(${sh._y.x.toFixed(1)}px)` : '';
    if (sh === sheet && hero.b) { const { A, B } = hero, m = k => A[k] + (B[k] - A[k]) * p; if (h && A && B) { H.style.visibility = 'visible'; H.style.transform = `translate(${m('x').toFixed(1)}px,${m('y').toFixed(1)}px)`; H.style.width = Math.max(4, m('w')).toFixed(1) + 'px'; H.style.height = Math.max(4, m('h')).toFixed(1) + 'px'; H.style.borderRadius = (10 + 14 * Math.max(0, p)).toFixed(0) + 'px'; H.firstChild.style.opacity = Math.max(0, Math.min(1, 1 - p * 1.7)).toFixed(2); sh.style.opacity = Math.max(0, Math.min(1, (p - .5) / .35)).toFixed(2); } else { H.style.visibility = 'hidden'; sh.style.opacity = ''; } }
    if (y || h) return true; sh._run = false; if (sh.inert) { sh.classList.remove('on'); sh.style.opacity = ''; if (sh === sheet) hero.b = null; } sh._done?.(); return false;
  });
}
function swap(sh, html, box_) {
  const body = $('.body', sh), was = sh.classList.contains('on') && !(sh.inert && sh === sheet && hero.b) ? Math.max(0, sh.offsetHeight - (sh._y?.x || 0)) : 0; sh.style.setProperty('--vh', app.clientHeight + 'px'); sh._y ??= new Spring(0, SP.move);
  body.innerHTML = html; body.scrollTop = 0; sh.classList.add('on'); sh.inert = false; const H = sh.offsetHeight || 500, A = !was && box_ && !calm() && rectOf(box_);
  if (A) { const back = hero.b === box_ && hero.p.x > 0; hero.b = box_; hero.A = A; hero.B = sheetRect(sh); if (!back) hero.p.set(0); hero.p.go(1); sh._y.set(0); const f = $('#hero').firstChild; f.className = 'bx ' + kind(box_); f.style.setProperty('--c', hue(task(box_.t))); }
  else { if (sh === sheet && hero.b) { hero.B = sheetRect(sh); hero.p.go(1); } sh._y.x = was ? H - was : H * 1.05; sh._y.go(0); if (was) { roll(body, .6); if (sh === sheet && hero.b && box_ === undefined) hero.b = hero.p.x < 1 ? hero.b : null; } }
  sheetFlow(sh);
}
function hideSheet(sh) {
  if (!sh.classList.contains('on')) return Promise.resolve(); sh.inert = true; const A = sh === sheet && hero.b && !calm() && rectOf(hero.b); if (A) { hero.A = A; hero.B = sheetRect(sh); hero.p.go(0); const f = $('#hero').firstChild; f.className = 'bx ' + kind(hero.b); f.style.setProperty('--c', hue(task(hero.b.t))); } else { if (sh === sheet) hero.b = null; sh.style.opacity = ''; $('#hero').style.visibility = 'hidden'; sh._y.go((sh.offsetHeight || 500) * 1.05); }
  sheetFlow(sh); return new Promise(res => { sh._done = res; });
}
let opened = 0;
const sheetOpen = () => sheet.classList.contains('on') && !sheet.inert;
function openSheet(html, acts, box_) { opened = performance.now(); onSheet = { x: closeSheet, ...acts }; scrim.classList.add('on'); swap(sheet, html, box_ || (onSheet.keep && hero.b) || undefined); }
function closeSheet() { scrim.classList.remove('on'); return hideSheet(sheet); }
scrim.onclick = () => { if (S.tour < 0 && performance.now() - opened > 350) closeSheet(); };
sheet.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onSheet[b.dataset.a]?.(b); };
card.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onCard[b.dataset.a]?.(b); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.tour < 0) closeSheet(); });
const top_ = (h, s = '', x = 'Close') => `<div class="top"><div><h2>${h}</h2>${s ? `<p class="s num">${s}</p>` : ''}</div>${x ? `<button class="link" data-a="x">${x}</button>` : ''}</div>`;
const taskBtn = (t, extra = '') => `<button class="opt" data-a="t" data-id="${t.id}" style="--c:${hue(t)}"><i class="sw" ${t.c ? '' : 'style="background:none;border:2px dotted var(--mute)"'}></i>${esc(t.n)}${extra}</button>`;
const span = b => `${clock(b.s)} to ${clock(b.e)}, ${dur(b.e - b.s)}`;

function chooseTask(b, fresh) {
  openSheet(top_('What is this time for?', span(b), S.tour < 0 ? 'Later' : '') + `<div class="tasks">${TASKS.map(t => taskBtn(t)).join('')}</div><div class="row" style="margin-top:8px"><button class="btn f" data-a="rm">Remove this box</button><button class="btn f" data-a="new">New task</button></div>`, {
    rm: () => removeBox(b, fresh), x: () => { closeSheet(); if (fresh) toast(`Added ${clock(b.s)} to ${clock(b.e)}.`, () => removeBox(b)); },
    t: x => { const t = task(x.dataset.id); b.t = t.id; b.deep = t.deep || 0; page?.sync(); fire('task', t); t.rest ? done(b) : depth(b, fresh); },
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
const padHtml = b => `<div class="pad" id="pad"><button data-a="d" data-d="0" aria-pressed="${!b.deep}"><b>Shallow</b><small>Easy to pause</small></button><button data-a="d" data-d="1" aria-pressed="${!!b.deep}"><b>Deep</b><small>Needs your full focus</small></button><div class="puck bx" id="puck" aria-hidden="true" style="--c:${hue(task(b.t))}">${esc(nameOf(b))}</div></div>`;
function padOn(b) {
  const p = $('#puck'), H = 79.5; let d = null;
  const set = (v, y) => { b.deep = v; p.classList.toggle('deep', !!v); p.classList.toggle('shallow', !v); p.style.transform = `translateY(${y ?? v * H}px)`; $$('#pad button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.d === v)); page?.sync(); };
  set(b.deep);
  p.onpointerdown = e => { d = { y: e.clientY, o: b.deep * H }; p.classList.add('drag'); try { p.setPointerCapture(e.pointerId); } catch {} };
  p.onpointermove = e => { if (!d) return; const y = Math.max(0, Math.min(H, d.o + e.clientY - d.y)), v = y > H / 2 ? 1 : 0; if (v !== b.deep) set(v, y); else p.style.transform = `translateY(${y}px)`; };
  p.onpointerup = p.onpointercancel = () => { if (!d) return; d = null; p.classList.remove('drag'); set(b.deep); };
  return x => set(+x.dataset.d);
}
function depth(b, fresh) {
  openSheet(top_('Deep or shallow?', `${esc(nameOf(b))}, ${clock(b.s)} to ${clock(b.e)}`, '') + padHtml(b) + `<div class="row">${fresh ? '<button class="btn f" data-a="rm">Remove</button>' : ''}<button class="btn go f" data-a="ok">Done</button></div>`, { d: x => set(x), rm: () => removeBox(b, fresh), ok: () => { fire('depth', b); done(b); } }, b); const set = padOn(b);
}
function done(b) { closeSheet(); page?.sync(); if (S.tab !== 'today' && !weekView) again(); fire('saved', b); }
/* a start on any 5 minutes, a length in 30-minute steps */
const hhmm = h => clock(h).padStart(5, '0'), unclock = (v, was) => { const [a, b] = v.split(':').map(Number); return v ? r5(a + b / 60) : was; };
const whyNot = (s, e) => s < 0 || e > 24 ? 'That runs past midnight.' : e - s < .5 - 1e-6 ? 'A box is at least 30 minutes.' : 'Another box is already there.';
const timeRows = (s, e) => `<div class="stack"><div class="row sp"><label for="s">Starts</label><div class="step"><button data-a="s" data-v="-1" aria-label="5 minutes earlier">−</button><input type="time" step="300" class="num" id="s" value="${hhmm(s)}"><button data-a="s" data-v="1" aria-label="5 minutes later">+</button></div></div><div class="row sp"><span>Length</span><div class="step"><button data-a="len" data-v="-1" aria-label="30 minutes shorter">−</button><b class="num" id="len">${dur(e - s)}</b><button data-a="len" data-v="1" aria-label="30 minutes longer">+</button></div></div></div><p class="s" id="clash" aria-live="polite" style="min-height:22px;margin-top:8px"></p>`;
function editBox(b) {
  if (!b) return; fire('tapped'); const t = task(b.t); if (!t && b.t !== 'away' && S.tour < 0) return chooseTask(b);
  const turn = (ds, dl) => { const s = r5(b.s + ds), e = r5(b.e + ds + dl); if (!free(s, e, b)) { $('#s').value = hhmm(b.s); $('#clash').textContent = whyNot(s, e); return mv($(dl ? '#len' : '#s'), [{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200); } b.s = s; b.e = e; $('#clash').textContent = ''; $('#s').value = hhmm(s); $('#len').textContent = dur(e - s); $('.top p', sheet).textContent = span(b); page?.sync(); };
  openSheet(top_(esc(nameOf(b)), span(b), '') + (t && !t.rest ? padHtml(b) : '') + timeRows(b.s, b.e) + `<div class="row" style="margin-top:6px"><button class="btn f" data-a="rm">Remove</button><button class="btn f" data-a="ch">Change task</button></div><button class="btn go wide" style="margin-top:8px" data-a="ok">Done</button>`,
    { d: x => set?.(x), s: x => turn(x.dataset.v / 12, 0), len: x => turn(0, x.dataset.v / 2), rm: () => { removeBox(b); fire('closed'); }, ch: () => chooseTask(b), ok: () => { done(b); fire('closed'); } }, b);
  const set = t && !t.rest ? padOn(b) : null; $('#s').onchange = () => turn(unclock($('#s').value, b.s) - b.s, 0);
}
function addByHand() {
  page?.drop(); let s = 9; while (s < 23.5 && !free(s, s + .5)) s = r5(s + 1 / 12); let n = free(s, s + 1) ? 1 : .5;
  const set = (a, l) => { s = r5(Math.max(0, Math.min(23.5, a))); n = Math.max(.5, l); $('#s').value = hhmm(s); $('#len').textContent = dur(n); const ok = free(s, s + n); $('#okb').disabled = !ok; $('#clash').textContent = ok ? '' : whyNot(s, s + n); };
  openSheet(top_('Add a box', 'The same as a glide, by hand') + timeRows(s, s + n) + `<button class="btn go wide" id="okb" data-a="ok">Choose the task</button><button class="btn wide" style="margin-top:8px" data-a="fill">Fill my day for me</button>`,
    { s: x => set(s + x.dataset.v / 12, n), len: x => set(s, n + x.dataset.v / 2), ok: () => { const b = box(s, s + n, null, 0); S.boxes.push(b); page?.sync(); chooseTask(b, true); }, fill: () => { const was = S.boxes, d = S.day; S.boxes = was.concat(sample().filter(n => free(n.s, n.e))); closeSheet(); page?.sync(); toast('Deep work first, then the rest.', () => { S.plan[d] = was; page?.sync(); }); } });
  $('#s').onchange = () => set(unclock($('#s').value, s), n);
}

/* ---------- to-dos: urgent against important decides where one may show up ---------- */
const QD = [['Do first', 'Urgent and important'], ['Do next', 'Important, not urgent'], ['Fit in', 'Urgent, less important'], ['If there’s time', 'Neither']];
const qOf = t => (t.imp ? 0 : 2) + (t.urg ? 0 : 1), setQ = (t, q) => { t.imp = q < 2 ? 1 : 0; t.urg = q % 2 ? 0 : 1; return t; };
const td = (n, q, m, t = null, done = null) => setQ({ id: 'd' + ++uid, n, m, t, done }, q);
const someTodos = () => [td('Reply about the delivery date', 0, 5), td('Send the signed quote', 0, 10, 'prop'), td('Check the shipping cost', 1, 15, 'prop'), td('Book the dentist', 1, 10), td('Test the form on the PC', 1, 10, 'form'), td('Ask for the new price list', 2, 5, 'calls'), td('Order printer paper', 2, 5), td('Tidy the downloads folder', 3, 15), td('Renew the library card', 1, 5, null, 11.25)];
const todo = id => S.todos.find(t => t.id === id), openT = () => S.todos.filter(t => t.done == null), byQ = l => l.sort((a, b) => qOf(a) - qOf(b));
/* what may show now: all of them in breaks and free time, only the allowed groups in shallow work, none in deep work */
const offer = (where, mins, not) => where === 'deep' ? [] : byQ(openT().filter(t => t.m <= mins + .01 && (where !== 'shallow' || S.show[qOf(t)]) && (!not || t.t !== not)));
const whereTxt = q => S.show[q] ? 'Shows in breaks and shallow work' : 'Shows in breaks and free time';
const hum = ms => { try { navigator.vibrate?.(ms); } catch {} };
const trow = (t, sub) => { const k = task(t.t); return `<div class="td${t.done != null ? ' did' : ''}" data-e="${t.id}" data-td="${t.id}"><button class="tk" data-k="${t.id}" aria-pressed="${t.done != null}" aria-label="Done: ${esc(t.n)}"><span class="tick">${TICK}</span></button><button class="tn" data-ed="${t.id}"><span><b class="tx">${esc(t.n)}</b></span><small class="num">${sub ?? (k ? `<i class="sw3" style="--c:${hue(k)}"></i>${esc(k.n)}, ` : '')}${t.m} min</small></button></div>`; };
let lift = null; const tickT = {};
function tick(id) { // the circle fills, a line runs through the words, and a moment later the row slides to its new place
  const t = todo(id); if (!t) return; const on = t.done == null; t.done = on ? S.now : null; hum(on ? 14 : 6);
  $$(`[data-td="${id}"]`).forEach(n => { n.classList.toggle('did', on); const b = $('.tk', n); b.setAttribute('aria-pressed', on); mv($('.tick', b), [{ transform: 'scale(.7)' }, { transform: 'none' }], 420, '--pop'); });
  clearTimeout(tickT[id]); tickT[id] = setTimeout(() => { delete tickT[id]; if (S.tab === 'today' && ['now', 'todo'].includes(S.sub.today) && !lift && !drag_) again(); }, on ? 900 : 350);
}
const rowClick = e => { const k = e.target.closest('[data-k]'), o = e.target.closest('[data-ed]'); if (k) tick(k.dataset.k); else if (o) editTodo(todo(o.dataset.ed)); return k || o; };
const pillOn = (a, v, l, on) => `<button class="pill" type="button" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
function editTodo(t, fresh) {
  const d = { ...t }, say = () => { const q = qOf(d), n = $('#tq'); if (n.firstChild.textContent !== QD[q][0]) { n.innerHTML = `<b>${QD[q][0]}</b><br>${whereTxt(q)}`; roll(n); } };
  openSheet(top_(fresh ? 'New to-do' : 'To-do', '', 'Close') + `<input class="in" id="tn" value="${esc(d.n)}" placeholder="What needs doing?" aria-label="To-do" autocomplete="off"><div class="row" style="margin-top:12px">${['urg', 'imp'].map(k => `<button class="pill f" style="text-align:center" data-a="flag" data-v="${k}" aria-pressed="${!!d[k]}">${k === 'urg' ? 'Urgent' : 'Important'}</button>`).join('')}</div><p class="s" id="tq" style="margin:10px 2px 0"><b>${QD[qOf(d)][0]}</b><br>${whereTxt(qOf(d))}</p>
    <p class="s" style="margin:14px 2px 8px">About how long?</p><div class="row">${[5, 10, 15, 30].map(m => `<button class="pill f" style="text-align:center;padding:0" data-a="m" data-v="${m}" aria-pressed="${m === d.m}">${m} min</button>`).join('')}</div>
    <p class="s" style="margin:14px 2px 8px">Part of a task?</p><div class="row rowx">${pillOn('t', '', 'No, general', !d.t)}${TASKS.filter(k => !k.rest).map(k => pillOn('t', k.id, `<i class="sw3" style="--c:${hue(k)}"></i>${esc(k.n)}`, d.t === k.id)).join('')}</div>
    <div class="row" style="margin-top:18px">${fresh ? '' : '<button class="btn f" data-a="rm">Remove</button>'}<button class="btn go f" data-a="ok">${fresh ? 'Add' : 'Save'}</button></div>`, {
    flag: x => { d[x.dataset.v] = d[x.dataset.v] ? 0 : 1; x.setAttribute('aria-pressed', !!d[x.dataset.v]); say(); },
    m: x => { d.m = +x.dataset.v; $$('[data-a=m]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); }, t: x => { d.t = x.dataset.v || null; $$('[data-a=t]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); },
    rm: () => { closeSheet(); dropTodo(t); }, ok: () => { d.n = $('#tn').value.trim(); if (!d.n) return $('#tn').focus(); fresh ? S.todos.push(d) : Object.assign(t, d); closeSheet(); again(); }
  }); if (fresh) $('#tn').focus();
}
function dropTodo(t) { const i = S.todos.indexOf(t); S.todos.splice(i, 1); again(); toast('To-do removed.', () => { S.todos.splice(i, 0, t); again(); }); }
function whenSheet() {
  openSheet(top_('When may they show up?') + `<p style="margin-bottom:6px">All of them show in breaks and free time. Choose which may also show during shallow work.</p>${QD.map((q, i) => `<div class="row sp item" style="padding:10px 0"><span><b>${q[0]}</b><br><small>${q[1]}</small></span><button class="pill" role="switch" data-a="sw" data-v="${i}" aria-checked="${!!S.show[i]}" aria-pressed="${!!S.show[i]}" aria-label="${q[0]} during shallow work">${S.show[i] ? 'Shallow too' : 'Breaks only'}</button></div>`).join('')}<p class="s" style="padding:14px 0;border-top:1px solid var(--line)">Deep work is never interrupted.</p>`, {
    sw: x => { const i = +x.dataset.v; S.show[i] = S.show[i] ? 0 : 1; x.setAttribute('aria-pressed', !!S.show[i]); x.setAttribute('aria-checked', !!S.show[i]); x.textContent = S.show[i] ? 'Shallow too' : 'Breaks only'; roll(x); }, x: () => { closeSheet(); again(); }
  });
}
const showsTxt = () => { const y = QD.filter((_, i) => S.show[i]).map(q => `<b>${q[0]}</b>`); return (y.length === 4 ? 'All of them may show during shallow work.' : y.length ? `${y.length > 1 ? y.slice(0, -1).join(', ') + ' and ' + y.at(-1) : y[0]} may show during shallow work. The rest wait for breaks.` : 'All of them wait for breaks.'); };
V['today.todo'] = () => {
  const d = S.draft, o = openT(), v = S.tby, done = S.todos.filter(t => t.done != null), focus = document.activeElement?.id === 'tnew';
  const groups = v === 'task' ? [[null, 'General'], ...TASKS.filter(t => !t.rest).map(t => [t.id, t.n])].map(([id, n]) => [n, o.filter(t => (t.t || null) === id), id ? `<i class="sw3" style="--c:${hue(task(id))}"></i>` : '', '']) : v === 'q' ? QD.map((x, i) => [x[0], o.filter(t => qOf(t) === i), '', x[1], i]) : [];
  pane.innerHTML = `<form data-e="add" id="tadd"><div class="row"><input class="in f" id="tnew" value="${esc(d.n)}" placeholder="Add a to-do" aria-label="Add a to-do" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></div><div class="tmore${d.n ? ' on' : ''}"><div><div class="row">${['urg', 'imp'].map(k => `<button type="button" class="pill f" style="text-align:center;padding:0" data-dr="${k}" aria-pressed="${!!d[k]}">${k === 'urg' ? 'Urgent' : 'Important'}</button>`).join('')}<button type="button" class="pill f" style="text-align:center;padding:0" data-dr="more">More</button></div></div></div></form>
    <div class="row" data-e="by" style="margin-top:12px">${[['q', 'List'], ['grid', 'Four groups'], ['task', 'By task']].map(([k, l]) => `<button class="pill f" style="text-align:center;padding:0" data-by="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`
    + (v === 'grid' ? `<div class="q4" data-e="q4">${QD.map((x, i) => { const l = o.filter(t => qOf(t) === i); return `<button data-q="${i}" aria-label="${x[0]}, ${x[1]}, ${l.length} to-dos"><b>${x[0]}</b><small>${x[1]}</small>${l.slice(0, 4).map(t => `<span>${esc(t.n)}</span>`).join('')}${l.length > 4 ? `<small>${l.length - 4} more</small>` : l.length ? '' : '<small>Empty</small>'}</button>`; }).join('')}</div>` : '')
    + groups.filter(g => g[1].length).map(g => `<h3 class="gh" data-e="g${esc(g[0])}"${g[4] != null ? ` id="g${g[4]}"` : ''}>${g[2]}${esc(g[0])}${g[3] ? `<small>${g[3]}</small>` : ''}</h3>` + byQ(g[1]).map(t => trow(t, v === 'task' ? QD[qOf(t)][0] + ', ' : undefined)).join('')).join('')
    + (!o.length ? '<p class="s" data-e="none" style="padding:22px 2px">Nothing left to do. Add something when it comes to mind.</p>' : '')
    + `<p class="s" data-e="where" style="margin:14px 2px 0">${v === 'grid' ? 'Tap a group to open it. ' : 'Keep still on a to-do to move it to another group. '}${showsTxt()} <button class="link" data-when style="min-height:44px;padding:0 2px;color:var(--ink);text-decoration:underline;text-underline-offset:3px">Change</button></p>`
    + (done.length ? `<button class="link gh" data-e="dn" data-dn aria-expanded="${!!S.tdone}" style="padding:0;margin-top:4px">${S.tdone ? 'Hide' : 'Show'} ${done.length} done today</button>${S.tdone ? done.map(t => trow(t)).join('') : ''}` : '');
  const inp = $('#tnew', pane); if (focus) { inp.focus(); inp.setSelectionRange?.(99, 99); } inp.oninput = () => { d.n = inp.value; $('.tmore', pane).classList.toggle('on', !!d.n.trim()); };
  $('#tadd', pane).onsubmit = e => { e.preventDefault(); const n = d.n.trim(); if (!n) return inp.focus(); const t = td(n, qOf(d), 10); S.todos.push(t); S.draft = { n: '', imp: 0, urg: 0 }; again(); toast(`Added to ${QD[qOf(t)][0]}.`); };
  pane.onclick = e => {
    if (lift || skipClick || rowClick(e)) return; const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.dr === 'more') { const n = d.n.trim(); const f = td(n, qOf(d), 10); S.draft = { n: '', imp: 0, urg: 0 }; again(); return editTodo(f, true); } if (s.dr) { d[s.dr] = d[s.dr] ? 0 : 1; b.setAttribute('aria-pressed', !!d[s.dr]); return; }
    if (s.q) { S.tby = 'q'; again(); const g = $('#g' + s.q, pane); if (g) pane.scrollTo?.({ top: Math.max(0, g.offsetTop - pane.offsetTop - 70), behavior: calm() ? 'auto' : 'smooth' }); } if (s.by) { S.tby = s.by; again(); } if ('when' in s) whenSheet(); if ('dn' in s) { S.tdone = !S.tdone; again(); }
  };
  carryTodos();
};
/* keep still on a to-do: it lifts, and the four groups open up over the screen to catch it */
let skipClick = false, drag_ = false;
pane.addEventListener('touchmove', e => { if (lift && e.cancelable) e.preventDefault(); }, { passive: false });
function carryTodos() {
  let p = null, T; const stop_ = () => { clearTimeout(T); p = null; };
  pane.onpointerdown = e => { const n = e.target.closest('.td'); if (!n || lift || (e.button ?? 0) > 0 || todo(n.dataset.td)?.done != null) return; p = { id: e.pointerId, x: e.clientX, y: e.clientY, n }; skipClick = false; clearTimeout(T); T = setTimeout(() => { if (p) { lift = liftUp(todo(p.n.dataset.td), p.n, p.x, p.y); try { pane.setPointerCapture(p.id); } catch {} } }, 330); };
  pane.onpointermove = e => { if (lift) return lift.move(e.clientX, e.clientY); if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stop_(); else if (p) { p.x = e.clientX; p.y = e.clientY; } };
  pane.onpointerup = e => { stop_(); if (!lift) return; const l = lift; skipClick = true; setTimeout(() => { skipClick = false; }, 60); l.drop(e.clientX, e.clientY); lift = null; };
  pane.onpointercancel = () => { stop_(); if (lift) { lift.drop(); lift = null; } }; pane.oncontextmenu = e => { if (lift || p) e.preventDefault(); };
  offPage = () => { stop_(); if (lift) { lift.drop(); lift = null; } pane.onpointerdown = pane.onpointermove = pane.onpointerup = pane.onpointercancel = pane.oncontextmenu = null; };
}
function liftUp(t, n, X, Y) {
  const a = app.getBoundingClientRect(), rel = q => ({ x: q.left - a.left, y: q.top - a.top, w: q.width, h: q.height }), P = { x: pane.offsetLeft, y: pane.offsetTop, w: pane.offsetWidth || 340, h: pane.offsetHeight || 560 }, c = QD.map((_, i) => { const b = $('#g' + i, pane); return b ? rel(b.getBoundingClientRect()) : null; }), from = rel(n.getBoundingClientRect());
  const Z = el(`<div id="zones">${QD.map((q, i) => `<div data-z="${i}" class="${qOf(t) === i ? 'own' : ''}"><b>${q[0]}</b><small>${q[1]}</small><small>${S.show[i] ? 'Breaks and shallow work' : 'Breaks only'}</small></div>`).join('')}</div>`), fly = el(`<div class="td fly"><span class="tick"></span><b class="tx">${esc(t.n)}</b></div>`); app.append(Z, fly); n.classList.add('up');
  const g = 8, w = (P.w - g * 3) / 2, h = (P.h - g * 3) / 2, full = i => [P.x + g + (i % 2) * (w + g), P.y + g + (i > 1 ? h + g : 0), w, h], zs = [...Z.children].map((z, i) => { const s = new Shape(SP.move), q = c[i]?.w > 4 ? c[i] : { x: P.x + g + (i % 2) * (w + g), y: P.y, w, h: 60 }; s.put(q.x, q.y, q.w, q.h, 'cell'); s.o.set(0).go(1); return { z, s, i, q }; });
  const W = Math.min(270, P.w * .78), f = { x: new Spring(from.x, SP.snap), y: new Spring(from.y, SP.snap), w: new Spring(from.w || W, SP.snap), o: new Spring(1, SP.fade, .01) }; let hot = -1, off = false, over_ = false, gone = false;
  const aim_ = (x, y) => { f.x.go(Math.max(6, Math.min((app.clientWidth || 360) - W - 6, x - a.left - W / 2))); f.y.go(y - a.top - 74); f.w.go(W); };
  const at = (x, y) => { x -= a.left; y -= a.top; return y < P.y - 30 ? -1 : (y > P.y + P.h / 2 ? 2 : 0) + (x > P.x + P.w / 2 ? 1 : 0); };
  const paint = dt => { let m = false; for (const { z, s, i, q } of zs) { gone ? s.at('cell', q.x, q.y, q.w, q.h) : s.at('full', ...full(i)); m = s.step(dt) || m; z.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; z.style.width = s.w.toFixed(1) + 'px'; z.style.height = s.h.toFixed(1) + 'px'; z.style.opacity = s.o.x.toFixed(2); }
    for (const k of ['x', 'y', 'w', 'o']) m = f[k].step(dt) || m; fly.style.transform = `translate(${f.x.x.toFixed(1)}px,${f.y.x.toFixed(1)}px)`; fly.style.width = f.w.x.toFixed(0) + 'px'; fly.style.opacity = f.o.x.toFixed(2); if (gone && !m) { over_ = true; Z.remove(); fly.remove(); return false; } return !over_; };
  const mark = i => { if (i === hot) return; hot = i; zs.forEach(q => q.z.classList.toggle('hot', q.i === i)); if (i >= 0) hum(8); }; hum(18); aim_(X, Y); mark(at(X, Y)); bin.on('Let go here to remove'); flow(paint);
  return { move(x, y) { aim_(x, y); const o = bin.over(y); if (o !== off) { off = o; bin.set(o); hum(14); } mark(o ? -1 : at(x, y)); },
    drop(x, y) { const i = x === undefined ? -1 : off ? -2 : at(x, y), was = qOf(t); gone = true; bin.off(); zs.forEach(q => q.s.o.go(0)); const q = i >= 0 ? full(i) : null; if (q) { f.x.go(q[0] + 8); f.y.go(q[1] + q[3] / 2 - 26); f.w.go(q[2] - 16); } f.o.go(0); n.classList.remove('up'); lift = null;
      if (i === -2) return dropTodo(t); if (i >= 0 && i !== was) { setQ(t, i); again(); fire('sorted', t); toast(`Moved to ${QD[i][0]}.`, () => { setQ(t, was); again(); }); } } };
}

/* ---------- Now ---------- */
class Strip { // boxes on a column of time that slide and stretch, never jump
  constructor() { this.m = new Map(); }
  to(n, y, h) { let q = this.m.get(n); if (!q) { this.m.set(n, q = { y: new Spring(y, SP.snap), h: h == null ? null : new Spring(h, SP.snap) }); this.put(n, q); } else { q.y.go(y); if (h != null) q.h.go(h); this.run(); } }
  put(n, q) { n.style.transform = `translateY(${q.y.x.toFixed(1)}px)`; if (q.h) n.style.height = Math.max(3, q.h.x).toFixed(1) + 'px'; }
  run() { if (this.on) return; this.on = true; flow(dt => { let m = false; for (const [n, q] of this.m) { const a = q.y.step(dt), b = q.h?.step(dt); this.put(n, q); m = m || a || b; } this.on = !!m; return this.on; }); }
}
let ngWas = null; // where the boxes stood a moment ago, so a new plan flows on from there
const fixed_ = b => b.t === 'lunch' || b.fix, same_ = l => l.map(b => ({ ...b }));
V['today.now'] = () => {
  const b = cur(), h = S.hold, k = b && kind(b), nx = sortB().find(x => x.s >= (b ? b.e : S.now) - 1e-6), end = b ? b.e : nx?.s, mins = end ? Math.round((end - S.now) * 60) : 0, away = b?.t === 'away', rest = !b || k === 'rest', sw = b && !rest, back = away && nx?.part ? nx : null;
  const steps = sw ? S.todos.filter(t => t.t === b.t) : [], list = away ? [] : offer(rest ? 'rest' : k, end ? mins : 60, sw ? b.t : null).slice(0, rest ? 3 : 1), old = sw && [...S.acts].reverse().find(a => a.t === b.t && a.s < b.s && S.lines[a.s]);
  pane.innerHTML = `<div data-e="top"><p class="nk">${sw ? `<i class="bx ${k}" style="--c:${hue(task(b.t))}"></i>` : ''}${away ? 'Paused' : k === 'deep' ? 'Deep work' : k === 'shallow' ? 'Shallow work' : b ? 'Rest' : 'Free time'}</p><h2 style="font-size:28px">${b ? esc(nameOf(b)) : end ? `Free until ${clock(end)}` : 'Nothing more planned'}</h2>${end ? `<p style="margin-top:6px"><span class="big num" id="nm">${mins}</span> <span class="s" style="font-size:16px">minutes left</span></p>` : ''}</div>`
    + (h ? `<div class="chg" data-e="hold" style="margin:14px 0 0"><h3>${dur(h.left)} of ${esc(task(h.t)?.n || 'your box')} is waiting</h3>${h.line ? `<p class="s" style="margin:4px 0 0">${esc(h.line)}</p>` : ''}<button class="btn go wide" style="margin-top:12px" data-o="pick">${b ? `Pick it up at ${clock(b.e)}` : 'Pick it up now'}</button></div>` : '')
    + (back ? `<p data-e="back" style="margin-top:8px">The rest of ${esc(task(back.t)?.n)}, ${dur(back.e - back.s)}, starts again at ${clock(back.s)}.</p>` : old ? `<p class="s" data-e="old" style="margin-top:8px">Last time: ${esc(S.lines[old.s])}</p>` : '')
    + (b || nx ? '<div id="ng" data-e="ng"></div>' : '')
    + (b ? `<div class="row" data-e="acts" style="margin-top:14px"><button class="btn f" style="padding:0" data-o="over">More time</button>${sw ? '<button class="btn f" style="padding:0" data-o="stop">Stop here</button><button class="btn go f" style="padding:0" data-o="end">Finished</button>' : `<button class="btn go f" style="padding:0" data-o="back">${away ? 'I’m back' : 'End it now'}</button>`}</div>` : '<button class="btn wide" data-e="plan" style="margin-top:14px" data-o="plan">Plan this time</button>')
    + (sw ? `<h3 class="gh" data-e="gs">Steps for ${esc(task(b.t).n)}</h3>${steps.filter(t => t.done == null).concat(steps.filter(t => t.done != null)).map(t => trow(t, '')).join('')}<button class="link" data-e="ns" data-o="step" style="padding:0">Add a step</button>` : '')
    + (list.length ? `<h3 class="gh" data-e="gl">${rest ? 'Small things that fit' : 'Also waiting'}</h3>${list.map(t => trow(t)).join('')}` : '')
    + (rest && !away ? `<p class="s" data-e="or" style="margin:8px 2px 0">${list.length ? 'Or just rest. They’ll wait.' : 'Nothing small fits here. Just rest.'}</p>` : k === 'deep' ? '<p class="s" data-e="or" style="margin:12px 2px 0">The phone stays quiet. Only a small dot appears, and no to-dos.</p>' : '')
    + '<div class="item" data-e="shut" style="margin-top:18px"><button class="btn wide" data-o="shut">Close the day</button></div>';
  { const n = $('#ng', pane); if (n) nowStrip(n, b, nx); }
  pane.onclick = e => {
    if (skipClick || rowClick(e)) return; const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'over') over(b); if (o === 'end') boxEnd(b); if (o === 'shut') shutdown(); if (o === 'stop') stopHere(b); if (o === 'plan') go('today', 'plan'); if (o === 'pick') pickUp_();
    if (o === 'step') editTodo({ ...td('', 1, 10, b.t) }, true); if (o === 'back') endRest(b);
  };
};
/* the piece of the day you are in, enlarged. What has passed is faded, and the lower edge can be dragged */
function nowStrip(ng, b, nx) {
  const t0 = b ? b.s : S.now, len = (b ? b.e : nx.s) - t0, id = b?.id || 'free', k = S.nk?.id === id ? S.nk.k : Math.max(56, Math.min(124, 128 / Math.max(.25, len))), y = h => (h - t0) * k + 10, st = new Strip(); S.nk = { id, k };
  const base = S.boxes.filter(q => q.e > t0 + 1e-6 && q.s < t0 + len + 2.2).sort((p, q) => p.s - q.s).slice(0, 4), H = Math.min(236, Math.max(y(b ? b.e : nx.s) + 62, y(base.at(-1).e) + 14)); ng.style.height = H + 'px';
  ng.innerHTML = base.map(q => `<div class="bx ${kind(q)}${q === b ? ' cur' : ''}" data-b="${q.id}" style="--c:${hue(task(q.t))}">${q === b ? '<u></u>' : `<span>${esc(nameOf(q))}</span><small>${dur(q.e - q.s)}</small>`}</div>`).join('') + base.map(q => `<b class="nt${q === b ? ' me' : ''}" data-s="${q.id}"></b>`).join('') + '<b class="nt me" data-end></b>' + (b ? '<div class="nln"><b>Now</b></div>' + '<button id="grip" aria-label="Move the end. Use the up and down arrows"><i></i></button>' : '');
  const N = q => $(`[data-b="${q.id}"]`, ng), TL = q => $(`[data-s="${q.id}"]`, ng), endL = $('[data-end]', ng), grip = $('#grip', ng), num = $('#nm', pane);
  const lay = (l, lean = 0) => { // every box and time to its place for this plan
    const L_ = base.map(q => l.find(x => x.id === q.id) || q); let last = -99; const me = b && L_.find(q => q.id === b.id), e = me ? me.e : null;
    L_.forEach((q, i) => { const n = N(q), h = (q.e - q.s) * k - 3 + (q === me ? lean : 0); st.to(n, y(q.s), h); n.classList.toggle('tiny', h < 36); const tl = TL(q), yy = y(q.s) - 9; tl.textContent = clock(q.s); st.to(tl, yy); const hide = yy - last < 16 || (e != null && q !== me && Math.abs(q.s - e) < 16 / k); tl.hidden = hide; if (!hide) last = yy; });
    if (me) { endL.textContent = clock(e); st.to(endL, y(e) - 9 + lean); st.to(grip, y(e) - 37 + lean); const hh = Math.max(H, y(e) + 62) + 'px'; if (ng.style.height !== hh) ng.style.height = hh; const t = String(Math.max(0, Math.round((e - S.now) * 60))); if (num && num.textContent !== t) { const up = +t > +num.textContent; num.textContent = t; roll(num, up ? 1 : -1); } } else endL.hidden = true;
  };
  const old = ngWas && performance.now() - ngWas.t < 80 && !calm() ? ngWas : null; ngWas = null;
  if (old) { for (const q of base) { const w = old.m[q.id] || old.m[q.from], n = N(q); if (w) st.to(n, w[0], w[1]); else mv(n, [{ opacity: 0 }, { opacity: 1 }], 260, null, 80); } if (old.title !== $('h2', pane).textContent) roll($('[data-e=top]', pane)); }
  offPage = () => { ngWas = { t: performance.now(), title: $('h2', pane)?.textContent, m: Object.fromEntries(base.map(q => { const c = st.m.get(N(q)); return [q.id, [c.y.x, c.h.x]]; })) }; };
  lay(S.boxes); if (!b) return; $('u', N(b)).style.height = Math.max(0, (S.now - b.s) * k) + 'px'; $('.nln', ng).style.transform = `translateY(${y(S.now)}px)`;
  let g = null; const ok = a => { const e = r5(b.e + a); if (e <= S.now + 1e-6 || e - b.s < .5 - 1e-6 && a < 0) return null; const r = pushed(S.boxes, b.id, a); return r.wall || r.p.at(-1).e > 24 + 1e-6 ? null : r; };
  const set = (a, lean) => { let n = 0, r = ok(0), s = Math.sign(a), stop = false; for (let i = 1; i <= Math.round(Math.abs(a) / .5); i++) { const q = ok(i * .5 * s); if (!q) { stop = true; break; } n = i * .5 * s; r = q; } if (g && n !== g.a) { hum(8); g.bump = false; } if (g && stop && !g.bump) { g.bump = true; hum(24); } if (g) { g.a = n; g.r = r; g.stop = stop; } lay(r.p, stop ? 0 : lean); return [n, r]; };
  const save = (a, r) => { drag_ = false; if (!a) return lay(S.boxes); const last = r.p.at(-1), sheet_ = r.late > 1e-6 && last.id !== b.id && last.e > S.boxes.reduce((m, x) => Math.max(m, x.e), 0) + 1e-6; if (sheet_) { over(b, 'That moves your finish', a); lay(S.boxes); return; } const was = same_(S.boxes); S.boxes = r.p; again(); toast(`Now until ${clock(r.p.find(x => x.id === b.id).e)}.${r.moved ? ` ${r.moved === 1 ? 'One box' : r.moved + ' boxes'} moved.` : ''}`, () => { S.boxes = was; again(); }); };
  grip.onpointerdown = e => { g = { y: e.clientY, a: 0, r: null }; drag_ = true; ng.classList.add('drag'); hum(12); try { grip.setPointerCapture(e.pointerId); } catch {} };
  grip.onpointermove = e => { if (!g) return; const d = (e.clientY - g.y) / k, a = Math.round(d / .5) * .5; set(a, Math.max(-7, Math.min(7, (d - a) * k * .22))); };
  grip.onpointerup = grip.onpointercancel = e => { if (!g) return; const q = g; g = null; ng.classList.remove('drag'); skipClick = true; setTimeout(() => { skipClick = false; }, 60); save(e.type === 'pointerup' ? q.a : 0, q.r); };
  grip.onkeydown = e => { const s = e.key === 'ArrowDown' ? .5 : e.key === 'ArrowUp' ? -.5 : 0; if (!s) return; e.preventDefault(); const r = ok(s); if (r) { save(s, r); $('#grip', pane)?.focus(); } };
}
/* stopping in the middle of a box. The part you did stays, and the rest is a box of its own that can start again later */
const record = b => { const s = Math.max(lastEnd() > S.now ? b.s : lastEnd(), b.s); if (S.now - s > 1e-6) S.acts.push({ s, e: S.now, t: b.t === 'away' ? null : b.t, n: b.n || null, deep: b.deep }); };
function cutHere(b) { const left = r5(b.e - S.now); record(b); if (S.now - b.s < 1 / 24) S.boxes = S.boxes.filter(x => x.id !== b.id); else b.e = r5(S.now); return left; }
const restOf = (b, s, left) => ({ id: 'b' + ++uid, from: b.id, s: r5(s), e: r5(s + left), t: b.t, deep: b.deep, part: 1 });
function pack(first, from) { // the rest goes in first, and the boxes after it make room around whatever is fixed
  const l = S.boxes.filter(b => b.s < from - 1e-6 && (b.e <= from + 1e-6 || fixed_(b))), F = S.boxes.filter(b => fixed_(b)).sort((a, b) => a.s - b.s), q = [...(first ? [first] : []), ...S.boxes.filter(b => !l.includes(b) && !fixed_(b)).sort((a, b) => a.s - b.s)]; let t = from;
  for (const b of q) { const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of F) if (x < f.e - 1e-6 && x + n > f.s + 1e-6) x = f.e; b.s = r5(x); b.e = r5(x + n); t = b.e; } if (first) S.boxes.push(first); sortB(); return S.boxes.at(-1).e;
}
const gapFor = (n, from, day = TODAY, to = 22) => { for (let s = r5(from); s + n <= to + 1e-6; s = r5(s + 1 / 12)) if (!S.plan[day].some(b => s < b.e - 1e-6 && s + n > b.s + 1e-6)) return s; return null; };
const keep_ = () => { const p = same_(S.boxes), q = same_(S.plan[TODAY + 1] || []), a = same_(S.acts), h = S.hold, l = { ...S.lines }; return () => { S.boxes = p; if (S.plan[TODAY + 1]) S.plan[TODAY + 1] = q; S.acts = a; S.hold = h; S.lines = l; again(); }; };
function stopHere(b) {
  const left = r5(b.e - S.now), undo = keep_(), later_ = (() => { const w = b.e, was = b.e; b.e = r5(S.now); const g = gapFor(left, S.now + .5); b.e = was; return g; })(), tom = TODAY < 365 ? gapFor(left, 9, TODAY + 1) : null;
  const fin = (msg, put) => { const line = $('#sl').value.trim(); cutHere(b); const a = S.acts.at(-1); if (line && a) S.lines[a.s] = line; put(line); closeSheet(); again(); toast(msg, undo); };
  openSheet(top_('Stop here?', `${dur(left)} of ${esc(nameOf(b))} is left`) + `<input class="in" id="sl" placeholder="Where did you stop?" aria-label="Where did you stop?" autocomplete="off"><p class="s" style="margin:16px 2px 8px">When will you do the rest?</p><div class="stack">${later_ != null ? `<button class="opt" data-a="later">Later today<small class="num">${clock(later_)}</small></button>` : ''}${tom != null ? `<button class="opt" data-a="tom">Tomorrow<small class="num">${clock(tom)}</small></button>` : ''}<button class="opt" data-a="mine">I’ll pick it up myself<small>it waits here</small></button></div>`, {
    later: () => fin(`The rest starts at ${clock(later_)}.`, () => { S.boxes.push(restOf(b, later_, left)); sortB(); }), tom: () => fin(`The rest is planned for tomorrow at ${clock(tom)}.`, () => S.plan[TODAY + 1].push(restOf(b, tom, left))), mine: () => fin('The rest waits here.', line => { S.hold = { t: b.t, deep: b.deep, left, line }; })
  }, b);
}
function pickUp_() { const h = S.hold, undo = keep_(), c = cur(), s = c ? c.e : r5(S.now); S.hold = null; const e = pack(restOf(h, s, h.left), s); again(); toast(`Planned from ${clock(s)}.${e > FIN + 1e-6 ? ` Your day now ends at ${clock(e)}.` : ''}`, undo); }
function stopOutside(n, until) { // something fixed begins in the middle of a box: it takes its time, and the rest of the box follows it
  const b = cur(), undo = keep_(); let first = null; if (b) { const left = r5(b.e - S.now), work = kind(b) !== 'rest'; cutHere(b); if (work && left > 1e-6) first = restOf(b, until, left); } S.boxes.push({ id: 'b' + ++uid, s: r5(S.now), e: r5(until), t: 'away', n, deep: 0, fix: 1 }); const e = pack(first, until); return { undo, first, e };
}
function endRest(b) { const undo = keep_(), was = b.e, nx = b.t === 'away' && S.boxes.find(x => x.part && Math.abs(x.s - was) < 1e-6); record(b); if (S.now - b.s < 1 / 24) S.boxes = S.boxes.filter(x => x !== b); else b.e = r5(S.now); if (nx) { const n = nx.e - nx.s; nx.s = r5(S.now); nx.e = r5(S.now + n); } again(); toast(nx ? `${task(nx.t)?.n} goes on.` : 'Done resting.', undo); }
/* running over: later boxes slide just far enough, and free time soaks it up */
function pushed(list, id, add) {
  const p = list.map(b => ({ ...b })).sort((a, b) => a.s - b.s), i = p.findIndex(b => b.id === id), fixed = p.filter((b, j) => j > i && fixed_(b)); p[i].e = r5(p[i].e + add); let moved = 0, t = p[i].e;
  const wall = fixed.find(f => p[i].s < f.e && t > f.s);
  for (const b of p.slice(i + 1)) { if (fixed.includes(b)) continue; const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of fixed) if (x < f.e && r5(x + n) > f.s) x = f.e; if (x !== b.s) { b.s = x; b.e = r5(x + n); moved++; } t = b.e; }
  p.sort((a, b) => a.s - b.s); return { p, moved, wall, late: Math.max(0, p.at(-1).e - FIN) };
}
function over(b, title = 'How much longer?', first = .5) {
  const show = add => {
    const r = pushed(S.boxes, b.id, add), last = r.p.at(-1);
    const no = r.wall || last.e > 24, txt = r.wall ? `${nameOf(r.wall)} is fixed at ${clock(r.wall.s)}, so this doesn’t fit.` : last.e > 24 ? 'That runs past midnight.' : r.late ? `${nameOf(last)} would end at ${clock(last.e)}, after your finish time of ${clock(FIN)}.` : r.moved ? `${r.moved === 1 ? 'One box moves' : r.moved + ' boxes move'} later. You still finish by ${clock(FIN)}.` : 'Nothing else has to move.';
    const use = drop => { S.boxes = drop ? pushed(S.boxes.filter(x => x.id !== last.id), b.id, add).p : r.p; closeSheet(); if (S.tour < 0) go('today', 'plan'); toast('Plan updated. Changing it never lowers your score.'); };
    openSheet(top_(title, esc(nameOf(b))) + `<div class="row">${[.5, 1, 1.5].map(v => `<button class="pill f" style="text-align:center" data-a="m" data-v="${v}" aria-pressed="${v === add}">+${dur(v)}</button>`).join('')}</div><p style="margin:16px 0">${txt}</p>`
      + (r.late && !no && last.id !== b.id ? `<div class="stack"><button class="btn go" data-a="tom">Move ${esc(nameOf(last))} to tomorrow</button><button class="btn" data-a="use">Work later today</button></div>` : `<button class="btn go wide" data-a="use" ${no ? 'disabled' : ''}>Use this plan</button>`), { m: x => show(+x.dataset.v), use: () => use(false), tom: () => use(true) });
  }; show(first);
}

/* ---------- Journal: the plan, and next to it what happened ---------- */
function match() { let p = 0, h = 0; const last = S.acts.at(-1)?.e ?? 0; for (const b of S.boxes) for (let m = b.s; m < Math.min(b.e, last) - 1e-6; m = r5(m + 1 / 12)) { p++; if (S.acts.some(a => (a.t ? a.t === b.t : a.n && a.n === b.n) && a.s <= m + 1e-6 && a.e > m + 1e-6)) h++; } return p ? Math.round(h / p * 100) : 0; }
const deepDone = () => S.acts.reduce((t, a) => t + (a.deep ? a.e - a.s : 0), 0), planAt = a => S.boxes.find(b => b.s <= a.s + 1e-6 && b.e > a.s + 1e-6), actName = a => task(a.t)?.n || a.n || 'No record';
const JK = 96;
V['today.journal'] = () => {
  const A = S.acts, did = S.todos.filter(t => t.done != null), t0 = Math.floor(Math.min(A[0]?.s ?? S.now, S.boxes[0] ? sortB()[0].s : 24, S.now)), t1 = Math.max(S.now, t0 + .5), y = h => (h - t0) * JK + 10, pl = S.boxes.filter(b => b.s < t1 - 1e-6); A.forEach((a, i) => { a.id ??= 'a' + ++uid; });
  pane.innerHTML = `<div class="row" data-e="nums" style="gap:28px;margin-bottom:12px"><div><p class="big num" id="jd" style="font-size:40px">${dur(deepDone())}</p><small>deep, of ${dur(total(b => kind(b) === 'deep'))} planned</small></div><div><p class="big num" id="jm" style="font-size:40px">${match()}%</p><small>went as planned</small></div></div>`
    + (A.length ? `<div id="jr" data-e="jr" style="height:${y(t1) + 16}px"><div class="jh"><span>Planned</span><span>What happened</span></div>${Array.from({ length: Math.floor(t1 + 1e-6) - t0 + 1 }, (_, i) => `<b class="nt" data-h="${t0 + i}" style="transform:translateY(${y(t0 + i) - 9}px)">${t0 + i}:00</b><i class="jl" style="transform:translateY(${y(t0 + i)}px)"></i>`).join('')}
      ${pl.map(b => `<div class="bx jp ${kind(b)}" style="--c:${hue(task(b.t))};transform:translateY(${y(b.s)}px);height:${(Math.min(b.e, t1) - b.s) * JK - 3}px"><span>${esc(nameOf(b))}</span></div>`).join('')}
      ${A.map(a => `<button class="bx ja ${kind({ t: a.t, deep: a.deep })}${a.t || a.n ? '' : ' gap'}" data-b="${a.id}" style="--c:${hue(task(a.t))}"><span>${esc(actName(a))}</span><small>${S.lines[a.s] ? esc(S.lines[a.s]) : a.t || a.n ? '' : 'Tap to fill in'}</small></button>`).join('')}
      ${A.map((a, i) => `<button class="je" data-i="${i}" aria-label="When ${esc(actName(a))} ended. Use the up and down arrows"><i></i></button>`).join('')}<b class="nt me" id="jt" hidden></b></div><p class="s" data-e="jt" style="margin:6px 2px 0">Drag a small handle to when you really stopped. Tap a box to change it.</p>` : '<p class="s" data-e="none" style="padding:14px 0">Nothing yet. What you do shows up here, next to your plan.</p>')
    + `<form id="jadd" data-e="jadd" class="row" style="margin-top:14px"><input class="in f" id="wl" placeholder="One line about right now" aria-label="Journal line" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></form>`
    + (did.length ? `<h3 class="gh" data-e="gd">To-dos done today</h3>${did.map(t => trow(t)).join('')}` : '');
  $('#jadd').onsubmit = e => { e.preventDefault(); const v = $('#wl').value.trim(); if (!v) return $('#wl').focus(); let a = S.acts.at(-1); if (!a) { const b = cur(); a = { s: b ? b.s : r5(S.now - .5), e: S.now, t: b?.t || null, n: b ? null : 'Something else', deep: b?.deep || 0 }; S.acts.push(a); } S.lines[a.s] = (S.lines[a.s] ? S.lines[a.s] + ' ' : '') + v; again(); const n = $(`[data-b="${a.id}"]`, pane); mv(n, [{ scale: .97 }, { scale: 1 }], 420, '--pop'); toast('Noted.'); };
  const st = new Strip(), jt = $('#jt', pane), N = a => $(`[data-b="${a.id}"]`, pane), E = $$('.je', pane); let g = null;
  const lay = () => A.forEach((a, i) => { const n = N(a), h = (a.e - a.s) * JK - 3; st.to(n, y(a.s), h); n.classList.toggle('tiny', h < 22); n.classList.toggle('thin', h < 13); n.classList.toggle('tall', h >= 42); n.style.setProperty('--l', Math.max(1, Math.floor((h - 26) / 18))); st.to(E[i], y(a.e) - 22); }), nums = () => { for (const [q, t] of [['#jd', dur(deepDone())], ['#jm', match() + '%']]) { const n = $(q, pane); if (n.textContent !== t) { n.textContent = t; roll(n); } } };
  if (A.length) lay();
  const move = (i, e) => { const a = A[i], b = A[i + 1], join = b && Math.abs(b.s - a.e) < 1e-6; e = Math.max(a.s + 1 / 12, Math.min(join ? b.e - 1 / 12 : b ? b.s : S.now, r5(e))); e = r5(e); if (Math.abs(e - a.e) < 1e-6) return false; a.e = e; if (join) { const l = S.lines[b.s]; if (l != null) { delete S.lines[b.s]; S.lines[e] = l; } b.s = e; } return true; };
  const told = e => { jt.hidden = false; jt.textContent = clock(e); st.to(jt, y(e) - 9); $$('[data-h]', pane).forEach(n => { n.style.opacity = Math.abs(+n.dataset.h - e) * JK < 17 ? 0 : ''; }); }, quiet_ = () => { jt.hidden = true; $$('[data-h]', pane).forEach(n => { n.style.opacity = ''; }); };
  E.forEach((n, i) => {
    n.onpointerdown = e => { g = { i, y: e.clientY, e: A[i].e }; drag_ = true; n.classList.add('on'); hum(12); if (jt.hidden) st.m.delete(jt); told(A[i].e); try { n.setPointerCapture(e.pointerId); } catch {} };
    n.onpointermove = e => { if (g?.i !== i) return; if (move(i, g.e + (e.clientY - g.y) / JK)) { hum(5); told(A[i].e); lay(); nums(); } };
    n.onpointerup = n.onpointercancel = () => { if (g?.i !== i) return; g = null; drag_ = false; n.classList.remove('on'); quiet_(); skipClick = true; setTimeout(() => { skipClick = false; }, 60); };
    n.onkeydown = e => { const s = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!s) return; e.preventDefault(); if (move(i, A[i].e + s / 12)) { lay(); nums(); } };
  });
  pane.onclick = e => { if (skipClick || rowClick(e)) return; const n = e.target.closest('.ja'); if (n) actSheet(A.find(a => a.id === n.dataset.b)); };
};
function actSheet(a) {
  const pl = planAt(a), same = pl && pl.t !== a.t; let t = a.t;
  openSheet(top_(esc(actName(a)), `${clock(a.s)} to ${clock(a.e)}, ${dur(a.e - a.s)}`) + (same && kind(pl) !== 'none' ? `<button class="btn wide" style="margin-bottom:12px" data-a="same">Same as the plan: ${esc(nameOf(pl))}</button>` : '') + `<input class="in" id="al" value="${esc(S.lines[a.s] || '')}" placeholder="One line about it" aria-label="Journal line" autocomplete="off"><p class="s" style="margin:14px 2px 8px">What it was</p><div class="row w">${TASKS.map(k => pillOn('t', k.id, `${k.rest ? '' : `<i class="sw3" style="--c:${hue(k)}"></i>`}${esc(k.n)}`, k.id === t)).join('')}</div><button class="btn go wide" style="margin-top:18px" data-a="ok">Save</button>`, {
    t: x => { t = x.dataset.v; $$('[data-a=t]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); }, same: () => { a.t = pl.t; a.n = pl.n || null; a.deep = pl.deep; closeSheet(); again(); },
    ok: () => { const v = $('#al').value.trim(); if (v) S.lines[a.s] = v; else delete S.lines[a.s]; if (t !== a.t) { a.t = t; a.n = null; a.deep = pl?.t === t ? pl.deep : task(t).deep || 0; } closeSheet(); again(); }
  }, a);
}

/* ---------- the check-in and the dot, over a simulated app ---------- */
const other = $('#other'), dot = $('#dot'), fan = $('#fan'); let run = 0;
$('#lines').innerHTML = [92, 100, 84, 97, 60, 0, 95, 88, 100, 71, 0, 98, 90, 94, 40, 0, 86, 100].map(w => `<i class="l" style="width:${w}%"></i>`).join('');
const openOther = () => { other.classList.add('on'); other.inert = false; return mv(other, [{ transform: 'translateY(100%)' }, { transform: 'none' }]); };
const lastEnd = () => S.acts.at(-1)?.e ?? cur()?.s ?? S.now;
function log(t, n, hrs, deep) { const last = lastEnd(), from = Math.max(last, r5(S.now - hrs)), b = cur(); if (from > last && b) S.acts.push({ s: last, e: from, t: b.t, deep: b.deep }); if (S.now > from) S.acts.push({ s: from, e: S.now, t, n, deep }); }
async function leave(msg, to = 'journal') { other.inert = true; other.classList.remove('ask'); await hideSheet(card); dot.style.visibility = fan.style.visibility = 'hidden'; if (S.tour < 0) go('today', to, true); await mv(other, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 380); other.classList.remove('on'); fire('answered'); if (S.tour < 0) toast(msg || 'Noted in your journal.'); }
function askCard() {
  const b = cur(); other.classList.add('ask');
  const act = { on: x => { x.classList.add('hit'); log(b.t, null, 9, b.deep); setTimeout(leave, 260); }, else: pick, brk: () => { log('break', null, .5, 0); leave('Break noted.'); }, no: () => leave('That time waits in your journal.'), k: x => tick(x.dataset.k) }; const w = S.tour < 0 ? offer(kind(b) === 'rest' ? 'rest' : kind(b), 15, b.t)[0] : null; onCard = act;
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:26px;margin:2px 0 14px">What are you doing?</h2><div class="stack"><button class="opt" data-a="on">On it<small>${esc(nameOf(b))}</small></button><button class="opt" data-a="else">Something else</button><button class="opt" data-a="brk">On a break</button></div>${w ? `<div class="wtd"><small>Also waiting</small>${trow(w).replace('data-k=', 'data-a="k" data-k=')}</div>` : ''}<button class="link wide" style="text-align:center;margin-top:6px" data-a="no">Not now</button>`);
}
function pick() {
  other.classList.add('ask'); onCard = { t: x => { const t = task(x.dataset.id); howLong(t.n, t.id, t.deep); }, new: () => { onCard = { k: x => { const n = $('#cn').value.trim(); n ? howLong(n, null, +x.dataset.d) : $('#cn').focus(); } }; swap(card, '<h2 style="margin-bottom:12px">Add new</h2><input class="in" id="cn" placeholder="Name of the task" aria-label="Name of the task" autocomplete="off"><div class="row" style="margin-top:12px"><button class="btn f" data-a="k" data-d="0">Shallow</button><button class="btn go f" data-a="k" data-d="1">Deep</button></div>'); $('#cn').focus(); } };
  swap(card, `<h2 style="margin-bottom:12px">What instead?</h2><div class="stack">${TASKS.filter(t => !t.rest && t.id !== cur()?.t).slice(0, 4).map(t => taskBtn(t)).join('')}<button class="opt" data-a="new" style="justify-content:center">Add new</button></div>`);
}
function howLong(n, id, deep) {
  let m = .5; onCard = { m: x => { m = +x.dataset.v; $$('.pill', card).forEach(p => p.setAttribute('aria-pressed', p === x)); }, ok: () => { log(id, n, m, deep); leave(); } };
  swap(card, `<h2>${esc(n)}</h2><p class="s" style="margin:2px 0 14px">For how long?</p><div class="row w">${[[.5, 'All of it'], [1 / 3, '20 min'], [1 / 6, '10 min'], [0, 'Just now']].map(([v, l], i) => `<button class="pill" data-a="m" data-v="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div><button class="btn go wide" style="margin-top:16px" data-a="ok">Save</button>`);
}
const D = { x: 0, y: 200 }, putDot = () => dot.style.transform = `translate(${D.x}px,${D.y}px)`; let dd = null;
function dotIn() { D.x = 0; D.y = Math.min(230, (other.clientHeight || 600) * .36); putDot(); dot.style.visibility = 'visible'; mv(dot, [{ opacity: 0 }, { opacity: 1 }], 1400, null); }
dot.onpointerdown = e => { dd = { x: e.clientX, y: e.clientY, ox: D.x, oy: D.y }; try { dot.setPointerCapture(e.pointerId); } catch {} };
dot.onpointermove = e => { if (!dd) return; const x = e.clientX - dd.x, y = e.clientY - dd.y; if (!dd.go && Math.hypot(x, y) < 8) return; dd.go = true; fan.style.visibility = 'hidden'; D.x = Math.min(0, dd.ox + x); D.y = Math.max(0, Math.min(other.clientHeight - 60, dd.oy + y)); putDot(); };
dot.onpointerup = () => { if (dd?.go) { const f = dot.style.transform, W = other.clientWidth - 56; D.x = D.x < -W / 2 ? -W : 0; putDot(); mv(dot, [{ transform: f }, { transform: dot.style.transform }], 470); dot._d = true; setTimeout(() => dot._d = false, 60); } dd = null; };
dot.onclick = () => {
  if (dot._d) return; if (fan.style.visibility === 'visible') { fan.style.visibility = 'hidden'; return; }
  const l = D.x < 0; Object.assign(fan.style, { visibility: 'visible', right: l ? 'auto' : '62px', left: l ? '62px' : 'auto', justifyItems: l ? 'start' : 'end', transform: `translateY(${Math.max(8, Math.min((other.clientHeight || 600) - 190, D.y - 58))}px)` });
  fan.innerHTML = '<button data-f="on">On it</button><button data-f="else">Something else</button><button data-f="brk">On a break</button>'; $$('button', fan).forEach((b, i) => mv(b, [{ opacity: 0, transform: `translateX(${l ? -20 : 20}px)` }, { opacity: 1, transform: 'none' }], 380, '--settle', i * 40));
};
fan.onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f, b = cur(); if (!f) return; dot.style.visibility = fan.style.visibility = 'hidden'; if (f === 'on') { log(b.t, null, 9, b.deep); leave(); } if (f === 'else') pick(); if (f === 'brk') { log('break', null, .5, 0); leave('Break noted.'); } };
function freeCard() { // once, when a break begins
  const b = cur(), l = offer('rest', (b.e - S.now) * 60).slice(0, 3); other.classList.add('ask'); onCard = { k: x => { tick(x.dataset.k); const n = $('#fc'); if (n.textContent !== 'Done') { n.textContent = 'Done'; roll(n); } }, no: () => leave(l.some(t => t.done != null) ? 'Ticked off. Enjoy the rest of your break.' : 'Enjoy your break.', 'now') };
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:26px;margin:2px 0 4px">Break until ${clock(b.e)}</h2><p class="s" style="margin-bottom:8px">These fit, if you feel like it.</p>${l.map(t => trow(t).replace('data-k=', 'data-a="k" data-k=')).join('')}<button class="btn go wide" style="margin-top:14px" data-a="no" id="fc">Just rest</button>`);
}
function stopCard(until) { // the same card for anything that is fixed and comes from outside the box
  const b = cur(), s = S.now, len = until - s, W = b.e - b.s + len, bar = (k, h, t, c = '') => `<div class="bx ${k}" style="--c:${hue(task(b.t))};flex:${(h / W).toFixed(3)} 1 0;${c}">${t}</div>`; other.classList.add('ask'); hum([20, 60, 20]);
  const goNow = () => { const q = stopOutside('Fixed stop', until); leave(q.first ? `The rest starts again at ${clock(q.first.s)}.` : 'Your box is closed.', 'now'); };
  onCard = { ok: goNow, five: () => { S.now = r5(S.now + 1 / 12); goNow(); } };
  swap(card, `<p class="s num">${clock(s)}</p><h2 style="font-size:26px;margin:2px 0 4px">Time to stop</h2><p>${esc(nameOf(b))} pauses here. The other ${dur(b.e - s)} starts again at ${clock(until)}.</p><div class="cutbar num" aria-hidden="true">${bar(kind(b), s - b.s, dur(s - b.s))}${bar('rest', len, 'Stop')}${bar(kind(b), b.e - s, dur(b.e - s))}</div><div class="stack"><button class="btn go" data-a="ok">I’ve stopped</button><button class="btn" data-a="five">5 more minutes</button></div><p class="s" style="margin-top:12px">This is for anything with a fixed time, like a prayer or an appointment.</p>`);
}
async function moment(kindOf, x) { const me = ++run; openOther(); await wait(calm() ? 200 : 800); if (me === run) kindOf === 'dot' ? dotIn() : kindOf === 'free' ? freeCard() : kindOf === 'stop' ? stopCard(x) : askCard(); }

/* ---------- one question at a time ---------- */
const ask = $('#ask');
function questions(list, end) {
  let i = 0; ask.innerHTML = '<div class="bar"><div class="meter"><i></i></div><button class="link" data-q="x">Later</button></div><div class="q"></div>'; ask.classList.add('on'); ask.inert = false; mv(ask, [{ transform: 'translateY(100%)' }, { transform: 'none' }]);
  const draw = () => { const q = list[i]; $('.meter i', ask).style.setProperty('--v', (i + 1) / list.length); $('.q', ask).innerHTML = `<div><h2 style="font-size:26px">${q.h}</h2>${q.p ? `<p class="s" style="font-size:16px;margin-top:6px">${q.p}</p>` : ''}<div style="margin-top:20px">${q.b()}</div></div>`; $('.q', ask).scrollTop = 0; mv($('.q>div', ask), [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], 380); };
  const next = async () => { if (++i < list.length) return draw(); await end?.(); };
  ask.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; if (b.dataset.q === 'x') return closeAsk().then(() => fire('ended')); if (list[i].on?.(b, b.dataset.q) !== false) next(); }; draw();
}
const closeAsk = () => { ask.inert = true; return mv(ask, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 340).then(() => ask.classList.remove('on')); };
const opts = a => `<div class="stack">${a.map(([v, l, s]) => `<button class="opt" data-q="${v}">${l}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`, nextB = (l = 'Next') => `<button class="btn go wide" style="margin-top:18px" data-q="n">${l}</button>`;

function boxEnd(b) {
  if (!b) return; const parts = []; for (let m = b.s; m < b.e - 1e-6; m += .5) parts.push({ s: r5(m), e: r5(m + .5), k: 0 }); const K = ['As planned', 'Something else', 'Break'], c = `--c:${hue(task(b.t))}`, own = kind(b), at = b.e; let line = '', after = 'done';
  const nx = sortB().find(x => x.s >= b.e && task(x.t) && !task(x.t).rest);
  questions([
    { h: `${esc(nameOf(b))} has ended`, p: 'Did it go as planned? Tap a piece if it didn’t.', b: () => `<div class="pieces">${parts.map((q, j) => `<button class="bx ${own} num" style="${c}" data-q="p" data-j="${j}">${clock(q.s)}<br><span>${K[0]}</span></button>`).join('')}</div>` + nextB(), on: (x, q) => { if (q !== 'p') return; const p = parts[x.dataset.j]; p.k = (p.k + 1) % 3; x.className = 'bx num ' + [own, 'none', 'rest'][p.k]; $('span', x).textContent = K[p.k]; return false; } },
    { h: 'One line for later', p: 'You’ll see it when you come back to this task.', b: () => `<div class="stack"><label for="q1">Where did you stop?</label><input class="in" id="q1" placeholder="Pricing table needs the shipping cost" autocomplete="off"><label for="q2" style="margin-top:8px">First small step of what’s next?</label><input class="in" id="q2" placeholder="${nx ? esc(nameOf(nx)) : 'Next task'}: open the inbox" autocomplete="off"></div>` + nextB(), on: () => { line = [$('#q1').value.trim(), $('#q2').value.trim() && 'Next: ' + $('#q2').value.trim()].filter(Boolean).join(' '); } },
    { h: 'What now?', b: () => opts([['done', 'It’s done'], ['more', 'More to do', 'stays on your list'], ['still', 'Still going', 'add time']]), on: (x, q) => { after = q; } }
  ], async () => {
    S.now = at; S.acts = S.acts.filter(a => a.s < b.s); for (const p of parts) { const l = S.acts.at(-1), t = p.k ? p.k === 2 ? 'break' : null : b.t; if (l && l._p === p.k && l.e === p.s) l.e = p.e; else S.acts.push({ s: p.s, e: p.e, t, n: p.k === 1 ? 'Something else' : null, deep: p.k ? 0 : b.deep, _p: p.k }); }
    if (line) S.lines[b.s] = line; else delete S.lines[b.s]; if (S.tour < 0) go('today', after === 'still' ? 'now' : 'journal', true); await closeAsk(); fire('ended'); if (S.tour >= 0) return; after === 'still' ? over(b, 'How much longer?') : toast(after === 'done' ? 'Done, and in your journal.' : 'It stays on your list, with your line.');
  });
}
function shutdown() {
  const gap = S.acts.find(a => !a.t && !a.n), Q = [], eve = [];
  if (gap) Q.push({ h: `${clock(gap.s)} to ${clock(gap.e)} has no record`, p: 'Guessing isn’t needed. Empty is fine.', b: () => opts([['same', 'Same as the plan'], ['no', 'Leave it empty']]), on: (x, q) => { if (q === 'same') { const b = S.boxes.find(z => z.s <= gap.s && z.e > gap.s); if (b) { gap.t = b.t; gap.deep = b.deep; } } } });
  S.notes.forEach(n => Q.push({ h: `“${esc(n)}”`, p: 'You caught this thought today. Where does it go?', b: () => opts([['p', 'A project'], ['s', 'My to-dos'], ['d', 'A date'], ['x2', 'Delete it']]), on: (x, q) => { S.notes = S.notes.filter(m => m !== n); if (q === 's') S.todos.push(td(n, 1, 10)); } }));
  Q.push({ h: 'Invoices: two are left', p: 'Give the rest a place, so you can stop thinking about it.', b: () => opts([['a', 'Tomorrow'], ['b', 'Another day'], ['c', 'Holding list'], ['d', 'Drop it']]) },
    { h: 'Your daily habits', b: () => ['Read 20 pages', 'Walk for 30 minutes', 'Phone out of the bedroom'].map(t => `<button class="mile" data-q="h" aria-pressed="false"><span class="tick">${TICK}</span>${t}</button>`).join('') + nextB(), on: (x, q) => { if (q === 'h') { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); return false; } } },
    { h: 'Tomorrow', p: `Friday has ${dur(dayDeep(8))} of deep work planned.`, b: () => opts([['f', 'Fill my day'], ['l', 'Plan it in the morning']]) },
    { h: 'And this evening?', p: 'Pick one or two. They have no times.', b: () => `<div class="row w">${['Walk', 'Read a novel', 'Cook', 'Call family', 'Football'].map(t => `<button class="pill" data-q="e" aria-pressed="false">${t}</button>`).join('')}</div>` + nextB('Shutdown complete'), on: (x, q) => { if (q !== 'e') return; const o = x.getAttribute('aria-pressed') !== 'true'; if (o && eve.length > 1) return false; o ? eve.push(x.textContent) : eve.splice(eve.indexOf(x.textContent), 1); x.setAttribute('aria-pressed', o); return false; } });
  questions(Q, () => fold(eve));
}
async function fold(eve) { // the day's boxes gather into one line: once a day, about a second
  const f = $('#fold'), H = app.clientHeight || 640, k = (H * .7) / 8.5, d = deepDone(), p = total(b => kind(b) === 'deep'), m = match(), label = d >= p ? m >= 70 ? 'A great day.' : 'A good day.' : d >= p / 2 && m >= 70 ? 'A fair day.' : '';
  f.innerHTML = S.boxes.map(b => `<i class="bx ${kind(b)}" style="--c:${hue(task(b.t))};height:${(b.e - b.s) * k - 3}px"></i>`).join('') + `<div style="position:relative"><h2 style="font-size:28px">Shutdown complete</h2><p class="big num" style="margin-top:22px">${dur(d)}</p><small>deep, of ${dur(p)} planned</small><p style="margin-top:12px">${m}% plan match. ${label}</p><p class="s" style="margin-top:12px">${eve.length ? 'Tonight: ' + esc(eve.join(' and ').toLowerCase()) + '. ' : ''}No questions until 9:00.</p><button class="btn" style="margin-top:24px" data-x>See the week</button></div>`;
  f.classList.add('on'); f.inert = false; const bars = $$('i', f), msg = f.lastElementChild; msg.style.opacity = 0; ask.classList.remove('on'); ask.inert = true;
  if (!calm() && f.animate) await Promise.all(bars.map((n, i) => { const b = S.boxes[i], y = H * .1 + (b.s - 9) * k, h = (b.e - b.s) * k; return n.animate([{ transform: `translateY(${y}px)`, opacity: 1 }, { transform: `translateY(${H / 2 - h / 2}px) scaleY(${3 / h})`, opacity: 1, offset: .8 }, { transform: `translateY(${H / 2 - h / 2}px) scale(0,${3 / h})`, opacity: 0 }], { duration: 1200, delay: 250, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }).finished.catch(() => {}); }));
  bars.forEach(n => n.remove()); msg.style.opacity = ''; appear([...msg.children], 60); f.onclick = e => { if (e.target.closest('[data-x]')) { go('stats', 'compare', true); f.inert = true; mv(f, [{ opacity: 1 }, { opacity: 0 }], 260, null).then(() => f.classList.remove('on')); } };
}

/* ---------- the same page from further away: a week and a month on one sheet each ---------- */
const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], openDay = (d, at, el_) => { S.day = d; S.at = at ?? null; S.whole = false; go('today', 'plan', true, el_ ? [...touched, .35] : undefined); };
const dayDeep = d => S.plan[d].reduce((t, b) => t + (kind(b) === 'deep' ? b.e - b.s : 0), 0), dayShallow = d => S.plan[d].reduce((t, b) => t + (kind(b) === 'shallow' ? b.e - b.s : 0), 0);
/* glide to look, tap to open. The part under the finger swells and its neighbors give way */
function peek(box_, { paint, read, open, say, twice, looked }) {
  let f = null, amp = 0, raf = 0, last = 0, dead = false, said = '', tap1 = null, tapT = 0; const p = { x: 0, y: 0 }, lab = new Label(say); paint(p, 0);
  const frame = ts => { raf = 0; if (dead) return; const dt = Math.min(50, ts - (last || ts - 16)); last = ts; if (f) { const k = calm() ? 1 : 1 - Math.exp(-dt / 45); p.x += (f.x - p.x) * k; p.y += (f.y - p.y) * k; } const w = f?.go && !calm() ? 1 : 0; amp += (w - amp) * (1 - Math.exp(-dt / 80)); if (Math.abs(w - amp) < .004) amp = w; paint(p, amp); const more = lab.step(dt / 1000); if (f || more || amp !== w) raf = requestAnimationFrame(frame); else last = 0; };
  const run_ = () => { if (!raf) raf = requestAnimationFrame(frame); }, XY = e => { const r = box_.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const tell = () => { const t = read(f); if (t !== said) { said = t; lab.set(t); try { navigator.vibrate?.(4); } catch {} } };
  box_.onpointerdown = e => { if (f || e.button > 0) return; const q = XY(e); f = { ...q, id: e.pointerId, x0: q.x, y0: q.y }; p.x = q.x; p.y = q.y; try { box_.setPointerCapture(e.pointerId); } catch {} };
  box_.onpointermove = e => { if (f?.id !== e.pointerId) return; const q = XY(e); f.x = q.x; f.y = q.y; if (!f.go && Math.hypot(q.x - f.x0, q.y - f.y0) < 8) return; f.go = true; tell(); run_(); };
  box_.onpointerup = e => { if (f?.id !== e.pointerId) return; const q = f; f = null; said = ''; lab.show(false); run_(); if (q.go) return looked?.(); if (!twice) return open(q); if (tap1 && performance.now() - tap1.t < 340 && Math.hypot(q.x - tap1.x, q.y - tap1.y) < 40) { clearTimeout(tapT); tap1 = null; return twice(q); } tap1 = { x: q.x, y: q.y, t: performance.now() }; tapT = setTimeout(() => { tap1 = null; if (!dead) open(q); }, 345); };
  box_.onpointercancel = () => { f = null; said = ''; lab.show(false); run_(); };
  offPage = () => { dead = true; clearTimeout(tapT); };
}
const G2 = (d, w) => Math.exp(-((d / w) ** 2));
/* Week: seven days hang from one line. The line is the day's curve on its side, and the work itself bends it:
   the more a day holds, the lower it hangs. Carry a box to another day and both ends move under your finger. */
const FULL_ = { day: 7, deep: 12 }, wk = { y: [], v: [], seen: 0 }; // what a full day holds, and the week's deep target. Both are the person's to change
const work = b => kind(b) === 'deep' || kind(b) === 'shallow' || kind(b) === 'none';
V['week.plan'] = () => {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => S.week + i), past = i => days[i] < TODAY, plan = i => S.plan[days[i]];
  pane.className = 'page';
  pane.innerHTML = `<button id="deepm" data-w="aim" aria-label="Change the targets"><span class="row sp"><span><b class="num" id="dh"></b> <span class="s">deep</span></span><span class="s num" id="da"></span></span><span id="dbar"></span></button><div id="wkw"><div id="wk"><i id="wfull"><b>Full</b></i><svg id="wline" aria-hidden="true"><path/></svg>${DN.map((n, i) => `<span class="wn${days[i] === TODAY ? ' now' : ''}">${n}</span><i class="wt"></i>`).join('')}<div id="wgrid">${[...Array(24).keys()].map(h => `<i class="wr"></i><b class="wl num">${h}:00</b>`).join('')}<div class="wsel" id="wsel"></div><div class="wsel dash" id="wslot"></div></div>${days.map((d, i) => `<button class="wc${past(i) ? ' past' : ''}${dayOff(d) ? ' hol' : ''}" data-d="${d}"><span></span></button>`).join('')}${days.map(d => `<b class="bead num" aria-hidden="true">${dnum(d)}</b>`).join('')}<div id="wheld" class="bx"></div><div class="tm live num"><b></b></div><div class="tm live num"><b></b></div><div id="wsay" class="num"></div><div id="ghost"></div></div><div id="note" role="status" hidden><p></p><button class="btn" data-pe="no">Back to the week</button></div></div>`;
  const wrap = $('#wkw'), B = $('#wk'), grid = $('#wgrid'), cols = $$('.wc', B), beads = $$('.bead', B), names = $$('.wn', B), ropes = $$('.wt', B), path = $('path', B), rules = $$('.wr', B), hrs = $$('.wl', B), sel = $('#wsel'), slotEl = $('#wslot'), held = $('#wheld'), tms = $$('.tm', B), say = $('#wsay'), full = $('#wfull'), note = $('#note', wrap), lab = new Label(say);
  /* the box being drawn, the free place and the two times flow, as on a day */
  const SL = { l: new Spring(0, SP.pop), r: new Spring(0, SP.pop), a: new Spring(0, SP.snap), b: new Spring(0, SP.snap), o: new Spring(0, SP.fade, .01) }, place = new Shape(SP.snap), ty = tms.map(() => new Spring(0, SP.snap)), seen = new Map(); let li = 0, going = 0;
  const X0 = 40, R = 14, Y0 = 34, SAG = 38, TOP = 102; let BW = B.clientWidth || 340, W = BW - X0, H = (B.clientHeight || 420) - TOP - 4, ln, dead = false, raf = 0, last = 0, amp = 0, fx = X0 + W / 2;
  let f = null, tap = null, g = null, gi = 0, car = null, armed = false, note_ = 0, openT = 0, lastTap = null, se = [0, 0], bumped = 0, said = '', wasDay = -1, off = false; const xs = Array(8).fill(0), now = () => performance.now();
  const calmY = l => Y0 + SAG * Math.min(1.3, l), hours = (i, not) => plan(i).reduce((t, b) => t + (work(b) && b !== not ? b.e - b.s : 0), 0), deepOf = i => plan(i).reduce((t, b) => t + (kind(b) === 'deep' ? b.e - b.s : 0), 0);
  const buzz = (ms, sure) => { try { if (f || sure) navigator.vibrate?.(ms); } catch {} }, run_ = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function measure() { // the hours in use get the room, so the names can be read
    let a = 8, z = 19; days.forEach((_, i) => plan(i).forEach(b => { a = Math.min(a, Math.floor(b.s)); z = Math.max(z, Math.ceil(b.e)); })); ln = new Lines({ P: H, work: [a, z], tall: 2, low: .13 });
    rules.forEach((n, h) => { n.style.transform = `translateY(${ln.pos(h).toFixed(1)}px)`; n.style.opacity = h >= a && h <= z ? .7 : 0; }); let p = -99; hrs.forEach((n, h) => { const y = ln.pos(h), on = h >= a && h <= z && y - p > 22; n._y = y; n._on = on; if (on) p = y; n.style.transform = `translateY(${(y - 9).toFixed(1)}px)`; });
  }
  const box_ = b => { const y = ln.pos(b.s), h = ln.pos(b.e) - y; return `<i class="bx ${kind(b)}${h < 17 ? ' xs' : ''}" data-b="${b.id}" style="--c:${hue(task(b.t))};top:${y.toFixed(1)}px;height:${Math.max(3, h - 1.5).toFixed(1)}px"><em>${esc(nameOf(b))}</em></i>`; };
  function sync() {
    if (dead) return; measure(); const had = seen.size, old = new Map(seen); seen.clear(); cols.forEach((c, i) => { const span = $('span', c), nodes_ = new Map([...span.children].map(n => [n.dataset.b, n])); span.innerHTML = plan(i).map(box_).join(''); if (!had) return plan(i).forEach(b => seen.set(b.id, [i, ln.pos(b.s), Math.max(3, ln.pos(b.e) - ln.pos(b.s) - 1.5)]));
      plan(i).forEach(b => { const y = ln.pos(b.s), h = Math.max(3, ln.pos(b.e) - y - 1.5), o = old.get(b.id), n = $(`[data-b="${b.id}"]`, span); seen.set(b.id, [i, y, h]); n.style.transformOrigin = '0 0'; if (!o) mv(n, [{ opacity: 0 }, { opacity: 1 }], 140, null); else if (o[0] === i && (Math.abs(o[1] - y) > .5 || Math.abs(o[2] - h) > .5)) mv(n, [{ transform: `translateY(${(o[1] - y).toFixed(1)}px) scaleY(${(o[2] / h).toFixed(3)})` }, { transform: 'none' }], 400, '--move'); old.delete(b.id); });
      for (const [id, n] of nodes_) if (old.has(id) && old.get(id)[0] === i && !days.some((_, k) => plan(k).some(b => b.id === id)) && !n.classList.contains('gone')) { span.append(n); mv(n, [{ scale: 1, opacity: 1 }, { scale: '.94 .2', opacity: 0 }], 210, null).then(() => n.remove()); } const h = hours(i); c.setAttribute('aria-label', `${FULL[i]} ${dnum(days[i])}, ${h ? (deepOf(i) ? dur(deepOf(i)) + ' deep, ' : '') + dur(h) + ' of work' : 'nothing planned'}${h > FULL_.day ? ', more than a full day' : ''}. Opens the day.`); });
    beads.forEach((n, i) => { n.className = 'bead num' + (deepOf(i) >= 1 ? ' solid' : hours(i) ? ' ring' : '') + (days[i] === TODAY ? ' now' : '') + (past(i) ? ' past' : ''); });
    const all = days.flatMap((_, i) => plan(i).filter(b => kind(b) === 'deep')), d = all.reduce((t, b) => t + b.e - b.s, 0), by = {}; all.forEach(b => { by[b.t] = (by[b.t] || 0) + b.e - b.s; });
    const words_ = (n, t) => { if (n.textContent === t) return; const had = n.textContent; n.textContent = t; if (had) roll(n); }; words_($('#dh'), dur(d)); words_($('#da'), `target ${dur(FULL_.deep)}`);
    const bar_ = $('#dbar'), segs = new Map([...bar_.children].map(n => [n.dataset.t, n])); for (const [t, h] of Object.entries(by)) { let n = segs.get(t); if (!n) { n = el('<i></i>'); n.dataset.t = t; n.style.cssText = `--c:${hue(task(t))};width:0`; bar_.append(n); if (had) n.offsetWidth; } segs.delete(t); n.style.width = h / Math.max(d, FULL_.deep) * 100 + '%'; } segs.forEach(n => { n.style.width = 0; n.dataset.t = ''; setTimeout(() => n.remove(), 480); }); run_();
  }
  const dayAt = x => { let i = 0; while (i < 6 && x >= xs[i + 1]) i++; return i; };
  function loads() { // a carried box weighs on the days it hangs between
    const l = days.map((_, i) => hours(i, car?.b)); if (car && work(car.b)) { const h = car.b.e - car.b.s, p = Math.max(0, Math.min(6, (car.x - X0) / W * 7 - .5)), i = Math.floor(p), k = p - i; l[i] += h * (1 - k); if (i < 6) l[i + 1] += h * k; } return l;
  }
  function draw() {
    const w = cols.map((_, i) => 1 + amp * (car ? 1.3 : 2.4) * G2(i + .5 - (fx - X0) / W * 7, .72)), s = w.reduce((a, b) => a + b, 0); let x = X0; const cx = [];
    cols.forEach((c, i) => { const v = w[i] / s * W; xs[i] = x; cx.push(x + v / 2); c.style.transform = `translateX(${(x + 1.5).toFixed(1)}px)`; c.style.width = (v - 3).toFixed(1) + 'px'; names[i].style.transform = `translateX(${(x + v / 2 - 20).toFixed(1)}px)`; x += v; }); xs[7] = x;
    beads.forEach((n, i) => { n.style.transform = `translate(${(cx[i] - R).toFixed(1)}px,${(wk.y[i] - R).toFixed(1)}px)`; ropes[i].style.transform = `translate(${cx[i].toFixed(1)}px,${wk.y[i].toFixed(1)}px) scaleY(${Math.max(0, TOP - wk.y[i]).toFixed(1)})`; });
    const P = [[X0 - 14, Y0 - 6], ...cx.map((a, i) => [a, wk.y[i]]), [BW + 10, Y0 - 6]]; let d = `M${P[0]}`; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], t = 6; d += `C${(b[0] + (c[0] - a[0]) / t).toFixed(1)},${(b[1] + (c[1] - a[1]) / t).toFixed(1)} ${(c[0] - (e[0] - b[0]) / t).toFixed(1)},${(c[1] - (e[1] - b[1]) / t).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`; } path.setAttribute('d', d);
    full.style.transform = `translateY(${calmY(1)}px)`;
    const mark = (n, x, y, w, h, o) => { n.style.visibility = o > .02 ? 'visible' : 'hidden'; if (o <= .02) return; n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; n.style.width = Math.max(3, w).toFixed(1) + 'px'; n.style.height = Math.max(3, h).toFixed(1) + 'px'; n.style.opacity = o.toFixed(2); };
    const live = g && g.stage !== 'press'; if (g) li = gi; mark(sel, xs[li] + 1.5 + SL.l.x, se[0], xs[li + 1] - xs[li] - 3 + SL.r.x - SL.l.x, se[1] - se[0], SL.o.x); if (car?.to) { const { i, s } = car.to; place.at(i + ':' + s, xs[i] + 1.5, ln.pos(s), xs[i + 1] - xs[i] - 3, ln.pos(s + car.len) - ln.pos(s)); } place.o.go(car?.to && !off ? 1 : 0); mark(slotEl, place.x, place.y, place.w, place.h, place.o.x);
    if (car) { const w = car.sw.x; held.style.width = w.toFixed(1) + 'px'; held.style.transform = `translate(${(car.x + car.sx.x - w / 2).toFixed(1)}px,${(car.y - car.off + TOP).toFixed(1)}px) scale(${(1 + .05 * car.sl.x).toFixed(3)})`; }
    const t = off ? [] : live ? (q => q.ok ? [[q.s, se[0]], [q.e, se[1]]] : [])(g.sel()) : car?.to ? [[car.to.s, ln.pos(car.to.s)], [r5(car.to.s + car.len), ln.pos(car.to.s + car.len)]] : []; if (t.length && t[1][1] - t[0][1] < 15) { const m = (t[0][1] + t[1][1]) / 2; t[0][1] = m - 7.5; t[1][1] = m + 7.5; }
    tms.forEach((n, i) => { const fresh = n.hidden; n.hidden = !t[i]; if (t[i]) { const w = clock(t[i][0]), b = n.firstChild; if (b.textContent !== w) { b.textContent = w; if (!fresh) roll(b, n._v > t[i][0] ? -1 : 1); } n._v = t[i][0]; fresh ? ty[i].set(t[i][1]) : ty[i].go(t[i][1]); n.style.transform = `translateY(${(ty[i].x + TOP - 9).toFixed(1)}px)`; } }); hrs.forEach(n => { n.style.opacity = n._on && !t.some(a => Math.abs(a[1] - n._y) < 16) ? 1 : 0; });
  }
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(.04, (ts - (last || ts - 16)) / 1000); last = ts; let still = true;
    if (g && !off) { g.tick(now()); if (g.stage === 'quarters') return dive(); }
    const goal = loads().map(h => calmY(h / FULL_.day)); if (wk.y.length !== 7) { wk.y = goal.map(() => Y0); wk.v = goal.map(() => 0); } // the days drop into place the first time
    for (let i = 0; i < 7; i++) { if (calm()) { wk.y[i] = goal[i]; continue; } for (let n = 0; n < 2; n++) { wk.v[i] += ((goal[i] - wk.y[i]) * 210 - wk.v[i] * 15) * dt / 2; wk.y[i] += wk.v[i] * dt / 2; } if (Math.abs(goal[i] - wk.y[i]) > .15 || Math.abs(wk.v[i]) > 2) still = false; else { wk.y[i] = goal[i]; wk.v[i] = 0; } }
    const want = (f?.go || g || car) && !calm() ? 1 : 0, k = calm() ? 1 : 1 - Math.exp(-dt / .05); amp += (want - amp) * (calm() ? 1 : 1 - Math.exp(-dt / .08)); if (Math.abs(want - amp) > .004) still = false; else amp = want; if (f) fx += ((g ? X0 + (gi + .5) * W / 7 : f.x) - fx) * k;
    if (g && g.stage !== 'press') { const q = g.sel(); if (SL.o.to === 0) { const y = f ? f.y - TOP : ln.pos(q.s), m = f ? f.x - xs[gi] : 20, w = xs[gi + 1] - xs[gi] - 3; SL.l.set(Math.max(0, m - 12)); SL.r.set(Math.min(0, m + 12 - w)); SL.a.set(y - 9); SL.b.set(y + 9); SL.o.set(.35); } SL.a.go(ln.pos(q.s) + 1); SL.b.go(ln.pos(q.e) - 1); SL.l.go(off ? 7 : 0); SL.r.go(off ? -7 : 0); SL.o.go(1); } // the finger takes charge of the hour
    for (const q of [...Object.values(SL), ...ty, place]) if (q.step(dt)) still = false; if (car) for (const q of [car.sw, car.sx, car.sl]) if (q.step(dt)) still = false; se = [SL.a.x, SL.b.x]; if (lab.step(dt)) still = false;
    draw(); if (f || g || car || !still) raf = requestAnimationFrame(frame); else last = 0;
  }
  const label = (t, n = '') => { if (t + n !== said) { said = t + n; lab.set(t + (n ? `<small>${esc(n)}</small>` : '')); if (g) buzz(4); } }; // over the line, so a thumb on the days never covers it
  const quietly = () => { said = ''; off = false; bin.off(); held.classList.remove('off'); sel.classList.remove('off'); lab.show(false); f = null; bumped = 0; wasDay = -1; B.classList.remove('touch'); run_(); };
  function look_() { const i = dayAt(f.x), h = ln.inv(f.y - TOP), b = f.y > TOP && plan(i).find(q => h >= q.s && h < q.e), n = hours(i), room = FULL_.day - n; if (i !== wasDay) { wasDay = i; buzz(6); } label(b ? `${DN[i]} ${dnum(days[i])}, ${esc(nameOf(b))}` : `${FULL[i]} ${dnum(days[i])}`, b ? `${clock(b.s)} to ${clock(b.e)}` : `${evNames(days[i]) ? evNames(days[i]) + ', ' : ''}${!n ? 'nothing planned' : deepOf(i) ? dur(deepOf(i)) + ' deep' : 'no deep work'}, ${room > 0 ? 'room for ' + dur(room) : room < 0 ? dur(-room) + ' over a full day' : 'a full day'}`); }

  /* carrying a box: it finds the nearest free place in the day under the finger */
  function slot(i, s, len, b) {
    const l = plan(i).filter(q => q !== b).sort((a, z) => a.s - z.s); let at_ = 0, best = null; for (const q of [...l, { s: 24, e: 24 }]) { if (q.s - at_ >= len - 1e-6) { const c = r5(Math.max(at_, Math.min(q.s - len, s))); if (best === null || Math.abs(c - s) < Math.abs(best - s)) best = c; } at_ = Math.max(at_, q.e); } return best;
  }
  function lift(b, i) {
    const n = $(`[data-b="${b.id}"]`, B), y0 = ln.pos(b.s); car = { b, from: i, len: b.e - b.s, off: f.y - TOP - y0, x: f.x, y: f.y - TOP, w: Math.max(74, xs[i + 1] - xs[i]), to: { i, s: b.s }, sw: new Spring(xs[i + 1] - xs[i] - 3, SP.pop).go(Math.max(74, xs[i + 1] - xs[i])), sx: new Spring((xs[i] + xs[i + 1]) / 2 - f.x, SP.move).go(0), sl: new Spring(0, SP.pop, .01).go(1) }; n?.classList.add('gone'); going++; place.put(xs[i] + 1.5, y0, xs[i + 1] - xs[i] - 3, ln.pos(b.e) - y0, i + ':' + b.s);
    held.className = 'bx on ' + kind(b); held.style.setProperty('--c', hue(task(b.t))); held.style.opacity = ''; held.style.height = Math.max(22, ln.pos(b.e) - y0) + 'px'; held.innerHTML = `<em>${esc(nameOf(b))}</em>`; B.classList.add('touch'); bin.on('Let go here to remove'); buzz(18); wasDay = i; carry();
  }
  function carry() {
    car.x = f.x; car.y = f.y - TOP; const i = dayAt(f.x), s0 = ln.inv(car.y - car.off), s = r5(car.b.s + Math.round((s0 - car.b.s) * 2) / 2);
    if (i !== wasDay) { wasDay = i; buzz(9); } const no = past(i) ? 'That day has passed' : (car.near = slot(i, Math.max(0, Math.min(24 - car.len, s)), car.len, car.b)) === null ? 'No room that long' : ''; if (no) { if (!bumped) { bumped = 1; buzz(28); } } else { bumped = 0; car.to = { i, s: car.near }; }
    const n = car.to ? hours(car.to.i, car.b) + (work(car.b) ? car.len : 0) : 0, room = FULL_.day - n; label(`${DN[car.to.i]} ${dnum(days[car.to.i])}`, no || (room > 0 ? 'room left for ' + dur(room) : room < 0 ? dur(-room) + ' over a full day' : 'a full day')); run_();
  }
  function put(keep) {
    if (off && keep) { const b = car.b, me = going, t = held.style.transform; car = null; mv(held, [{ transform: t, opacity: 1 }, { transform: t + ' scale(.3)', opacity: 0 }], 200, null).then(() => { if (me === going && !car) held.className = 'bx'; }); sync(); return removeBox(b); } // it shrinks into the strip
    const c = car, b = c.b, was = [b.s, b.e, c.from], from = held.getBoundingClientRect(); car = null; held.className = 'bx'; if (keep && c.to && (c.to.i !== c.from || c.to.s !== b.s)) { S.plan[days[c.from]] = plan(c.from).filter(q => q !== b); b.s = c.to.s; b.e = r5(b.s + c.len); delete b.ahead; plan(c.to.i).push(b);
      const back = S.plan, A = days[c.from], Z = days[c.to.i]; if (S.tour < 0) toast(`Moved to ${c.to.i === c.from ? '' : FULL[c.to.i] + ', '}${clock(b.s)}`, () => { if (back[A].some(q => q !== b && was[0] < q.e - 1e-6 && was[1] > q.s + 1e-6)) return; back[Z] = back[Z].filter(q => q !== b); [b.s, b.e] = was; back[A].push(b); weekView?.(); }); setTimeout(() => fire('carried')); }
    sync(); draw(); const n = $(`[data-b="${b.id}"]`, B), to = n?.getBoundingClientRect(); if (to) { n.style.transformOrigin = '0 0'; mv(n, [{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${to.width ? (from.width / to.width).toFixed(3) : 1},${to.height ? (from.height / to.height).toFixed(3) : 1})` }, { transform: 'none' }], 460, '--move'); } // it settles from your hand into its place
  }

  /* adding a box: the same double tap and glide as on a day, in whole hours. A hold goes into that day for an exact start */
  function begin(i, x, y) {
    if (past(i)) { toast('That day has passed.'); return false; } const n = new Glide({ P: H, boxes: plan(i), work: [0, 24], W, strict: true }); n.b = ln.b; if (y < TOP || !n.down(x, y - TOP, now())) { toast('That time is taken. Start on an empty place.'); return false; }
    g = n; gi = i; SL.o.set(0); B.classList.add('touch'); note.hidden = true; read(); return true;
  }
  function read() { if (g.stage === 'press') return; bin.on('Let go here to cancel'); const q = g.sel(), d = g.stop; label(q.ok ? dur(q.e - q.s) : `Only ${q.left}min free here`, q.ok ? `${FULL[gi]} ${dnum(days[gi])}` : 'A box needs 30min'); if (d && !bumped) { buzz(28); const w = plan(gi).find(b => Math.abs((d > 0 ? b.s - q.e : q.s - b.e)) < .5), n = w && $(`[data-b="${w.id}"]`, B); if (n) mv(n, [{ translate: '0 0' }, { translate: `0 ${d * 4}px` }, { translate: '0 0' }], 260, null); } bumped = d; }
  function arm(on, words = '<b>Now glide down a day to add a time block.</b> A tap won’t open it until then.') { armed = on; note.firstChild.innerHTML = words; B.classList.toggle('armed', on); note.hidden = !on; }
  function dive() { const d = days[gi], h = g.row; g = null; S.arm = true; openDay(d, h, 1); }
  function made(keep) { const q = g.up(), c = off; g = null; SL.o.go(0); if (c) { const m = (se[0] + se[1]) / 2; SL.a.go(m - 4); SL.b.go(m + 4); } if (!keep || q.tap) return arm(true); if (c) return arm(true, '<b>Cancelled. Nothing was added.</b> You’re still planning, so you can glide again.'); arm(false); if (q.kind !== 'box') return; const b = box(q.s, q.e, null, 0); plan(gi).push(b); sync(); fire('made', b); chooseTask(b, true); }

  const XY = e => { const r = B.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  B.onpointerdown = e => {
    if (f || e.button > 0) return; const [x, y] = XY(e), i = dayAt(x), t = now(); try { B.setPointerCapture(e.pointerId); } catch {} f = { id: e.pointerId, x, y, x0: x, y0: y, t }; clearTimeout(openT); if (!amp) fx = x;
    if (lastTap && t - lastTap.t < 340 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) { lastTap = null; buzz(12, true); f = null; run_(); return arm(true); } lastTap = null; // the second tap only switches to planning
    if (armed) { if (!begin(i, x, y)) f = null; run_(); return; }
    const h = ln.inv(y - TOP), b = y > TOP && plan(i).find(q => h >= q.s && h < q.e); if (b) f.timer = setTimeout(() => { if (!f || f.go || g) return; if (past(i)) { toast('That day has passed.'); return; } lift(b, i); }, 450);
  };
  B.onpointermove = e => { if (f?.id !== e.pointerId) return; [f.x, f.y] = XY(e); if (g || car) { const o = bin.over(e.clientY); if (o !== off) { off = o; bin.set(o); said = ''; buzz(14); (g ? sel : held).classList.toggle('off', o); if (g) g.still0 = now(); } if (off) { label(car ? 'Let go to remove' : 'Let go to cancel'); return run_(); } } if (g) { g.move(f.x, f.y - TOP, now()); if (g.stage === 'quarters') return dive(); read(); return run_(); } if (car) return carry(); if (!f.go && Math.hypot(f.x - f.x0, f.y - f.y0) < 8) return; clearTimeout(f.timer); f.go = true; look_(); run_(); };
  const end = keep => e => { if (f?.id !== e.pointerId) return; clearTimeout(f.timer); const q = f; if (g) { made(keep); return quietly(); } if (car) { put(keep); return quietly(); } quietly(); if (!keep || q.go || now() - q.t > 600) return; const i = dayAt(q.x), h = q.y > TOP ? ln.inv(q.y - TOP) : null; lastTap = { x: q.x, y: q.y, t: now() }; openT = setTimeout(() => { if (!dead && !armed) { const b = h !== null && plan(i).find(a => h >= a.s && h < a.e); openDay(days[i], b ? b.s : h ?? undefined, 1); } }, 345); };
  B.onpointerup = end(true); B.onpointercancel = end(false); B.oncontextmenu = e => e.preventDefault();
  wrap.onclick = e => { if (e.target.closest('[data-pe]')) return arm(false); const d = e.target.closest('[data-d]'); if (d && e.detail === 0) openDay(+d.dataset.d, null, 1); };
  $('#deepm').onclick = targets;
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const w = B.clientWidth, h = B.clientHeight - TOP - 4; if (!w || h < 50 || w === BW && h === H || g || car) return; BW = w; W = w - X0; H = h; sync(); draw(); }) : null; ro?.observe(B);
  async function demo() { // the guide's finger carries a box from the fullest day to the lightest one
    if (f || car || g) return; const can = days.map((_, i) => i).filter(i => !past(i)), src = can.filter(i => plan(i).some(b => work(b))).sort((a, b) => hours(b) - hours(a))[0], b = src !== undefined && plan(src).filter(work).sort((a, z) => z.s - a.s)[0], dst = can.filter(i => i !== src).sort((a, z) => hours(a) - hours(z))[0]; if (!b || dst === undefined) return;
    const G = $('#ghost', B), at0 = [(xs[src] + xs[src + 1]) / 2, TOP + (ln.pos(b.s) + ln.pos(b.e)) / 2]; let x = at0[0], y = at0[1]; const put_ = () => G.style.transform = `translate(${x}px,${y}px)`; put_(); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (dead) return; await wait(420); if (dead || f) return;
    f = { id: 'show', x, y, x0: x, y0: y, t: now() }; lift(b, src); const x1 = X0 + (dst + .5) * W / 7, t0 = now(); await new Promise(res => { const s = () => { const q = Math.min(1, (now() - t0) / 1100), k = q * q * (3 - 2 * q); x = at0[0] + (x1 - at0[0]) * k; put_(); if (!dead) { f.x = x; f.y = y; carry(); } q < 1 && !dead ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(300); G.style.visibility = 'hidden'; if (!dead) { put(true); quietly(); }
  }
  page = { sync, demo, look() {}, drop: () => arm(false), pending: () => false, armed: () => armed, busy: () => !!(g || car), geometry: () => ({ xs, ln, TOP, y: wk.y, armed, car, g, amp }) }; weekView = sync;
  offPage = () => { dead = true; clearTimeout(openT); clearTimeout(f?.timer); ro?.disconnect(); page = weekView = null; };
  const key = S.week; wk.week = key; sync(); fx = X0 + W / 2; if (calm()) { wk.y = loads().map(h => calmY(h / FULL_.day)); wk.v = Array(7).fill(0); } else if (!wk.y.length) { wk.y = Array(7).fill(Y0); wk.v = Array(7).fill(0); } draw();
};
let weekView = null;
function targets() { // the two numbers behind the line and the bar
  const row = (k, l, s) => `<div class="row sp"><span class="f"><b style="font-weight:600">${l}</b><small style="display:block">${s}</small></span><div class="step"><button data-a="${k}" data-v="-1" aria-label="Less">−</button><b class="num" id="t${k}">${dur(FULL_[k])}</b><button data-a="${k}" data-v="1" aria-label="More">+</button></div></div>`;
  const turn = k => x => { FULL_[k] = Math.max(1, Math.min(k === 'day' ? 14 : 40, FULL_[k] + +x.dataset.v)); $('#t' + k).textContent = dur(FULL_[k]); weekView?.(); };
  openSheet(top_('Your targets', '', '') + `<div class="stack" style="gap:18px">${row('deep', 'Deep work a week', 'The bar fills toward it')}${row('day', 'A full day', 'Where the dashed line sits')}</div><button class="btn go wide" style="margin-top:20px" data-a="x">Done</button>`, { deep: turn('deep'), day: turn('day') });
}
const GOALS = [{ n: 'Two steady clients', c: 'blue', t: 'prop', why: 'Income I don’t have to chase every month', ms: ['Write the proposal', 'Send it to three firms', 'Hold two calls', 'Agree on terms', 'Sign one client'], done: 2, h: 14, last: 'today' },
  { n: 'New website live', c: 'plum', t: 'web', why: 'People can find me and see the work', ms: ['Plan the pages', 'Write the text', 'Build it', 'Put it online'], done: 1, h: 8, last: 'today' },
  { n: 'Read six hard books', c: 'indigo', t: 'read', why: 'My focus gets stronger', ms: ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5', 'Book 6'], done: 1, h: 2, last: '16 days ago' }];
V['week.review'] = () => {
  pane.innerHTML = '<h2>How did the week go?</h2><p style="margin:8px 0 20px">You followed 84% of your plan. Most time slipped between 11:00 and 12:00.</p><div class="stack"><label for="r1">What helped?</label><input class="in" id="r1" placeholder="Starting before opening messages" autocomplete="off"><label for="r2" style="margin-top:10px">What got in the way?</label><input class="in" id="r2" placeholder="Tuesday’s site visit" autocomplete="off"></div><button class="btn go wide" style="margin-top:22px" data-k>Save, then plan next week</button>';
  pane.onclick = e => { if (e.target.closest('[data-k]')) go('week', 'next'); };
};
V['week.next'] = () => {
  const sum = S.share.reduce((a, b) => a + b, 0);
  pane.innerHTML = `<h2>Who gets your deep hours?</h2><p style="margin:8px 0 8px">Next week has 22 free hours. <b class="num" id="nf">${dur(sum * 1.5)}</b> go to your goals.</p>` + GOALS.map((g, j) => `<div class="item row sp"><span class="row f"><i class="sw" style="--c:${HUES[g.c]}"></i><b style="font-weight:600">${g.n}</b></span><div class="step"><button data-j="${j}" data-d="-1" aria-label="Less for ${g.n}">−</button><b class="num">${dur(S.share[j] * 1.5)}</b><button data-j="${j}" data-d="1" aria-label="More for ${g.n}">+</button></div></div>`).join('') + '<button class="btn go wide" style="margin-top:18px" data-k>Book these hours</button>';
  pane.onclick = e => { const b = e.target.closest('[data-j]'); if (b) { const j = +b.dataset.j, n = S.share[j] + +b.dataset.d; if (n < 0 || sum + +b.dataset.d > 10) return; S.share[j] = n; const y = pane.scrollTop; again(); pane.scrollTop = y; $(`[data-j="${j}"][data-d="${b.dataset.d}"]`).focus({ preventScroll: true }); } if (e.target.closest('[data-k]')) toast('Booked at 9:00, on the days with the most room.'); };
};
const dots = (g, on = g.done) => `<div class="ms" style="--c:${HUES[g.c]}" role="img" aria-label="${on} of ${g.ms.length} steps">${g.ms.map((_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>`;
/* ---------- Analytics: deep hours counted on the phone, in plain columns. Dark is the period you look at, grey the one before ---------- */
/* where a day's deep hours stood, as stretches of the clock. Today comes from the journal, and days before 2027 are 0 and below */
function stretches(n) {
  if (n === TODAY) return S.acts.filter(a => a.deep).map(a => ({ s: a.s, e: a.e, c: task(a.t)?.c || 'slate' }));
  const o = n > TODAY ? {} : S.done[n] || {}, l = [], k = ((n * 5) % 3 + 3) % 3; let s = 9 + k / 2; if (o.blue) { l.push({ s, e: s + o.blue, c: 'blue' }); s += o.blue; } if (o.plum) { s = n % 4 === 0 ? 15 : Math.max(s + (n % 2 ? .5 : 0), 10); l.push({ s, e: s + o.plum, c: 'plum' }); } if (o.indigo) l.push({ s: 20, e: 20 + o.indigo, c: 'indigo' }); return l;
}
const deepIn = (n, a = 0, z = 24) => stretches(n).reduce((t, q) => t + Math.max(0, Math.min(q.e, z) - Math.max(q.s, a)), 0), range_ = (a, z) => Array.from({ length: Math.max(0, z - a + 1) }, (_, i) => a + i), sumOf = (l, z) => l.reduce((t, n) => t + deepIn(n, 0, z), 0);
/* months count on from January 2027: -1 is December 2026 */
const m1 = m => m >= 0 ? doy(m, 1) : m === -1 ? -30 : m === -2 ? -60 : -91, mLen = m => m >= 0 ? ML[m] : m === -2 ? 30 : 31, mName = m => MN[(m + 12) % 12];
const PARTS = [[0, 9, 'to 9'], [9, 12, '9 to 12'], [12, 15, '12 to 15'], [15, 18, '15 to 18'], [18, 24, 'after 18']], WKS = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 31]];
/* a period, and the same part of the one before. What is still to come in the earlier one is kept apart, so a running week never looks like a bad one */
function period(kind_) {
  const T = TODAY, now = S.now, cut = (n, last) => n < last ? deepIn(n) : n === last ? deepIn(n, 0, now) : 0;
  if (kind_ === 'day') { const by = PARTS.map(([a, z, l]) => { const b = Math.min(z, Math.max(a, now)); return { l, name: `${a ? clock(a) : 'Before 9:00'}${a ? z === 24 ? ' and later' : ` to ${clock(z)}` : ''}`, cur: deepIn(T, a, b), prev: deepIn(T - 1, a, b), rest: deepIn(T - 1, b, z) }; }); return { by, cur: deepIn(T, 0, now), prev: deepIn(T - 1, 0, now), from: T - 1, title: 'today', was: 'yesterday', when: `today, by ${clock(now)}` }; }
  if (kind_ === 'week') { const w = weekOf(T), by = DN.map((l, i) => { const a = w + i, b = a - 7, c = cut(b, T - 7); return { l, name: `${FULL[i]}`, cur: a <= T ? deepIn(a, 0, a === T ? now : 24) : 0, prev: c, rest: deepIn(b) - c }; }); return { by, cur: by.reduce((t, q) => t + q.cur, 0), prev: by.reduce((t, q) => t + q.prev, 0), from: w - 7, title: 'this week', was: 'last week', when: `this week, by ${clock(now)} on ${FULL[wd(T)]}` }; }
  const [d, m] = dm(T), A = m1(m), B = m1(m - 1), last = Math.min(d, mLen(m - 1)), by = WKS.filter(([a]) => a <= Math.max(mLen(m), mLen(m - 1))).map(([a, z]) => { const C = range_(a, Math.min(z, mLen(m))), P = range_(a, Math.min(z, mLen(m - 1))), c = P.reduce((t, i) => t + cut(B + i - 1, d > mLen(m - 1) ? B + 40 : B + last - 1), 0); return { l: a === 29 ? '29 on' : `${a} to ${z}`, name: a === 29 ? 'From the 29th' : `Days ${a} to ${z}`, cur: C.reduce((t, i) => t + (i <= d ? deepIn(A + i - 1, 0, i === d ? now : 24) : 0), 0), prev: c, rest: sumOf(P.map(i => B + i - 1)) - c }; });
  return { by, cur: by.reduce((t, q) => t + q.cur, 0), prev: by.reduce((t, q) => t + q.prev, 0), from: B, title: 'this month', was: mName(m - 1), when: `in ${mName(m)}, by ${clock(now)} on the ${d}${d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th'}` };
}
/* the comparison in words. It states what happened, up or down, and gives no percent where a percent would mean nothing */
function versus({ cur, prev, from, was, by_ = ' by this time' }) {
  if (from < S.since) return { short: 'nothing to compare yet', text: `There’s nothing to compare with yet. Your records start on ${dname(S.since)}.` };
  const d = cur - prev, m = Math.round(d * 60), p = prev >= .5 && d / prev <= 3 ? Math.round(d / prev * 100) : null, pc = p === null || !m ? '' : `, ${m > 0 ? 'up' : 'down'} ${Math.abs(p) || 'under 1'}%`, cap = was[0].toUpperCase() + was.slice(1);
  if (!m) return cur ? { short: `the same as ${was}`, text: `The same as ${was}${by_}.` } : { short: 'none in either', text: `None${by_ ? ' so far' : ''}. ${cap} had none${by_} either.` };
  if (prev < 1 / 120) return { short: `${was} had none`, text: `${cap} had none${by_}.` };
  return { short: `${m > 0 ? '+' : '−'}${dur(Math.abs(d))} on ${was}${pc}`, text: `${dur(Math.abs(d))} ${m > 0 ? 'more' : 'less'} than ${was}${by_}${pc}.` };
}
/* columns that keep their identity: when the numbers change, the same columns move and stretch to their new place. Glide across to read them */
function columns(box, read, { h = 176, one = false } = {}) {
  box.className = 'cols' + (one ? ' one' : ''); box.style.height = h + 'px'; box.innerHTML = '<div class="cgrid"></div><div class="cbars"></div>'; const grid = $('.cgrid', box), bars = $('.cbars', box), P = []; let G = [], v = 0, dead = false, going = false, on = -1, W = box.clientWidth || 320, f = null; const base = h - 22, X0 = 38, tick = t => t < 1 ? t * 60 + 'min' : t + 'hr';
  const mk = c => { const n = el(`<i class="${c}"></i>`); bars.append(n); return { n, s: new Shape(SP.move) }; }, geo = i => { const g = (W - X0) / G.length, x = X0 + g * i, gap = Math.min(10, g * .22), w = one ? g - gap : (g - gap - 2) / 2; return { g, x, a: x + gap / 2, w, b: x + gap / 2 + w + 2 }; };
  function place() {
    const top = Math.max(.5, ...G.map(q => Math.max(q.cur, (q.prev || 0) + (q.rest || 0)))), step = [.25, .5, 1, 2, 3, 5, 10, 20, 40].find(s => top / s <= 3) || 60, k = (base - 12) / (Math.ceil(top / step - 1e-6) * step), lines = range_(1, Math.ceil(top / step - 1e-6)).map(i => i * step), sig = lines.join();
    if (grid._s !== sig) { const had = grid._s; grid._s = sig; grid.innerHTML = lines.map(t => `<b class="num" style="top:${(base - t * k).toFixed(1)}px"><span>${tick(t)}</span></b>`).join('') + `<b class="zero" style="top:${base}px"></b>`; if (had) mv(grid, [{ opacity: .2 }, { opacity: 1 }], 260, null); }
    while (P.length < G.length) { const p = { r: mk('rest_'), p: mk('prev'), c: mk('cur'), t: el('<span class="num"></span>') }; bars.append(p.t); P.push(p); for (const q of [p.r, p.p, p.c]) q.s.put(W, base, 4, 0, 'new'); }
    v++; P.forEach((p, i) => { const q = G[i]; if (!q) { p.gone = [p.c.s.x, p.p.s.x]; p.t.textContent = ''; return; } const z = geo(i); p.gone = null; if (p.t.textContent !== q.l) p.t.textContent = q.l; p.t.hidden = q.l === ''; p.t.style.transform = `translateX(${(z.x + z.g / 2 - 30).toFixed(1)}px)`; p.c.n.className = 'cur' + (q.dim ? ' dim' : ''); p.to = { c: [z.a, q.cur * k, z.w], p: [z.b, (q.prev || 0) * k, z.w], r: [z.b, (q.rest || 0) * k, z.w, (q.prev || 0) * k] }; });
    run_();
  }
  function run_() { if (!going) { going = true; flow(dt => { if (dead) return false; let m = false; P.forEach(p => { for (const [k, q] of [['c', p.c], ['p', p.p], ['r', p.r]]) { const [x, hh, w, up = 0] = p.gone ? [q.s.x, 0, q.s.w] : p.to[k]; q.s.at(v, x, base - up - hh, Math.max(1, w), Math.max(.01, hh)); m = q.s.step(dt) || m; const H = q.s.h, s = q.n.style; s.visibility = H > 1.2 ? 'visible' : 'hidden'; s.transform = `translate(${q.s.x.toFixed(1)}px,${(q.s.y).toFixed(1)}px)`; s.width = q.s.w.toFixed(1) + 'px'; s.height = H.toFixed(1) + 'px'; } }); if (!m) going = false; return m; }); } }
  const point = i => { if (i === on) return; on = i; box.classList.toggle('peeking', i >= 0); P.forEach((p, j) => { for (const n of [p.c.n, p.p.n, p.r.n, p.t]) n.classList.toggle('on', j === i); }); read(i < 0 ? null : G[i]); if (i >= 0) try { navigator.vibrate?.(4); } catch {} }, at = e => Math.max(0, Math.min(G.length - 1, Math.floor((e.clientX - box.getBoundingClientRect().left - X0) / ((W - X0) / G.length))));
  box.onpointerdown = e => { f = { id: e.pointerId, was: on, x: e.clientX }; point(at(e)); }; box.onpointermove = e => { if (f?.id === e.pointerId) { if (Math.abs(e.clientX - f.x) > 6) f.go = true; point(at(e)); } }; box.onpointerup = () => { if (f && !f.go && f.was === on) point(-1); f = null; }; box.onpointercancel = () => { f = null; }; // a tap keeps a column read, a second tap lets it go
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const w = box.clientWidth; if (w && w !== W) { W = w; if (G.length) place(); } }) : null; ro?.observe(box);
  return { set(g, label) { G = g; on = -1; box.classList.remove('peeking'); P.forEach(p => [p.c.n, p.p.n, p.r.n, p.t].forEach(n => n.classList.remove('on'))); box.setAttribute('role', 'img'); box.setAttribute('aria-label', label); place(); }, kill() { dead = true; ro?.disconnect(); }, shapes: P };
}
const tableSheet = (t, head, rows) => openSheet(top_(t) + `<table class="tbl num"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table>`), hr0 = h => h > 1 / 120 ? dur(h) : 'none', words = (n, t) => { if (n.innerHTML === t) return; const had = n.innerHTML; n.innerHTML = t; if (had) roll(n); };
const CMP = [['day', 'Today'], ['week', 'This week'], ['month', 'This month']];
V['stats.compare'] = () => {
  pane.innerHTML = `<p class="s" id="an"></p><p class="big num" id="av"></p><p id="ad"></p><p class="s key2" id="ar"></p><div id="ac"></div><div id="cmp"><i id="cmpi"></i>${CMP.map(([k, n]) => `<button class="cmp" data-c="${k}"><b>${n}</b><span class="num"></span><small class="num"></small></button>`).join('')}</div><button class="link" data-tb>See it as a table</button>`;
  const P = Object.fromEntries(CMP.map(([k]) => [k, period(k)])), rows = $$('.cmp', pane), ch = columns($('#ac'), q => readout(q)); let k = S.cmp;
  const readout = q => { const p = P[k], ok = p.from >= S.since; words($('#ar'), q ? `<b>${q.name}:</b> ${hr0(q.cur)}${ok ? `. ${p.was[0].toUpperCase() + p.was.slice(1)}: ${hr0(q.prev + q.rest)}${q.rest > 1 / 120 ? `, ${hr0(q.prev)} by this time` : ''}` : ''}` : `<span><i class="k1"></i>${p.title[0].toUpperCase() + p.title.slice(1)}</span>${ok ? `<span><i class="k2"></i>${p.was[0].toUpperCase() + p.was.slice(1)}, by now</span><span><i class="k3"></i>the rest of it</span>` : ''}`); };
  const show = first => { const p = P[k], i = CMP.findIndex(q => q[0] === k), t = versus(p); S.cmp = k; words($('#an'), `Deep work ${p.when}`); words($('#av'), dur(p.cur)); words($('#ad'), t.text); readout(null); ch.set(p.from >= S.since ? p.by : p.by.map(q => ({ ...q, prev: 0, rest: 0 })), `Deep work ${p.when}: ${p.by.map(q => `${q.name} ${hr0(q.cur)}`).join(', ')}. ${t.text}`); rows.forEach((r, j) => r.setAttribute('aria-pressed', i === j)); $('#cmpi').style.transform = `translateY(${i * 100}%)`; };
  rows.forEach(r => { const p = P[r.dataset.c]; $('span', r).textContent = dur(p.cur); $('small', r).textContent = versus(p).short; });
  pane.onclick = e => { const c = e.target.closest('[data-c]'); if (c && c.dataset.c !== k) { k = c.dataset.c; pane.scrollTo?.({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); show(); } if (e.target.closest('[data-tb]')) { const p = P[k], ok = p.from >= S.since; tableSheet(`Deep work, ${p.title}`, ['', 'Now', ...(ok ? ['Before, by now', 'Before, all'] : [])], p.by.map(q => [q.name, hr0(q.cur), ...(ok ? [hr0(q.prev), hr0(q.prev + q.rest)] : [])])); } };
  offPage = () => ch.kill(); statsView = { P, ch }; show();
};
let statsView = null;
/* a report: one week or one month, in the same order every time */
const bestTwo = by => { const top = by.reduce((a, q, i) => { const v = q + (by[i + 1] || 0); return v > a[1] + 1e-6 ? [i, v] : a; }, [0, 0]); return by.reduce((a, b) => a + b, 0) >= 3 ? top[0] : null; };
const dayFree = (n, a, z) => n > TODAY && n <= 365 && wd(n) < 5 && !dayOff(n) && !S.plan[n].some(b => a < b.e - 1e-6 && z > b.s + 1e-6);
function oneChange(best, last) { // a rule, not a guess: the workday with the least deep work in the last four full weeks, at the hours that work best
  const w = weekOf(last), weeks = range_(1, 4).map(i => w + 7 - 7 * i).filter(q => q >= S.since && q + 6 < TODAY); if (best === null || weeks.length < 2) return null;
  const by = range_(0, 4).map(i => { const l = weeks.map(q => q + i).filter(n => !(n > 0 && dayOff(n))); return { i, v: l.length ? sumOf(l) / l.length : 99 }; }).sort((a, b) => a.v - b.v || a.i - b.i);
  for (const { i, v } of by) { const n = range_(1, 14).map(q => TODAY + q).find(q => wd(q) === i && dayFree(q, best, best + 1.5)); if (n) return { n, i, v, weeks: weeks.length }; } return null;
}
function report(kind_) {
  const wk_ = kind_ === 'week', T = TODAY, a = wk_ ? S.rw : m1(S.rm), z = wk_ ? a + 6 : a + mLen(S.rm) - 1, run = T <= z, end = Math.min(z, T), all = range_(a, end), sum = all.reduce((t, n) => t + deepIn(n, 0, n === T ? S.now : 24), 0), was = wk_ ? 'the week before' : mName(S.rm - 1), pa = wk_ ? a - 7 : m1(S.rm - 1), pl = wk_ ? 7 : mLen(S.rm - 1);
  const prev = run ? range_(0, Math.min(end - a, pl - 1)).reduce((t, i) => t + deepIn(pa + i, 0, i === T - a ? S.now : 24), 0) : sumOf(range_(pa, pa + pl - 1)), vs = versus({ cur: sum, prev, from: pa, was, by_: run ? ' by this time' : '' }), work_ = all.filter(n => wd(n) < 5 && !(n > 0 && dayOff(n)) && n >= S.since && (n !== T || deepIn(n) >= dayAim() - 1e-6)), offs = wk_ && range_(a, z).some(n => n > 0 && wd(n) < 5 && dayOff(n)), met = work_.filter(n => deepIn(n) >= dayAim() - 1e-6).length, aim = wk_ && !offs ? FULL_.deep : FULL_.deep / 5 * range_(a, z).filter(n => wd(n) < 5 && !(n > 0 && dayOff(n))).length;
  const by = wk_ ? DN.map((l, i) => ({ l, name: `${FULL[i]} ${dname(a + i)}`, cur: a + i <= T ? deepIn(a + i, 0, a + i === T ? S.now : 24) : 0 })) : WKS.filter(([s]) => s <= mLen(S.rm)).map(([s, e]) => ({ l: s === 29 ? '29 on' : `${s} to ${e}`, name: s === 29 ? 'From the 29th' : `Days ${s} to ${e}`, cur: range_(s, Math.min(e, mLen(S.rm))).reduce((t, i) => t + (a + i - 1 <= T ? deepIn(a + i - 1, 0, a + i - 1 === T ? S.now : 24) : 0), 0) }));
  const hrs = range_(0, 23).map(h => all.reduce((t, n) => t + deepIn(n, h, n === T ? Math.max(h, Math.min(h + 1, S.now)) : h + 1), 0)), best = bestTwo(hrs), hb = range_(6, 21).map(h => ({ l: h % 3 === 0 ? String(h) : '', name: `${clock(h)} to ${clock(h + 1)}`, cur: hrs[h], dim: best !== null && h !== best && h !== best + 1 })), per = {}; all.forEach(n => stretches(n).forEach(q => { per[q.c] = (per[q.c] || 0) + (n === T ? Math.max(0, Math.min(q.e, S.now) - q.s) : q.e - q.s); }));
  const goals = GOALS.map(g => ({ n: g.n, c: g.c, v: per[g.c] || 0 })), other = sum - goals.reduce((t, g) => t + g.v, 0); if (other > .01) goals.push({ n: 'Other deep work', c: 'slate', v: other }); goals.sort((x, y) => y.v - x.v); const most = Math.max(.1, ...goals.map(g => g.v)), longest = Math.max(0, ...all.flatMap(n => stretches(n).map(q => q.e - q.s))), ch1 = run ? oneChange(best, T) : a === weekOf(T) - 7 || !wk_ && S.rm === dm(T)[1] - 1 ? oneChange(best, T) : null;
  return { a, z, offs, run, sum, prev, vs, met, days: work_.length, aim, by, hrs, best, hb, goals, most, longest, change: ch1, empty: end < S.since };
}
function reportView(kind_) {
  const r = report(kind_), wk_ = kind_ === 'week'; statsView = { r }; if (r.empty) { pane.innerHTML = `<h2>No records yet</h2><p style="margin-top:8px">Your records start on ${dname(S.since)}. The first report fills in from there.</p>`; return; }
  const c = r.change, kills = [];
  pane.innerHTML = `<p class="s">${r.run ? 'Deep work so far' : 'Deep work'}</p><p class="big num">${dur(r.sum)}</p><p>${r.vs.text}</p>
    <div class="aim"><i style="width:${Math.min(100, r.sum / r.aim * 100).toFixed(1)}%"></i></div><p class="s num">${Math.round(r.sum / r.aim * 100)}% of ${wk_ && !r.offs ? 'your weekly target' : 'the target for its workdays'}, ${dur(r.aim)}</p>
    <h3 class="rh">${wk_ ? 'Day by day' : 'Week by week'}</h3><p class="s key2" id="r1"></p><div id="c1"></div>
    <h3 class="rh">Your best hours</h3><p id="r2"></p><div id="c2"></div>
    <h3 class="rh">Time for each goal</h3>${r.goals.map(g => `<div class="gb"><span>${esc(g.n)}</span><b class="num">${hr0(g.v)}</b><i style="--c:${HUES[g.c]};width:${(g.v / r.most * 100).toFixed(1)}%"></i></div>`).join('')}
    <h3 class="rh">In numbers</h3><div class="item row sp"><span>Workdays that met the goal of ${dur(dayAim())}</span><b class="num">${r.met} of ${r.days}</b></div><div class="item row sp"><span>Longest deep stretch</span><b class="num">${hr0(r.longest)}</b></div>
    ${c ? `<div class="chg"><h3>One change to try</h3><p>${FULL[c.i]}s get the least deep work, ${c.v < 1 / 120 ? 'none' : dur(c.v) + ' on average'} over the last ${c.weeks} weeks. Your best hours are free on ${FULL[c.i]} ${dname(c.n)}.</p><button class="btn go wide" data-ch="${c.n}">Plan ${FULL[c.i]} at ${clock(r.best)}</button></div>` : ''}
    <button class="link" data-tb>See it as a table</button>`;
  const R1 = $('#r1'), base1 = r.by.some(q => q.cur) ? 'Glide across to read each one.' : 'No deep work recorded.', C1 = columns($('#c1'), q => words(R1, q ? `<b>${q.name}:</b> ${hr0(q.cur)}` : base1), { h: 150, one: true }), R2 = $('#r2'), base2 = r.best === null ? 'There isn’t enough deep work here yet to tell.' : `<b>${clock(r.best)} to ${clock(r.best + 2)}</b> held the most, ${dur(r.hrs[r.best] + r.hrs[r.best + 1])} in all.`, C2 = columns($('#c2'), q => words(R2, q ? `<b>${q.name}:</b> ${hr0(q.cur)}` : base2), { h: 130, one: true });
  words(R1, base1); words(R2, base2); C1.set(r.by, `Deep work: ${r.by.map(q => `${q.name} ${hr0(q.cur)}`).join(', ')}`); C2.set(r.hb, `Deep work by hour of the day. ${r.best === null ? '' : `Most from ${clock(r.best)} to ${clock(r.best + 2)}`}`); kills.push(C1, C2);
  $$('.gb i', pane).forEach((n, i) => mv(n, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 460, '--settle', i * 40)); mv($('.aim i', pane), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 520, '--settle');
  pane.onclick = e => { const b = e.target.closest('[data-ch]'); if (b) { S.arm = true; openDay(+b.dataset.ch, r.best, 1); } if (e.target.closest('[data-tb]')) tableSheet('This report as a table', ['', 'Deep work'], [...r.by.map(q => [q.name, hr0(q.cur)]), ...r.goals.map(g => [esc(g.n), hr0(g.v)]), ...r.hb.filter(q => q.cur).map(q => [q.name, hr0(q.cur)])]); };
  offPage = () => kills.forEach(k => k.kill());
}
V['stats.weekly'] = () => reportView('week'); V['stats.monthly'] = () => reportView('month');
/* ---------- the calendar's own days: holidays, moon dates and the person's events ---------- */
const SETS = { pk: ['Pakistan', 'National holidays and days'], is: ['Islamic dates', 'Expected, until the moon is sighted'], in: ['International', 'Days marked around the world'] };
/* name, short name, month, day, length, day off, set, moon. Moon dates are the ones published as expected for 2027 */
const FIXED = [
  ['New Year’s Day', 'New Year', 0, 1, 1, 0, 'in'], ['Kashmir Solidarity Day', 'Kashmir', 1, 5, 1, 1, 'pk'], ['International Women’s Day', 'Women’s', 2, 8, 1, 0, 'in'], ['Pakistan Day', 'Pakistan', 2, 23, 1, 1, 'pk'], ['World Health Day', 'Health', 3, 7, 1, 0, 'in'], ['Labour Day', 'Labour', 4, 1, 1, 1, 'pk'],
  ['Youm-e-Takbeer', 'Takbeer', 4, 28, 1, 1, 'pk'], ['World Environment Day', 'Environ.', 5, 5, 1, 0, 'in'], ['Independence Day', 'Independ.', 7, 14, 1, 1, 'pk'], ['Defence Day', 'Defence', 8, 6, 1, 0, 'pk'], ['International Day of Peace', 'Peace', 8, 21, 1, 0, 'in'], ['World Teachers’ Day', 'Teachers', 9, 5, 1, 0, 'in'],
  ['Iqbal Day', 'Iqbal', 10, 9, 1, 1, 'pk'], ['Human Rights Day', 'Rights', 11, 10, 1, 0, 'in'], ['Quaid-e-Azam Day', 'Quaid', 11, 25, 1, 1, 'pk'],
  ['Shab-e-Meraj', 'Meraj', 0, 5, 1, 0, 'is', 1], ['Ramadan begins', 'Ramadan', 1, 8, 1, 0, 'is', 1], ['Eid al-Fitr', 'Eid', 2, 10, 3, 1, 'is', 1], ['Bakra Eid', 'Bakra Eid', 4, 17, 3, 1, 'is', 1], ['Islamic new year, 1 Muharram', 'Muharram', 5, 6, 1, 0, 'is', 1], ['Ashura, 9 and 10 Muharram', 'Ashura', 5, 14, 2, 1, 'is', 1], ['Eid Milad-un-Nabi', 'Milad', 7, 15, 1, 1, 'is', 1]];
const calendar = () => FIXED.map(([n, k, m, d, len, off, set, moon], i) => ({ id: 'h' + i, n, k, d: doy(m, d), len, off, set, moon, by: 0 })).concat({ id: 'me0', n: 'Trade fair', k: 'Trade fair', d: weekOf(TODAY) + 17, len: 2, off: 0, set: 'me' });
const shown = () => S.events.filter(e => e.set === 'me' || S.sets[e.set]), eventsOn = n => shown().filter(e => n >= e.d && n < e.d + e.len), dayOff = n => eventsOn(n).some(e => e.off), evNames = n => eventsOn(n).map(e => e.n).join(', ');

/* ---------- Month: a normal calendar. Every day shows its boxes, placed by the hour and in their tasks' colors, as in Week ---------- */
const dayAim = () => FULL_.deep / 5; // a workday's share of the week's deep target
const doneOn = n => n < TODAY ? S.done[n] || {} : n === TODAY ? S.acts.reduce((o, a) => { const c = a.deep && task(a.t)?.c; if (c) o[c] = (o[c] || 0) + a.e - a.s; return o; }, {}) : {}, sum_ = o => Object.values(o).reduce((a, b) => a + b, 0);
const knotted = (n, j) => S.plan[n].some(b => kind(b) === 'deep' && task(b.t)?.c === GOALS[j].c);
function room90(n) { // the first free 90 minutes, from 9:00 on
  for (const s of [9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 7.5, 7]) if ((n !== TODAY || s >= S.now) && !S.plan[n].some(b => s < b.e - 1e-6 && s + 1.5 > b.s + 1e-6)) return s; return null;
}
const curve = P => { let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], t = 6; d += `C${(b[0] + (c[0] - a[0]) / t).toFixed(1)},${(b[1] + (c[1] - a[1]) / t).toFixed(1)} ${(c[0] - (e[0] - b[0]) / t).toFixed(1)},${(c[1] - (e[1] - b[1]) / t).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`; } return d; };
let hand = null, monthView = null; // the goal whose thread is in hand
const MLN = new Lines({ P: 100, work: [9, 18], tall: 1, low: .05 }), firstOf = (e, n) => e.d === n || dnum(n) === 1 || wd(n) === 0;
const about = n => { const t = sum_(doneOn(n)), e = evNames(n), d = dayDeep(n), s = dayShallow(n); return [e, n < TODAY ? t ? `${dur(t)} deep done${t >= dayAim() - 1e-6 ? ', goal met' : ''}` : e ? '' : wd(n) > 4 ? 'A rest day' : 'No deep work' : [d ? dur(d) + ' deep' : '', s ? dur(s) + ' shallow' : ''].filter(Boolean).join(', ') || (e ? '' : 'Nothing planned')].filter(Boolean).join(', '); };
function fillDay(c, n, old) { // one day: its number, an event, and its boxes from morning to evening
  const ev = eventsOn(n), e = ev.find(q => q.off) || ev[0], had = old && new Set([...c.querySelectorAll('[data-b]')].map(q => q.dataset.b)); c.className = 'mday' + (n === TODAY ? ' now' : n < TODAY ? ' past' : '') + (dayOff(n) ? ' hol' : '') + (e ? ' ev' : '');
  c.innerHTML = `<b class="num">${dnum(n)}</b>${e ? `<em${e.set === 'me' ? ' class="me"' : ''}>${firstOf(e, n) ? esc(e.k) : ''}</em>` : ''}<span>${S.plan[n].map(b => `<i class="bx ${kind(b)}" data-b="${b.id}" style="--c:${hue(task(b.t))};top:${MLN.pos(b.s).toFixed(1)}%;height:${(MLN.pos(b.e) - MLN.pos(b.s)).toFixed(1)}%"></i>`).join('')}</span>`;
  c.setAttribute('aria-label', `${FULL[wd(n)]} ${dname(n)}, ${about(n)}. Opens the day.`); if (had) c.querySelectorAll('[data-b]').forEach(q => { if (!had.has(q.dataset.b)) mv(q, [{ opacity: 0, transform: 'scaleY(.3)' }, { opacity: 1, transform: 'none' }], 380, '--pop'); });
}
V['month.plan'] = () => S.threads ? threadMonth() : blockMonth();
function blockMonth() {
  pane.className = 'page'; const m = S.mon, n0 = doy(m, 1), N = ML[m], first = wd(n0), rowsN = Math.ceil((first + N) / 7), next = shown().filter(e => e.d + e.len > TODAY).sort((a, b) => a.d - b.d)[0];
  pane.innerHTML = `<div class="tip" id="mtip"><span class="s">Glide to look, tap to open, double tap to plan.${next ? `<br>Next: ${esc(next.n)}, ${dname(next.d)}` : ''}</span></div><div class="mdn">${DN.map(d => `<span>${d}</span>`).join('')}</div><div class="msheet" id="mo">${Array.from({ length: N }, (_, i) => `<button class="mday" data-d="${n0 + i}"></button>`).join('')}<div class="peek num" id="msay"></div><div id="ghost"></div></div>`;
  const B = $('#mo'), cells = $$('.mday', B); let W, H, cw, ch, pinch = null; const pt = new Map(), xy = i => [((i + first) % 7) * cw, Math.floor((i + first) / 7) * ch];
  const size = () => { W = B.clientWidth || 340; H = B.clientHeight || 430; cw = W / 7; ch = H / rowsN; cells.forEach((c, i) => { const [x, y] = xy(i); Object.assign(c.style, { left: x + 1.5 + 'px', top: y + 1.5 + 'px', width: cw - 3 + 'px', height: ch - 3 + 'px' }); }); };
  const hit = f => { const c = Math.max(0, Math.min(6, Math.floor(f.x / cw))), r = Math.max(0, Math.min(rowsN - 1, Math.floor(f.y / ch))), n = n0 + r * 7 + c - first; return n >= n0 && n < n0 + N ? n : 0; };
  size(); peek(B, { say: $('#msay', B), // the day under the finger grows and its neighbors give way
    paint(p, a) { cells.forEach((c, i) => { const [x, y] = xy(i), dx = x + cw / 2 - p.x, dy = y + ch / 2 - p.y, d = Math.hypot(dx / cw, dy / ch), k = a * G2(d, 1.1), push = a * 15 * d * G2(d, 1.5); c.style.transform = k > .003 ? `translate(${(dx / cw / (d || 1) * push).toFixed(1)}px,${(dy / ch / (d || 1) * push).toFixed(1)}px) scale(${(1 + .42 * k).toFixed(3)})` : ''; c.style.zIndex = k > .5 ? 3 : 1; }); },
    read(f) { if (pinch) return ''; const n = hit(f); return n ? `${DN[wd(n)]} ${dname(n)}<small>${esc(about(n))}</small>` : MN[m]; },
    open(f) { const n = hit(f); if (n && !pinch) openDay(n, null, 1); },
    twice(f) { const n = hit(f); if (!n) return; if (n >= TODAY) S.arm = true; else toast('That day has passed.'); openDay(n, null, 1); }, // a day this small is planned from the inside
    looked() { fire('looked'); } });
  const XY = e => { const b = B.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  B.addEventListener('pointerdown', e => { pt.set(e.pointerId, XY(e)); if (pt.size === 2) pinch = spread(); }); B.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, XY(e)); if (pinch && pt.size === 2 && spread() < pinch * .72) { pinch = null; pt.clear(); toYear(); } });
  for (const t of ['pointerup', 'pointercancel']) B.addEventListener(t, e => { pt.delete(e.pointerId); if (!pt.size) setTimeout(() => { pinch = null; }); });
  B.onclick = e => { const d = e.target.closest('[data-d]'); if (d && e.detail === 0) openDay(+d.dataset.d, null, 1); };
  const sync = old => cells.forEach((c, i) => fillDay(c, n0 + i, old)), kill = offPage, ro = globalThis.ResizeObserver ? new ResizeObserver(() => { if (B.clientHeight && (B.clientHeight !== H || B.clientWidth !== W)) size(); }) : null; ro?.observe(B);
  async function demo() { // the guide's finger glides over a few days
    const G = $('#ghost', B), i0 = Math.max(0, cells.findIndex(c => +c.dataset.d >= Math.max(TODAY, n0))), y0 = xy(i0)[1] + ch / 2, e = (t, x, y) => { const q = new Event(t), r = B.getBoundingClientRect(); Object.assign(q, { pointerId: 'show', clientX: x + r.left, clientY: y + r.top, button: 0 }); B.dispatchEvent(q); }, at = u => [cw / 2 + (W - cw) * u, y0 + ch * u], put = u => { const [x, y] = at(u); G.style.transform = `translate(${x}px,${y}px)`; return [x, y]; };
    put(0); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (!B.isConnected) return; e('pointerdown', ...at(0)); const t0 = performance.now(); await new Promise(res => { const s = () => { const q = Math.min(1, (performance.now() - t0) / 1800); if (B.isConnected) e('pointermove', ...put(q * q * (3 - 2 * q))); q < 1 && B.isConnected ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(300); G.style.visibility = 'hidden'; if (B.isConnected) e('pointerup', ...at(1));
  }
  page = { sync: () => sync(true), demo, look() {}, drop() {}, pending: () => false, armed: () => false, busy: () => false, geometry: () => ({ at: n => { const [x, y] = xy(n - n0); return [x + cw / 2, y]; }, cw, ch, H, n0 }) }; monthView = page.sync; offPage = () => { kill(); ro?.disconnect(); page = monthView = null; }; sync();
}
/* the optional threads: each goal's booked days are joined by a line, and drawing it across days books deep work */
function threadMonth() {
  pane.className = 'page'; const m = S.mon, first = wd(doy(m, 1)), N = ML[m], n0 = doy(m, 1), rowsN = Math.ceil((first + N) / 7), all = Array.from({ length: N }, (_, i) => n0 + i);
  pane.innerHTML = `<div id="spools">${GOALS.map((g, j) => `<button class="spool" data-g="${j}" style="--c:${HUES[g.c]}"><i></i><span>${esc(g.n)}</span></button>`).join('')}</div><div class="tip" id="mtip"><span class="s"></span><button class="pill" data-hand="off" hidden>Done</button></div><div class="mdn">${DN.map(d => `<span>${d}</span>`).join('')}</div><div class="msheet" id="mo"><i id="mcur"></i>${all.map(n => `<button class="mday" data-d="${n}"></button>`).join('')}<svg id="mth" aria-hidden="true">${GOALS.map((g, j) => `<path class="th" data-j="${j}" style="--c:${HUES[g.c]}"/>`).join('')}<path class="th live"/><g id="mkn"></g></svg><div class="peek num" id="msay"></div><div id="ghost"></div></div>`;
  const B = $('#mo'), cells = $$('.mday', B), svg = $('#mth', B), paths = $$('.th[data-j]', svg), live = $('.live', svg), kn = $('#mkn', svg), cur = $('#mcur', B), say = $('#msay', B), tip = $('#mtip span'), J = GOALS.length, lab = new Label(say), cx = new Spring(0, SP.snap), cy_ = new Spring(0, SP.snap), co = new Spring(0, SP.fade, .01), knots = new Map(), ex = new Spring(0, SP.move), ey = new Spring(0, SP.move), shape_ = GOALS.map(() => null); let live_ = null;
  let W, H, cw, ch, f = null, dead = false, raf = 0, last = 0, said = '', off = false, over = null, pinch = null, ks = [], tmp = []; const pt = new Map();
  const O = GOALS.map(() => new Float64Array(368)), Vv = GOALS.map(() => new Float64Array(368)), hand_ = () => hand !== null;
  const buzz = ms => { try { if (f) navigator.vibrate?.(ms); } catch {} }, run_ = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const at = n => { const i = n - n0 + first; return [(i % 7 + .5) * cw, Math.floor(i / 7) * ch]; }, lane = j => 42 + (j + .5) * (ch - 46) / J;
  const hit = (x, y) => { const c = Math.max(0, Math.min(6, Math.floor(x / cw))), q = Math.max(0, Math.min(rowsN - 1, Math.floor(y / ch))), n = n0 + q * 7 + c - first; return n >= n0 && n < n0 + N ? n : 0; };
  function size() { W = B.clientWidth || 340; H = B.clientHeight || 430; cw = W / 7; ch = H / rowsN; cells.forEach((c, i) => { const [x, y] = at(n0 + i); c.style.cssText = `left:${x - cw / 2 + 1.5}px;top:${y + 1.5}px;width:${cw - 3}px;height:${ch - 3}px`; }); cur.style.width = cw - 4 + 'px'; cur.style.height = ch - 4 + 'px'; }
  /* knots are the days a goal has deep work booked. Between them the thread hangs, and the longer the wait since the last time, the lower */
  const last_ = j => { for (let n = TODAY; n > 0; n--) if (doneOn(n)[GOALS[j].c]) return n; return 0; };
  function goal(j, n) {
    const K = ks[j]; if (n <= TODAY) return n === TODAY ? 0 : null; let a = TODAY, b = 0; for (const k of K) { if (k <= n) a = k; else { b = k; break; } } if (a === n) return 0;
    const top = (ch - 46) / J * .95; if (!b) return n === a + 1 ? top * .8 : null; const gap = b - (a === TODAY ? Math.max(last_(j), TODAY - 20) : a), u = (n - a) / (b - a); return Math.min(top, 1.5 + Math.max(0, gap - 2) * 1.5) * 4 * u * (1 - u);
  }
  function sync() {
    if (dead) return; tmp = f?.path?.length ? f.path.filter(q => !q.why).map(q => q.n) : [];
    ks = GOALS.map((g, j) => { const l = []; for (let n = TODAY + 1; n <= 365; n++) if (knotted(n, j) || hand === j && tmp.includes(n)) l.push(n); return l; });
    cells.forEach((c, i) => fillDay(c, n0 + i));
    const used = new Set(), first__ = !knots.size && !shape_[0]; GOALS.forEach((g, j) => { // a knot pops in, and the same knot stays until it is untied
      for (const n of ks[j]) if (n >= n0 && n < n0 + N) { const k = j + '.' + n; used.add(k); let c = knots.get(k); if (!c) { c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.dataset.j = j; c.dataset.n = n; c.style.setProperty('--c', HUES[g.c]); kn.append(c); knots.set(k, c); if (!first__) mv(c, [{ scale: 0 }, { scale: 1 }], 380, '--pop'); } c.setAttribute('r', hand === j && tmp.includes(n) && !knotted(n, j) ? 7 : 5); c.setAttribute('class', 'kn' + (hand_() && hand !== j ? ' dim' : '')); }
      const now_ = ks[j].join(); if (shape_[j] !== null && shape_[j] !== now_ && !calm()) { const p = paths[j], o = p.cloneNode(); $$(`.was[data-w="${j}"]`, svg).forEach(q => q.remove()); o.removeAttribute('data-j'); o.dataset.w = j; o.classList.add('was'); p.before(o); mv(o, [{ opacity: 1 }, { opacity: 0 }], 260, null).then(() => o.remove()); mv(p, [{ opacity: .3 }, { opacity: 1 }], 200, null); } shape_[j] = now_; });
    for (const [k, c] of knots) if (!used.has(k)) { knots.delete(k); c.classList.add('bye'); mv(c, [{ scale: 1 }, { scale: 0 }], 170, null).then(() => c.remove()); }
    $$('.spool').forEach((b, j) => b.setAttribute('aria-pressed', hand === j)); B.classList.toggle('inhand', hand_()); if (hand_()) B.style.setProperty('--c', HUES[GOALS[hand].c]); paths.forEach((p, j) => p.classList.toggle('dim', hand_() && hand !== j));
    const next = shown().filter(e => e.d + e.len > TODAY).sort((a, b) => a.d - b.d)[0]; const pill = $('[data-hand]'); if (pill.hidden === hand_()) { pill.hidden = !hand_(); if (hand_()) mv(pill, [{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1 }], 360, '--pop'); } const tip_ = hand_() ? '<b>Draw from one day to another.</b> Each workday gets 90 minutes.' : `Tap a goal to pick up its thread.${next ? `<br>Next: ${esc(next.n)}, ${dname(next.d)}` : ''}`; if (tip._t !== tip_) { const had = tip._t; tip._t = tip_; tip.innerHTML = tip_; if (had) roll(tip); } run_();
  }
  function draw() {
    const [tx, ty] = at(TODAY), inM = TODAY >= n0 && TODAY < n0 + N;
    paths.forEach((p, j) => { // one stretch for each week the thread runs through
      let d = ''; for (let q = 0; q < rowsN; q++) {
        const P = []; for (let c = 0; c < 7; c++) { const n = n0 + q * 7 + c - first; if (n < n0 || n >= n0 + N) continue; const g = goal(j, n); if (g === null) continue; const [x, y] = at(n); if (n === TODAY) { P.push([x, y + lane(j)]); continue; }
          const pn = goal(j, n - 1); if (!P.length && pn !== null) P.push([x - cw / 2, y + lane(j) + (g + pn) / 2]); P.push([x, y + lane(j) + O[j][n]]); if ((c === 6 || n === n0 + N - 1) && n < 365 && goal(j, n + 1) !== null) P.push([x + cw / 2, y + lane(j) + (goal(j, n + 1) + g) / 2]); }
        if (P.length > 1) d += curve(P); } p.setAttribute('d', d); });
    $$('.kn', kn).forEach(c => { const n = +c.dataset.n, j = +c.dataset.j, [x, y] = at(n); c.setAttribute('cx', x); c.setAttribute('cy', (y + lane(j) + O[j][n]).toFixed(1)); });
    if (f?.go && hand_() && !off) { const l = f.path.filter(q => !q.why).at(f.at < f.from ? 0 : -1); const [x, y] = l ? at(l.n) : inM ? [tx, ty] : [f.x, f.y]; const Y = l || inM ? y + lane(hand) : y; live_ = [x, Y]; ex.set(f.x); ey.set(f.y); live.setAttribute('d', `M${x},${Y}L${f.x.toFixed(1)},${f.y.toFixed(1)}`); live.style.setProperty('--c', HUES[GOALS[hand].c]); }
    else if (live_) { ex.go(live_[0]); ey.go(live_[1]); if (Math.hypot(ex.x - live_[0], ey.x - live_[1]) < 3) { live_ = null; live.setAttribute('d', ''); } else live.setAttribute('d', `M${live_[0]},${live_[1]}L${ex.x.toFixed(1)},${ey.x.toFixed(1)}`); } // let go: the loose end springs back
    cur.style.visibility = co.x > .02 ? 'visible' : 'hidden'; cur.style.opacity = co.x.toFixed(2); cur.style.transform = `translate(${cx.x.toFixed(1)}px,${cy_.x.toFixed(1)}px)`;
  }
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(.034, (ts - (last || ts - 16)) / 1000); last = ts; let still = true;
    for (let j = 0; j < J; j++) for (const n of all) { const g = goal(j, n); if (g === null) { O[j][n] = 0; Vv[j][n] = 0; continue; } const w = g; if (calm()) { O[j][n] = w; continue; } for (let k = 0; k < 2; k++) { Vv[j][n] += ((w - O[j][n]) * 260 - Vv[j][n] * 13) * dt / 2; O[j][n] += Vv[j][n] * dt / 2; } if (Math.abs(w - O[j][n]) > .1 || Math.abs(Vv[j][n]) > 2) still = false; else { O[j][n] = w; Vv[j][n] = 0; } }
    for (const q of [ex, ey, cx, cy_, co, lab]) if (q.step(dt)) still = false; draw(); if (f?.go || !still || live_) raf = requestAnimationFrame(frame); else last = 0;
  }
  const pluck = n => { if (calm() || n <= TODAY) return; for (let j = 0; j < J; j++) if (goal(j, n) !== null) { Vv[j][n] += 70; if (goal(j, n - 1) !== null) Vv[j][n - 1] += 30; if (goal(j, n + 1) !== null) Vv[j][n + 1] += 30; } };
  const words = (t, n = '') => { if (t + n === said) return; said = t + n; lab.set(t ? t + (n ? `<small>${esc(n)}</small>` : '') : ''); run_(); };
  const point = n => { if (over === n) return; over = n; co.go(n ? 1 : 0); run_(); if (n) { const [x, y] = at(n), X = x - cw / 2 + 2; if (co.x < .1) { cx.set(X); cy_.set(y + 2); } else { cx.go(X); cy_.go(y + 2); } } };
  /* drawing: the thread runs from the day you began to the day under your finger, over as many weeks as you like. It skips rest days and days off */
  const why = n => n < TODAY ? 'That day has passed' : knotted(n, hand) ? 'Already on this thread' : room90(n) === null ? 'No 90 minutes free' : '';
  function cross(n) {
    if (!n || f.at === n) return; f.from ??= n; f.at = n; const a = Math.min(f.from, n), z = Math.max(f.from, n); f.path = []; for (let q = a; q <= z; q++) f.path.push({ n: q, why: why(q) || (dayOff(q) ? evNames(q) + ', skipped' : wd(q) > 4 && q !== f.from ? 'A rest day, skipped' : '') });
    const w = f.path.find(q => q.n === n).why; buzz(/No 90|passed/.test(w) ? 28 : 9); sync(); pluck(n);
  }
  function tie(l) { const g = GOALS[hand], made = l.map(n => { const s = room90(n); if (s === null) return null; const b = Object.assign(box(s, s + 1.5, g.t, 1), { ahead: 1 }); S.plan[n].push(b); return [n, b]; }).filter(Boolean); if (made.length) { toast(`Booked ${made.length === 1 ? dname(made[0][0]) + ' at ' + clock(made[0][1].s) : made.length + ' days'}.`, () => { made.forEach(([n, b]) => { S.plan[n] = S.plan[n].filter(q => q !== b); }); monthView?.(); }); fire('tied'); } }
  const lay = () => { hand = null; f = null; sync(); };
  function start(id, x, y) { f = { id, x, y, x0: x, y0: y, t: performance.now(), path: [] }; }
  function move(x, y, cy) {
    if (!f) return; const px = f.x, py = f.y; f.x = x; f.y = y; if (!f.go && Math.hypot(x - f.x0, y - f.y0) < 8) return; const first_ = !f.go; f.go = true;
    if (hand_()) { bin.on('Let go here to cancel'); const o = bin.over(cy); if (o !== off) { off = o; bin.set(o); buzz(14); } if (off) { words('Let go to cancel'); point(0); return run_(); } if (first_) cross(hit(f.x0, f.y0)); const k = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 12)); for (let i = 1; i <= k; i++) { const X = px + (x - px) * i / k, Y = py + (y - py) * i / k; if (Y >= 0 && Y <= H) cross(hit(X, Y)); }
      const l = f.path.filter(q => !q.why), w = f.path.find(q => q.n === f.at); point(f.at || 0); words(l.length ? `${l.length} ${l.length === 1 ? 'day' : 'days'}, ${dur(l.length * 1.5)}` : w ? `${DN[wd(w.n)]} ${dname(w.n)}` : MN[m], w?.why || (w ? `${DN[wd(w.n)]} ${dname(w.n)}` : '')); return run_(); }
    const n = hit(x, y); if (n && n !== over) { pluck(n); buzz(4); } point(n); words(n ? `${DN[wd(n)]} ${dname(n)}` : MN[m], n ? about(n) : ''); run_();
  }
  function end(keep) {
    const q = f, c = off; f = null; off = false; bin.off(); words(''); point(0); if (!q) return; const n = hit(q.x, q.y); sync(); if (!keep) return;
    if (q.go) { if (!hand_()) return; if (c) return toast('Cancelled. The thread is still in your hand.'); const l = q.path.filter(p => !p.why).map(p => p.n); if (l.length) tie(l); else if (q.path.length) toast(q.path.find(p => p.n === q.at).why + '.'); return sync(); }
    if (!n) return; if (!hand_()) return openDay(n, null, 1);
    if (n > TODAY && knotted(n, hand)) { const was = S.plan[n], g = GOALS[hand]; S.plan[n] = was.filter(b => !(kind(b) === 'deep' && task(b.t)?.c === g.c)); toast(`Taken off ${dname(n)}.`, () => { S.plan[n] = was; monthView?.(); }); return sync(); }
    const w = why(n); w ? toast(w + '.') : tie([n]); sync(); pluck(n);
  }
  const XY = e => { const b = B.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  B.onpointerdown = e => { if (e.button > 0) return; const [x, y] = XY(e); pt.set(e.pointerId, [x, y]); try { B.setPointerCapture(e.pointerId); } catch {} if (pt.size === 2) { end(false); pinch = spread(); return; } if (!f && !pinch) start(e.pointerId, x, y); };
  B.onpointermove = e => { const [x, y] = XY(e); if (pt.has(e.pointerId)) pt.set(e.pointerId, [x, y]); if (pinch) { if (pt.size === 2 && spread() < pinch * .72) { pinch = null; pt.clear(); toYear(); } return; } if (f?.id === e.pointerId) move(x, y, e.clientY); };
  B.onpointerup = e => { pt.delete(e.pointerId); if (pinch) { if (!pt.size) pinch = null; return; } if (f?.id === e.pointerId) end(true); }; B.onpointercancel = e => { pt.delete(e.pointerId); if (!pt.size) pinch = null; if (f?.id === e.pointerId) end(false); };
  B.onclick = e => { const d = e.target.closest('[data-d]'); if (d && e.detail === 0) { f = null; start(0, ...at(+d.dataset.d).map((v, i) => v + (i ? 20 : 0))); end(true); } }; // a keyboard press
  pane.onclick = e => { const g = e.target.closest('[data-g]'); if (g) { const j = +g.dataset.g; hand = hand === j ? null : j; if (f) end(false); sync(); if (hand !== null) { for (const n of all) if (goal(j, n) !== null) Vv[j][n] -= 60; run_(); fire('inhand'); } } if (e.target.closest('[data-hand]')) lay(); };
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { if (B.clientHeight && (B.clientHeight !== H || B.clientWidth !== W)) { size(); sync(); } }) : null; ro?.observe(B);
  async function demo() { // the guide's finger draws the reading goal across three days
    if (f) return; hand = 2; sync(); await wait(calm() ? 30 : 500); if (dead) return; const l = all.filter(n => n > TODAY && wd(n) < 5 && !dayOff(n) && !knotted(n, 2) && room90(n) !== null), a = l.find(n => [1, 2].every(k => l.includes(n + k) && wd(n + k) === wd(n) + k)); if (!a) return lay();
    const G = $('#ghost', B), [x0, y0] = at(a), x1 = at(a + 2)[0], y = y0 + ch * .6, put = x => G.style.transform = `translate(${x}px,${y}px)`; put(x0); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (dead || f) return; start('show', x0, y); const t0 = performance.now(); await new Promise(res => { const s = () => { const q = Math.min(1, (performance.now() - t0) / 1100), x = x0 + (x1 - x0) * q * q * (3 - 2 * q); put(x); if (!dead) move(x, y); q < 1 && !dead ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(300); G.style.visibility = 'hidden'; if (!dead) { end(true); lay(); }
  }
  page = { sync, demo, look() {}, drop: lay, pending: () => false, armed: hand_, busy: () => !!f, geometry: () => ({ at, lane, cw, ch, H, ks, O, off, over, hand, path: f?.path, n0 }) }; monthView = sync;
  offPage = () => { dead = true; hand = null; bin.off(); ro?.disconnect(); page = monthView = null; }; size(); sync(); draw();
};
/* from far away: the year. Zooming keeps the month in its place */
const inYear = m => [(m % 3 + .5) / 3 * 100, (Math.floor(m / 3) + .5) / 4 * 100];
function toYear() { const m = S.mon; go('month', 'year', true, [...inYear(m), 2.4]); }
function toMonth(m) { S.mon = m; go('month', 'plan', true, [...inYear(m), .38]); }
V['month.year'] = () => {
  pane.className = 'page';
  /* a day that has passed is a moon, filled by its deep work alone: full when the day's goal was met, pale when there was none.
     A day ahead is a dot: large and orange-red when something is planned, small and grey when nothing is */
  const cell = n => { const t = sum_(doneOn(n)), f = t / dayAim(), past_ = n < TODAY || n === TODAY && t, c = past_ ? f >= 1 - 1e-6 ? 'm full' : f > 0 ? 'm part' : 'm' : S.plan[n].some(b => kind(b) !== 'rest') ? 'p' : 'u';
    return `<i class="${c}${dayOff(n) ? ' hol' : ''}${eventsOn(n).some(q => q.set === 'me') ? ' own' : ''}${n === TODAY ? ' now' : ''}"${c === 'm part' ? ` style="--f:${Math.round(100 - Math.max(.22, Math.min(.78, f)) * 100)}%"` : ''}></i>`; };
  pane.innerHTML = `<div class="tip key_"><span class="s ykey"><span><i class="m full"></i>goal met</span><span><i class="m part" style="--f:50%"></i>part of it</span><span><i class="m"></i>no deep work</span><span><i class="p"></i>planned</span><span><i class="u"></i>free</span><span><i class="hol"></i>day off</span><span><i class="own"></i>event</span></span></div><div class="msheet" id="yr">${MN.map((name, m) => `<button class="ym${m === dm(TODAY)[1] ? ' now' : ''}" data-m_="${m}" aria-label="${name}${yearDeep(m) ? ', ' + dur(yearDeep(m)) + ' of deep work' : ''}"><b>${name.slice(0, 3)}</b><span>${'<i class="x"></i>'.repeat(wd(doy(m, 1)))}${Array.from({ length: ML[m] }, (_, i) => cell(doy(m, i + 1))).join('')}</span></button>`).join('')}<div class="peek num" id="msay"></div></div>`;
  const B = $('#yr'), ms = $$('.ym', B), W = B.clientWidth || 340, H = B.clientHeight || 500, mw = W / 3, mh = H / 4, c = Math.min(15, (mw - 10) / 7, (mh - 24) / 6), lead = (mw - c * 7) / 2; B.style.setProperty('--d', c.toFixed(1) + 'px'); let up = null, pinch = null; const pt = new Map();
  ms.forEach((n, i) => Object.assign(n.style, { left: i % 3 * mw + 'px', top: Math.floor(i / 3) * mh + 'px', width: mw + 'px', height: mh + 'px' }));
  const hit = f => { const m = Math.max(0, Math.min(2, Math.floor(f.x / mw))) + 3 * Math.max(0, Math.min(3, Math.floor(f.y / mh))), x = Math.floor((f.x - m % 3 * mw - lead) / c), y = Math.floor((f.y - Math.floor(m / 3) * mh - 22) / c), d = y * 7 + x - wd(doy(m, 1)) + 1; return { m, n: x >= 0 && x < 7 && d >= 1 && d <= ML[m] ? doy(m, d) : 0 }; };
  const mark = n => { up?.classList.remove('up'); up = n ? ms[dm(n)[1]].querySelectorAll('span>i:not(.x)')[dnum(n) - 1] : null; up?.classList.add('up'); };
  peek(B, { say: $('#msay'), paint(p, a) { ms.forEach((n, i) => { const x = (i % 3 + .5) * mw, y = (Math.floor(i / 3) + .5) * mh, k = a * G2(Math.hypot((x - p.x) / mw, (y - p.y) / mh), .62); n.style.transform = k > .01 ? `translate(${((W / 2 - x) / W * 26 * k).toFixed(1)}px,${((H / 2 - y) / H * 26 * k).toFixed(1)}px) scale(${(1 + .3 * k).toFixed(3)})` : ''; n.style.zIndex = k > .5 ? 3 : 1; }); if (!a) mark(0); },
    read(f) { if (pinch) return ''; const { m, n } = hit(f); mark(n); if (!n) { const h = yearDeep(m), o = Array.from({ length: ML[m] }, (_, i) => doy(m, i + 1)).filter(dayOff).length; return `${MN[m]}<small>${[h ? dur(h) + ' of deep work' : '', o ? `${o} ${o === 1 ? 'day' : 'days'} off` : ''].filter(Boolean).join(', ') || 'No days off'}</small>`; } return `${DN[wd(n)]} ${dname(n)}<small>${esc(about(n))}</small>`; },
    open(f) { if (!pinch) toMonth(hit(f).m); } });
  const XY = e => { const b = B.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  B.addEventListener('pointerdown', e => { pt.set(e.pointerId, XY(e)); if (pt.size === 2) pinch = spread(); }); B.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, XY(e)); if (pinch && pt.size === 2 && spread() > pinch * 1.3) { const [a, b] = [...pt.values()]; pinch = null; toMonth(hit({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }).m); } });
  for (const t of ['pointerup', 'pointercancel']) B.addEventListener(t, e => { pt.delete(e.pointerId); if (!pt.size) setTimeout(() => { pinch = null; }); });
  B.onclick = e => { const b = e.target.closest('[data-m_]'); if (b && e.detail === 0) toMonth(+b.dataset.m_); };
};
const yearDeep = m => { let t = 0; for (let n = doy(m, 1); n < doy(m, 1) + ML[m]; n++) t += n <= TODAY ? sum_(doneOn(n)) : 0; return t; };
/* ---------- Events: sets that switch on, and the person's own ---------- */
const spanD = e => e.len === 1 ? `${DN[wd(e.d)]} ${dname(e.d)}` : `${dm(e.d)[1] === dm(e.d + e.len - 1)[1] ? dnum(e.d) : dname(e.d)} to ${dname(e.d + e.len - 1)}`;
V['month.events'] = () => {
  const l = shown().filter(e => e.d + e.len > TODAY).sort((a, b) => a.d - b.d);
  pane.innerHTML = `<button class="btn go wide" data-e="new">Add an event</button><div class="sets">${Object.entries(SETS).map(([k, [n, s]]) => `<div class="row sp"><span class="f"><b>${n}</b><small>${s}</small></span><button class="pill" role="switch" data-set="${k}" aria-checked="${S.sets[k]}" aria-pressed="${S.sets[k]}" aria-label="${n}">${S.sets[k] ? 'On' : 'Off'}</button></div>`).join('')}</div><h3 style="margin:20px 0 4px">Coming up in 2027</h3>${l.length ? l.map(e => `<button class="evr" data-e="${e.id}"><span class="evd num${e.off ? ' hol' : ''}${e.set === 'me' ? ' own' : ''}"><b>${dnum(e.d)}</b>${MN[dm(e.d)[1]].slice(0, 3)}</span><span class="f"><b>${esc(e.n)}</b><small>${e.len > 1 ? spanD(e) : FULL[wd(e.d)]}${e.off ? ', day off' : ''}${e.moon ? ', expected' : ''}</small></span></button>`).join('') : '<p class="s">Nothing yet. Add your own, or switch on a set.</p>'}<p class="s" style="margin-top:14px">These dates are built into the app, so nothing goes online.</p>`;
  pane.onclick = e => { const s = e.target.closest('[data-set]'), b = e.target.closest('[data-e]'); if (s) { S.sets[s.dataset.set] = S.sets[s.dataset.set] ? 0 : 1; const y = pane.scrollTop; again(); pane.scrollTop = y; $(`[data-set="${s.dataset.set}"]`).focus({ preventScroll: true }); } if (b) eventSheet(S.events.find(q => q.id === b.dataset.e)); };
};
const iso = n => `2027-${String(dm(n)[1] + 1).padStart(2, '0')}-${String(dnum(n)).padStart(2, '0')}`;
function eventSheet(e) {
  const redo = () => { if (S.tab === 'month' && S.sub.month === 'events') { const y = pane.scrollTop; again(); pane.scrollTop = y; } else page?.sync(); };
  if (e && e.set !== 'me') return openSheet(top_(esc(e.n), spanD(e)) + (e.moon ? `<p>This date is <b>expected</b>. When the moon is sighted, set it here.</p><div class="row sp" style="margin:14px 0"><span>Move by a day</span><div class="step"><button data-a="by" data-v="-1" aria-label="A day earlier">−</button><b class="num" id="evb" style="min-width:104px">${dname(e.d)}</b><button data-a="by" data-v="1" aria-label="A day later">+</button></div></div>` : `<p style="margin-bottom:14px">${e.off ? 'A day off. Threads skip it when you draw past.' : 'A day to remember. Work goes on as usual.'}</p>`) + '<button class="btn go wide" data-a="ok">Done</button>', { by: x => { const v = +x.dataset.v; if (Math.abs(e.by + v) > 2) return; e.by += v; e.d += v; $('#evb').textContent = dname(e.d); $('.top p', sheet).textContent = spanD(e); }, ok: () => { closeSheet(); redo(); }, x: () => { closeSheet(); redo(); } });
  let len = e?.len || 1, off = e?.off || 0;
  openSheet(top_(e ? 'Your event' : 'New event') + `<input class="in" id="en" placeholder="Name" aria-label="Name of the event" autocomplete="off" value="${e ? esc(e.n) : ''}"><div class="stack" style="margin:14px 0"><div class="row sp"><label for="ed">Date</label><input class="in" type="date" id="ed" style="width:auto" min="2027-01-01" max="2027-12-31" value="${iso(e?.d || Math.min(365, TODAY + 1))}"></div><div class="row sp"><span>Days</span><div class="step"><button data-a="len" data-v="-1" aria-label="One day less">−</button><b class="num" id="el">${len}</b><button data-a="len" data-v="1" aria-label="One day more">+</button></div></div><div class="row sp"><span>A day off</span><button class="pill" role="switch" data-a="off" aria-checked="${!!off}" aria-pressed="${!!off}">${off ? 'On' : 'Off'}</button></div></div><div class="row">${e ? '<button class="btn f" data-a="rm">Remove</button>' : ''}<button class="btn go f" data-a="ok">${e ? 'Done' : 'Add event'}</button></div>`, {
    len: x => { len = Math.max(1, Math.min(30, len + +x.dataset.v)); $('#el').textContent = len; }, off: x => { off = off ? 0 : 1; x.setAttribute('aria-pressed', !!off); x.setAttribute('aria-checked', !!off); x.textContent = off ? 'On' : 'Off'; },
    rm: () => { const was = S.events; S.events = was.filter(q => q !== e); closeSheet(); redo(); toast('Removed.', () => { S.events = was; redo(); }); },
    ok: () => { const n = $('#en').value.trim(), v = $('#ed').value.split('-').map(Number); if (!n) return $('#en').focus(); if (v[0] !== 2027 || !v[1] || !v[2]) return $('#ed').focus(); const d = doy(v[1] - 1, v[2]), q = { n, k: n, d, len: Math.min(len, 366 - d), off, set: 'me' }; if (e) Object.assign(e, q); else S.events.push({ id: 'me' + ++uid, ...q }); closeSheet(); redo(); toast(`${n}, ${spanD(q)}.`); } });
}
let openG = 0;
V['goals.season'] = () => {
  pane.innerHTML = GOALS.map((g, i) => `<div class="item"><button class="wide" data-g="${i}" aria-expanded="${openG === i}"><h2 style="font-size:19px">${g.n}</h2><p class="s">${g.why}</p>${dots(g)}</button>${openG === i ? `<div style="margin-top:8px">${g.ms.map((m, j) => `<button class="mile" data-s="${j}" aria-pressed="${j < g.done}"><span class="tick">${TICK}</span>${m}</button>`).join('')}</div>` : ''}</div>`).join('');
  pane.onclick = e => { const g = e.target.closest('[data-g]'), s = e.target.closest('[data-s]'), y = pane.scrollTop; if (g) openG = openG === +g.dataset.g ? -1 : +g.dataset.g; if (s) { const j = +s.dataset.s; GOALS[openG].done = j < GOALS[openG].done ? j : j + 1; } if (g || s) { again(); pane.scrollTop = y; } };
};
let ACT = [['Client proposal', 'blue'], ['Website plan', 'plum'], ['Order form', 'teal']], HOLD = [['Price list as a PDF', 'ochre'], ['Reading notes', 'indigo'], ['Portfolio photos', 'pink']];
V['goals.projects'] = () => {
  const r = ([n, c], a) => `<div class="item row"><i class="sw" style="--c:${HUES[c]}"></i><span class="f" style="font-weight:600">${n}</span>${a}</div>`;
  pane.innerHTML = `<h2>Active, ${ACT.length} of 3</h2>` + ACT.map((p, i) => r(p, `<button class="pill" data-p="${i}">Pause</button>`)).join('') + '<h2 style="margin-top:20px">Waiting</h2>' + HOLD.map((p, i) => r(p, `<button class="pill" data-s="${i}">Start</button>`)).join('');
  pane.onclick = e => {
    const p = e.target.closest('[data-p]'), s = e.target.closest('[data-s]'); if (p) { HOLD.unshift(ACT.splice(+p.dataset.p, 1)[0]); again(); } if (!s) return; const w = HOLD[s.dataset.s], start = () => { HOLD.splice(HOLD.indexOf(w), 1); ACT.push(w); again(); };
    if (ACT.length < 3) return start(); openSheet(top_('Three is the limit', `Which one makes room for ${w[0]}?`) + `<div class="stack">${ACT.map((a, i) => `<div class="row"><b class="f" style="font-weight:600">${a[0]}</b><button class="pill" data-a="pz" data-i="${i}">Pause</button><button class="pill" data-a="fn" data-i="${i}">Finish</button></div>`).join('')}</div>`, { pz: x => { HOLD.unshift(ACT.splice(+x.dataset.i, 1)[0]); closeSheet(); start(); }, fn: x => { ACT.splice(+x.dataset.i, 1); closeSheet(); start(); } });
  };
};

/* ---------- the guide: thirteen small steps, each one done by hand ---------- */
const coach = $('#coach'), welcome = $('#welcome'); let startAt = 11, held = false;
const nextFree = () => { let h = Math.max(9, Math.ceil(Math.max(9, ...S.boxes.map(b => b.e)))); while (h < 23 && !free(h, h + 1)) h++; return h; };
const tourBox = () => { let b = sortB().find(x => task(x.t) && !task(x.t).rest); if (!b) { b = free(9, 10) ? box(9, 10, 'prop') : box(nextFree(), nextFree() + 1, 'prop'); S.boxes.push(b); } return b; };
const click = s => () => $(s)?.click();
async function demoTodo() { const t = openT().find(q => qOf(q) !== 0), n = t && $(`[data-td="${t.id}"]`, pane); if (!n || lift) return; n.scrollIntoView?.({ block: 'center' }); const q = n.getBoundingClientRect(), a = pane.getBoundingClientRect(), x0 = q.left + 90, y0 = q.top + 20, l = lift = liftUp(t, n, x0, y0); await wait(calm() ? 50 : 700); const x1 = a.left + a.width * .25, y1 = a.top + a.height * .25; for (let i = 1; i <= 20 && lift === l; i++) { l.move(x0 + (x1 - x0) * i / 20, y0 + (y1 - y0) * i / 20); await wait(calm() ? 1 : 28); } await wait(calm() ? 50 : 500); if (lift === l) { l.drop(x1, y1); lift = null; } }
const STEPS = [
  { on: 'made', t: 'Make a box', p: () => '<b>Double tap</b> anywhere. That switches the page from scrolling to planning, and nothing else.', show: () => page?.show(9.5, 10.5) },
  { on: 'task', skip: () => !(sheetOpen() && $('#sheet .tasks')), t: 'Give it a job', p: () => 'Pick what this time is for. A task keeps its color everywhere in the app.', show: click('#sheet [data-id=prop]') },
  { on: 'saved', skip: () => !(sheetOpen() && $('#pad')), t: 'Deep or shallow?', p: () => 'Pull the task <b>down for deep</b>: hard work that needs all of you. Leave it <b>up for shallow</b>: work you can pause. Deep is solid, shallow is an outline.', show: () => { $('#pad [data-d="1"]')?.click(); setTimeout(() => $('#sheet [data-a=ok]')?.click(), calm() ? 0 : 900); } },
  { on: 'start', enter: () => { startAt = nextFree(); held = false; }, t: 'Start at any time', p: () => `<b>Double tap</b> to plan, then <b>keep still</b> on ${clock(startAt)}. The hour opens into four quarters. Keep still on one for 5-minute blocks, move right a little to use them, then lift.`, show: () => sheetOpen() ? ($('#sheet [data-id=small]') || $('#sheet [data-a=ok]'))?.click() : page?.showStart(startAt) },
  { on: 'saved', skip: () => !page?.pending() && !sheetOpen(), t: 'Then set how long', p: () => 'It’s 30 minutes so far. Press on it and <b>glide down</b>. Each step adds 30 minutes, and the end time on the left moves with you. Lift, then give it a job.', show: () => sheetOpen() ? ($('#sheet [data-id=small]') || $('#sheet [data-a=ok]'))?.click() : page?.showLonger() },
  { on: 'changed', t: 'Change your mind', p: () => 'Tap a box to change it. To move it, keep still on it until it lifts, then drag. Drop it on the strip at the bottom to remove it. Plans break, and fixing one is part of the method.', show: () => { const b = S.boxes[0]; if (b) editBox(b); }, next: 1 },
  { on: 'closer', enter: () => { closeSheet(); app.classList.add('tz'); }, t: 'Near and far', p: () => 'Scroll through your hours as usual. Tap <b>Whole day</b>, or pinch, to see them on one sheet.', show: () => page?.look(), next: 1 },
  { on: 'answered', enter: () => { app.classList.remove('tz'); const b = tourBox(); S.now = (b.s + b.e) / 2; S.acts = []; closeSheet(); moment('dot'); }, t: 'The quiet dot', p: () => 'Now you’re working, in another app. Every 30 minutes this dot appears without a sound. Tap it, then <b>On it</b>. You can also ignore it.', show: async () => { if (fan.style.visibility !== 'visible') { dot.click(); await wait(700); } $('#fan [data-f=on]')?.click(); } },
  { on: 'ended', enter: () => { boxEnd(tourBox()); }, t: 'When the box ends', p: () => 'Say how it went and leave yourself one line. Next time you’ll know exactly where to start.', show: async () => { $('#q1') && ($('#q1').value = 'Stopped at the price table.'); ($('#ask [data-q=n]') || $('#ask [data-q=done]'))?.click(); } },
  { enter: () => go('today', 'journal', true), t: 'Plan, and what happened', p: () => 'The Journal shows your plan on the left and what you really did on the right. <b>Drag a small handle</b> to when you really stopped. That gap teaches you how long things take.', next: 1 },
  { on: 'sorted', enter: () => go('today', 'todo', true), t: 'Small things wait here', p: () => '<b>Keep still</b> on a to-do, then carry it to one of the four groups. <b>Do first</b> may show up during shallow work. The rest wait for breaks, and deep work is never interrupted.', show: () => demoTodo(), next: 1 },
  { on: 'carried', enter: () => { S.boxes = sample(); go('week', 'plan', true); }, t: 'Your week on one line', p: () => 'The more work a day holds, the lower it hangs. <b>Keep still on a box</b>, carry it to a lighter day, and watch the line. Past days stay as they are.', show: () => page?.demo?.(), next: 1 },
  { on: 'looked', enter: () => { S.threads = false; go('month', 'plan', true); }, t: 'Your month in boxes', p: () => 'Every day shows its boxes, as in Week. <b>Glide</b> over the days to read them. Tap a day to open it, or double tap to plan it.', show: () => page?.demo?.(), next: 1 },
  { enter: () => go('today', 'plan', true), t: 'Where things live', p: () => '<b>Today:</b> plan, now, to-dos and journal.<br><b>Week:</b> seven days on one line, and a short review.<br><b>Month:</b> your days in boxes, the whole year, and your events.<br><b>Analytics:</b> your deep hours, compared and in reports.<br><b>Goals:</b> what all of it is for.<br>Tap <b>?</b> on any screen for help.', next: 1, last: 1 }];
function fire(ev, d) {
  if (S.tour < 0) return; const s = STEPS[S.tour];
  if (ev === 'start') held = true;
  if (S.tour === 0 && ev === 'start') return coachText('You kept still, so the hour opened. That’s for exact starts, and it comes soon. Tap <b>Cancel</b>, then glide down without waiting.');
  if (ev === 'awake' && S.tour === 0) return coachText('Planning is on. Now put your finger on 9:00, <b>glide</b> down over 10:00 and lift. That’s two hours. Changed your mind? Slide down to <b>Let go here to cancel</b>.');
  if (ev === 'awake' && S.tour === 3) return coachText(`Planning is on. Now <b>keep still</b> on ${clock(startAt)} until the hour opens. Keep still on a quarter for 5-minute blocks, move right a little to use them, then lift.`);
  if (ev === 'removed') return later(() => step(S.tour < 3 ? 0 : 3));
  if (S.tour === 0 && ev === 'cancel') return coachText(page?.armed() ? 'Cancelled, and planning is still on. Put your finger on 9:00 and glide down over 10:00.' : s.p());
  if (S.tour === 3 && ev === 'saved') { if (held) return later(() => step(5)); startAt = nextFree(); return coachText(`A glide takes whole hours. <b>Double tap</b> again, then keep still on ${clock(startAt)} until the hour opens.`); }
  if (S.tour === 4 && ev === 'cancel') return step(3);
  if (S.tour === 6 && ev === 'whole') return coachText('That’s all 24 hours. The week and the month have a sheet like this too. <b>Tap an hour</b> to go back in.');
  if (S.tour === 5 && (ev === 'moved' || ev === 'closed')) return later(() => step(6));
  if (s.on === ev) later(() => step(S.tour + 1));
}
const later = fn => { const t = S.tour; setTimeout(() => S.tour === t && fn(), calm() ? 30 : 420); };
const coachText = h => { $('#coach p').innerHTML = h; mv($('#coach p'), [{ opacity: 0 }, { opacity: 1 }], 240, null); size(); };
const size = () => app.style.setProperty('--ch', coach.offsetHeight + 'px');
function step(i) {
  if (i >= STEPS.length) return endTour(); const s = STEPS[i]; S.tour = i; if (s.skip?.()) return step(i + 1); s.enter?.();
  coach.innerHTML = `<span class="s num">Step ${i + 1} of ${STEPS.length}</span><h2>${s.t}</h2><p>${s.p()}</p><div class="row sp"><button class="link" data-c="skip" style="padding:0">${s.last ? '' : 'Skip the guide'}</button><span class="row">${s.show ? '<button class="btn" data-c="show">Show me</button>' : ''}${s.next ? `<button class="btn" data-c="next">${s.last ? 'Start planning' : 'Next'}</button>` : ''}</span></div>`;
  const had = !coach.hidden; coach.hidden = false; size(); if (had) [...coach.children].forEach((n, i) => mv(n, [{ opacity: .1, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 260, '--settle', i * 25)); else mv(coach, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }]);
}
coach.onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c === 'skip') endTour(); if (c === 'next') { closeSheet(); step(S.tour + 1); } if (c === 'show') STEPS[S.tour].show(); };
function quiet() { run++; closeSheet(); [other, ask, $('#fold'), welcome].forEach(x => { x.classList.remove('on', 'ask'); }); card.classList.remove('on'); dot.style.visibility = fan.style.visibility = 'hidden'; $('#toast').replaceChildren(); }
function startTour() { quiet(); reset(8.5, 7); S.day = TODAY; S.whole = false; S.boxes = []; S.acts = []; S.now = 8.5; S.tour = 0; app.classList.add('touring'); step(0); go('today', 'plan', true); }
function endTour() { S.tour = -1; quiet(); coach.hidden = true; app.classList.remove('touring', 'tz'); store('dw-tour', '1'); reset(14.5, 7); toast('This is a sample day. Double tap any empty line to start a box.'); }
function hello() {
  welcome.innerHTML = `<div><svg viewBox="0 0 300 170" role="img" aria-label="A lined page with an hour on each line, one solid box and one outlined box">${[0, 1, 2, 3, 4, 5].map(i => { const y = 15 + i * 28, o = 26 * Math.exp(-(((y + 14 - 85) / 34) ** 2)); return `<path d="M${46 + o} ${y}H300" stroke="var(--line)"/>` + (i < 5 ? `<text x="${38 + o}" y="${y + 19}" text-anchor="end" font-size="13" fill="var(--mute)">${9 + i}:00</text>` : ''); }).join('')}<path d="M46 0${Array.from({ length: 35 }, (_, k) => `L${(46 + 26 * Math.exp(-(((k * 5 - 85) / 34) ** 2))).toFixed(1)} ${k * 5}`).join('')}" fill="none" stroke="var(--now)" stroke-width="2.5"/><rect x="92" y="17" width="206" height="52" rx="8" fill="${HUES.blue}"/><text x="108" y="48" fill="#fff" font-size="15" font-weight="700">Deep work is solid</text><rect x="93" y="102" width="204" height="24" rx="7" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="108" y="119" fill="var(--ink)" font-size="14">Shallow is an outline</text></svg>
    <h1 style="font-size:29px">Give every hour a job, then see how the day really went</h1><ul><li><b>Plan</b><span>Double tap to plan, then glide down a lined page.</span></li><li><b>Work</b><span>The phone stays quiet while you focus.</span></li><li><b>Look back</b><span>One line at each switch shows the truth.</span></li></ul>
    <div class="stack"><button class="btn go" data-w="tour">Show me how</button><button class="btn" data-w="skip">Look around first</button></div><p style="margin-top:14px;text-align:center;font-weight:600;font-size:15px">Your schedule stays on this phone. No account needed.</p><p class="s" style="margin-top:4px;text-align:center">A design prototype with sample data</p></div>`;
  welcome.classList.add('on'); welcome.inert = false; welcome.onclick = e => { const w = e.target.closest('[data-w]')?.dataset.w; if (w === 'tour') startTour(); if (w === 'skip') endTour(); };
}

/* ---------- menu, help, settings ---------- */
function reset(now, today = TODAY) { TODAY = today; S.now = now; S.day = TODAY; S.week = weekOf(TODAY); S.mon = dm(TODAY)[1]; S.whole = false; S.plan = month(); S.done = past(); S.since = -60; S.rw = weekOf(TODAY) - 7; S.rm = dm(TODAY)[1]; S.cmp = 'week'; S.events = calendar(); S.acts = history(now); S.lines = { ...LINES }; S.notes = ['Ask about the hosting bill', 'Try a one-page price table']; S.todos = someTodos(); S.show = [1, 0, 0, 0]; S.draft = { n: '', imp: 0, urg: 0 }; S.hold = S.nk = null; S.tby = 'q'; S.tdone = false; go('today', 'plan', true); }
const TRY = [[() => TODAY === LATER ? 'Back to January' : 'See the app after four months of use', () => { reset(14.5, TODAY === LATER ? 7 : LATER); go('month', 'plan'); toast(`Sample days up to ${dname(TODAY)}.`); }], ['Analytics in your first week', () => { reset(14.5, 7); S.since = 4; S.rw = 4; for (const n in S.done) if (n < 4) delete S.done[n]; go('stats', 'compare'); }], ['A check-in arrives', () => { reset(14.5); S.acts = history(14); moment('card'); }], ['The dot in deep work', () => { reset(9.5); S.acts = []; S.lines = {}; moment('dot'); }], ['A box ends', () => { reset(10.9); S.acts = history(10.5); boxEnd(S.boxes[0]); }], ['Running over', () => { reset(14.5); go('today', 'now'); over(cur()); }], ['Close the day', () => { reset(17); shutdown(); }], ['A break, with to-dos that fit', () => { reset(11); moment('free'); }], ['A fixed stop in the middle of deep work', () => { reset(10.25); moment('stop', 10.75); }]];
function menu() {
  const lk = root.dataset.look || '';
  openSheet(top_('Menu') + `<button class="opt" data-a="tour">Start the guide again</button><p class="s" style="margin:16px 0 8px">Try a moment</p><div class="stack">${TRY.map((t, i) => `<button class="opt" style="min-height:50px" data-a="try" data-i="${i}">${typeof t[0] === 'function' ? t[0]() : t[0]}</button>`).join('')}</div>
    <div class="row sp" style="margin-top:18px"><span>Theme</span><div class="row">${[['', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button class="pill" data-a="look" data-v="${v}" aria-pressed="${v === lk}">${l}</button>`).join('')}</div></div>
    <div class="row sp" style="margin-top:8px"><span>Reduced motion</span><button class="pill" data-a="calm" aria-pressed="${calm()}">${calm() ? 'On' : 'Off'}</button></div>
    <div class="row sp" style="margin-top:8px"><span>Goal threads in Month</span><button class="pill" role="switch" data-a="thr" aria-checked="${S.threads}" aria-pressed="${S.threads}">${S.threads ? 'On' : 'Off'}</button></div>
    <div class="row sp" style="margin-top:8px"><span>Today’s page</span><button class="pill" data-a="clear">Empty it</button></div>
    <div class="item" style="margin-top:18px;padding-bottom:0"><h3>Private by design</h3><p class="s">Your schedule stays on this phone. There’s no account, and nothing is sent anywhere.</p></div><p class="s" style="margin-top:16px">This is a design prototype with sample data. A web page can’t float over other apps, so those parts appear over a simulated one.</p>`, {
    tour: startTour, try: x => { closeSheet(); quiet(); TRY[x.dataset.i][1](); }, clear: () => { const was = S.plan[TODAY]; S.day = TODAY; S.boxes = []; closeSheet(); go('today', 'plan'); toast('The page is empty.', () => { S.plan[TODAY] = was; page?.sync(); }); },
    thr: x => { S.threads = !S.threads; store('dw-threads', S.threads ? '1' : '0'); x.setAttribute('aria-pressed', S.threads); x.setAttribute('aria-checked', S.threads); x.textContent = S.threads ? 'On' : 'Off'; if (S.tab === 'month' && S.sub.month === 'plan') go('month', 'plan', true); },
    look: x => { look(x.dataset.v); store('dw-look', x.dataset.v); $$('[data-a=look]', sheet).forEach(b => b.setAttribute('aria-pressed', b === x)); }, calm: x => { calmSet = !calm(); store('dw-calm', calmSet ? '1' : '0'); setCalm(); x.setAttribute('aria-pressed', calm()); x.textContent = calm() ? 'On' : 'Off'; } });
}
const look = v => v ? root.dataset.look = v : delete root.dataset.look, setCalm = () => { root.classList.toggle('calm', calm()); Spring.still = calm(); };
app.addEventListener('click', e => {
  const m = e.target.closest('[data-m]')?.dataset.m; if (m === 'add') addByHand(); if (m === 'zoom') page?.look(); if (m === 'prev') stepDay(-1); if (m === 'next') stepDay(1); if (m === 'menu') menu();
  if (m === 'help') { const [h, l, show] = HELP[S.tab + '.' + S.sub[S.tab] + (S.threads && S.tab === 'month' && S.sub.month === 'plan' ? '.threads' : '')]; openSheet(top_(h) + `<ul>${l.map(t => `<li class="item" style="padding:12px 0">${t}</li>`).join('')}</ul><div class="row" style="margin-top:8px">${show ? '<button class="btn go f" data-a="demo">Show me</button>' : ''}<button class="btn f" data-a="tour">Start the guide</button></div>`, { tour: startTour, demo: () => { closeSheet(); setTimeout(() => page?.demo?.(), 380); } }); }
});
look(store('dw-look') || ''); { const c = store('dw-calm'); if (c) calmSet = c === '1'; } S.threads = store('dw-threads') === '1'; setCalm(); osCalm.addEventListener?.('change', setCalm);
[sheet, card, other, ask, $('#fold'), welcome].forEach(x => x.inert = true);
reset(14.5); if (!store('dw-tour')) hello();
globalThis.__dw = { S, page: () => page, stats: () => statsView, versus };
}
