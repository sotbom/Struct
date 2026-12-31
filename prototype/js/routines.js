/* ---------- your routine: a finished day to read, five others to compare, and what happens when you change a box ---------- */
/* dayCard(n, who) is a finished day as a list, routineSheet() opens Your routine, routineAsk(b, how) asks "Just today" or "Every day like this" */
const Rm = m => clock((((m % 1440) + 1440) % 1440) / 60), Rl = m => dur(m / 60), isWork = x => x.k === 'deep' || x.k === 'work';
const rGroup = who => who.w === 'emp' ? [3, 4, 6] : [1, 2, 5], rAsked = who => Routine.kindOf({ ...who, ...who.ask }); // the routine the answers lead to, also after another one was picked
const R_OPEN = { own: [600, 1080], emp: [540, 1020] }; // a shop or studio opens at 10:00, an office at 9:00, until the person says otherwise
/* the same person on another of the six. The answers stay in ask, so the suggestion can always be found again */
function whoFor(r, who) {
  const emp = r === 3 || r === 4 || r === 6, same = emp === (who.w === 'emp'), out = r === 2 || r === 4, w = emp ? 'emp' : who.w === 'biz' ? 'biz' : 'free', p = out ? (who.p === 'both' ? 'both' : 'site') : r > 4 && same ? who.p : 'home';
  return { ...who, self: undefined, w, p, owl: r > 4, open: same && (who.p !== 'home' || w === 'emp') ? who.open : emp ? R_OPEN.emp : R_OPEN.own, adj: r === Routine.kindOf(who) ? who.adj : {}, ask: who.ask || { w: who.w, p: who.p, owl: who.owl } };
}
/* the days worth showing: an ordinary one, and one more for each thing that makes a day different */
function rDays(who) {
  const next = f => { for (let n = TODAY; n < TODAY + 366; n++) if (Routine.wday(n) < 5 && f(n)) return n; return 4; }, fri = n => Routine.wday(n) === 4, plain = n => !who.salah || !fri(n), l = who.p === 'both' ? [['On site', next(n => plain(n) && Routine.siteOn(who, n))], ['At home', next(n => plain(n) && !Routine.siteOn(who, n))]] : [['Most days', next(plain)]];
  if (who.salah && who.jum !== false) l.push(['Friday', next(fri)]); return l;
}
const rFacts = (q, who) => { const d = q.o.find(x => x.k === 'deep'), z = q.r === 5 && who.p === 'home' ? q.o.filter(isWork).at(-1) : q.o.find(x => x.role === 'close') || q.o.filter(isWork).at(-1), s = q.sleep; return [['Deep work at', d ? Rm(d.a) : 'None'], ['Work ends', z ? Rm(z.b) : 'None'], ['Sleep', s ? `${Rm(s[0])} to ${Rm(s[1])}` : '']]; };
const factsHtml = (q, who) => rFacts(q, who).map(([l, v]) => `<span><small>${l}</small><b>${v}</b></span>`).join('');
/* why this day, in plain words */
function routineWhy(who, n = rDays(who)[0][1]) {
  const q = Routine.build(n, who), s = who.salah, biz = who.w === 'biz', d1 = q.o.find(x => x.role === 'd1'), quiet = q.o.find(x => x.role === 'd2'), lunch = q.o.find(x => x.role === 'lunch');
  if (q.r === 1) return s ? `Your work sits between the prayers. ${biz ? 'The deep session comes after Fajr, then people and messages' : 'Both deep sessions come after Fajr'}, lighter work comes after Zuhr, and Asr ends the workday.` : biz ? 'You set your own hours, so one deep session comes first. After that, people and messages get two blocks, because staff and customers need more of your day.' : 'You set your own hours, so both deep sessions come first, while your mind is fresh. Messages wait until noon.';
  if (q.r === 2) return `Once you open, people need you. So ${d1 ? 'the deep session comes before you leave, and ' : ''}one quiet hour comes ${quiet && lunch && quiet.a < lunch.a ? 'before' : 'after'} lunch.${s ? ' Work pauses at every adhaan.' : ''}`;
  if (q.r === 3) return `Your hours are fixed, so one deep session opens the morning and one opens the afternoon.${s ? ' Zuhr sits in the lunch break, and work pauses for Asr when it falls inside your hours.' : ' Messages and meetings fill the time between.'}`;
  if (q.r === 4) return `Your hours are fixed, so both deep sessions sit inside them.${s ? ' Travel waits when an adhaan would fall on the way.' : ' Travel has its place on both sides, and the evening stays free.'}`;
  if (q.r === 5) return who.p === 'home' ? `You think best at night. Lighter work fills the afternoon, and ${biz ? 'the deep session comes' : 'both deep sessions come'} after ${s ? 'Isha' : 'dinner'}.` : `You think best at night, but your day has opening hours. So people come first, and deep work waits until after ${s ? 'Isha' : 'dinner'}.`;
  return `You think best late, so messages and meetings come first. Deep work at your job starts at ${Rm(d1?.a ?? 900)}, and the evening has a session for your own projects.`;
}
/* what comes with it, by the kind of work. Nobody but an employee gets a rule about messages */
const rNotes = (who, q) => [
  who.w === 'emp' ? 'Messages and meetings have their own blocks, so they stay out of deep work.' : who.w === 'biz' ? 'People and messages have their own blocks. Looking in between is fine.' : 'Client messages have two blocks. Looking in between is fine.',
  q.o.filter(x => x.k === 'deep').length > 1 && 'At first, only the first deep session counts toward your day. The second is a bonus.',
  who.salah ? 'The times move with the prayers, a little every day. Weekends keep only the prayers, and the rest is yours.' : 'Weekends stay empty, so they’re yours to fill.'].filter(Boolean);

