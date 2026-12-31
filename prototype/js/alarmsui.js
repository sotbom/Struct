/* ---------- alarms: the screen, the sheet and how they call. The rules are in alarms.js ----------
   S.alarms holds them. They are kept on the phone, because an alarm that is forgotten is no alarm */
HELP['today.alarms'] = ['Alarms that know what they’re for', ['Type one the way you’d say it, like <b>groceries at 18:00</b> or <b>brush teeth with every Salah</b>, and tap <b>Add</b>.', 'An alarm can hang on a Salah, on sunrise or sunset, or on a box in your day. Then it moves along by itself.', '<b>Waking up</b> fills the screen and goes on until you’re up. <b>Getting ready</b> counts down. <b>Errands</b> and <b>habits</b> call once, and wait for the end of deep work.', 'Nothing calls during Salah, and nothing calls once it’s done or too late.', 'Tap an alarm to change it, or to hear it.']];
/* An app that can't ring yet doesn't show them: the pages may reach the phone before the app that rings does */
const alRings = !globalThis.Shell || typeof Shell.alarms === 'function'; if (alRings) NAV.today[1] = { plan: 'Plan', now: 'Now', todo: 'To-dos', alarms: 'Alarms', journal: 'Journal' };
S.alarms = [];
const AD = Alarms.DAY, alId = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), alNow = () => { onTime(); return TODAY * AD + S.now * 60; }, alClock = t => clock((Math.round(t) % AD + AD) % AD / 60), alDay = t => Math.floor(t / AD), alLen = m => dur(Math.max(0, m) / 60);

/* ---------- what the rules may know about the day ---------- */
const alPlace = () => Sun.place(praying(S.who) ? S.who.city : null, (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })(), zone(TODAY)), alSleeps = new Map();
const AC = {
  get salah() { return praying(S.who); }, get loud() { return !SET.rule.wait; }, times: n => Routine.times(n, S.who.city, S.who.asr), jumuah: n => Routine.prayers(n, S.who).Z.at,
  sun: n => { const d = Sun.day(n, alPlace(), zone(n)); return { rise: d.rise * 60, set: d.set * 60 }; },
  boxes: n => (S.plan[n] || []).map(b => ({ s: Math.round(n * AD + b.s * 60), e: Math.round(n * AD + b.e * 60), n: nameOf(b), k: kind(b), rest: kind(b) === 'rest', key: b.key })),
  sleep: n => { const w = S.who, k = n + JSON.stringify(w || 0); if (alSleeps.has(k)) return alSleeps.get(k); let bed = 1380, up = 480; if (w?.w) { const q = Routine.build(n, w), y = Routine.build(n - 1, w); if (q.sleep) bed = q.sleep[0]; if (y.sleep) up = y.sleep[1] - AD; } if (praying(w)) up = Math.max(up, Routine.prayers(n, w).F.b); if (alSleeps.size > 90) alSleeps.clear(); const r = { bed: Math.round(bed), up: Math.round(up) }; alSleeps.set(k, r); return r; }
};
const alNext = a => Alarms.next(a, alNow(), AC), KW = { wake: ['Wake up', 'indigo'], ready: ['Get ready', 'ochre'], do: ['Errand', 'teal'], habit: ['Habit', 'green'] };
/* kept on the phone. The sample has alarms of its own, and they are never kept */
const alKeep = () => { if (own && live) store('dw-alarms', JSON.stringify(S.alarms)); alPlan(); };
const alIn = new Set(); function readAlarms() { S.alarms = []; alIn.clear(); if (!own || !live) return; try { const l = JSON.parse(store('dw-alarms') || globalThis.Shell?.kept?.() || 'null'); if (Array.isArray(l)) S.alarms = l.filter(a => a?.at?.length); } catch {} if (alSweep() || S.alarms.length && store('dw-alarms') === null) store('dw-alarms', JSON.stringify(S.alarms)); alPlan(); }
addEventListener('visibilitychange', () => { if (document.hidden && alSweep()) alKeep(); });
const someAlarms = () => [['Wake up', 'wake', [{ a: 'clock', t: 420, d: 0 }]], ['Brush teeth', 'habit', [{ a: 'up', d: 0 }, { a: 'bed', d: -15 }]]].map(([n, k, at], i) => ({ id: 'ex' + i, n, k, on: true, at, days: [0, 1, 2, 3, 4, 5, 6], date: TODAY, list: [], did: {} }));
/* An errand that wasn't done by bedtime stands in the to-dos. It stays here as well, because the to-dos aren't kept when the app closes. Ticked there, it's done here */
function alSweep() {
  const now = alNow(); let m = false; for (const a of S.alarms) { if (a.k !== 'do' || a.days.length || Alarms.isDone(a, a.date, 0)) continue; const t = S.todos.find(t => t.al === a.id); if (t && t.done != null) { (a.did ??= {})[a.date] = [[0, 0, 0]]; m = true; continue; } if (!a.on || a.off?.[a.date] || a.put?.t > now || Alarms.limit(a, 0, a.date, AC) > now) continue; if (t) continue; if (alIn.has(a.id)) { a.off = { ...a.off, [a.date]: 1 }; m = true; continue; } alIn.add(a.id); S.todos.push({ ...td(a.n, 1, 10), al: a.id }); m = true; } return m; // taken out of the to-dos: then it's gone here too
}
/* One habit, wherever you tick it: on a reminder or in Close the day */
const alHabit = n => S.alarms.find(a => a.k === 'habit' && a.n === n), habitDone = n => { const a = alHabit(n); return !!a?.did?.[TODAY]?.length; };
function habitTick(n, on) { const a = alHabit(n); if (!a) return; a.did ??= {}; if (on) { if (a.did[TODAY]?.length) return; a.did[TODAY] = [[0, Math.round(alNow() - TODAY * AD), 0]]; } else delete a.did[TODAY]; alKeep(); }

