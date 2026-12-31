/* ---------- the page around the app: a day of one's own, and four ways to hear a choice in use. Not a part of Struct itself ---------- */
(() => {
const Q = s => document.querySelector(s); store('dw-start', '1'); store('dw-tour', '1'); if (!store('dw-hints')) store('dw-hints', '0');
const DAILY = [0, 1, 2, 3, 4, 5, 6], at = (a, d = 0) => ({ a, d }), A = (n, k, spots, days, more = {}) => ({ id: alId(), n, k, on: true, at: spots, days, date: TODAY, list: [], did: {}, ...more });
const START = { ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true, short: 'usual', city: 'Lahore' };
SKY.told = true; quiet(); S.tour = -1;
{ let w = null; try { w = JSON.parse(store('dw-who') || 'null'); } catch {} ownDay(store('dw-tried') ? w : START); store('dw-tried', '1'); let l = null; try { l = JSON.parse(store('dw-alarms') || 'null'); } catch {}
  S.alarms = Array.isArray(l) && l.length ? l : [A('Fajr', 'wake', [at('F')], DAILY), A('Brush teeth', 'habit', Alarms.KEYS.map(k => at(k)), DAILY), alFit(A('Groceries', 'do', [{ a: 'clock', t: 1080, d: 0 }], [], { list: ['Milk', 'Eggs', 'Bread'] }))]; alKeep(); go('today', 'plan', true); skyPaint(true); }

/* back to where you were: the app, or the page of settings that lies open under the example */
const home = () => { live = true; I.step = I.undo = null; S.ticks = {}; S.remind = null; onTime(); skyPaint(true); cap(HI); press(-1); if (!Prefs.isOpen()) go(S.tab, null, true); }, away = async () => { sndStop(400); await alLeave(); home(); };
const make = (a, n, more = {}) => ({ a, i: 0, n, ...Alarms.moment(a, 0, n, AC), ...more }); let me = 0;
const HI = 'Tap the gear, then hear your sounds in use:';
const over = (t, then) => { quiet_(); const id = ++me, r = ++run; openOther(); setTimeout(() => { if (id !== me || r !== run) return; live = false; S.now = t; skyPaint(true); then(() => id === me); }, calm() ? 100 : 520); };
const MOVES = [
  ['Fajr', 'Your wake-up. Hold the button when you’re up.', () => { const q = make(A('Fajr', 'wake', [at('F')], DAILY), TODAY + 1); alCall([q], { done: () => { cap(HI); press(-1); } }); }],
  ['Next task', 'One task ends and the next begins, so you hear two sounds in a row.', () => { const l = sortB().filter(b => b.k !== 'pray'), i = l.findIndex((b, i) => i && kind(b) === 'deep' && Math.abs(l[i - 1].e - b.s) < .02), b = l[i > 0 ? i : 1] || l[0]; if (!b) return cap('Plan two boxes in a row first.'); over(b.s, on => { isleIn(taskFace(b)); sndPlay(['end', { deep: 'deep', rest: 'break' }[kind(b)] || 'shallow']); setTimeout(() => on() && away(), 8000); }); }],
  ['Salah reminder', 'Zuhr isn’t checked, and its time is nearly over. Swipe it up when you’re done.', () => { if (!praying(S.who)) return cap('Salah times are off. Switch them on in Settings first.'); const p = salahs().find(q => q.key === 'Z'); if (!p) return; S.ticks = { F: p.s - 5 }; over(endsAt(p) - lastOf(p) + 1 / 3600, on => { I.f = null; I.size = ''; isleSync(); setTimeout(() => on() && away(), 11000); }); }],
  ['Groceries', 'An errand, with its list.', () => { const q = make(A('Groceries', 'do', [{ a: 'clock', t: 1080, d: 0 }], [], { list: ['Milk', 'Eggs', 'Bread'] }), TODAY); alCall([q], { done: away }); }]
];
globalThis.__wake = () => MOVES[0][2]();
const chips = Q('#moves'), cap = t => { const n = Q('#cap'); if (n.textContent !== t) { n.textContent = t; roll(n); } }, press = i => [...chips.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); chips.innerHTML = MOVES.map((m, i) => `<button data-i="${i}" aria-pressed="false">${m[0]}</button>`).join('');
chips.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (riseEl.classList.contains('on')) { riseEl.inert = true; riseEl.classList.remove('on'); riseEl._go?.an.cancel(); } ++me; live = true; I.step = I.undo = null; onTime(); press(i); cap(MOVES[i][1]); MOVES[i][2](); };
cap(HI); globalThis.__set = { MOVES, home, away };
})();
