/* ---------- the page around the app: a Salah day to play through. Not part of Struct itself ---------- */
(() => {
const Q = s => document.querySelector(s), day0 = deviceDay()[0], D = { view: 'bubble', city: 'Lahore', phone: '', drag: false, at: '', t: 0 };
globalThis.__plain = true; store('dw-start', '1'); store('dw-tour', '1');
const P = k => salahs().find(p => p.key === k), sec = 1 / 3600;

/* the sample day: the five prayers of the city you pick, with work between them */
let up_ = false;
function fresh() {
  if (!up_) { up_ = true; quiet(); } else { closeSheet(); S.tour = -1; } reset(9, day0); own = false; live = false; TASKS = [{ id: 'web', n: 'Website plan', c: 'plum', deep: 1 }, { id: 'calls', n: 'Client calls', c: 'ochre', deep: 0 }, ...GENERAL(), ...RESTS()];
  useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true, short: 'usual', city: D.city }, day0); if (wd(TODAY) > 4) S.plan[TODAY] = S.plan[TODAY + 7 - wd(TODAY)].map(b => ({ ...b, id: b.id + 'w' }));
  const l = salahs(), [f, z, a, m, i] = l, L = r5(z.e + .5), end = r5(a.s - 5 / 60), mid = Math.round((L + (end - L) * .68) * 12) / 12, B = (s, e, t, more) => ({ ...box(s, e, t), ...more });
  S.plan[TODAY] = [...l, B(f.e, r5(f.e + .5), 'break', { t: null, role: 'q', k: 'life', n: 'Quran and morning dhikr' }), B(r5(f.e + .5), r5(f.e + 2), 'web'), B(r5(f.e + 2), r5(f.e + 2.5), 'break', { t: null, role: 'bf', k: 'life', n: 'Breakfast' }), B(r5(f.e + 2.5), r5(f.e + 4), 'read'), B(r5(f.e + 4), z.s, 'small'), B(z.e, L, 'lunch'), B(L, mid, 'web'), B(mid, end, 'calls'),
    B(a.e, m.s, 'break', { t: null, role: 'own', k: 'life', n: 'Your own time' }), B(m.e, i.s, 'break', { t: null, role: 'fam', k: 'life', n: 'Family' }), B(i.e, r5(i.e + 1), 'dinner'), B(r5(i.e + 1), r5(i.e + 1.5), 'break', { t: null, role: 'pl', k: 'life', n: 'Plan tomorrow' })].filter(b => b.e - b.s > .05).sort((x, y) => x.s - y.s);
  S.acts = []; S.lines = {}; S.ticks = {}; S.later = {}; S.night = null; S.remind = null; I.step = I.undo = null; I.lock = false; clearTimeout(I.u);
}
/* before(p): every earlier Salah of the sample is ticked */
const before = p => { S.ticks = {}; for (const q of salahs()) if (q.s < p.s) S.ticks[q.key] = q.e - .05; };
const MOVES = [
  ['Adhaan', 'Zuhr begins. The circle beside its name is the checkbox. Tap the bubble to open it.', () => { const p = P('Z'); before(p); return p.s + 2 * sec; }, 'big'],
  ['In Salah', 'The phone is silent. Tap the bubble, then “Done with Salah” or “I’ll pray later”.', () => { const p = P('Z'); before(p); return leaveAt(p) + 9 / 60; }, 'big'],
  ['Done early', 'You’re back before the time you set aside. What should happen with the rest?', () => { const p = P('Z'); before(p); return p.e - 14 / 60; }, 'done'],
  ['Pray later', 'Small tasks was running, so it goes on. Pick when to remind you. “Other” opens a dial to turn.', () => { const p = P('Z'); before(p); return p.s + 6 / 60; }, 'later'],
  ['Reminder', 'The reminder you asked for. It rings on a silent phone too. You can put it off again.', () => { const p = P('Z'), was = p.e; before(p); S.now = p.s + .1; S.later[p.id] = 1; p.e = S.now; goOn(p, was); S.remind = { key: 'Z', at: p.s + .35 }; return S.remind.at - 2.6 * sec; }, 'small'],
  ['Not ticked', 'The time you set aside is over, and Zuhr isn’t ticked. Its circle stays on the end of every task. Tap to open, then tap Zuhr’s row.', () => { const p = P('Z'); before(p); return S.boxes.find(b => b.t === 'web' && b.s > p.e).s + 2 * sec; }, 'big'],
  ['30 minutes', 'Zuhr’s time ends in 30 minutes. Its own countdown starts beside the task’s, without a sound.', () => { const p = P('Z'); before(p); return endsAt(p) - .5 - 3.4 * sec; }, 'small'],
  ['10 minutes', 'Zuhr takes the front, once, with a sound. Swipe it up and it waits in the notifications.', () => { const p = P('Z'); before(p); return endsAt(p) - lastOf(p) - 2.6 * sec; }, 'small'],
  ['Time over', 'Asr begins and Zuhr was never ticked. It’s still there when the bubble is open, to tick or to make up. Nothing is counted.', () => { const p = P('Z'); before(p); return P('A').s + 2 * sec; }, 'big'],
  ['Day’s end', 'Your last task is done and Isha isn’t ticked. The bubble says so quietly before you sleep.', () => { const p = P('I'); before(p); return S.boxes.at(-1).e + 2 * sec; }, 'big'],
  ['Before Fajr', 'Isha’s time ends at Fajr, as you chose. You’d be asleep, so its reminder comes 30 minutes before.', () => { const p = P('I'); before(p); return endsAt(p) - lastOf(p) - 2.6 * sec; }, 'small']
];
const chips = Q('#moves'); chips.innerHTML = MOVES.map((m, i) => `<button data-i="${i}">${m[0]}</button>`).join('');
let step_ = -1, me = 0;
function play(i) {
  const id = ++me; step_ = i; const m = MOVES[i]; $$('button', chips).forEach((b, j) => b.setAttribute('aria-pressed', j === i)); { const b = chips.children[i]; chips.scrollTo({ left: b.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2, behavior: calm() ? 'auto' : 'smooth' }); }
  say(m[1]); hideSheet(card); other.classList.remove('ask'); const was = I.f; fresh(); I.f = was; S.now = m[2](); D.t = performance.now(); view('bubble', true); clock_(); note.hidden = true; I.lock = false; const f = isleNow(); if (!I.size || I.size === 'dot') { if (I.f) I.f = { ...I.f, key: '' }; isleIn(f, /done|later/.test(m[3]) ? 'big' : m[3]); } else { isleSay(f, true); isleTo(/done|later/.test(m[3]) ? 'big' : m[3]); }
  if (/done|later/.test(m[3])) setTimeout(() => { if (id === me && blockNow()) { isleTo('ask'); setTimeout(() => id === me && blockNow() && endBlock(m[3]), calm() ? 200 : 900); } }, calm() ? 200 : 900); follow();
}
Q('#next').onclick = () => play((step_ + 1) % MOVES.length); chips.onclick = e => { const b = e.target.closest('button'); if (b) play(+b.dataset.i); };
const say = t => { const n = Q('#cap'); if (n.textContent === t) return; n.textContent = t; roll(n); };