/* ---------- in words ---------- */
const AN = Alarms.NAMES, SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], and_ = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '';
function spotWords(s) {
  const d = s.d || 0, m = Math.abs(d), way = d < 0 ? `${alLen(m)} before ` : d > 0 ? `${alLen(m)} after ` : '';
  if (s.a === 'clock') return d ? way + alClock(s.t) : alClock(s.t); if (AN[s.a]) return s.e ? `After ${AN[s.a]}` : way ? way + AN[s.a] : `When ${AN[s.a]} begins`; if (s.a === 'J') return way ? way + 'the congregation' : 'At the congregation';
  if (s.a === 'rise') return way ? way + 'sunrise' : 'At sunrise'; if (s.a === 'set') return way ? way + 'sunset' : 'At sunset'; if (s.a === 'third') return (way ? way + 'the ' : '') + 'Last third of the night'.replace(/^L/, way ? 'l' : 'L');
  if (s.a === 'up') return 'When your day begins'; if (s.a === 'bed') return way ? way + 'sleep' : 'When you go to sleep'; if (s.a === 'box') return `When ${s.n} ${s.e ? 'ends' : 'begins'}`; return 'In your next break';
}
function daysWords(a) { const l = a.days; if (!l.length) return a.date === TODAY ? 'Today' : a.date === TODAY + 1 ? 'Tomorrow' : dname(a.date); if (l.length === 7) return 'Every day'; const k = l.join(''); return k === '01234' ? 'Weekdays' : k === '56' ? 'Weekends' : l.length === 1 ? FULL[l[0]] + 's' : and_(l.map(i => SHORT[i])); }
const allFive = a => a.at.length === 5 && Alarms.KEYS.every((k, i) => a.at[i].a === k);
const atWords = a => allFive(a) ? 'With every Salah' : a.at.length > 1 ? `${['', '', 'Twice', 'Three times', 'Four times'][a.at.length] || a.at.length + ' times'} a day` : a.at[0]?.a === 'clock' && !a.at[0].d ? '' : spotWords(a.at[0]);
const low = t => t ? t[0].toLowerCase() + t.slice(1) : t, alWhen = a => { const w = atWords(a), d = daysWords(a); return a.at.length > 1 && a.days.length === 7 ? w : w ? `${w}, ${low(d).replace(/^(mon|tue|wed|thu|fri|sat|sun)/, m => m[0].toUpperCase() + m.slice(1))}` : d; };
const whyWords = w => !w ? '' : w.how === 'after' ? `Waits until ${w.n} is over` : `Comes before ${w.n}`;
const inWords = m => m < 1 ? 'now' : m < 60 ? `in ${Math.round(m)} min` : m < AD ? `in ${alLen(m >= 180 ? Math.round(m / 5) * 5 : m)}` : `in ${Math.round(m / AD)} day${m / AD < 1.5 ? '' : 's'}`;

/* one small drawing for each kind */
const icon_ = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const AI = { wake: icon_('<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M4.6 9.6l2 2M19.4 9.6l-2 2"/>'), ready: icon_('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'), do: icon_('<path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8"/>'), habit: icon_('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3.5v3.9h-3.9"/>'),
  sound: icon_('<path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'), wait: icon_('<path d="M9 5v14M15 5v14"/>'), end: icon_('<path d="M5 12h12M13 7l5 5-5 5M21 5v14"/>'), moon: icon_('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'), sky: icon_('<path d="M2 16c3.5 0 4.500-8 10-8s6.500 8 10 8"/>') };

