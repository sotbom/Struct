/* ---------- a checkbox for each Salah ----------
   It opens at the adhaan and stays until you tick it. While its time runs it sits as a ring on the end of the bubble, in its last 30 minutes it counts
   down there, and in its last 10 it takes the front, once with a sound. Isha does that 30 minutes before Fajr, for whoever is asleep. A tick is kept on the phone until the next Fajr, when the app's day turns, and
   then it is gone: no history, no count, no score.
   S.remind: { key, at }, the one reminder you asked for after "I'll pray later".
   S.ticks: { F, Z, A, M, I } with the hour it was ticked. S.later: prayers put off, by box id. S.night: last
   night's Isha, because the page may turn a little before Fajr. S.who.box and S.who.chime are off only when they are false */
S.ticks = {}; S.later = {}; S.night = null; S.remind = null;
const TE = 1e-6, NEAR_ = .5, UNDO = 4500, boxOn = () => praying(S.who) && S.who.box !== false;
const lastOf = p => p.key[0] === 'I' ? .5 : 1 / 6, min_ = h => Math.floor(h * 60 + 1e-6) / 60 - 1e-9, put_ = (s, e, t, deep, more) => ({ ...box(s, e, t, deep), s, e, ...more }); // how long before its end the last reminder comes. min_: a whole minute, never later than it is
const salahs = () => (S.night ? [S.night] : []).concat((S.plan[TODAY] || []).filter(b => b.k === 'pray' && !b.extra)).sort((a, b) => a.s - b.s);
/* when its time ends. Fajr: sunrise. Zuhr: when Asr begins, by the school you chose. Asr: sunset. Maghrib: when Isha begins. Isha: Fajr, which
   is the owner's choice of 31 December 2026. It is never later than the next adhaan on the page, so two can't be open at once */
function endsAt(p, day = TODAY, l = salahs()) {
  const w = S.who, T = Routine.times(day, w.city, w.asr), N = Routine.times(day + 1, w.city, w.asr), next = l[l.findIndex(q => q.key === p.key) + 1];
  let e = Math.floor({ F: T.S, Z: T.A, A: T.M, M: T.I, I: N.F + 1440, I0: T.F }[p.key] + 1e-6) / 60; if (p.key !== 'I0' && e < p.s) e += 24; return next ? Math.min(e, next.s) : e;
}
const endWord = p => ({ F: 'sunrise, ', A: 'sunset, ', I: 'Fajr, ', I0: 'Fajr, ' }[p.key] || '') + clock(endsAt(p));
const nameTick = p => p.key === 'Z' && p.n !== Routine.NAME.Z && S.now >= p.e - TE ? 'Jumu’ah or Zuhr' : p.n; // whoever missed the congregation of Jumu'ah prays Zuhr
/* none: before the adhaan. block: the time you set aside for it. Then open, near, last, and late once its time has ended. done: ticked */
function stageOf(p, t = S.now) {
  if (S.ticks[p.key] != null) return 'done'; if (t < p.s - TE) return 'none'; const e = endsAt(p); if (t >= e - TE) return 'late';
  const x = blockNow(); if (x?.key === p.key) return 'block'; return e - t <= lastOf(p) + TE ? 'last' : e - t <= NEAR_ + TE ? 'near' : 'open';
}
const afterOf = p => S.later[p.id] != null && S.ticks[p.key] == null ? '' : `After ${p.n}`; // one you put off isn't behind you yet
const blockNow = () => { const b = (S.plan[TODAY] || []).find(q => q.k === 'pray' && S.now >= q.s - TE && S.now < q.e - TE); return b && S.later[b.id] == null && S.ticks[b.key] == null ? b : null; };
const openOne = () => boxOn() && salahs().find(p => ['open', 'near', 'last'].includes(stageOf(p))) || null;
const lateOne = () => { if (!boxOn()) return null; const l = salahs(), i = l.findLastIndex(p => stageOf(p) === 'late'); return i >= 0 && (!l[i + 1] || S.now < l[i + 1].e - TE) ? l[i] : null; }; // it stays in reach until the next one has been prayed, because whoever missed it makes it up