/* a day as a list. Work is a box in its color, everything else is quiet words */
const rTall = x => isWork(x) ? 44 + Math.min(150, x.b - x.a - 30) * .22 : x.k === 'pray' ? 40 : 34;
function rRows(q) {
  const l = q.o.map(x => ({ ...x })); q.parts.forEach(([a, b], i) => l.push({ a, b, n: i ? 'Sleep again' : 'Sleep', k: 'zz', role: 'zz' + i })); l.sort((x, y) => x.a - y.a);
  return l.flatMap((x, i) => { const y = l[i + 1], g = y ? y.a - x.b : 0; return g >= 30 && x.k !== 'zz' ? [x, { a: x.b, b: y.a, n: `${Rl(g)} free`, k: 'gap', role: 'gap' + i }] : [x]; });
}
const rowHtml = x => { const w = isWork(x), k = w ? 'wk' : x.k === 'pray' ? 'pr' : x.k === 'gap' ? 'gp' : 'qt'; return `<li class="rr ${k}" data-r="${x.role}" style="min-height:${Math.round(rTall(x))}px${w ? `;--c:${toneN(x.n, HUES[colorOf(x)])}` : ''}"><time>${x.k === 'gap' ? '' : Rm(x.a)}</time><div class="${w ? 'bx ' + (x.k === 'deep' ? 'deep' : 'shallow') : 'rq'}"><i></i><span>${esc(x.n)}</span><small>${x.k === 'gap' ? '' : x.k === 'zz' ? 'until ' + Rm(x.b) : Rl(x.b - x.a)}</small></div></li>`; };
const rList = q => `<ul class="rl num">${rRows(q).map(rowHtml).join('')}</ul>`;
const dayCard = (n, who) => { const q = Routine.build(n, who); return `<div class="rcard"><div class="rf num">${factsHtml(q, who)}</div>${rList(q)}</div>`; };
/* a day as a strip of 24 hours, from midnight to midnight. What crosses midnight shows at both ends */
function rStrip(q) {
  const cut = (x, k, c) => { const a = ((x.a % 1440) + 1440) % 1440, len = x.b - x.a, bit = (s, l) => `<i class="${k}" data-r="${x.role}" style="left:${(s / 14.4).toFixed(2)}%;width:${(l / 14.4).toFixed(2)}%${c ? ';--c:' + c : ''}"></i>`; return a + len > 1440 ? bit(a, 1440 - a) + bit(0, a + len - 1440) : bit(a, len); };
  return `<div class="rs" aria-hidden="true">${q.parts.map(([a, b], i) => cut({ a, b, role: 'zz' + i }, 'zz')).join('')}${q.o.map(x => isWork(x) ? cut(x, 'bx ' + (x.k === 'deep' ? 'deep' : 'shallow'), toneN(x.n, HUES[colorOf(x)])) : cut(x, x.k === 'pray' ? 'pr' : x.role === 'rest' ? 'zz' : 'qt')).join('')}</div>`;
}