/* ---------- the screen ---------- */
const alBar = el(`<form data-e="add" id="aladd"><div class="tbar">${PLUS}<input class="in" id="alnew" placeholder="Add an alarm" aria-label="Add an alarm, in your own words" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></div><div class="tmore"><div><button type="button" id="alsee"><i></i><span><b></b><small></small></span>${CHEV}</button></div></div></form>`);
let alDraft = null;
const IDEAS = () => { const t = AC.salah, l = [...(t ? [['Wake for Fajr', 'wake me for fajr every day'], ['Tahajjud', 'tahajjud tomorrow'], ['Jumu’ah prep', 'jumuah prep'], ['Teeth with every Salah', 'brush teeth with every salah']] : [['Wake up at 7:00', 'wake up at 7:00 every day'], ['Teeth twice a day', 'brush teeth twice a day']]), ['Groceries', 'groceries at 18:00'], ['Walk before sunset', 'walk 45 min before sunset daily'], ...(S.habits || []).map(h => [h, h + ' every day at 17:00'])]; const have = new Set(S.alarms.map(a => a.n.toLowerCase())); return l.filter(([, q]) => !have.has(Alarms.read(q, TODAY, 0).n.toLowerCase())).slice(0, 7); };
function alRead(text) { // the line you type, understood. Without a time it proposes the next full hour
  const now = alNow(), a = Alarms.read(text, TODAY, Math.round(now - TODAY * AD)); if (!AC.salah && a.at.some(s => AN[s.a] || s.a === 'J')) { a.at = [{ a: 'clock', t: 480 }]; a.guess = 1; } if (!a.at.length) { a.at = [{ a: 'clock', t: Math.min(1380, Math.ceil((now - TODAY * AD) / 60 + .3) * 60) }]; a.guess = 1; } return alFit(a);
}
function alFit(a) { if (!a.days.length) for (let z = 0; z < 2; z++) { const t = Alarms.place(a.at[0], a.date, AC); if (t !== null && t < alNow() && a.date <= TODAY + 1) a.date++; } return a; } // a time that has passed today means tomorrow
function alSync() {
  const v = $('#alnew', alBar).value, on = !!v.trim(); alDraft = on ? alRead(v) : null; alBar.classList.toggle('on', on); if (!on) return; const a = alDraft, n = Alarms.next({ ...a, id: 0 }, alNow(), AC), x = $('#alsee', alBar), h = [a.k, a.n || KW[a.k][0], `${a.guess ? 'At ' : ''}${alHead(a, n)}${a.list.length ? `, ${a.list.length} on the list` : ''}${n?.why && !n.ride ? `. ${whyWords(n.why)}` : ''}`], k = h.join('|'); if (x._k === k) return; const was = x._k?.split('|'); x._k = k;
  if (was?.[0] !== h[0]) { $('i', x).innerHTML = AI[h[0]]; if (was) mv($('i', x), [{ scale: .6, opacity: 0 }, { scale: 1, opacity: 1 }], 300, '--pop'); } $('b', x).textContent = h[1]; const s = $('small', x); if (s.textContent !== h[2]) { s.textContent = h[2]; if (was) roll(s); }
}
const alHead = (a, n) => { const w = alWhen(a); return a.at.length > 1 ? w : `${n ? alClock(n.t0) : '--'}, ${low(w).replace(/fajr|zuhr|asr|maghrib|isha|salah|(mon|tues|wednes|thurs|fri|satur|sun)days?/g, m => m[0].toUpperCase() + m.slice(1))}`; };
$('#alnew', alBar).oninput = alSync; alBar.onmousedown = e => { if (e.target.closest('button')) e.preventDefault(); };
alBar.onsubmit = e => { e.preventDefault(); if (alDraft) alAdd(alDraft); else $('#alnew', alBar).focus(); };
$('#alsee', alBar).onclick = () => { if (alDraft) { const a = alDraft; alClear(); alarmSheet(a, true); } };
const alClear = () => { $('#alnew', alBar).value = ''; alSync(); };
function alAdd(a) {
  const { set, guess, ...q } = a; q.id = alId(); q.n ||= KW[q.k][0]; q.did = {}; S.alarms.push(q); if (q.k === 'habit' && S.habits && !S.habits.includes(q.n)) S.habits.push(q.n); alClear(); alKeep(); again(); const n = alNext(q); hum(14);
  toast(n ? `${q.n}, ${n.ride ? `with ${AN[n.ride]}` : alClock(n.t)}, ${inWords(n.t - alNow())}.` : `${q.n} is added.`, () => { S.alarms = S.alarms.filter(x => x !== q); alKeep(); again(); }); const r = $(`[data-al="${q.id}"]`, pane); if (r) mv(r, [{ backgroundColor: css('--soft') }, { backgroundColor: 'transparent' }], 1100, null);
}
const alDots = (a, n) => { const d = a.did?.[n] || []; return a.k === 'habit' && a.at.length > 1 ? `<i class="adt" aria-hidden="true">${a.at.map((_, i) => `<u class="${d.some(q => q[0] === i) ? 'on' : ''}"></u>`).join('')}</i>` : ''; };
function alRow(a, n) {
  const t = n ? alClock(n.t) : alClock(Alarms.place(a.at[0], TODAY, AC) ?? Alarms.place(a.at[0], TODAY + (4 - wd(TODAY) + 7) % 7, AC) ?? 0), why = n?.why && !n.ride ? whyWords(n.why) : n?.put ? 'You asked for later' : !n && S.todos.some(t => t.al === a.id && t.done == null) ? 'It’s in your to-dos' : '';
  return `<div class="alr${a.on ? '' : ' off'}" data-e="${a.id}" data-al="${a.id}"><button class="alb" data-o="${a.id}"><b class="num alt">${t}</b><span><b>${esc(a.n)}</b><small>${esc(alWhen(a))}</small>${why ? `<small class="awhy">${esc(why)}${n?.why?.how === 'after' ? `. Set for ${alClock(n.t0)}` : ''}</small>` : ''}${alDots(a, TODAY)}</span></button><button class="als" role="switch" data-sw="${a.id}" aria-checked="${!!a.on}" aria-label="${esc(a.n)}"><i class="swt"></i></button></div>`;
}
V['today.alarms'] = () => {
  if (alSweep()) alKeep();
  const now = alNow(), L = [alBar], l = S.alarms.map(a => ({ a, n: alNext(a) })), on = l.filter(q => q.n).sort((x, y) => x.n.t - y.n.t), off = l.filter(q => !q.n), ideas = IDEAS(); alSync();
  if (ideas.length) L.push(`<div class="row rowx idea" data-e="ideas">${ideas.map(([t, q]) => `<button class="pill" data-q="${esc(q)}">${esc(t)}</button>`).join('')}</div>`);
  if (!l.length) L.push('<div class="tnone" data-e="none"><h2>No alarms yet</h2><p class="s">Say what it’s for, and it works out how to call you. Nothing here calls unless you set it.</p></div>');
  for (const [h, f] of [['Today', d => d <= TODAY], ['Tomorrow', d => d === TODAY + 1], ['Later', d => d > TODAY + 1]]) { const g = on.filter(q => f(alDay(q.n.t))); if (g.length) L.push(`<h3 class="gh" data-e="g${h}"><b>${h}</b><small>${h === 'Later' ? '' : g[0] === on[0] ? `The next one ${inWords(g[0].n.t - now)}` : ''}</small></h3>`, ...g.map(q => h === 'Later' ? alRow(q.a, q.n).replace('</b><span>', `<small>${SHORT[wd(alDay(q.n.t))]}</small></b><span>`) : alRow(q.a, q.n))); }
  if (off.length) L.push(`<h3 class="gh" data-e="goff"><b>Not coming up</b></h3>`, ...off.map(q => alRow(q.a, null)));
  if (l.length) L.push(`<button class="wh" data-e="trust" data-trust><span><b>Will it ring?</b><small>${globalThis.shellTrustNote?.() || 'What your phone needs, above all for waking up'}</small></span>${CHEV}</button>`);
  fill(L);
  pane.onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset; if (s.q) alAdd(alRead(s.q)); if (s.o) alarmSheet(S.alarms.find(a => a.id === s.o)); if ('trust' in s) trustSheet(); if (s.sw) { const a = S.alarms.find(x => x.id === s.sw); a.on = !a.on; if (a.on && !a.days.length) alFit(a), a.date = Math.max(a.date, TODAY), alFit(a); b.setAttribute('aria-checked', a.on); hum(a.on ? 14 : 6); alKeep(); clearTimeout(alT); alT = setTimeout(() => { if (S.sub.today === 'alarms' && !inHand()) again(); }, 420); } };
};
let alT = 0;