/* ---------- what the bubble shows at this moment ---------- */
const nextBox = (t = S.now) => (S.plan[TODAY] || []).filter(b => b.s >= t - TE && b.e > t + TE && !(b.k === 'pray' && (S.later[b.id] != null || S.ticks[b.key] != null))).sort((a, b) => a.s - b.s)[0] || null;
const two_ = () => { const u = I.undo && salahs().find(p => p.key === I.undo), o = openOne(), l = lateOne(), p = u || o || l; return p ? { t: 'salah', p, stage: u ? 'done' : stageOf(p) } : null; };
function isleNow() {
  if (I.step) return stepFace(I.step); const pr = blockNow(), b = cur(), o = openOne(), st = o && stageOf(o), work = b && b.k !== 'pray' ? b : null;
  if (pr) { const f = pr.extra ? { ...isleSalah(pr), over: '', about: `Your phone is silent until ${clock(pr.e)}.`, from: pr.s } : isleSalah(pr), l = lateOne(); return { ...f, key: 'p' + pr.id + (f.from === pr.s ? 'a' : 's'), two: l ? { t: 'salah', p: l, stage: 'late' } : null, an: boxOn() ? '<button data-f="done">Done with Salah</button><button data-f="later" class="w">I’ll pray later</button>' : null }; }
  if (S.remind && S.now >= S.remind.at - TE && o?.key === S.remind.key) return { b: o, k: 'pray', key: 'c' + o.key + S.remind.at, call: 1, name: nameTick(o), over: work ? `${nameOf(work)} is running` : '', about: 'You asked me to remind you.', then: `You have until ${endWord(o)}.`, from: S.remind.at, until: endsAt(o), two: work ? { t: 'task', b: work } : null, an: askLast(o) };
  if (o && st === 'last') return { b: o, k: 'pray', key: 'l' + o.key, last: 1, name: nameTick(o), over: work ? `${nameOf(work)} is running` : '', about: `There’s still time to pray ${o.n}.`, then: `Its time ends at ${endWord(o)}.`, from: endsAt(o) - lastOf(o), until: endsAt(o), two: work ? { t: 'task', b: work } : null, an: askLast(o) };
  if (work) { const f = taskFace(work); return { ...f, key: 't' + work.id, two: two_() }; }
  const was = sortB().filter(x => x.e <= S.now + TE).at(-1), z = nextBox(); if (was && z) return { b: null, k: 'rest', key: 'f' + z.id, name: 'Free time', over: was.k === 'pray' ? afterOf(was) : `${nameOf(was)} has ended`, about: `${dur(z.s - Math.max(was.e, S.now))}, until ${clock(z.s)}`, then: nextOf(null, S.now), from: was.e, until: z.s, two: two_(), an: '<button data-f="else">Something else</button><button data-f="brk">On a break</button>' };
  if (I.undo) { const p = salahs().find(q => q.key === I.undo); return { b: p, k: 'solo', key: 's' + p.key, solo: 1, name: p.n, over: '', about: 'Ticked.', then: 'Nothing more is planned today.', from: S.now, until: S.now, an: '<button data-f="tick">Undo</button>' }; }
  if (o) return { b: o, k: st === 'open' ? 'solo' : 'pray', key: 's' + o.key, solo: 1, name: nameTick(o), over: 'Nothing else is planned today', about: `You have until ${endWord(o)}.`, then: '', from: st === 'open' ? o.e : endsAt(o) - NEAR_, until: endsAt(o), an: ASK2 };
  return null;
}
const ASK2 = '<button data-f="done">I’ve prayed</button><button data-f="going" class="w">I’m going now</button>', askLast = p => '<button data-f="done">I’ve prayed</button><button data-f="going" class="w">I’m going now</button>' + (laterMins(p).length ? '<button data-f="again" class="w lk">Remind me again</button>' : '');
/* when a reminder may still come: before the last one, which comes by itself. Once that has rung, before the time ends. The choices that don't fit aren't there */
const laterEnd = (p, t = S.now) => { const e = endsAt(p), l = e - lastOf(p); return Math.floor(((t < l - TE ? l : e) - t) * 60 - 1 + 1e-6); }, laterMins = p => [5, 10, 15, 20, 30].filter(m => m <= laterEnd(p));
/* after "Done with Salah" or "I'll pray later": the time that is left of its box, and what to do with it. No answer leaves it free */
function stepFace(q) {
  if (q.how !== 'done') { // "I'll pray later", "Remind me again", and the dial
    const p = q.p, last = endsAt(p) - lastOf(p), B = (f, t, c = '', v = '') => `<button data-f="${f}" data-v="${v}" class="${c}">${t}</button>`, dial = q.how === 'dial', l = laterMins(p);
    return { b: p, k: 'pray', key: 'r' + p.id + (dial ? 'd' : ''), step: 1, ask: 1, g3: !dial, name: p.n, over: q.goes ? `${nameOf(q.goes)} goes on` : q.back ? `Free until ${clock(nextBox()?.s ?? endsAt(p))}` : '', about: dial ? 'Turn it to when I should remind you.' : 'When should I remind you?', then: dial ? '' : S.now < last - TE ? `The last reminder comes at ${clock(last)} by itself.` : `You have until ${endWord(p)}.`, from: q.from, until: endsAt(p),
      an: dial ? '<div class="dial w" data-f="hold"></div>' + B('dback', 'Back') + B('dset', 'Remind me', 'on1') : l.map(m => B('m', `${m} min`, '', m)).join('') + (laterEnd(p) > 5 ? B('dial', 'Other', '', '') : '') + (q.back ? B('undo', 'Undo') : '') };
  }
  const p = q.p, z = nextBox(), till = z ? clock(z.s) : '', go_ = z && z.k !== 'pray', B = (f, t, c = '') => `<button data-f="${f}" class="${c}">${t}</button>`;
  return { b: p, k: 'pray', key: 'q' + p.id, step: 1, ticked: q.how === 'done', name: p.n, over: 'Ticked', about: z ? `You have ${dur(z.s - S.now)} until ${clock(z.s)}.` : 'Nothing else is planned today.', then: 'What would you like to do?', from: q.from, until: z ? z.s : S.now,
    an: (go_ ? B('next', `Start ${esc(nameOf(z))} now`, 'on') : '') + B('free', 'Free time') + B('rest', 'A break') + B('other', 'Something else') + B('undo', 'Undo') };
}

