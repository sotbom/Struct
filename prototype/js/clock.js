/* ---------- the calendar and the clock ---------- */
/* Days are whole numbers that go on in both directions: 1 is 1 January 2027, a Friday, 0 is the day before it, and 366 is 1 January 2028.
   Months count the same way from 0, which is January 2027. So New Year is a day like any other, and leap years come out right by themselves */
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_0 = Date.UTC(2026, 11, 31), dayNo = (y, m, d) => Math.round((Date.UTC(y, m, d) - DAY_0) / 864e5);
const dates_ = new Map(), dm = n => { let r = dates_.get(n); if (!r) { const d = new Date(DAY_0 + n * 864e5); dates_.set(n, r = [d.getUTCDate(), d.getUTCMonth(), d.getUTCFullYear()]); } return r; }; // the day, the month of the year from 0, and the year
const yOf = n => dm(n)[2], mi = n => (yOf(n) - 2027) * 12 + dm(n)[1], mY = m => 2027 + Math.floor(m / 12), mName = m => MN[(m % 12 + 12) % 12], doy = (m, d) => dayNo(2027, m, d), m1 = m => doy(m, 1), mLen = m => m1(m + 1) - m1(m);
const far_ = n => Math.abs(n - TODAY) > 300, plain_ = n => `${dm(n)[0]} ${MN[dm(n)[1]]}`; // a date needs its year only when it's far from today
const dnum = n => dm(n)[0], dname = n => plain_(n) + (far_(n) ? ' ' + yOf(n) : ''), wd = n => ((n + 3) % 7 + 7) % 7, weekOf = n => n - wd(n), weekName = w => `${dm(w)[1] === dm(w + 6)[1] ? dnum(w) : plain_(w)} to ${dname(w + 6)}`;

/* The device's own clock, date and time zone. Nothing else in the app may ask what time it is. Tests set globalThis.__clock, like '2026-12-31T23:59' */
const device = () => globalThis.__clock ? new Date(globalThis.__clock) : new Date();
const deviceDay = () => { const t = device(); return [dayNo(t.getFullYear(), t.getMonth(), t.getDate()), t.getHours() + t.getMinutes() / 60]; };
const zone = n => { const [d, m, y] = dm(n); return -new Date(y, m, d, 12).getTimezoneOffset() / 60; }; Routine.zone = zone; // hours ahead of UTC. Prayer times are worked out in it
/* the day you are in, and the hour of it. A night owl's day, or one with Salah, begins later than midnight: before that hour it is still the day before, and the hours count on past 24 */
function realTime() { let [n, h] = deviceDay(); if (h < dayFrom(n) - 1e-6 && h + 24 < dayFrom(n - 1) + 24) { n--; h += 24; } return [n, h]; }

/* live: the app goes by the clock. An example from the menu, a lesson and the guide stand still at a time of their own, and say so */
let live = true, minuteT = 0, zone_ = null;
const follows = () => live && S.tour < 0, onTime = () => { if (!follows()) return; const [n, h] = realTime(); S.now = h + 24 * (n - TODAY); };
const inHand = () => sheetOpen() || drag_ || lift || [other, ask, $('#fold'), welcome].some(n => n.classList.contains('on')) || !!(page && (page.busy() || page.pending() || page.armed())) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
/* once a minute, and at once when the app comes back: the time moves on, and only what shows the time is drawn again. When a new day has begun
   while something is in your hand or half written, the page waits for you and turns right after */
