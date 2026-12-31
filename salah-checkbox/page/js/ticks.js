/* ---------- a checkbox for each Salah ----------
   It opens at the adhaan and stays until you tick it. While its time runs it sits as a ring on the end of the bubble, in its last 30 minutes it counts
   down there, and in its last 10 it takes the front, once with a sound. A tick is kept on the phone until the next Fajr, when the app's day turns, and
   then it is gone: no history, no count, no score.
   S.ticks: { F, Z, A, M, I } with the hour it was ticked. S.later: prayers put off, by box id. S.night: last
   night's Isha, because the page may turn a little before Fajr. S.who.box and S.who.chime are off only when they are false */
S.ticks = {}; S.later = {}; S.night = null;
const TE = 1e-6, NEAR_ = .5, LAST_ = 1 / 6, UNDO = 4500, boxOn = () => praying(S.who) && S.who.box !== false;
const salahs = () => (S.night ? [S.night] : []).concat((S.plan[TODAY] || []).filter(b => b.k === 'pray' && !b.extra)).sort((a, b) => a.s - b.s);
/* when its time ends. Fajr: sunrise. Zuhr: when Asr begins, by the school you chose. Asr: sunset. Maghrib: when Isha begins. Isha: Fajr, which
   is the owner's choice of 31 December 2026. It is never later than the next adhaan on the page, so two can't be open at once */
function endsAt(p) {
  const w = S.who, T = Routine.times(TODAY, w.city, w.asr), N = Routine.times(TODAY + 1, w.city, w.asr), l = salahs(), next = l[l.findIndex(q => q.key === p.key) + 1];
  let e = Math.floor({ F: T.S, Z: T.A, A: T.M, M: T.I, I: N.F + 1440, I0: T.F }[p.key] + 1e-6) / 60; if (p.key !== 'I0' && e < p.s) e += 24; return next ? Math.min(e, next.s) : e;
}
const endWord = p => ({ F: 'sunrise, ', A: 'sunset, ', I: 'Fajr, ', I0: 'Fajr, ' }[p.key] || '') + clock(endsAt(p));
const nameTick = p => p.key === 'Z' && p.n !== Routine.NAME.Z && S.now >= p.e - TE ? 'Jumu’ah or Zuhr' : p.n; // whoever missed the congregation of Jumu'ah prays Zuhr
/* none: before the adhaan. block: the time you set aside for it. Then open, near, last, and late once its time has ended. done: ticked */
function stageOf(p, t = S.now) {
  if (S.ticks[p.key] != null) return 'done'; if (t < p.s - TE) return 'none'; const e = endsAt(p); if (t >= e - TE) return 'late';
  const x = blockNow(); if (x?.key === p.key) return 'block'; return e - t <= LAST_ + TE ? 'last' : e - t <= NEAR_ + TE ? 'near' : 'open';
}
const blockNow = () => { const b = (S.plan[TODAY] || []).find(q => q.k === 'pray' && S.now >= q.s - TE && S.now < q.e - TE); return b && S.later[b.id] == null && S.ticks[b.key] == null ? b : null; };
const openOne = () => boxOn() && salahs().find(p => ['open', 'near', 'last'].includes(stageOf(p))) || null;
const lateOne = () => { if (!boxOn()) return null; const l = salahs(), i = l.findLastIndex(p => stageOf(p) === 'late'); return i >= 0 && (!l[i + 1] || S.now < l[i + 1].e - TE) ? l[i] : null; }; // it stays in reach until the next one has been prayed, because whoever missed it makes it up