/* ---------- what you do ---------- */
const tell_ = () => { keepTicks(); if (!other.classList.contains('on')) refresh(); };
function tickOn(p, at = S.now) { if (S.remind?.key === p.key) S.remind = null; S.ticks[p.key] = at; hum([14, 40, 14]); tell_(); }
function tickOff(p) { delete S.ticks[p.key]; hum(6); tell_(); }
function tickRow() { // the row in the opened bubble. A second tap takes it back, for as long as the row stays
  const q = I.f?.two; if (q?.t !== 'salah') return; clearTimeout(I.u); if (q.stage === 'done') { I.undo = null; tickOff(q.p); } else { tickOn(q.p); I.undo = q.p.key; I.u = setTimeout(() => { I.undo = null; isleSync('stay'); if (I.size === 'big') isleTo('small'); }, UNDO); } isleSync('stay');
}
const from_ = () => { const s = Math.max(min_(S.now), ...(S.plan[TODAY] || []).filter(b => b.k === 'pray' && b.s <= S.now + TE && b.e <= S.now + 2 * TE).map(b => b.e)); S.now = Math.max(S.now, s); return s; }; // what follows a prayer starts now, and never inside it
function endBlock(how) { // the prayer's own box ends here, and the phone's sound comes back
  const p = blockNow(); if (!p) return; const was = p.e, back = same_(S.boxes); if (how === 'done') tickOn(p); else S.later[p.id] = S.now; p.e = Math.max(p.s + 5e-7, min_(S.now)); I.step = { p, how, was, back, from: S.now, goes: how === 'later' ? goOn(p, was) : null };
  const z = nextBox(); if (how === 'done' ? z && z.s - S.now < .05 : laterEnd(p) < 5) I.step = null; // under three minutes there is nothing to ask, and with the last reminder that near there is nothing to choose
  tell_(); if (how === 'done') { isle.classList.add('tkd'); I.lock = true; setTimeout(() => { I.lock = false; isleSync(I.step ? 'ask' : 'big'); }, calm() ? 60 : 640); } else isleSync(I.step ? 'ask' : 'big');
}
/* "I'll pray later": you go on with what you were doing just before the Salah. Its other half, if it has one, starts now and ends where it would have ended.
   Without one the same task goes on until the next box. Nothing else on the day moves. With nothing in the 10 minutes before, the time is free */
