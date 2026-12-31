/* ---------- the page around the app: an own day, the examples, and one tap to hear each kind call. Not a part of Struct itself ---------- */
(() => {
const Q = s => document.querySelector(s); globalThis.__plain = true; store('dw-start', '1'); store('dw-tour', '1'); if (!store('dw-hints')) store('dw-hints', '0');
const DAILY = [0, 1, 2, 3, 4, 5, 6], at = (a, d = 0) => ({ a, d }), A = (n, k, spots, days, more = {}) => ({ id: alId(), n, k, on: true, at: spots, days, date: TODAY, list: [], did: {}, ...more });
const START = { ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true, short: 'usual', city: 'Lahore' };
function examples() {
  const did = {}; for (let n = TODAY - 34; n < TODAY; n++) { const k = [5, 5, 4, 5, 3, 5, 5, 0, 5, 4][(n % 10 + 10) % 10]; if (k) did[n] = Array.from({ length: k }, (_, i) => [i, 0, 0]); }
  S.alarms = [A('Fajr', 'wake', [at('F')], DAILY), A('Brush teeth', 'habit', Alarms.KEYS.map(k => at(k)), DAILY, { did }), alFit(A('Groceries', 'do', [{ a: 'clock', t: 1080, d: 0 }], [], { list: ['Milk', 'Eggs', 'Bread'] })), A('Jumu’ah prep', 'ready', [at('J', -75)], [4], { list: ['Ghusl', 'Clean clothes'] }), A('Tahajjud', 'wake', [at('third')], [4], { on: false })]; alKeep();
}
function home() { live = true; onTime(); minute(); go('today', 'alarms', true); }
quiet(); S.tour = -1; SKY.told = true; skyKeep();
ownDay(START); if (!S.alarms.length) examples(); home();

/* one call, as it would come. Nothing you set is changed by it */
const soonFri = () => TODAY + (4 - wd(TODAY) + 7) % 7 || 7, make = (a, n, more = {}) => { const m = Alarms.moment(a, 0, n, AC); return { a, i: 0, n, ...m, ...more }; };
const bub = (q, say) => alCall([q], { done: r => alLeave().then(() => { home(); if (r.how === 'later') toast(`It would come again at ${alClock(q.t + r.m)}.`); cap(say || HI); press(-1); }) }), wake = q => alCall([q], { done: r => { cap(r.how === 'later' ? `It would knock again at ${alClock(q.t + r.m)}.` : HI); press(-1); if (r.how === 'later') setTimeout(home, 1500); } });
const HI = 'Add your own, tap one to change it, or hear one call:';
const MOVES = [
  ['Fajr', 'A knock from far away that comes closer, while dawn comes up. Hold the button when you’re up.', () => wake(make(A('Fajr', 'wake', [at('F')], DAILY), TODAY + 1))],
  ['Tahajjud', 'The last third of the night, worked out from sunset and Fajr. That’s the real moon of that night.', () => wake(make(A('Tahajjud', 'wake', [at('third')], DAILY), TODAY + 1))],
  ['No time left', 'Fajr again, with 14 minutes until sunrise. It knows, so there’s no “later” any more.', () => { const q = make(A('Fajr', 'wake', [at('F')], DAILY), TODAY + 1); wake({ ...q, t: q.end - 4 }); }],
  ['Jumu’ah', 'Getting ready: it counts down to the congregation, with your steps to tick.', () => bub(make(A('Jumu’ah prep', 'ready', [at('J', -75)], [4], { list: ['Ghusl', 'Clean clothes'] }), soonFri()))],
  ['Groceries', 'An errand: two knocks and your list. Tap Later, then Other, for the dial.', () => bub(make(A('Groceries', 'do', [{ a: 'clock', t: 1080, d: 0 }], [], { list: ['Milk', 'Eggs', 'Bread'] }), TODAY))],
  ['In deep work', 'Set for the middle of deep work. It waits, and comes in the break.', deep],
  ['With Salah', 'A habit that goes with Salah makes no sound. It stands in the adhaan’s own bubble.', () => { rideTry({ a: A('Brush teeth', 'habit', [at('Z')], DAILY), n: TODAY, ride: 'Z', after: () => { home(); cap(HI); press(-1); } }); }]
];
function deep() {
  let n = TODAY, b = null; for (; n < TODAY + 7 && !b; n++) b = (S.plan[n] || []).find(x => kind(x) === 'deep'); n--; if (!b) return; const a = A('Call the bank', 'do', [{ a: 'clock', t: Math.round((b.s + b.e) / 2 * 12) * 5, d: 0 }], [], { date: n }), q = make(a, n);
  quiet_(); const me = ++run; openOther(); setTimeout(() => { if (me !== run) return; live = false; S.now = b.e - 5.4 / 3600; isleIn(taskFace(b), 'small'); cap(`${nameOf(b)} runs until ${clock(b.e)}. The bank was set for ${alClock(q.t0)}, and it stays quiet.`); setTimeout(() => { if (me !== run) return; S.now = b.e; cap('Deep work is over, so now it comes.'); ringBubble([q], { done: () => alLeave().then(() => { home(); cap(HI); press(-1); }) }); }, 5200); }, 520);
}
const chips = Q('#moves'), cap = t => { const n = Q('#cap'); if (n.textContent !== t) { n.textContent = t; roll(n); } }, press = i => $$('button', chips).forEach((b, j) => b.setAttribute('aria-pressed', i === j)); chips.innerHTML = MOVES.map((m, i) => `<button data-i="${i}">${m[0]}</button>`).join('');
const play = i => { root.classList.remove('open'); press(i); cap(MOVES[i][1]); if (riseEl.classList.contains('on')) { riseEl.inert = true; riseEl.classList.remove('on'); riseEl._go?.an.cancel(); } live = true; onTime(); MOVES[i][2](); { const b = chips.children[i]; chips.scrollTo({ left: b.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2, behavior: calm() ? 'auto' : 'smooth' }); } };
chips.onclick = e => { const b = e.target.closest('button'); if (b) { asCtx(); play(+b.dataset.i); } }; cap(HI);
Q('#more').onclick = () => { const on = !root.classList.contains('open'); root.classList.toggle('open', on); Q('#more').setAttribute('aria-expanded', on); };
const theme = v => { v ? root.dataset.look = v : delete root.dataset.look; store('dw-look', v); $$('[data-ph]', Q('#opts')).forEach(b => b.setAttribute('aria-pressed', b.dataset.ph === v)); };
Q('#opts').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('ph' in b.dataset) theme(b.dataset.ph); if ('lt' in b.dataset) light(!!b.dataset.lt); if ('so' in b.dataset) { AR.sound = !!b.dataset.so; if (!AR.sound) asStop(); $$('[data-so]', Q('#opts')).forEach(x => x.setAttribute('aria-pressed', x === b)); } if ('re' in b.dataset) { closeSheet(); examples(); home(); toast('The examples are back.'); } };
const light = on => { SKY.on = on; skyKeep(); skyPaint(true); $$('[data-lt]', Q('#opts')).forEach(b => b.setAttribute('aria-pressed', !!b.dataset.lt === on)); Q('#o-th').hidden = on; }; theme(store('dw-look') || ''); light(SKY.on); globalThis.__al = { play, MOVES, theme, light, home, AR };
})();