/* ---------- what the bubble shows at this moment ---------- */
const nextBox = (t = S.now) => (S.plan[TODAY] || []).filter(b => b.s >= t - TE && b.e > t + TE).sort((a, b) => a.s - b.s)[0] || null;
const two_ = () => { const u = I.undo && salahs().find(p => p.key === I.undo), o = openOne(), l = lateOne(), p = u || o || l; return p ? { t: 'salah', p, stage: u ? 'done' : stageOf(p) } : null; };
function isleNow() {
  if (I.step) return stepFace(I.step); const pr = blockNow(), b = cur(), o = openOne(), st = o && stageOf(o), work = b && b.k !== 'pray' ? b : null;
  if (pr) { const f = pr.extra ? { ...isleSalah(pr), over: '', about: `Your phone is silent until ${clock(pr.e)}.`, from: pr.s } : isleSalah(pr), l = lateOne(); return { ...f, key: 'p' + pr.id + (f.from === pr.s ? 'a' : 's'), two: l ? { t: 'salah', p: l, stage: 'late' } : null, an: boxOn() ? '<button data-f="done">Done with Salah</button><button data-f="later" class="w">I’ll pray later</button>' : null }; }
  if (o && st === 'last') return { b: o, k: 'pray', key: 'l' + o.key, last: 1, name: nameTick(o), over: work ? `${nameOf(work)} is running` : '', about: `There’s still time to pray ${o.n}.`, then: `Its time ends at ${endWord(o)}.`, from: endsAt(o) - LAST_, until: endsAt(o), two: work ? { t: 'task', b: work } : null, an: ASK2 };
  if (work) { const f = taskFace(work); return { ...f, key: 't' + work.id, two: two_() }; }
  const was = sortB().filter(x => x.e <= S.now + TE).at(-1), z = nextBox(); if (was && z) return { b: null, k: 'rest', key: 'f' + z.id, name: 'Free time', over: was.k === 'pray' ? `After ${was.n}` : `${nameOf(was)} has ended`, about: `${dur(z.s - Math.max(was.e, S.now))}, until ${clock(z.s)}`, then: nextOf(null, S.now), from: was.e, until: z.s, two: two_(), an: '<button data-f="else">Something else</button><button data-f="brk">On a break</button>' };
  if (I.undo) { const p = salahs().find(q => q.key === I.undo); return { b: p, k: 'solo', key: 's' + p.key, solo: 1, name: p.n, over: '', about: 'Ticked.', then: 'Nothing more is planned today.', from: S.now, until: S.now, an: '<button data-f="tick">Undo</button>' }; }
  if (o) return { b: o, k: st === 'open' ? 'solo' : 'pray', key: 's' + o.key, solo: 1, name: nameTick(o), over: 'Nothing else is planned today', about: `You have until ${endWord(o)}.`, then: '', from: st === 'open' ? o.e : endsAt(o) - NEAR_, until: endsAt(o), an: ASK2 };
  return null;
}
const ASK2 = '<button data-f="done">I’ve prayed</button><button data-f="going" class="w">I’m going now</button>';
/* after "Done with Salah" or "I'll pray later": the time that is left of its box, and what to do with it. No answer leaves it free */
function stepFace(q) {
  const p = q.p, z = nextBox(), till = z ? clock(z.s) : '', go_ = z && z.k !== 'pray', B = (f, t, c = '') => `<button data-f="${f}" class="${c}">${t}</button>`;
  return { b: p, k: 'pray', key: 'q' + p.id, step: 1, ticked: q.how === 'done', name: p.n, over: q.how === 'done' ? 'Ticked' : `Its checkbox stays until ${clock(endsAt(p))}`, about: z ? `You have ${dur(z.s - S.now)} until ${clock(z.s)}.` : 'Nothing else is planned today.', then: 'What would you like to do?', from: q.from, until: z ? z.s : S.now,
    an: (go_ ? B('next', `Start ${esc(nameOf(z))} now`, 'on') : '') + B('free', 'Free time') + B('rest', 'A break') + B('other', 'Something else') + B('undo', 'Undo') };
}