function goOn(p, was) {
  const prev = S.boxes.filter(b => b.k !== 'pray' && b.e <= p.s + TE && p.s - b.e < 1 / 6 + TE).sort((a, b) => a.e - b.e).at(-1); if (!prev) return null; const s = from_(), rest = S.boxes.find(b => b !== prev && b.k !== 'pray' && Math.abs(b.s - was) < 1 / 60 && (b.from === prev.id || b.t && b.t === prev.t));
  if (rest) { rest.s = s; rest.part = 0; delete rest.own; return rest; } const z = nextBox(), e = z ? z.s : was; if (e - s < .05) return null; const b = put_(s, e, prev.t, prev.deep, { from: prev.id, ...own_(prev) }); S.boxes.push(b); sortB(); return b;
}
function remindIn(m) { const q = I.step; if (!q) return; S.remind = { key: q.p.key, at: S.now + m / 60 }; I.step = null; hum([14, 40, 14]); tell_(); isleSync('big'); }
const again_2 = () => { const p = I.f.b; S.remind = null; I.step = { p, how: 'again', from: S.now }; isleSync('ask'); };
function stepBack() { const q = I.step; if (!q) return; I.step = null; delete S.ticks[q.p.key]; delete S.later[q.p.id]; if (q.back) S.boxes = q.back; else q.p.e = q.was; hum(6); tell_(); isleSync('ask'); }
function stepOn(what, t) { // what the rest of the time becomes
  const z = nextBox(), s = from_(), e = z ? z.s : r5(S.now + 1); I.step = null;
  if (what === 'next' && z) { const n = z.e - z.s; S.boxes = S.boxes.filter(x => x !== z); pack({ ...z, s, e: s + n }, s); const g = S.boxes.filter(b => b.k !== 'pray' && b.e > s + TE && Math.abs(b.s - s) < 1 / 12).sort((a, b) => a.s - b.s)[0]; if (g) g.s = s; } // it keeps its length, and what comes after it stays where it is
  if (what === 'rest') S.boxes.push(put_(s, e, 'break')); if (what === 'other') S.boxes.push(put_(s, e, t.id, t.deep)); sortB(); tell_(); isleSync(what === 'free' ? 'small' : 'big');
}
function stepPick() { const all = TASKS.filter(t => !t.rest); isleOut(); other.classList.add('ask'); const shut_ = () => { other.classList.remove('ask'); hideSheet(card); };
  onCard = { x: () => { shut_(); isleSync('ask'); }, t: x => { shut_(); stepOn('other', task(x.dataset.id)); } }; swap(card, top_('What instead?', nextBox() ? `Until ${clock(nextBox().s)}` : '', 'Back') + `<div class="tasks">${all.map(t => taskBtn(t)).join('')}</div>`); }
function prayed() { const p = I.f.b; tickOn(p); isle.classList.add('tkd'); I.lock = true; I.undo = p.key; clearTimeout(I.u); setTimeout(() => { I.lock = false; isleSync('big'); I.u = setTimeout(() => { I.undo = null; isleSync('stay'); }, UNDO); }, calm() ? 60 : 640); }
function goingNow() { // the running box pauses, the phone goes silent, and the rest of the box follows
  const p = I.f.b, len = (S.who.len?.[ofK(p)] || LENS[ofK(p)]) / 60, s = min_(S.now), e = Math.min(Math.ceil((s + len) * 12 - 1e-6) / 12, Math.max(s + 1 / 60, endsAt(p))), b = cur(), left = b && b.k !== 'pray' ? r5(b.e - s) : 0; if (left) b.e = s;
  S.boxes.push(put_(s, e, 'away', 0, { n: p.n, k: 'pray', key: p.key, at: s, extra: 1, fix: 1 })); pack(left > .05 && kind(b) !== 'rest' ? restOf(b, e, left) : null, e); I.undo = null; S.remind = null; tell_(); isleSync('big');
}
const ISLE = { done: () => blockNow() ? endBlock('done') : prayed(), later: () => endBlock('later'), going: goingNow, next: () => stepOn('next'), free: () => stepOn('free'), rest: () => stepOn('rest'), other: stepPick, undo: stepBack, again: again_2, m: x => remindIn(+x.dataset.v), dial: () => { I.step = { ...I.step, was_: I.step.how, how: 'dial' }; isleSync('ask'); }, dback: () => { I.step = { ...I.step, how: I.step.was_ }; isleSync('ask'); }, dset: () => remindIn(I.dial.value), hold: () => {}, tick: () => { if (I.f.solo && I.undo) { const p = I.f.b; clearTimeout(I.u); I.undo = null; tickOff(p); return isleSync('stay'); } tickRow(); } };