/* time really runs here, second by second, so every countdown is a real one */
const clock_ = () => { const h = S.now, m = Math.floor(h * 60 + 1e-6), t = `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; if (Q('#dt').textContent !== t) Q('#dt').textContent = t; if (SKY.on && D.m !== D.city + m) { D.m = D.city + m; skyPaint(true); } hours.value = Math.round((h - from_()) * 60); { const l = salahs(), p = l.findLast(q => q.s <= h + 1e-6 && h < endsAt(q)), z = l.find(q => q.s > h); Q('#ends').textContent = p ? `${p.n}’s time runs from ${clock(p.s)} to ${endWord(p)}` : z ? `${z.n} begins at ${clock(z.s)}` : ''; } $$('#other .fake p').forEach(n => { n.textContent = 'Another app on your phone (simulated)'; }); };
const from_ = () => Math.floor(S.boxes[0]?.s ?? 5), hours = Q('#hours');
let fell = '';
function beat() { const tall = I.size === 'ask' && I.h.to + 24 > Q('#stage').clientHeight || D.slim && I.size === 'ask'; if (tall !== D.slim) { D.slim = tall; root.classList.toggle('slim', tall); } if (D.drag) return; const t = performance.now(), dt = (t - D.t) / 36e5; D.t = t; if (dt > .02) return; S.now += dt; clock_(); if (I.lock) return; if (D.view === 'app') { const k = salahs().map(p => stageOf(p)).join() + (cur()?.id || ''); if (k !== fell) { fell = k; if (!inHand()) go(S.tab, null, true); } return; } if (I.f) { const f = isleNow(), st = f && [f.key, f.two?.stage, f.two?.p?.key].join(), was = [I.f.key, I.f.two?.stage, I.f.two?.p?.key].join(); if (st !== was) isleSync(I.f.step ? 'stay' : undefined); } }
setInterval(beat, 500);
hours.oninput = () => { D.drag = true; ++me; if (step_ >= 0) { step_ = -1; $$('button', chips).forEach(b => b.setAttribute('aria-pressed', false)); say('Drag through the day. Tick a Salah, or leave it, and see what the bubble does.'); } S.now = from_() + hours.value / 60; I.step = I.undo = null; clock_(); if (D.view === 'app') { page?.time ? page.time() : go(S.tab, null, true); stay(); } else { const f = isleNow(); if (!f) { I.f = null; if (I.size) isleOut(); note.hidden = true; return; } if (note.hidden && !I.size) isleIn(f, 'small'); else { isleSay(f); if (I.size && I.size !== 'dot') isleLay(I.size); else noteDraw(); } } };
hours.onchange = () => { D.drag = false; D.t = performance.now(); if (D.view === 'app') return go(S.tab, null, true), stay(); if (I.f && I.size) isleTo('big'); };
function track() { // the day as it is: when you can pray each Salah
  const a = from_(), l = salahs(), at = h => ((h - a) / 24 * 100).toFixed(2) + '%', C = { F: '#8d5678', Z: '#1f86b8', A: '#c07a22', M: '#c8543b', I: '#5559b5' }; hours.max = 24 * 60 - 1; Q('#track').innerHTML = l.map(p => `<i style="left:${at(p.s)};width:${((endsAt(p) - p.s) / 24 * 100).toFixed(2)}%;background:${C[p.key]}"></i>`).join('');
}
/* ---------- the bubble, or the app itself ---------- */
const stay = () => { const p = $('#page', pane); if (p && page && !page.geometry().whole) p.scrollTop = Math.max(0, (S.now - dayFrom()) * 76 - p.clientHeight * .4); }, follow = () => { if (D.view === 'app') stay(); };
function view(v, still) {
  D.view = v; $$('#views button', document).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); if (v === 'bubble') { closeSheet(); if (!other.classList.contains('on') || other.inert) openOther(); if (!still) isleSync('big'); } else { ++me; I.step = null; I.undo = null; hideSheet(card); other.classList.remove('ask'); isleOut(); note.hidden = true; go('today', 'plan', true); stay(); sink(other); say('The same checkbox stands on your day. Tap the circle to tick it. Now and the sheet of each Salah have it too.'); }
}
Q('#views').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== D.view) view(b.dataset.v); };
other.addEventListener('pointerdown', () => chime.c?.resume?.());
{ const a = isle.onclick; isle.onclick = e => { const f = I.tap && performance.now() - I.tap.t < 400 && Math.hypot(e.clientX - I.tap.x, e.clientY - I.tap.y) < 6 ? '' : e.target.closest('[data-f]')?.dataset.f; if (f === 'on' || f === 'brk') { hum(12); return isleTo('small'); } if (f === 'else') { isleOut(); other.classList.add('ask'); const out = () => { other.classList.remove('ask'); hideSheet(card); isleSync('small'); }; onCard = { x: out, t: out }; return swap(card, top_('What instead?', '', 'Back') + `<div class="tasks">${TASKS.filter(t => !t.rest).map(t => taskBtn(t)).join('')}</div>`); } a(e); }; }
/* ---------- options ---------- */
Q('#more').onclick = () => { const on = !root.classList.contains('open'); root.classList.toggle('open', on); Q('#more').setAttribute('aria-expanded', on); };
Q('#o-city').innerHTML = Object.keys(Routine.CITY).map(c => `<option>${c}</option>`).join(''); Q('#o-city').onchange = e => { D.city = e.target.value; fresh(); track(); play(Math.max(0, step_)); };
const theme = v => { D.phone = SKY.phone = v; if (!SKY.on) v ? root.dataset.look = v : delete root.dataset.look; $$('[data-ph]', Q('#opts')).forEach(b => b.setAttribute('aria-pressed', b.dataset.ph === v)); };
Q('#opts').onclick = e => { const b = e.target.closest('[data-ph]'); if (b) theme(b.dataset.ph); if (e.target.closest('#hear')) chime(); const l = e.target.closest('[data-lt]'); if (l) lite(l.dataset.lt); };
const lite = v => { SKY.on = !!v; Q('#o-th').hidden = !!v; skyPaint(true); $$('[data-lt]', Q('#opts')).forEach(b => b.setAttribute('aria-pressed', b.dataset.lt === v)); };
fetch('sound/salah.mp3').then(r => r.arrayBuffer()).then(b => { const C = globalThis.OfflineAudioContext; return new C(1, 48000, 48000).decodeAudioData(b); }).then(b => { chime.b = b; }).catch(() => {});
globalThis.__demo = { D, lite, play, view, fresh, MOVES, theme, beat, at: h => { S.now = h; D.t = performance.now(); clock_(); } };
fresh(); track(); SKY.quick = SKY.told = true; theme(store('dw-look') || ''); lite(globalThis.__sky === 0 ? '' : '1'); play(0);
})();