/* ---------- what you do ---------- */
const tell_ = () => { keepTicks(); if (!other.classList.contains('on')) refresh(); };
function tickOn(p, at = S.now) { S.ticks[p.key] = at; hum([14, 40, 14]); tell_(); }
function tickOff(p) { delete S.ticks[p.key]; hum(6); tell_(); }
function tickRow() { // the row in the opened bubble. A second tap takes it back, for as long as the row stays
  const q = I.f?.two; if (q?.t !== 'salah') return; clearTimeout(I.u); if (q.stage === 'done') { I.undo = null; tickOff(q.p); } else { tickOn(q.p); I.undo = q.p.key; I.u = setTimeout(() => { I.undo = null; isleSync('stay'); if (I.size === 'big') isleTo('small'); }, UNDO); } isleSync('stay');
}
function endBlock(how) { // the prayer's own box ends here, and the phone's sound comes back
  const p = blockNow(); if (!p) return; const was = p.e; if (how === 'done') tickOn(p); else S.later[p.id] = S.now; p.e = Math.max(p.s + 1 / 60, r5(S.now)); I.step = { p, how, was, from: S.now };
  const z = nextBox(); if (z && z.s - S.now < .05) I.step = null; // under three minutes there is nothing to ask
  tell_(); if (how === 'done') { isle.classList.add('tkd'); I.lock = true; setTimeout(() => { I.lock = false; isleSync(I.step ? 'ask' : 'big'); }, calm() ? 60 : 640); } else isleSync(I.step ? 'ask' : 'big');
}
function stepBack() { const q = I.step; if (!q) return; I.step = null; delete S.ticks[q.p.key]; delete S.later[q.p.id]; q.p.e = q.was; hum(6); tell_(); isleSync('ask'); }
function stepOn(what, t) { // what the rest of the time becomes
  const z = nextBox(), s = r5(S.now), e = z ? z.s : r5(S.now + 1); I.step = null;
  if (what === 'next' && z) { const n = z.e - z.s; S.boxes = S.boxes.filter(x => x !== z); pack({ ...z, s, e: r5(s + n) }, s); } // it keeps its length, and what comes after it stays where it is
  if (what === 'rest') S.boxes.push(box(s, e, 'break')); if (what === 'other') S.boxes.push(box(s, e, t.id, t.deep)); sortB(); tell_(); isleSync(what === 'free' ? 'small' : 'big');
}
function stepPick() { const all = TASKS.filter(t => !t.rest); isleOut(); other.classList.add('ask'); const shut_ = () => { other.classList.remove('ask'); hideSheet(card); };
  onCard = { x: () => { shut_(); isleSync('ask'); }, t: x => { shut_(); stepOn('other', task(x.dataset.id)); } }; swap(card, top_('What instead?', nextBox() ? `Until ${clock(nextBox().s)}` : '', 'Back') + `<div class="tasks">${all.map(t => taskBtn(t)).join('')}</div>`); }
function prayed() { const p = I.f.b; tickOn(p); isle.classList.add('tkd'); I.lock = true; I.undo = p.key; clearTimeout(I.u); setTimeout(() => { I.lock = false; isleSync('big'); I.u = setTimeout(() => { I.undo = null; isleSync('stay'); }, UNDO); }, calm() ? 60 : 640); }
function goingNow() { // the running box pauses, the phone goes silent, and the rest of the box follows
  const p = I.f.b, len = (S.who.len?.[ofK(p)] || LENS[ofK(p)]) / 60, e = r5(Math.min(S.now + len, Math.max(S.now + 1 / 60, endsAt(p)))); S.now = r5(S.now); stopOutside(p.n, e, { k: 'pray', key: p.key, at: S.now, extra: 1 }); I.undo = null; tell_(); isleSync('big');
}
const ISLE = { done: () => blockNow() ? endBlock('done') : prayed(), later: () => endBlock('later'), going: goingNow, next: () => stepOn('next'), free: () => stepOn('free'), rest: () => stepOn('rest'), other: stepPick, undo: stepBack, tick: () => { if (I.f.solo && I.undo) { const p = I.f.b; clearTimeout(I.u); I.undo = null; tickOff(p); return isleSync('stay'); } tickRow(); } };

/* the bubble follows the moment. A new task, a new Salah or its last ten minutes open it. Everything smaller only changes its shape */
function isleSync(how) {
  if (I.lock) return; const f = isleNow(), was = I.f, up = I.size && I.size !== 'dot'; if (!f) { I.f = null; clearTimeout(I.c); return isleOut(); }
  const same = was?.key === f.key, st = f.two?.stage, near = same && st === 'near' && was.two?.stage === 'open', gone = !up && same && (!how || how === 'stay');
  if (f.last && was?.key !== f.key && how !== 'small') chime();
  if (gone) { isleSay(f); if (near) { hum(20); return isleIn(f, 'small'); } return noteDraw(); } // it was swiped away. Only the last 30 minutes bring it back, small
  const first = f.last ? 'ask' : 'big'; if (!up) return isleIn(f, how === 'stay' || !how ? first : how); isleSay(f, !same); if (near) hum(20);
  isleTo(how === 'stay' || !how ? same ? I.size : first : how);
}

/* ---------- the sound of the last ten minutes. A placeholder until the sounds are chosen. In the app it goes out as an alarm ---------- */
function chime() { hum([30, 90, 30]); if (S.who?.chime === false) return; 
  try { const c = chime.c ??= new (globalThis.AudioContext || webkitAudioContext)(), t = c.currentTime + .03; c.resume?.(); if (chime.b) { const n = c.createBufferSource(); n.buffer = chime.b; n.connect(c.destination); return n.start(); } [[587.33, 0], [739.99, .22], [880, .44]].forEach(([f, d]) => { for (const [m, v] of [[1, .16], [2, .035]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; o.connect(g).connect(c.destination); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + .02); g.gain.exponentialRampToValueAtTime(.0004, t + d + 1.7); o.start(t + d); o.stop(t + d + 1.8); } }); } catch {} }