/* ---------- the screen. A card in the list and the finished day are one thing: its strip unfolds into the rows of the day, and folds back */
const rout = el('<section class="full" id="rout" aria-label="Your routine"><i id="rcover"></i><div class="rp"></div><div class="rd"></div><div id="rfoot"></div></section>'); $('#toast').before(rout); rout.inert = true;
const RT = { y: new Spring(1, SP.move, .002), p: new Spring(0, SP.move, .002), run: false, who: null, base: null, r: 0, day: 0, all: false, map: null };
const rPick = $('.rp', rout), rDay = $('.rd', rout), rFoot = $('#rfoot');
function rFlow() { if (RT.run) return; RT.run = true; flow(dt => { const a = RT.y.step(dt), b = RT.p.step(dt); rDraw(); if (a || b) return true; RT.run = false; rRest(); return false; }); }
function rRest() { if (rout.inert) { rout.classList.remove('on'); return; } const day = RT.p.to === 1; rPick.style.visibility = day ? 'hidden' : ''; rDay.style.visibility = day ? '' : 'hidden'; RT.map?.forEach(m => { m.n.style.transform = m.n.style.opacity = ''; m.src && (m.src.style.visibility = ''); }); $$('time,.rr span,.rr small,.fade', rDay).forEach(n => { n.style.opacity = ''; }); $('#rcover').style.visibility = 'hidden'; rFoot.style.transform = day ? '' : 'translateY(110px)'; rFoot.inert = !day; RT.map = null; }
function rDraw() {
  rout.style.transform = RT.y.x ? `translateY(${(RT.y.x * 100).toFixed(2)}%)` : ''; const M_ = RT.map; if (!M_) return; const p = RT.p.x, q = 1 - p, in_ = a => Math.max(0, Math.min(1, (p - a) / (.96 - a))).toFixed(2), late = in_(.55), last = in_(.8);
  for (const m of M_) { m.n.style.transform = `translate(${(m.x * q).toFixed(1)}px,${(m.y * q).toFixed(1)}px) scale(${(1 + (m.sx - 1) * q).toFixed(4)},${(1 + (m.sy - 1) * q).toFixed(4)})`; if (m.lone) m.n.style.opacity = last; if (m.fill) m.fill.style.opacity = Math.max(0, Math.min(1, q * 1.4)).toFixed(2); }
  for (const n of RT.soft) n.style.opacity = late; for (const n of RT.still) n.style.opacity = last; // words that don't travel wait until the title and the rows have passed
  const c = $('#rcover').style, A = RT.A, B = RT.B, z = k => (A[k] + (B[k] - A[k]) * p).toFixed(1); c.transform = `translate(${z('x')}px,${z('y')}px)`; c.width = z('w') + 'px'; c.height = z('h') + 'px'; c.opacity = Math.max(0, Math.min(1, p * 5)).toFixed(2); c.borderRadius = (18 * Math.max(0, q)).toFixed(1) + 'px'; rFoot.style.transform = `translateY(${((1 - Math.min(1, p)) * 110).toFixed(1)}px)`;
}
/* the places are read once, before anything moves */
function rMorph(to) {
  rDay.style.pointerEvents = to ? '' : 'none';
  if (RT.map) { RT.p.go(to); return rFlow(); } const card = $(`.rc[data-r="${RT.r}"]`, rPick); rPick.style.visibility = rDay.style.visibility = '';
  if (!card || calm()) { RT.p.set(to); rRest(); return mv(to ? rDay : rPick, [{ opacity: 0 }, { opacity: 1 }], 200, null); }
  const o = rout.getBoundingClientRect(), at = n => { const b = n.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; }; if (!to) { const c = at(card), z = at(rPick); if (c.y < z.y + 60 || c.y + c.h > z.y + z.h - 20) rPick.scrollTop += c.y - z.y - 90; }
  const pair = (n, src, whole) => { const a = at(src), b = at(n); return { n, src, x: a.x - b.x, y: a.y - b.y, sx: whole ? 1 : a.w / b.w, sy: whole ? 1 : a.h / b.h }; }, map = [];
  const t0 = $('.rt', card), t1 = $('.rt', rDay), t = pair(t1, t0, true); t.sx = t.sy = 17 / 25; map.push(t, pair($('.rf', rDay), $('.rf', card), true));
  for (const row of $$('.rr', rDay)) { const l = $$(`.rs [data-r="${row.dataset.r}"]`, card).sort((a, b) => b.offsetWidth - a.offsetWidth), n = row.children[1]; if (l[0]) map.push({ ...pair(n, l[0]), fill: row.matches('.qt,.pr') ? n.firstChild : null }); else map.push({ n: row, src: null, x: 0, y: -14, sx: 1, sy: 1, lone: true }); }
  map.forEach(m => { if (m.src) m.src.style.visibility = 'hidden'; }); RT.soft = $$('.rr span,.rr small', rDay); RT.still = $$('time,.fade', rDay); RT.A = at(card); RT.B = { x: 0, y: 0, w: o.width, h: o.height }; RT.map = map; $('#rcover').style.visibility = 'visible'; RT.p.set(to ? 0 : 1); RT.p.go(to); rDraw(); rFlow();
}
function rDrawPick() {
  const base = RT.base, sug = S.who || RT.asked ? rAsked(base) : 0, mine = S.who && !S.who.self ? Routine.kindOf(S.who) : 0, fit = [...new Set([sug, mine, ...rGroup({ ...base, ...base.ask })])].filter(Boolean), l = RT.all || !sug ? [...new Set([...(sug ? fit : []), 1, 2, 3, 4, 5, 6])] : fit;
  rPick.innerHTML = `<div class="rtop"><h2>${sug ? 'Pick a day to live by' : 'Which day is like yours?'}</h2><button class="link" data-a="x">Close</button></div><p class="s">Each strip runs from midnight to midnight. Gray is sleep, solid is deep work, an outline is shallow.</p>`
    + l.map(r => { const w = whoFor(r, base), n = rDays(w)[0][1], q = Routine.build(n, w); return `<button class="rc" data-a="r" data-r="${r}"><span class="row sp"><b class="rt">${Routine.TITLE[r]}</b>${r === mine ? '<em>In use</em>' : r === sug ? '<em>Suggested</em>' : ''}</span><span class="rf num">${factsHtml(q, w)}</span>${rStrip(q)}<span class="rax num" aria-hidden="true"><span>6:00</span><span>12:00</span><span>18:00</span></span></button>`; }).join('') + (l.length < 6 ? '<button class="btn wide" data-a="all">Show all six</button>' : '') + (!sug && typeof Setup !== 'undefined' ? '<button class="btn wide" data-a="ask">Answer four questions instead</button>' : '');
}
/* the finished day: why, the day itself, and what was changed in it */
function rDrawDay() {
  const who = RT.who, d = rDays(who), n = (d[RT.day] || d[0])[1], q = Routine.build(n, who), used = S.who && !S.who.self && Routine.kindOf(S.who) === q.r, ch = used ? rChanges() : [];
  rDay.innerHTML = `<div class="rtop fade"><span class="s">${used ? 'Your routine' : S.who || RT.asked ? 'A ready day for you' : 'A ready day'}</span>${used && !RT.from ? '<button class="link" data-a="x">Close</button>' : '<button class="link" data-a="back">All days</button>'}</div><h2 class="rt">${Routine.TITLE[q.r]}</h2><p class="why fade">${routineWhy(who, n)}</p><div class="rf num">${factsHtml(q, who)}</div>`
    + (ch.length ? `<div class="chg fade"><h3>You changed</h3><p class="s">${ch.join('<br>')}</p><button class="btn wide" data-a="undo">Back to the suggested day</button></div>` : '') + (d.length > 1 ? `<div class="row w fade rv">${d.map(([l], i) => `<button class="pill" data-a="d" data-i="${i}" aria-pressed="${i === RT.day}">${l}</button>`).join('')}</div>` : '')
    + rList(q) + `<div class="fade rn">${rNotes(who, q).map(t => `<p class="s">${t}</p>`).join('')}</div>`;
  rFoot.innerHTML = used ? '<button class="btn wide" data-a="pick">Pick another day</button>' : '<button class="btn go wide" data-a="use">Use this day</button>';
}
function rDaySwap(i) { // another day of the same routine: each row glides to where it is now
  const at = new Map($$('.rr', rDay).map(r => [r.dataset.r, r.getBoundingClientRect().top])), y = rDay.scrollTop, t = $$('.rf b', rDay).map(b => b.textContent); RT.day = i; rDrawDay(); rDay.scrollTop = y;
  for (const r of $$('.rr', rDay)) { const a = at.get(r.dataset.r), d = a === undefined ? 0 : a - r.getBoundingClientRect().top; if (a === undefined) mv(r, [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], 300, '--move', 60); else if (Math.abs(d) > 1) mv(r, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], 400, '--move'); } $$('.rf b', rDay).forEach((b, j) => b.textContent !== t[j] && roll(b));
}
/* opens on the day in use, or on the list when there's none yet */
function routineSheet(who = S.who) {
  RT.asked = !!who; RT.base = who || { ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: false }; RT.who = RT.base; RT.r = Routine.kindOf(RT.base); RT.day = 0; RT.all = false; RT.from = false; RT.map = null; rDrawPick(); if (who?.self) who = null; /* a day built by hand has no routine to show, so the list comes first */ if (who) rDrawDay(); else rDay.innerHTML = rFoot.innerHTML = '';
  RT.p.set(who ? 1 : 0); rDay.style.pointerEvents = who ? '' : 'none'; rPick.scrollTop = rDay.scrollTop = 0; const on = rout.classList.contains('on'); rout.classList.add('on'); rout.inert = false; rRest(); if (!on) RT.y.set(1); if (calm()) mv(rout, [{ opacity: 0 }, { opacity: 1 }], 160, null); RT.y.go(0); rFlow();
}
const closeRoutine = () => { rout.inert = true; RT.y.go(1); rFlow(); };
rout.onclick = e => {
  const b = e.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return; if (a === 'x') return closeRoutine(); if (a === 'd') return rDaySwap(+b.dataset.i);
  if (a === 'all') { const y = rPick.scrollTop, had = $$('.rc', rPick).map(n => n.dataset.r); RT.all = true; rDrawPick(); rPick.scrollTop = y; return appear($$('.rc', rPick).filter(n => !had.includes(n.dataset.r)), 40); }
  if (a === 'r') { const same = RT.map && RT.r === +b.dataset.r; if (same) return rMorph(1); if (RT.map) { RT.p.set(0); rRest(); } /* another card, tapped while one still folds */ RT.r = +b.dataset.r; RT.who = S.who && !S.who.self && RT.r === Routine.kindOf(S.who) ? S.who : whoFor(RT.r, RT.base); RT.day = 0; RT.from = true; rDrawDay(); rDay.scrollTop = 0; return rMorph(1); }
  if (a === 'pick' || a === 'back') { RT.from = true; return rMorph(0); }
  if (a === 'use') { closeSheet(); const was_ = S.rep && Repeat.set(null), back_ = useRoutine(RT.who, TODAY, 28, true), back = () => { back_(); was_?.(); }, n = daysFrom(TODAY).find(d => S.plan[d].some(x => x.role)) ?? TODAY; keepWho(); closeRoutine(); S.day = n; S.at = S.plan[n].find(x => x.k !== 'pray')?.s ?? null; go('today', 'plan', true); toast(n === TODAY ? 'Your days are ready.' : `Ready from ${FULL[wd(n)]} ${dname(n)} on. Days you planned stay.`, () => { back(); keepWho(); S.day = TODAY; go('today', 'plan', true); }); }
  if (a === 'undo') { closeRoutine(); closeSheet(); suggested(); } if (a === 'ask') { closeRoutine(); closeSheet(); Setup.start(); }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !rout.inert) closeRoutine(); });