/* the bubble follows the moment. A new task, a new Salah or its last ten minutes open it. Everything smaller only changes its shape */
function isleSync(how) {
  if (I.lock) return; const f = isleNow(), was = I.f, up = I.size && I.size !== 'dot'; if (!f) { I.f = null; clearTimeout(I.c); return isleOut(); }
  const same = was?.key === f.key, st = f.two?.stage, near = same && st === 'near' && was.two?.stage === 'open', gone = !up && same && (!how || how === 'stay');
  if ((f.last || f.call) && was?.key !== f.key && how !== 'small') chime();
  if (gone) { isleSay(f); if (near) { hum(20); return isleIn(f, 'small'); } return noteDraw(); } // it was swiped away. Only the last 30 minutes bring it back, small
  const first = f.last || f.call ? 'ask' : 'big'; if (!up) return isleIn(f, how === 'stay' || !how ? first : how); isleSay(f, !same); if (near) hum(20);
  isleTo(how === 'stay' || !how ? same ? I.size : first : how);
}

/* ---------- the sound of a Salah reminder. In the app it rings as an alarm, so a silent phone lets it through. A stand-in until the sounds are chosen ---------- */
function chime() { hum([30, 90, 30]); if (S.who?.chime === false) return;
  try { const c = chime.c ??= new (globalThis.AudioContext || webkitAudioContext)(), t = c.currentTime + .03; c.resume?.(); if (chime.b) { const n = c.createBufferSource(); n.buffer = chime.b; n.connect(c.destination); return n.start(); } [[587.33, 0], [739.99, .22], [880, .44]].forEach(([f, d]) => { for (const [m, v] of [[1, .16], [2, .035]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; o.connect(g).connect(c.destination); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + .02); g.gain.exponentialRampToValueAtTime(.0004, t + d + 1.7); o.start(t + d); o.stop(t + d + 1.8); } }); } catch {} }