/* ---------- the same checkbox in the app: on the day's page, in Now, and in the sheet of each Salah ---------- */
const ringOf = b => b.k === 'pray' && S.day === TODAY && boxOn() && b.s <= S.now + TE ? stageOf(salahs().find(p => p.key === b.key) || b) : '';
const ringNote = b => { const s = ringOf(b); return !s || s === 'block' ? null : s === 'done' ? 'Prayed' : s === 'late' ? `Time ended ${clock(endsAt(b))}` : s === 'open' ? `Until ${clock(endsAt(b))}` : `${Math.max(1, Math.round((endsAt(b) - S.now) * 60))} min left`; };
function tickPage(b) {
  const p = salahs().find(q => q.key === b.key) || b, on = S.ticks[p.key] == null; if (on && blockNow()?.key === p.key) { endHere(p); return; }
  on ? tickOn(p) : tickOff(p); toast(on ? `${nameTick(p)} is ticked.` : `${nameTick(p)} is open again.`, on ? () => tickOff(p) : null);
}
function endHere(p) { // done in the app, in the middle of its box: the same question as on the bubble, on a sheet
  const back = keep_(), was = p.e, t = S.now; tickOn(p); p.e = Math.max(p.s + 1 / 60, r5(S.now)); S.pray = null; const z = nextBox(), undo = () => { delete S.ticks[p.key]; back(); }; if (!z || z.s - S.now < .05) { refresh(); return toast(`${p.n} is ticked.`, undo); }
  const end = (w, k) => () => { closeSheet(); stepOn(w, k); again(); toast({ next: `${nameOf(z)} has started.`, free: `Free until ${clock(z.s)}.`, rest: `A break until ${clock(z.s)}.`, other: `${k?.n} until ${clock(z.s)}.` }[w], undo); };
  openSheet(top_(`${p.n} is ticked`, `You have ${dur(z.s - S.now)} until ${clock(z.s)}.`, '') + `<div class="stack">${z.k !== 'pray' ? `<button class="btn go" data-a="next">Start ${esc(nameOf(z))} now</button>` : ''}<div class="row"><button class="btn f" data-a="free">Free time</button><button class="btn f" data-a="rest">A break</button></div><button class="btn" data-a="other">Something else</button></div>`, {
    next: () => end('next')(), free: () => end('free')(), rest: () => end('rest')(), other: () => openSheet(top_('What instead?', `Until ${clock(z.s)}`) + `<div class="tasks">${TASKS.filter(k => !k.rest).map(k => taskBtn(k)).join('')}</div>`, { t: x => end('other', task(x.dataset.id))() }) });
}
const tickLine = (p, a = 'data-tick') => { const s = stageOf(p); return `<button class="tkl${s === 'done' ? ' on' : ''}" ${a}="${p.key}" data-e="salah" aria-pressed="${s === 'done'}"><i class="rk2">${TICK}</i><b>${esc(nameTick(p))}</b><span class="num">${s === 'done' ? 'Prayed' : ringNote(p) || `Until ${clock(endsAt(p))}`}</span></button>`; };
pane.addEventListener('click', e => { const k = e.target.closest('[data-tick]')?.dataset.tick; if (k) { e.stopPropagation(); tickPage(salahs().find(p => p.key === k)); } }, true);
/* ---------- kept until the next Fajr ---------- */
const keepTicks = () => { if (own && live) store('dw-ticks', JSON.stringify({ day: TODAY, ticks: S.ticks, later: S.later, night: S.night })); };
function readTicks() { S.ticks = {}; S.later = {}; S.night = null; if (!own || !live) return; try { const o = JSON.parse(store('dw-ticks') || 'null'); if (o?.day === TODAY) { S.ticks = o.ticks || {}; S.later = o.later || {}; S.night = o.night || null; } } catch {} }
{ const a = turnTo; turnTo = (...q) => { const i = salahs().find(p => p.key === 'I'), t = S.ticks.I, on = i && praying(S.who); a(...q); S.night = on ? { ...i, id: 'night', key: 'I0', s: i.s - 24, e: i.e - 24, at: i.at - 24 } : null; S.ticks = on && t != null ? { I0: t - 24 } : {}; S.later = {}; keepTicks(); }; }