/* ---------- a day to turn through ----------
   The day lies there as it is: its real sky, the Salah, sunrise and sunset, and your boxes. Pull it along under the line. It rests on every 5 minutes and
   holds on to anything the day has a name for, and then the alarm hangs on that thing, not on the clock */
const PX = 1.2;
class Ribbon {
  constructor(node, o) { Object.assign(this, { onturn: () => {} }, o); this.node = node; node.dataset.own = ''; node.classList.add('alrib'); this.build(); }
  marks() { // everything the day has a name for. A Salah comes before the sun, and the sun before a box
    const n = this.n, o = n * AD, l = [], add = (s, t, p) => { const m = Alarms.place(s, n, AC); if (m !== null && m >= o && m < o + AD && !l.some(q => Math.abs(q.m - m + o) < 2)) l.push({ s, m: m - o, t, p }); }, fri = wd(n) === 4;
    if (AC.salah) { for (const k of Alarms.KEYS) add({ a: k, d: 0 }, k === 'Z' && fri ? 'Adhaan' : AN[k], k); if (fri) add({ a: 'J', d: 0 }, 'Jumu’ah', 'J'); } add({ a: 'rise', d: 0 }, 'Sunrise', 'S'); add({ a: 'set', d: 0 }, 'Sunset', 'S'); add({ a: 'third', d: 0 }, 'Last third', 'N');
    for (const b of AC.boxes(n)) if (b.k !== 'pray') { add({ a: 'box', n: b.n }, '', 'b'); add({ a: 'box', n: b.n, e: 1 }, '', 'b'); } return l.sort((a, b) => a.m - b.m);
  }
  build() {
    const n = this.n, P = alPlace(), z = zone(n), M = this.M = this.marks(), sky = Array.from({ length: 49 }, (_, i) => { const c = Sun.light(n, i / 2, P, z).c; return `${Sun.hex(c.sky)} ${(i / 48 * 100).toFixed(2)}%`; }).join(), W = AD * PX, D = Sun.day(n, P, z), low_ = []; let end = -99;
    const lab = M.filter(m => m.t).map(m => { const x = m.m * PX, w = m.t.length * 7.4, up = x - w / 2 < end + 4; end = up ? end : x + w / 2; return `<button class="amk${up ? ' low2' : ''}" data-m="${m.m}" style="left:${x.toFixed(1)}px" tabindex="-1"><i></i><span>${m.t}</span></button>`; }).join('');
    this.node.innerHTML = `<div class="ars" role="slider" tabindex="0" aria-label="Time" aria-valuemin="0" aria-valuemax="1439"><div class="ri" style="width:${W}px"><div class="rsky" style="background:linear-gradient(90deg,${sky})">${AC.boxes(n).filter(b => b.k !== 'pray').map(b => { const q = S.plan[n].find(x => nameOf(x) === b.n), s = Math.max(0, b.s - n * AD), e = Math.min(AD, b.e - n * AD); return e - s < 6 ? '' : `<em class="bx ${b.k}" style="--c:${tone(q)};left:${(s * PX + 1).toFixed(1)}px;width:${((e - s) * PX - 2).toFixed(1)}px">${esc(b.n)}</em>`; }).join('')}</div>${lab}${Array.from({ length: 25 }, (_, i) => `<b class="num" style="left:${i * 60 * PX}px">${i % 24}:00</b>`).join('')}</div></div><i class="arn"></i>`;
    this.sc = $('.ars', this.node); this.bind(); this.to(this.m ?? 720, true); void low_; void D;
  }
  at(m) { const r = this.M.filter(q => Math.abs(q.m - m) <= (q.p === 'b' ? 2.5 : 4)).sort((a, b) => Math.abs(a.m - m) - Math.abs(b.m - m) + (a.p === 'b' ? 3 : 0) - (b.p === 'b' ? 3 : 0))[0]; return r || { m: Math.max(0, Math.min(AD - 5, Math.round(m / 5) * 5)), s: null }; }
  to(m, now) { this.m = m; const x = m * PX; this.aim = x; if (now || calm()) { this.sc.scrollLeft = x; this.quiet = performance.now() + 120; } else this.sc.scrollTo({ left: x, behavior: 'smooth' }); this.say(); }
  say() { const s = this.sc; s.setAttribute('aria-valuenow', Math.round(this.m)); s.setAttribute('aria-valuetext', alClock(this.m)); }
  bind() {
    const s = this.sc; let T = 0, d = null, hour = Math.floor((this.m ?? 720) / 60), last = null;
    const rest = () => { if (this.hold) return; const q = this.at(s.scrollLeft / PX); if (Math.abs(q.m * PX - s.scrollLeft) > .8) { this.aim = q.m * PX; s.scrollTo({ left: this.aim, behavior: calm() ? 'auto' : 'smooth' }); } if (q.m !== this.m || q !== last) { last = q; this.m = q.m; this.say(); this.onturn(q, true); } };
    s.addEventListener('scroll', () => { clearTimeout(T); T = setTimeout(rest, 130); if (performance.now() < (this.quiet || 0)) return; const q = this.at(s.scrollLeft / PX); if (q.m === this.m && q === last) return; const h = Math.floor(q.m / 60), named = q.s && last !== q; if (named) hum(12); else if (h !== hour) hum(4); hour = h; last = q; this.m = q.m; this.say(); this.onturn(q); }, { passive: true });
    s.addEventListener('touchstart', () => { this.hold = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) s.addEventListener(e, () => { this.hold = false; clearTimeout(T); T = setTimeout(rest, 130); });
    s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; d = { x: e.clientX, l: s.scrollLeft }; this.hold = true; try { s.setPointerCapture(e.pointerId); } catch {} }); s.addEventListener('pointermove', e => { if (d) { d.on ||= Math.abs(e.clientX - d.x) > 4; s.scrollLeft = d.l - e.clientX + d.x; } });
    const up = e => { if (!d) return; const q = d; d = null; this.hold = false; if (!q.on) tapAt(e); rest(); }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    const tapAt = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.amk'), r = s.getBoundingClientRect(), m = b ? +b.dataset.m : (s.scrollLeft + e.clientX - r.left - r.width / 2) / PX; this.go(this.at(m)); }; s.addEventListener('click', e => { if (e.pointerType !== 'mouse') tapAt(e); e.stopPropagation(); });
    s.addEventListener('keydown', e => { const k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); this.go({ m: Math.max(0, Math.min(AD - 5, Math.round((this.m + k) / 5) * 5)), s: null }); });
  }
  go(q) { hum(q.s ? 12 : 5); this.to(q.m); this.onturn(q, true); }
}