/* ---------- the same checkbox in the app: on the day's page, in Now, and in the sheet of each Salah ---------- */
const ringOf = b => b.k === 'pray' && S.day === TODAY && boxOn() && b.s <= S.now + TE ? stageOf(salahs().find(p => p.key === b.key) || b) : '';
const ringNote = b => { const s = ringOf(b); return !s || s === 'block' ? null : s === 'done' ? 'Prayed' : s === 'late' ? `Time ended ${clock(endsAt(b))}` : S.remind?.key === b.key ? `Reminder ${clock(Math.floor(S.remind.at * 60 + 1e-6) / 60)}` : s === 'open' ? `Until ${clock(endsAt(b))}` : `${Math.max(1, Math.round((endsAt(b) - S.now) * 60))} min left`; };
function tickPage(b) {
  const p = salahs().find(q => q.key === b.key) || b, on = S.ticks[p.key] == null; if (on && blockNow()?.key === p.key) { endHere(p); return; }
  on ? tickOn(p) : tickOff(p); toast(on ? `${nameTick(p)} is ticked.` : `${nameTick(p)} is open again.`, on ? () => tickOff(p) : null);
}
function endHere(p) { // done in the app, in the middle of its box: the same question as on the bubble, on a sheet
  const back = keep_(), was = p.e, pray_ = S.pray; tickOn(p); p.e = Math.min(was, Math.max(p.s + 5e-7, min_(S.now))); S.pray = null; const z = nextBox(), undo = () => { delete S.ticks[p.key]; S.pray = pray_; back(); }; if (!z || z.s - S.now < .05 || S.now >= was - TE) { /* back late, the day has gone on, so there is nothing to choose */ refresh(); return toast(`${p.n} is ticked.`, undo); }
  const end = (w, k) => () => { closeSheet(); stepOn(w, k); again(); toast({ next: `${nameOf(z)} has started.`, free: `Free until ${clock(z.s)}.`, rest: `A break until ${clock(z.s)}.`, other: `${k?.n} until ${clock(z.s)}.` }[w], undo); };
  openSheet(top_(`${p.n} is ticked`, `You have ${dur(z.s - S.now)} until ${clock(z.s)}.`, '') + `<div class="stack">${z.k !== 'pray' ? `<button class="btn go" data-a="next">Start ${esc(nameOf(z))} now</button>` : ''}<div class="row"><button class="btn f" data-a="free">Free time</button><button class="btn f" data-a="rest">A break</button></div><button class="btn" data-a="other">Something else</button></div>`, {
    next: () => end('next')(), free: () => end('free')(), rest: () => end('rest')(), other: () => openSheet(top_('What instead?', `Until ${clock(z.s)}`) + `<div class="tasks">${TASKS.filter(k => !k.rest).map(k => taskBtn(k)).join('')}</div>`, { t: x => end('other', task(x.dataset.id))() }) });
}
/* "I'll pray later", said in the app: the same choices on a sheet */
function laterHere(p) {
  const back = keep_(), was = p.e, pray_ = S.pray; S.later[p.id] = S.now; p.e = Math.min(was, Math.max(p.s + 5e-7, min_(S.now))); S.pray = null; const goes = S.now < was - TE ? goOn(p, was) : cur(), undo = () => { delete S.later[p.id]; S.remind = null; S.pray = pray_; back(); }; tell_(); again(); if (laterEnd(p) < 5) return toast(goes ? `${nameOf(goes)} goes on.` : `${p.n} stays open.`, undo);
  const set = m => { S.remind = { key: p.key, at: S.now + m / 60 }; closeSheet(); tell_(); toast(`I’ll remind you of ${p.n} at ${clock(S.remind.at)}.`, undo); }; let d = null; const last = endsAt(p) - lastOf(p);
  const list = () => openSheet(top_('When should I remind you?', goes ? `${esc(nameOf(goes))} goes on.` : '', '') + `<div class="g3">${laterMins(p).map(m => `<button class="btn" data-a="m" data-v="${m}">${m} min</button>`).join('')}${laterEnd(p) > 5 ? '<button class="btn" data-a="dial">Other</button>' : ''}</div><p class="s" style="margin:14px 2px 10px">${S.now < last - TE ? `The last reminder comes at ${clock(last)} by itself.` : `You have until ${endWord(p)}.`}</p><button class="btn wide" data-a="x">Only the last one</button>`, { m: x => set(+x.dataset.v), dial: turn_ });
  const turn_ = () => { openSheet(top_('Remind me in', '', '') + '<div id="dl"></div><div class="row" style="margin-top:16px"><button class="btn f" data-a="b">Back</button><button class="btn go f" data-a="ok">Remind me</button></div>', { b: list, ok: () => set(d.value) }); d = new Dial($('#dl'), { value: Math.min(25, laterEnd(p)), max: laterEnd(p), at: v => 'at ' + clock(S.now + v / 60) }); }; list();
}
const tickLine = (p, a = 'data-tick') => { const s = stageOf(p); return `<button class="tkl${s === 'done' ? ' on' : ''}" ${a}="${p.key}" data-e="salah" aria-pressed="${s === 'done'}"><i class="rk2">${TICK}</i><b>${esc(nameTick(p))}</b><span class="num">${s === 'done' ? 'Prayed' : ringNote(p) || `Until ${clock(endsAt(p))}`}</span></button>`; };
pane.addEventListener('click', e => { const k = e.target.closest('[data-tick]')?.dataset.tick; if (k) { e.stopPropagation(); tickPage(salahs().find(p => p.key === k)); } }, true);
/* ---------- kept until the next Fajr ---------- */
const keepTicks = () => { globalThis.shellTicks?.(); if (own && live) store('dw-ticks', JSON.stringify({ day: TODAY, ticks: S.ticks, later: S.later, night: S.night, remind: S.remind })); };
function readTicks() { S.ticks = {}; S.later = {}; S.night = null; S.remind = null; if (!own || !live) return; try { const o = JSON.parse(store('dw-ticks') || 'null'); if (o?.day === TODAY) { S.ticks = o.ticks || {}; S.later = o.later || {}; S.night = o.night || null; S.remind = o.remind || null; } } catch {} }
{ const a = turnTo; turnTo = (...q) => { const i = salahs().find(p => p.key === 'I'), t = S.ticks.I, r = S.remind?.key === 'I' ? { key: 'I0', at: S.remind.at - 24 } : null, on = i && praying(S.who); a(...q); S.remind = on ? r : null; S.night = on ? { ...i, id: 'night', key: 'I0', s: i.s - 24, e: i.e - 24, at: i.at - 24 } : null; S.ticks = on && t != null ? { I0: t - 24 } : {}; S.later = {}; keepTicks(); }; }
/* a minute later a circle may have come, or its words have changed. Then the day is drawn again, and what is the same stays where it is */
{ let was = ''; const key = () => boxOn() ? salahs().map(p => ringOf(p) + (ringNote(p) || '')).join() : '', a = showTime; showTime = () => { a(); const k = key(); if (k === was) return; was = k; if (S.tab === 'today' && S.day === TODAY && ['plan', 'now'].includes(S.sub.today) && !inHand()) refresh(); }; }
