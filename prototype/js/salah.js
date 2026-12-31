/* ---------- Salah: a day held in place by the five prayers, only for those who want it ---------- */
/* routine.js works out the times. Here they stand on the day, and everything else makes room. S.who.salah switches it on. S.who.w is empty when
   someone uses the prayers without a ready routine. Two more fields of S.who belong to this file: len { F, Z, J, A, M, I } in minutes, and paused.
   A prayer box is a plan: it never reaches S.acts, and nothing counts it. Only today's ticks are kept, until the next Fajr. See ticks.js. */
const LENS = { F: 15, Z: 20, J: 30, A: 15, M: 15, I: 20 }, ofK = q => q.key === 'Z' && q.n !== Routine.NAME.Z ? 'J' : q.key, EPS_ = 1e-6;
const praying = who => !!who?.salah && !who.paused;

/* where a day's page begins: 0 for everyone, unless a night owl or Salah moves it. Times after midnight count on past 24, so 25 is 1:00 */
const startOf = {};
function startFor(who, list) {
  if (!who || !who.salah && !who.owl) return 0; const k = [who.w, who.p, !!who.owl, !!who.salah, who.city, who.asr, who.open, who.trip].join(); startOf[k] ??= Routine.pageStart(who);
  return Math.max(0, Math.min(startOf[k], ...list.map(b => Math.floor(b.s + EPS_)))); // a box that was already there earlier stays on its page
}
const dayFrom = (n = S.day) => startFor(S.who, S.plan[n] || []);
const sameDay = h => h < dayFrom() - EPS_ ? h + 24 : h; // a clock time, on the day being looked at
const dayWork = (n = S.day) => { const l = S.who ? S.plan[n].filter(b => b.s < 26) : []; return l.length ? [Math.floor(Math.min(...l.map(b => b.s))), Math.ceil(Math.max(...l.map(b => b.e)))] : WORK; }; // the hours in use get the room on the whole-day sheet
/* the end of the work, for a day that goes on into the evening. Without a routine it is the finish time, as before */
const worky = b => ['deep', 'shallow', 'none'].includes(kind(b)), lastWork = (l = S.boxes) => S.who && [...l].reverse().find(worky) || l.at(-1), workEnd = (l = S.boxes) => lastWork([...l].sort((a, b) => a.s - b.s))?.e ?? 0;
const finish = () => S.who ? Math.max(S.boxes.find(b => b.role === 'close')?.e ?? 0, workEnd()) || FIN : FIN;
const quietTill = () => S.who ? (S.plan[TODAY + 1] || []).filter(worky).reduce((m, b) => Math.min(m, b.s), 99) % 99 || 9 : 9;

/* the day's prayers as boxes, inside the page that begins at hour o */
function prayersOn(n, who, o = 0) {
  const at = (d, k) => { const q = Object.values(Routine.prayers(d, who)).find(p => p.key === k), l = who.len?.[ofK(q)]; return l ? { ...q, b: Math.ceil((q.at + l + who.walk) / 5 - EPS_) * 5 } : q; };
  return ['F', 'Z', 'A', 'M', 'I'].map(k => { let q = at(n, k), up = 0; if (q.a / 60 < o - EPS_) { q = at(n + 1, k); up = 1440; } return { id: 'pray' + n + k, s: r5((q.a + up) / 60), e: r5((q.b + up) / 60), t: null, deep: 0, n: q.n, role: k, k: 'pray', fix: 1, at: (q.at + up) / 60, key: k }; }).sort((a, b) => a.s - b.s);
}
/* a day's boxes with the prayers in place. A box that a prayer falls into splits around it. If one part would be under 30 minutes, the whole box goes to
   the longer side. A box that made room remembers its own place (own: where it was, and where it went), so it goes home when the prayer moves away */