/* ---------- one alarm ---------- */
function alarmSheet(a0, fresh) {
  const d = JSON.parse(JSON.stringify(a0)); d.at.forEach(s => { s.d ||= 0; }); let pick = 0, rib = null; const fixed = {}, view = () => { const n = Alarms.next({ ...d, on: true, did: {}, put: null }, alNow(), AC); return n || null; };
  const dayOf = () => { const e = view(); if (e) return e.n; if (!d.days.length) return d.date; for (let n = TODAY; n < TODAY + 7; n++) if (d.days.includes(wd(n))) return n; return TODAY; }, sp = () => d.at[pick], mOf = (s = sp()) => { const n = dayOf(), t = Alarms.place(s, n, AC); return t === null ? 720 : ((t - n * AD) % AD + AD) % AD; };
  const free = () => sp().a === 'free', hung = () => !['clock', 'free'].includes(sp().a);
  /* the time, and what it hangs on */
  const headHtml = () => allFive(d) ? `<b class="big num">${alClock(view()?.t ?? mOf())}</b><span>With every Salah<small>In the bubble that comes at the adhaan</small></span>` : `<b class="big num">${alClock(mOf())}</b><span>${esc(spotWords(sp()).replace(/^\d+:\d\d$/, 'By the clock'))}<small>${esc(hung() ? movesWords(sp()) : daysWords(d))}</small></span>`;
  const head = roll_ => { const n = $('#alh', sheet); if (!n) return; const h = headHtml(); if (n._h === h) return; n._h = h; const w = el(`<div>${h}</div>`); [...w.children].forEach((x, i) => { const o = n.children[i]; if (!o || o.innerHTML === x.innerHTML) return; o.innerHTML = x.innerHTML; o.className = x.className; if (roll_) roll(o); }); };
  const shift = () => { const s = sp(), on = hung() && !allFive(d), b = $('#alshift', sheet); if (!b) return; b.classList.toggle('shut', !on); b.firstElementChild.inert = !on; if (!on) return; const t = !s.d ? 'On time' : `${alLen(Math.abs(s.d))} ${s.d < 0 ? 'before' : 'after'}`, v = $('#vsh', b); if (v.textContent !== t) { v.textContent = t; roll(v); } };
  const facts = () => { const n = $('#alf', sheet); if (!n) return; const h = alFacts(d, view()).map(([i, t, a, on]) => a ? `<button class="fx" role="switch" data-a="${a}" aria-checked="${!!on}">${AI[i]}<span>${esc(t)}</span><i class="swt"></i></button>` : `<div class="fx">${AI[i]}<span>${esc(t)}</span></div>`); h.forEach((x, i) => { const o = n.children[i]; if (o?._h === x) return; const w = el(x); w._h = x; if (o) { o.replaceWith(w); mv($('span', w), [{ opacity: 0 }, { opacity: 1 }], 220, null); } else { n.append(w); mv(w, [{ opacity: 0 }, { opacity: 1 }], 220, null); } }); while (n.children.length > h.length) n.lastChild.remove(); };
  const all = r => { head(r); shift(); facts(); };
  const set = (q, end) => { const s = q.s ? { ...q.s } : { a: 'clock', t: q.m, d: 0 }; if (s.a === 'box') { fixed.box = s; d.at[pick] = { a: 'clock', t: q.m, d: 0 }; } else { fixed.box = null; d.at[pick] = s; } chips(); all(false); boxAsk(); if (end && !d.days.length) { alFit(d); } };
  const boxAsk = () => { const n = $('#albox', sheet), s = sp(), b = fixed.box || (s.a === 'box' ? s : null); if (!n) return; n.classList.toggle('shut', !b); n.firstElementChild.inert = !b; if (b) { const x = $('button', n); $('span', x).textContent = `Move along with ${b.n}`; x.setAttribute('aria-checked', s.a === 'box'); } };
  const chips = () => { const n = $('#alts', sheet); if (n) $$('[data-a=pick]', n).forEach((x, i) => { x.firstChild.textContent = alClock(mOf(d.at[i])); x.setAttribute('aria-pressed', i === pick); }); };
  const PRE = { 1: () => [{ a: 'clock', t: 1080, d: 0 }], 2: () => [{ a: 'up', d: 0 }, { a: 'bed', d: -15 }], 3: () => [{ a: 'up', d: 0 }, { a: 'clock', t: 840, d: 0 }, { a: 'bed', d: -15 }], 5: () => Alarms.KEYS.map(k => ({ a: k, d: 0 })) };
  const body = () => { const five = allFive(d), five_ = d.k === 'habit', e = !five && !free();
    return top_(fresh ? 'New alarm' : KW[d.k][0], '', 'Cancel') + `<input class="in aln" id="aln" value="${esc(d.n)}" placeholder="What’s it for?" aria-label="What’s it for?" autocomplete="off" enterkeyhint="done"><div class="ks" role="group" aria-label="Kind" style="--i:${Object.keys(KW).indexOf(d.k)}">${Object.entries(KW).map(([k, [t]]) => `<button data-a="kind" data-v="${k}" aria-pressed="${k === d.k}">${AI[k]}<span>${t}</span></button>`).join('')}</div>
      ${five_ ? `<div class="row hw">${[[1, 'Once'], [2, 'Twice'], [3, '3 times'], ...(AC.salah ? [[5, 'Every Salah']] : [])].map(([v, t]) => `<button class="pill f" data-a="many" data-v="${v}" aria-pressed="${five ? v === 5 : v === d.at.length}">${t}</button>`).join('')}</div>` : ''}${five_ && !five && d.at.length > 1 ? `<div class="row alts" id="alts">${d.at.map((s, i) => `<button class="pill f num" data-a="pick" data-i="${i}" aria-pressed="${i === pick}">${alClock(mOf(s))}</button>`).join('')}</div>` : ''}
      <div id="alh">${headHtml()}</div>${e ? '<div id="alr"></div>' : ''}
      <div class="fold_ ${hung() && !five ? '' : 'shut'}" id="alshift"><div><div class="row sp"><span>Earlier or later</span><div class="step"><button data-a="sh" data-v="-5" aria-label="5 minutes earlier">−</button><b class="num" id="vsh">${sp().d ? `${alLen(Math.abs(sp().d))} ${sp().d < 0 ? 'before' : 'after'}` : 'On time'}</b><button data-a="sh" data-v="5" aria-label="5 minutes later">+</button></div></div></div></div>
      <div class="fold_ shut" id="albox"><div><button class="fx" role="switch" data-a="along" aria-checked="false">${AI.wait}<span></span><i class="swt"></i></button></div></div>
      <div class="ady" role="group" aria-label="Days">${SHORT.map((t, i) => `<button data-a="day" data-i="${i}" aria-pressed="${d.days.includes(i)}" aria-label="${FULL[i]}">${t[0]}</button>`).join('')}<button class="link" data-a="every" id="aldw">${esc(daysWords(d))}</button></div>
      ${d.k === 'do' || d.k === 'ready' ? `<input class="in" id="all" value="${esc(d.list.join(', '))}" placeholder="${d.k === 'do' ? 'A list, like milk, eggs, bread' : 'Steps, like shower, iron clothes'}" aria-label="List, with commas" autocomplete="off">` : ''}
      <div class="fxs" id="alf"></div>${!fresh && d.k === 'habit' ? alHistory(a0) : ''}
      <div class="row foot">${fresh ? '' : '<button class="btn" data-a="rm">Remove</button>'}<button class="btn f" data-a="try">Try it</button><button class="btn go f" data-a="ok">${fresh ? 'Add' : 'Save'}</button></div>`; };
  const hold = () => { const n = $('#aln', sheet), l = $('#all', sheet); if (n) d.n = n.value.trim(); if (l) d.list = l.value.split(',').map(q => q.trim()).filter(Boolean); };
  const draw = () => { openSheet(body(), acts, null); if ($('#alr', sheet)) rib = new Ribbon($('#alr', sheet), { n: dayOf(), m: mOf(), onturn: set }); $('#alh', sheet)._h = headHtml(); all(); boxAsk(); };
  const redraw = () => { hold(); const y = $('.body', sheet).scrollTop; draw(); $('.body', sheet).scrollTop = y; };
  const acts = {
    kind: x => { if (d.k === x.dataset.v) return; hold(); const was = d.k; d.k = x.dataset.v; hum(8); if (d.k === 'habit' && !d.days.length) d.days = [0, 1, 2, 3, 4, 5, 6]; if (was === 'habit' && d.at.length > 1) { d.at = [d.at[0]]; pick = 0; } redraw(); },
    many: x => { const v = +x.dataset.v; if (v === (allFive(d) ? 5 : d.at.length)) return; d.at = PRE[v](); pick = 0; hum(8); redraw(); }, pick: x => { pick = +x.dataset.i; rib?.to(mOf()); chips(); all(true); },
    sh: x => { const s = sp(); s.d = Math.max(-180, Math.min(180, (s.d || 0) + +x.dataset.v)); delete s.e; hum(5); rib?.to(mOf()); chips(); all(true); }, along: () => { const s = sp(); if (s.a === 'box') { fixed.box = s; d.at[pick] = { a: 'clock', t: mOf(), d: 0 }; } else if (fixed.box) d.at[pick] = { ...fixed.box, d: 0 }; hum(8); boxAsk(); all(true); },
    day: x => { const i = +x.dataset.i; d.days = d.days.includes(i) ? d.days.filter(q => q !== i) : [...d.days, i].sort((p, q) => p - q); dayCh(); }, every: () => { d.days = d.days.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6]; dayCh(); }, loud: x => { d.loud = !d.loud; x.setAttribute('aria-checked', !!d.loud); hum(8); setTimeout(facts, 260); }, save: () => {},
    rm: () => { closeSheet(); const i = S.alarms.indexOf(a0); S.alarms.splice(i, 1); alKeep(); again(); toast(`${a0.n} is removed.`, () => { S.alarms.splice(i, 0, a0); alKeep(); again(); }); },
    try: () => { hold(); const e = view(); alTry({ ...d, n: d.n || KW[d.k][0], did: a0.did || {} }, e); },
    ok: () => { hold(); if (!d.n) d.n = KW[d.k][0]; if (!d.days.length && d.date < TODAY) d.date = TODAY; alFit(d); d.put = null; closeSheet(); if (fresh) return alAdd(d); Object.assign(a0, d, { on: true }); alKeep(); again(); const n = alNext(a0); if (n) toast(`${a0.n} ${n.ride ? `comes with ${AN[n.ride]}` : `at ${alClock(n.t)}`}, ${inWords(n.t - alNow())}.`); }
  };
  const dayCh = () => { hum(6); if (!d.days.length) { d.date = Math.max(TODAY, fresh || d.date >= TODAY ? d.date : TODAY); alFit(d); } $$('[data-a=day]', sheet).forEach((b, i) => b.setAttribute('aria-pressed', d.days.includes(i))); const w = $('#aldw', sheet), t = daysWords(d); if (w.textContent !== t) { w.textContent = t; roll(w); } const n = dayOf(); if (rib && rib.n !== n) { rib.n = n; rib.m = mOf(); rib.build(); } all(true); };
  draw(); $('#aln', sheet).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
}
/* how a time that hangs on the sky moves through the year */
const yearOf = s => { const l = []; for (let i = 0; i < 53; i++) { const n = TODAY + i * 7, f = s.a === 'J' ? n + (4 - wd(n) + 7) % 7 : n, t = Alarms.place(s, f, AC); if (t !== null) l.push([f, t - f * AD]); } return l; };
function movesWords(s) { if (s.a === 'box' || s.a === 'up' || s.a === 'bed') return 'Moves along with your day'; if (s.a === 'J') return 'On Fridays'; const l = yearOf(s).map(q => q[1]); return l.length ? `Moves with the sun, ${alClock(Math.min(...l))} to ${alClock(Math.max(...l))} over the year` : ''; }
/* what this alarm knows, in two or three plain lines */
function alFacts(d, e) {
  const waits = () => e?.why?.pray ? ['wait', `${whyWords(e.why)}, ${alClock(e.t)}`] : ['wait', d.loud ? 'Calls in deep work too' : e?.why ? `${whyWords(e.why)}, ${alClock(e.t)}` : 'Waits for deep work to end', 'loud', !d.loud], l = [], n = e?.n ?? TODAY, end = e ? alClock(e.end) : '', T = AC.salah && AC.times(n), noon = e && T && e.t < n * AD + T.S;
  if (d.k === 'wake') { l.push(['sound', 'Knocks softly from far away, then closer, until you hold “I’m up”']); if (e) l.push(['end', d.at[0].a === 'third' && T ? `You can put it off until Fajr, ${end}` : noon ? `You can put it off until ${end}. After that there’s no time left for Fajr` : `You can put it off until ${end}`]); const b = AC.sleep(n - 1).bed - AD, up = e ? e.t - n * AD : 0; if (e && up < 720) { const s = up - b; l.push(['moon', s < 420 ? `${alLen(s)} of sleep after ${alClock(b)}. For 7 hours, sleep at ${alClock(up - 420)}` : `${alLen(s)} of sleep if you’re asleep at ${alClock(b)}`]); } }
  if (d.k === 'ready') { const g = Alarms.goal(d, 0, n, AC); l.push(['sound', 'Quick steps and a knock, also in the middle of deep work'], ['end', g ? `Then it counts down to ${g.n}, ${alClock(g.t)}` : `It stays in the bubble until ${end}`]); }
  if (d.k === 'do') { l.push(['sound', 'Two knocks, and once more after 10 minutes'], waits(), ['end', 'Not done by bedtime? It joins your to-dos']); }
  if (d.k === 'habit') { if (e?.ride || allFive(d)) l.push(['sound', 'No sound of its own. The adhaan already calls you']); else l.push(['sound', 'One soft tap'], waits()); l.push(['end', 'Missed one? It just goes, and the next one comes']); }
  const own_ = !(e?.ride || allFive(d)) && fileOf({ do: 'errand' }[d.k] || d.k), z = l.find(q => q[0] === 'sound'); if (own_ && z) z[1] = d.k === 'wake' ? `Plays ${own_.n} and gets louder, until you hold “I’m up”` : `Plays ${own_.n}`; // the sound that Settings says
  return l;
}
/* the last five weeks, like a calendar, and a number that only grows */
function alHistory(a) {
  const w0 = weekOf(TODAY) - 28, t = Alarms.times(a), k = Alarms.knows(a, TODAY); if (!t) return ''; return `<div class="hist"><p><b>${t} time${t > 1 ? 's' : ''}</b> so far</p><div class="hg" role="img" aria-label="The last five weeks">${SHORT.map(x => `<small>${x[0]}</small>`).join('')}${Array.from({ length: 35 }, (_, i) => { const n = w0 + i, l = a.did?.[n]?.length || 0, due = Alarms.onDay(a, n); return `<i class="${n > TODAY ? 'to' : n === TODAY ? 'now' : ''}" style="--p:${Math.min(1, l / a.at.length).toFixed(2)}"${due ? '' : ' data-no'}></i>`; }).join('')}</div>${k ? '<p class="s">You did it before the reminder on each of the last seven days. You could switch the sound off.</p>' : ''}</div>`;
}
function trustSheet() {
  if (globalThis.shellTrust) return shellTrust(); // in the app: a button for each, a real check, and a test on a locked phone
  openSheet(top_('Will it ring?', '', 'Close') + `<p style="margin-bottom:6px">Android rings a set alarm to the minute, also while the phone sleeps. Xiaomi phones close other apps to save power, so Struct needs these four:</p><ol class="tr"><li><b>Autostart</b> on</li><li><b>Battery saver</b> on No restrictions</li><li><b>Show on lock screen</b> allowed</li><li><b>Open new windows in the background</b> allowed</li></ol><p style="margin:12px 0">In Struct, each one gets a button and a check here. This page can only ring while it’s open.</p><p class="s" style="margin-bottom:16px">For Fajr, also keep one alarm in your phone’s own Clock, a little later. It isn’t closed by the phone, and on some Xiaomi phones it rings even when the phone is off.</p><button class="btn go wide" data-a="x">Okay</button>`, {}, null);
}