/* ---------- changing it ---------- */
const lower = s => s[0].toLowerCase() + s.slice(1), rName = role => Routine.build(rDays(S.who)[0][1], { ...S.who, adj: {} }).o.find(x => x.role === role)?.n || 'A box';
const rMoved = (n, a) => a.off ? `${n} is left out` : [a.d && `${n} starts ${Rl(Math.abs(a.d))} ${a.d > 0 ? 'later' : 'earlier'}`, a.len && `${a.d ? 'it' : n} takes ${Rl(a.len)}`].filter(Boolean).join(', and ');
const rChanges = () => [...Object.entries(S.who.adj || {}).map(([r, a]) => rMoved(rName(r), a) + '.'), ...(S.mine[TODAY] && S.plan[TODAY].some(b => b.role) ? ['Some boxes are different today only.'] : [])];
function refill(who) { // every day to come that the person hasn't changed, and a way back
  const was = { who: S.who, plan: { ...S.plan }, mine: { ...S.mine } }; S.who = who; for (let n = TODAY; n < TODAY + 28; n++) if (!dayPlanned(n) && S.plan[n].some(b => b.role)) dayAnew(n, who); keepWho(); routineSeen(); rShow(); return () => { S.who = was.who; S.plan = was.plan; S.mine = was.mine; keepWho(); routineSeen(); rShow(); };
}
const keepWho = () => { if (typeof own === 'boolean' && own && S.who) store('dw-who', JSON.stringify(S.who)); }; // on the person's own days the answers are kept on the phone, never on the sample's
const rShow = () => { if (S.tab === 'today' && S.sub.today === 'plan') page?.sync(); else go(S.tab, null, true); };
function suggested() { const m = { ...S.mine }, back = (delete S.mine[TODAY], refill({ ...S.who, adj: {} })); toast('Back to the suggested day.', () => { back(); S.mine = m; }); }
/* What each day looked like when the routine or the person last settled it. A box that differs afterwards was changed by hand,
   from the page, a sheet or the keyboard, and only then a question comes */