function around(list, n, who) {
  const rest = []; for (const b of list.filter(b => b.k !== 'pray').sort((a, b) => a.s - b.s)) { const p = b.cut && rest.at(-1), w = b.own; if (p && p.id === b.from) { if (!p.home) p.e = r5(p.e + b.e - b.s); continue; } const { own, ...q } = b; rest.push(w && Math.abs(b.s - w[2]) + Math.abs(b.e - w[3]) < EPS_ ? { ...q, s: w[0], e: w[1], home: 1 } : w ? q : { ...b }); } rest.forEach(b => delete b.home); rest.sort((a, b) => a.s - b.s);
  if (!praying(who)) return rest; const o = startFor(who, rest), P = prayersOn(n, who, o), out = []; let t = o;
  for (const b of rest) {
    let len = b.e - b.s, x = Math.max(b.s, t), from = null; const work_ = worky(b), step = v => work_ ? Math.floor(v * 2 + EPS_) / 2 : r5(v);
    const put = (s, l) => { out.push(s === b.s && Math.abs(l - b.e + b.s) < EPS_ && !from ? b : { ...b, s: r5(s), e: r5(s + l), ...(!from ? { own: [b.s, b.e, r5(s), r5(s + l)] } : { id: from + '+' + out.length, from, part: 1, cut: 1 }) }); from = b.id; t = r5(s + l); };
    for (let i = 0; i < 9 && len > EPS_; i++) {
      const p = P.find(p => x < p.e - EPS_ && x + len > p.s + EPS_); if (!p) { if (x + len <= o + 24 + EPS_) put(x, len); break; } if (x >= p.s - EPS_) { x = p.e; continue; }
      if (!work_ && p.s - x >= Math.max(1 / 6, len / 2) - EPS_) { put(x, p.s - x); break; } // a meal or a break gets shorter
      const a = step(p.s - x); if (a >= .5 && len - a >= .5 - EPS_) { put(x, a); len = r5(len - a); x = p.e; } else if (!from && p.s - x >= len / 2 && p.s - len >= t - EPS_) x = p.s - len; else x = p.e;
    }
  }
  return [...out, ...P].sort((a, b) => a.s - b.s);
}
/* short nights are asked about, never decided by the app: a routine keeps the evening it had on the day it was accepted, until someone answers */
const asked = (who, n = TODAY) => who && who.short === 'auto' ? { ...who, short: who.salah && Routine.build(wd(n) > 4 ? n + 7 - wd(n) : n, who).sw ? 'short' : 'usual' } : who;
const readySalah = (n, who) => around(readyDay(n, asked(who)), n, who);
{ const base = useRoutine; useRoutine = (who, ...a) => { const back = base(asked(who, a[0]), ...a); for (const n of daysFrom(a[0] ?? TODAY)) S.plan[n] = around(S.plan[n], n, S.who); return back; }; }
/* new answers for the days to come. Ready days are made again, a day someone changed keeps their changes, and a box that stays the same box slides to its new time */
function applyWho(next) {
  const was = { who: S.who, plan: { ...S.plan } }, old = S.who, sig = l => l.filter(b => b.k !== 'pray').map(b => [b.s.toFixed(2), b.e.toFixed(2), b.role, b.t]).join('|'); S.who = next;
  for (const n of daysFrom(TODAY)) {
    const l = S.plan[n], ready = next?.w && n < TODAY + 28 && !S.mine?.[n] && old?.w && sig(l) === sig(readySalah(n, old)); if (!ready) { S.plan[n] = around(l, n, next); continue; }
    const id = new Map(l.map(b => [b.role, b.id])); S.plan[n] = readySalah(n, next).map(b => id.has(b.role) ? { ...b, id: id.get(b.role) } : b);
  }
  return () => { S.who = was.who; S.plan = was.plan; refresh(); };
}
const refresh = () => { if (S.tab === 'today' && S.sub.today === 'plan' && page && page.geometry().O === dayFrom()) { page.sync(); seasonNote(); } else go(S.tab, null, true); };