function minute() {
  clearTimeout(minuteT); const t = device(), wait_ = 60050 - (t.getSeconds() * 1000 + t.getMilliseconds()); minuteT = setTimeout(minute, wait_); if (!follows()) return;
  const z = zone(deviceDay()[0]); if (zone_ !== null && z !== zone_ && praying(S.who)) { zone_ = z; applyWho({ ...S.who }); if (!inHand()) refresh(); } zone_ = z; // another time zone: the prayers move with it
  const [n, h] = realTime(); if (n !== TODAY) { if (!inHand()) return turnTo(n, h); clearTimeout(minuteT); minuteT = setTimeout(minute, 1500); }
  const now = h + 24 * (n - TODAY); if (S.now === now) return; S.now = now; showTime();
}
function showTime() {
  const k = S.tab + '.' + S.sub[S.tab]; if (page?.time) return page.time(); if (inHand()) return;
  if (k === 'today.now') return nowTick?.() || again(); if (k === 'today.journal' && S.day === TODAY) return again(); if (S.tab === 'stats' && !$('.peeking', pane)) statsView?.fill?.();
}
/* a new day. What happened is written down under its own date, plans stay where they are, and whatever was looking at today looks at the new one */
function turnTo(n, h) {
  const old = TODAY, d = Math.sign(n - old), was = { w: weekOf(old), m: mi(old) }; S.log[old] = { A: S.acts, L: S.lines, real: 1 }; S.done[old] = deepOf_(S.acts);
  for (const t of S.todos) if (t.done != null) t.on ??= old; TODAY = n; const l = S.log[n]; S.acts = l?.A || []; S.lines = l?.L || {}; delete S.log[n]; delete S.done[n]; S.pray = null; S.since = Math.min(S.since, n); S.now = h;
  if (S.day === old) S.day = n; if (S.week === was.w) S.week = weekOf(n); if (S.mon === was.m) S.mon = mi(n); if (S.rw === was.w) S.rw = weekOf(n); if (S.rm === was.m) S.rm = mi(n);
  if (S.who?.w) for (let q = Math.max(n, old + 28); q < n + 28; q++) if (!S.mine?.[q] && !dayPlanned(q)) { dayAnew(q); S.plan[q] = around(S.plan[q], q, S.who); } // the routine stays four weeks ahead
  go(S.tab, null, true, S.day === n && S.tab === 'today' ? d : undefined); toast(`It’s ${FULL[wd(n)]}, ${dname(n)}.`);
}
const deepOf_ = A => { const o = {}; for (const a of A) if (a.deep) o[a.t] = (o[a.t] || 0) + a.e - a.s; return o; };
/* the plan of every day there is. A day nobody has planned yet is empty, or holds only its prayers */
const plans_ = new WeakSet(), blankDay = n => globalThis.Repeat?.on(n) ? Repeat.day(n) : S.who && n >= TODAY && praying(S.who) ? around([], n, S.who) : [];
const plansOf = o => { if (plans_.has(o)) return o; const p = new Proxy({ ...o }, { get: (t, k) => typeof k === 'string' && /^-?\d+$/.test(k) ? t[k] ??= blankDay(+k) : t[k] }); plans_.add(p); return p; };
const daysFrom = a => Object.keys(S.plan).map(Number).filter(n => n >= a).sort((x, y) => x - y); // the days with something written on them
/* the sample says that it isn't your plan, and an example says what day and time it pretends to be */
function exampleBar() {
  const on = S.tour < 0 && (!live || !own) && !globalThis.__plain, x = $('#ex'), t = live ? 'Sample plan, not your own' : `Example: ${FULL[wd(TODAY)]} ${plain_(TODAY)}, ${clock(S.now)}`; x.hidden = !on; if (on) { $('span', x).textContent = t; $('button', x).textContent = live ? 'Start my own' : 'Back to now'; } $('#other .fake p').textContent = 'Another app on your phone (simulated)' + (follows() ? '' : `. Example time: ${clock(S.now)}`);
}
function backToNow() { quiet(); if (live) return Setup.start(); if (stash) return comeHome(); reset(); toast('Back to the real time.'); }
{ const back = () => { if (!document.hidden && typeof S === 'object') minute(); }; /* it can come before the other scripts are in */ document.addEventListener('visibilitychange', back); for (const t of ['focus', 'pageshow']) addEventListener(t, back); }