let seenDays = new Map(), seenPlan = null;
function routineSeen(only) { seenPlan = S.plan; if (!only || !S.who) seenDays = new Map(); if (!S.who) return; for (const n of only != null ? [only] : Array.from({ length: 28 }, (_, i) => TODAY + i)) if (S.plan[n]?.some(b => b.role)) seenDays.set(+n, new Map(S.plan[n].map(b => [b.id, { ...b }]))); else seenDays.delete(+n); }
function rWatch() {
  if (!S.who || S.who.self || S.tour >= 0 || !rout.inert || sheetOpen()) return; if (seenPlan !== S.plan) return routineSeen(); const out = []; for (const [n, old] of seenDays) { const now = S.plan[n]; if (!now) continue; let same = now.length === old.size; const ids = new Set(now.map(b => b.id)); for (const b of now) { const o = old.get(b.id); if (!o || o.s !== b.s || o.e !== b.e || o.role !== b.role) { same = false; if (o?.role && b.role && b.k !== 'pray') out.push([n, b, o.e - o.s === b.e - b.s || Math.abs(o.e - o.s - b.e + b.s) < 1e-6 ? 'moved' : 'long', o]); } } for (const o of old.values()) if (!ids.has(o.id) && o.role && o.k !== 'pray' && !Object.values(S.plan).some(l => l.some(b => b.id === o.id))) out.push([n, o, 'off', o]); if (!same) { RT.first = !S.mine[n]; S.mine[n] = 1; routineSeen(n); } }
  if (out.length === 1 && S.sub[S.tab] === 'plan') routineAsk(out[0][1], out[0][2], out[0][3], out[0][0]); // carried to another day, stopped early in Now, or several at once: it stays a change of that day
}
const rLater = () => setTimeout(rWatch, 40); app.addEventListener('click', rLater); app.addEventListener('pointerup', rLater); app.addEventListener('keyup', rLater);
/* one small question over the tabs. No answer means just today */
const askBar = el('<div id="rask" role="status" hidden></div>'); $('#toast').before(askBar); let askT = 0;
const hideAsk = () => { clearTimeout(askT); if (askBar.hidden) return; const n = askBar.cloneNode(true); n.removeAttribute('id'); n.className = 'rask bye'; n.inert = true; askBar.hidden = true; askBar.after(n); mv(n, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.96)' }], 200, null).then(() => n.remove()); };
function sayAsk(html, acts, ms) { // the same card changes its words and its height
  const was = askBar.hidden ? 0 : askBar.offsetHeight; askBar.innerHTML = `<div>${html}</div>`; askBar.hidden = false; askBar.className = 'rask'; const h = askBar.offsetHeight; if (!was) mv(askBar, [{ opacity: 0, transform: 'translateY(24px) scale(.95)' }, { opacity: 1, transform: 'none' }], 420, '--move'); else { roll(askBar.firstChild); if (h && h !== was) mv(askBar, [{ height: was + 'px' }, { height: h + 'px' }], 320, '--move'); }
  askBar.onclick = e => { const a = e.target.closest('[data-q]')?.dataset.q; if (a) { e.stopPropagation(); acts[a](); } }; clearTimeout(askT); askT = setTimeout(hideAsk, ms);
}
function routineAsk(b, how, was, n = S.day) {
  if (!S.who || !b.role || b.k === 'pray') return; $('#toast').replaceChildren(); const today = n === TODAY, undo = () => { hideAsk(); if (!was) return; const l = S.plan[n].filter(x => x.id !== b.id), old = { ...was }; if (l.some(x => old.s < x.e - 1e-6 && old.e > x.s + 1e-6)) return toast('Another box is there now.'); S.plan[n] = [...l, old]; routineSeen(n); rShow(); };
  const only = RT.first, base = Routine.build(n, { ...S.who, adj: {} }).o.find(x => x.role === b.role), w = how === 'off' ? `${b.n} is left out` : how === 'long' ? `${b.n} takes ${dur(b.e - b.s)}` : `${b.n} starts at ${clock(b.s)}`;
  sayAsk(`<div class="row sp"><p>${esc(w)}${today ? ' today' : ''}.</p>${was ? '<button class="link" data-q="undo">Undo</button>' : ''}</div><div class="row"><button class="btn f" data-q="no">${today ? 'Just today' : 'Just this day'}</button>${base ? '<button class="btn f go" data-q="yes">Every day like this</button>' : ''}</div>`, {
    undo, no: hideAsk, yes: () => {
      const a = how === 'off' ? { off: 1 } : { d: Math.round(b.s * 60) - base.a, ...(Math.round((b.e - b.s) * 60) !== base.b - base.a ? { len: Math.round((b.e - b.s) * 60) } : {}) }, adj = { ...S.who.adj, [b.role]: a }; if (!a.off && !a.d && !a.len) delete adj[b.role];
      const m = { ...S.mine }; if (only) delete S.mine[n]; const back = refill({ ...S.who, adj }); sayAsk(`<div class="row sp"><p>${adj[b.role] ? esc(rMoved(b.n, a)) + ' every day' : 'Back to the suggested time'}.</p><button class="link" data-q="undo">Undo</button></div>`, { undo: () => { back(); S.mine = m; hideAsk(); } }, 5000);
    }
  }, 12000);
}
MOMENTS.push(['Your routine', () => { reset(9, 11); useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: false }); go('today', 'plan', true); setTimeout(routineSheet, 420); }]);