/* on the day page */
const prayNote = b => ringNote(b) ?? `Congregation ${clock(b.at)}`, prayLabel = b => `${b.n}, adhaan ${clock(b.s)}, congregation ${clock(b.at)}, back by ${clock(b.e)}. Opens its times.`;
const prayerAt = (s, e) => { const p = S.boxes.find(b => b.k === 'pray' && s < b.e - EPS_ && e > b.s + EPS_); return p ? `That runs into ${p.n}.` : ''; };
function stays(b, n) { hum(28); mv(n, [{ translate: '0 0' }, { translate: '0 4px' }, { translate: '0 0' }], 260, null); toast(`${b.n} stays at its time. Tap it to change your times.`); }

/* ---------- the times: one prayer from its box, all of them from the menu ---------- */
const mins5 = v => Math.round(v / 5) * 5, hm = m => clock(m / 60);
function congNow(n, who) { // every congregation as it stands on day n, so changing one leaves the others alone
  const P = Routine.prayers(n, { ...who, jum: false }), c = who.cong, fri = n + (4 - wd(n) + 7) % 7; return { F: P.F.at, Z: c?.Z ?? mins5(P.Z.at), J: c?.J ?? mins5(Routine.prayers(fri, { ...who, jum: true }).Z.at), A: P.A.at, I: P.I.at };
}
const clear_ = (n, who) => prayersOn(n, who, startFor(who, [])).every((q, i, l) => !i || l[i - 1].e <= q.s + EPS_); // two prayers may never run into each other
function setCong(who, n, k, m) { const next = { ...who, cong: { ...congNow(n, who), [k]: m }, typed: n }; return clear_(k === 'J' ? n + (4 - wd(n) + 7) % 7 : n, next) ? next : null; }
const stepRow = (l, s, k, v, a, b) => `<div class="row sp"><span class="f">${l}${s ? `<small>${s}</small>` : ''}</span><div class="step"><button data-a="${k}" data-v="-1" aria-label="${a}">−</button><b class="num" id="v${k}">${v}</b><button data-a="${k}" data-v="1" aria-label="${b}">+</button></div></div>`;
const swRow = (l, s, k, on) => `<div class="row sp"><span class="f">${l}${s ? `<small>${s}</small>` : ''}</span><button class="pill" role="switch" data-a="${k}" aria-checked="${!!on}" aria-pressed="${!!on}" aria-label="${l}">${on ? 'On' : 'Off'}</button></div>`;
const turnSw = (x, on) => { x.setAttribute('aria-pressed', !!on); x.setAttribute('aria-checked', !!on); x.textContent = on ? 'On' : 'Off'; }, nope = n => mv(n, [{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200), say_ = (n, t) => { if (n && n.textContent !== t) { n.textContent = t; roll(n); } };
function praySheet(b) {
  const n = S.day, key = b.key, k = ofK(b), me = () => S.boxes.find(q => q.k === 'pray' && q.key === key), start = Routine.times(n, S.who.city, S.who.asr)[key]; let undo = null;
  const len = () => S.who.len?.[k] || LENS[k], head = q => `${clock(q.s)} to ${clock(q.e)}, from the adhaan until you’re back`;
  const turn = (id, next) => { if (!next || !clear_(n, next)) return nope($('#v' + id)); const back = applyWho(next); undo ??= back; const q = me(); say_($('.top p', sheet), head(q)); say_($('#vc'), clock(q.at)); say_($('#vl'), len() + ' min'); say_($('#vw'), S.who.walk + ' min'); refresh(); };
  openSheet(top_(b.n, head(b), '') + (ringOf(b) ? tickLine(b, 'data-a="tk" data-k') : '') + `<div class="stack salah">${key === 'M' ? `<div class="row sp"><span class="f">Congregation<small>Right after the adhaan</small></span><b class="num" id="vc" style="font-weight:600;padding-right:24px">${clock(b.at)}</b></div>` : stepRow('Congregation', '', 'c', clock(b.at), '5 minutes earlier', '5 minutes later')}${stepRow('In the mosque', '', 'l', len() + ' min', '5 minutes shorter', '5 minutes longer')}${stepRow('The walk', 'One way, for all five', 'w', S.who.walk + ' min', '5 minutes shorter', '5 minutes longer')}</div>
    <p class="s" style="margin:14px 0 16px">${k === 'J' ? 'This counts for every Friday from now on.' : `This counts for ${b.n} on every day from now on.`} By calculation, ${k === 'J' ? 'Zuhr' : b.n} begins at ${hm(start)}. Your mosque’s own times always win.</p><div class="row"><button class="btn f" data-a="all">All Salah times</button><button class="btn go f" data-a="ok">Done</button></div>`, {
    tk: x => { const p = salahs().find(q => q.key === x.dataset.k); if (S.ticks[p.key] == null && blockNow()?.key === p.key) return endHere(p); S.ticks[p.key] == null ? tickOn(p) : tickOff(p); x.outerHTML = tickLine(p, 'data-a="tk" data-k'); },
    c: x => turn('c', setCong(S.who, n, k, Math.max(mins5(start) + 5, mins5(me().at * 60) + x.dataset.v * 5))), l: x => { const v = len() + x.dataset.v * 5; turn('l', v < 5 || v > 90 ? null : { ...S.who, len: { ...S.who.len, [k]: v } }); }, w: x => { const v = S.who.walk + x.dataset.v * 5; turn('w', v < 0 || v > 45 ? null : { ...S.who, walk: v }); },
    all: () => salahSheet(), ok: () => { closeSheet(); if (undo) toast(`${b.n} is updated.`, undo); }
  }, b);
}
/* the one line in the menu. Who never chose Salah sees this switch, and nothing else about it anywhere */
const salahRow = () => { const w = S.who, on = !!w?.salah; return `<div class="row sp" style="margin-top:8px"><span class="f">Salah times${on ? `<small style="display:block">${w.city}${w.paused ? ', paused' : ''}</small>` : ''}</span><div class="row">${on ? '<button class="pill" data-a="salx">Change</button>' : ''}<button class="pill" role="switch" data-a="sal" aria-label="Salah times" aria-checked="${on}" aria-pressed="${on}">${on ? 'On' : 'Off'}</button></div></div>`; };
const salahActs = {
  salx: () => salahSheet(),
  sal: () => { const w = S.who, on = !!w?.salah, back = applyWho(on ? w.w ? { ...w, salah: false, paused: false } : null : { ...(w || Routine.fresh()), salah: true, short: w?.short === 'short' ? 'short' : 'usual' }); go(S.tab, null, true); if (!on) return salahSheet(true); closeSheet(); toast('Salah times are off.', back); }
};
function salahSheet(fresh) {
  const n = TODAY, set = next => { applyWho(next); refresh(); }, asr = a => hm(Routine.times(n, S.who.city, a).A), w = S.who;
  const draw = () => { openSheet(top_('Salah times', 'Calculated. Your mosque’s own times win.', '') + `<div class="stack salah"><div class="row sp"><label for="sc" class="f">City</label><select class="in" id="sc">${Object.keys(Routine.CITY).map(c => `<option${c === S.who.city ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
    <div><p style="margin:4px 0 8px">Asr begins today</p><div class="row">${[['h', 'Hanafi'], ['s', 'Shafi’i, Maliki, Hanbali']].map(([v, l]) => `<button class="opt two" data-a="asr" data-v="${v}" aria-pressed="${S.who.asr === v}"><b class="num">${asr(v)}</b><small>${l}</small></button>`).join('')}</div></div>
    <button class="opt" data-a="own">Your mosque’s times<small>${S.who.cong ? 'Set by you' : 'Not set yet'}</small></button>
    ${stepRow('The walk', 'One way', 'w', S.who.walk + ' min', '5 minutes shorter', '5 minutes longer')}${swRow('Jumu’ah on Fridays', 'Takes the place of Zuhr', 'jum', S.who.jum !== false)}${swRow('A checkbox for each Salah', 'Each tick is kept until the next Fajr', 'bx', S.who.box !== false)}${S.who.box !== false ? swRow('Sound of the reminders', 'It rings on a silent phone too', 'chm', S.who.chime !== false) + (S.who.chime !== false ? volRow('al', 'How loud, also for alarms') : '') : ''}${S.who.w ? swRow('Dinner before Isha', 'For the short nights', 'din', S.who.short === 'short') : ''}${swRow('Pause for now', 'Your days go on without them', 'pau', S.who.paused)}</div><button class="btn go wide" style="margin-top:18px" data-a="ok">Done</button>`, {
    bx: x => { set({ ...S.who, box: S.who.box === false }); draw(); }, chm: x => { set({ ...S.who, chime: S.who.chime === false }); volOn() ? draw() : turnSw(x, S.who.chime); },
    asr: x => { set({ ...S.who, asr: x.dataset.v }); $$('[data-a=asr]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); }, own: () => mosqueSheet(draw), w: x => { const v = S.who.walk + x.dataset.v * 5, next = { ...S.who, walk: v }; if (v < 0 || v > 45 || !clear_(n, next)) return nope($('#vw')); set(next); say_($('#vw'), v + ' min'); },
    jum: x => { set({ ...S.who, jum: S.who.jum === false }); turnSw(x, S.who.jum); }, din: x => { set({ ...S.who, short: S.who.short === 'short' ? 'usual' : 'short', season: null }); turnSw(x, S.who.short === 'short'); }, pau: x => { set({ ...S.who, paused: !S.who.paused }); turnSw(x, S.who.paused); },
    ok: () => { closeSheet(); if (fresh) toast('Your days now make room for Salah.', () => { applyWho(w.w ? { ...w, salah: false } : null); refresh(); }); }
  }); volWire(sheet, draw); $('#sc').onchange = () => { set({ ...S.who, city: $('#sc').value, cong: null }); $$('[data-a=asr] b', sheet).forEach((b, i) => say_(b, asr('hs'[i]))); }; }; draw();
}
function mosqueSheet(back) {
  const n = TODAY, now = () => congNow(n, S.who), T = Routine.times(n, S.who.city, S.who.asr), P = [['F', 'Fajr', T.F], ['Z', 'Zuhr', T.Z], ['J', 'Jumu’ah', T.Z], ['A', 'Asr', T.A], ['I', 'Isha', T.I]].filter(q => q[0] !== 'J' || S.who.jum !== false), c = now(), own = !!S.who.cong;
  openSheet(top_('Your mosque’s times', 'When the congregation stands', '') + `<div class="stack salah">${P.map(([k, l, s]) => `<div class="row sp"><label for="m${k}" class="f">${l}<small class="num">${k === 'J' ? 'On Fridays' : `Begins at ${hm(s)}`}</small></label><label class="hour in"><b class="num">${hm(mins5(c[k]))}</b><input type="time" step="300" id="m${k}" data-k="${k}" value="${hhmm(mins5(c[k]) / 60)}"></label></div>`).join('')}<div class="row sp"><span class="f">Maghrib</span><span class="s">Right after the adhaan</span></div></div><p class="s" id="mw" aria-live="polite" style="margin:14px 0 16px">${own ? 'Change them when your mosque does. In between, Fajr, Asr and Isha move along with the adhaan.' : 'Until you change them, the congregation stands 15 minutes after the adhaan.'}</p><div class="row">${own ? '<button class="btn f" data-a="calc">Clear them</button>' : ''}<button class="btn go f" data-a="ok">Done</button></div>`, {
    calc: () => { applyWho({ ...S.who, cong: null, typed: null }); refresh(); back(); }, ok: () => back()
  });
  $$('[data-k]', sheet).forEach(i => { i.onclick = () => { try { i.showPicker?.(); } catch {} }; i.onchange = () => { const k = i.dataset.k, l = P.find(p => p[0] === k), [a, b] = i.value.split(':').map(Number), next = i.value && a * 60 + b >= l[2] && setCong(S.who, n, k, a * 60 + b); if (!next) { i.value = hhmm(mins5(now()[k]) / 60); nope(i); return say_($('#mw'), `${l[1]} has to fit between its own beginning and the next prayer.`); } say_(i.previousElementSibling, hm(a * 60 + b)); applyWho(next); refresh(); say_($('#mw'), `${l[1]} is set for every day from now on.`); }; });
}

/* ---------- the short nights of summer: one question, then the day changes, or it doesn't ---------- */
function season(n = TODAY) {
  const w = S.who; if (!praying(w) || !w.w) return null; const d = wd(n) > 4 ? n + 7 - wd(n) : n, B = s => Routine.build(d, { ...w, short: s }), usual = B('usual'), short = B('short'), have = w.short === 'short' ? 'short' : 'usual'; if (!usual.night) return null;
  const want = usual.night < 420 && short.sw ? 'short' : usual.night >= (have === 'short' ? 435 : 420) ? 'usual' : have; return want === have || w.season === want ? null : { want, usual, short };
}
function seasonNote() {
  const q = S.day === TODAY && S.tour < 0 ? season() : null, had = $('#season'); if (!q) { if (had) mv(had, [{ opacity: 1 }, { opacity: 0 }], 160, null).then(() => { const h = had.offsetHeight + 10; had.remove(); mv($('#pagew'), [{ transform: `translateY(${h}px)` }, { transform: 'none' }], 400, '--move'); }); return; } if (had) return;
  const n = el(`<button id="season"><span class="f"><b>${q.want === 'short' ? 'The nights are short now' : 'The nights are longer again'}</b><small>${q.want === 'short' ? 'Shall dinner move before Isha?' : 'Shall dinner go back after Isha?'}</small></span><u>See how</u></button>`); $('#sum').after(n); n.onclick = seasonSheet; mv(n, [{ opacity: 0 }, { opacity: 1 }], 260, null);
}
function seasonSheet() {
  const q = season(); if (!q) return; const s = q.want === 'short', a = s ? q.usual : q.short, b = s ? q.short : q.usual, at = (d, r) => { const x = d.o.find(y => y.role === r); return x ? hm(x.a) : 'None'; }, rest = d => { const x = d.o.find(y => y.role === 'rest'); return x ? dur((x.b - x.a) / 60) : 'None'; };
  openSheet(top_(s ? 'The nights are short now' : 'The nights are longer again', s ? `With dinner after Isha, about ${dur(a.night / 60)} are left for sleep.` : 'There’s time again for dinner after Isha.', '') + `<table class="tbl num"><tr><th></th><th>Now</th><th>${s ? 'Dinner first' : 'After Isha'}</th></tr>${[['Dinner', at(a, 'dinner'), at(b, 'dinner')], ['Isha', at(a, 'I'), at(b, 'I')], ['Rest after Zuhr', rest(a), rest(b)], ['Sleep at night', dur(a.night / 60), dur(b.night / 60)]].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
    <div class="stack" style="margin-top:16px"><button class="btn go" data-a="yes">${s ? 'Put dinner before Isha' : 'Put dinner after Isha'}</button><button class="btn" data-a="no">Keep my evening as it is</button></div><p class="s" style="margin-top:12px">You can change this any time, in the menu under Salah times.</p>`, {
    yes: () => { const back = applyWho({ ...S.who, short: q.want, season: null }); closeSheet(); refresh(); toast(s ? 'Dinner now comes before Isha.' : 'Dinner now comes after Isha.', back); }, no: () => { S.who = { ...S.who, season: q.want }; closeSheet(); seasonNote(); }
  });
}

/* ---------- the adhaan: work closes, whatever it was. One line on where you stopped, and nothing else is asked ---------- */
/* quiet from the adhaan until you say you're back. No task, break card or to-do may come up while this gives a prayer. moment() asks it first */
const prayerOn = (t = S.now) => {
  if (!praying(S.who)) return null; const l = (S.plan[TODAY] || []).filter(b => b.k === 'pray' && b.s <= t + EPS_), p = l.sort((a, b) => a.s - b.s).at(-1);
  return p && (t < p.e - EPS_ || S.pray?.p === p.id && S.tour < 0) ? p : null;
};
const hush = p => toast(`It’s quiet for ${p.n} until you’re back.`);
const afterPrayer = t => Math.max(t, ...S.boxes.filter(b => b.k === 'pray' && b.e <= S.now + EPS_).map(b => b.e)); // time spent praying belongs to no box
const running = p => S.boxes.find(b => worky(b) && b.s < p.s - EPS_ && Math.abs(b.e - p.s) < EPS_), restOfIt = (p, id) => S.boxes.find(b => b.part && b.s >= p.e - EPS_ && b.from === id);
function adhaan() {
  const p = cur(); if (p?.k !== 'pray') return; const b = running(p); isleOut(); other.classList.add('ask'); hum(30);
  onCard = { ok: () => { const line = $('#sl')?.value.trim() || ''; if (b) { S.now = p.s; record(b); const a = S.acts.at(-1); if (line && a) S.lines[a.s] = line; } S.pray = { id: b?.id, line, p: p.id }; leave('Paused.', 'now'); } };
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:28px;margin:2px 0 4px">${p.n}</h2><p>${b ? `${esc(nameOf(b))} pauses here. ` : ''}The congregation is at ${clock(p.at)}.</p>${b ? '<input class="in" id="sl" style="margin-top:18px" placeholder="Where did you stop?" aria-label="Where did you stop?" autocomplete="off" enterkeyhint="done">' : ''}<button class="btn go wide" style="margin-top:12px" data-a="ok">${b ? 'Pause here' : 'Go'}</button>`);
}
async function adhaanNow() { const me = ++run; openOther(); await wait(calm() ? 200 : 800); if (me === run && cur()?.k === 'pray') { S.pray = { id: running(cur())?.id, line: '', p: cur().id }; hum([60, 120, 60]); isleIn(isleSalah(cur())); } } // the bubble at the adhaan, or later in the prayer
function prayNow(p) { // Now, while you're away
  const r = S.pray?.id && restOfIt(p, S.pray.id), line = S.pray?.line; pane.innerHTML = `<div data-e="top"><p class="nk">Paused for prayer</p><h2 style="font-size:28px">${p.n}</h2><p style="margin-top:6px"><span class="big num">${clock(p.at)}</span> <span class="s" style="font-size:16px">congregation</span></p></div>`
    + (r || line ? `<div class="chg" data-e="wait"><h3>${r ? `${esc(nameOf({ ...r, part: 0 }))} waits` : 'Where you stopped'}</h3><p style="margin-bottom:0">${line ? esc(line) : `${dur(r.e - r.s)} left`}</p></div>` : '')
    + `<button class="btn go wide" data-e="acts" data-o="back" style="margin-top:${r || line ? 4 : 22}px">${boxOn() ? 'Done with Salah' : 'I’m back'}</button>${boxOn() ? '<button class="btn wide" data-e="ltr" data-o="later" style="margin-top:10px">I’ll pray later</button>' : ''}<p class="s" data-e="or" style="margin:14px 2px 0">The phone stays quiet until then.${boxOn() ? ` You have until ${endWord(p)}. A tick is kept on this phone until the next Fajr.` : ''}</p>`;
  pane.onclick = e => { const o = e.target.closest('[data-o]')?.dataset.o; if (!o) return; if (!boxOn()) return backFrom(p, r, line); if (o === 'back') return endHere(p); laterHere(p); };
}
const backNow = () => { const p = prayerOn(); if (p) backFrom(p, S.pray?.id && restOfIt(p, S.pray.id), S.pray?.line, true); }; // said on the bubble, so nothing more is asked
function backFrom(p, rest, line, quick) { // the rest of your box, or what comes next
  const was = S.now, pray_ = S.pray, now_ = follows() ? r5(S.now) : Math.max(S.now, p.e), next = sortB().find(b => b.k !== 'pray' && b !== rest && b.s >= p.e - EPS_), undo = () => { S.now = was; S.pray = pray_; }; // an example moves on to the end of the prayer. By the clock, the prayer ends when you are back
  const take = b => { const back = keep_(), q = S.boxes.find(x => x.id === p.id); if (!follows()) S.now = now_; else if (q && S.now < q.e) q.e = Math.max(q.s + 1 / 60, S.now); S.pray = null; if (b && b.s > now_ + EPS_) { S.boxes = S.boxes.filter(x => x !== b); pack({ ...b, s: now_, e: r5(now_ + b.e - b.s) }, now_); } closeSheet(); again(); roll($('[data-e=top]', pane)); toast(b ? `${nameOf({ ...b, part: 0 })} ${b === rest ? 'goes on' : 'is next'}.` : 'Welcome back.', () => { undo(); back(); }); };
  if (quick || !rest || !next || next.s - p.e > 2) return take(rest || (next && next.s - p.e < 1 / 12 ? next : null));
  openSheet(top_('Welcome back', '', '') + `<div class="stack"><button class="opt long" data-a="rest"><span class="f">Go on with ${esc(nameOf({ ...rest, part: 0 }))}<small>${line ? esc(line) : `${dur(rest.e - rest.s)} left`}</small></span></button><button class="opt long" data-a="next"><span class="f">Start ${esc(nameOf(next))}<small>${dur(next.e - next.s)}${worky(rest) ? ', and the rest comes after it' : ''}</small></span></button></div>`, { rest: () => take(rest), next: () => take(next) });
}

/* ---------- moments to try ---------- */
const MOSQUE = { w: { F: 380, Z: 810, J: 820, A: 960, I: 1155 }, s: { F: 270, Z: 810, J: 820, A: 1050, I: 1275 } }; // one made-up mosque, winter and summer
function salahDay(n, h, more = {}, c = n > 90 && n < 270 ? 's' : 'w') {
  reset(h, n); useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true, short: 'usual', cong: MOSQUE[c], typed: n, ...more });
  S.acts = S.boxes.filter(b => b.k !== 'pray' && b.s < h).map(b => ({ s: b.s, e: Math.min(b.e, h), t: b.t, n: b.n, deep: b.deep, role: b.role, k: b.k, c: b.c })); S.lines = {}; go('today', 'plan', true);
}
function adhaanDay() { // deep work that Zuhr falls into: planned in two parts, and the first one is running
  salahDay(11, 13.25); const l = S.boxes.filter(b => !['msg', 'lunch', 'pm', 'pm2', 'msg2'].includes(b.role)), a = box(11.75, 13.25, 'web', 1), z = S.boxes.find(b => b.key === 'Z').e;
  S.boxes = [...l, box(10 + 11 / 12, 11 + 5 / 12, 'small'), a, { ...box(z, z + .5, 'web', 1), from: a.id, part: 1 }, { ...box(z + .5, z + 1, 'lunch') }, box(z + 1, z + 1.5, 'calls')]; sortB(); S.acts = S.acts.filter(q => q.s < 10.9).concat({ s: 10 + 11 / 12, e: 11 + 5 / 12, t: 'small', n: null, deep: 0 }); go('today', 'plan', true);
}
MOMENTS.push(['A winter day with Salah', () => salahDay(11, 8.75)], ['A Friday with Jumu’ah', () => salahDay(8, 11)], ['A summer day with Salah', () => salahDay(182, 7.5, { short: 'short' })], ['The nights get short', () => salahDay(182, 7.5)], ['The adhaan in the middle of deep work', () => { adhaanDay(); adhaanNow(); }], ['During Salah', () => { adhaanDay(); S.now = 13.55; adhaanNow(); }]);
