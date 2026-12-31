/* ---------- Now ---------- */
HELP['today.now'] = ['One thing at a time', ['The box you’re in is on top, enlarged. The faded part has passed.', '<b>Drag the handle</b> on its lower edge if it takes longer, or ends sooner. <b>More time</b> does the same with buttons. The boxes after it make room, and nothing counts against you.', '<b>Stop here</b> keeps what you did and saves the rest for later today, tomorrow, or whenever you pick it up.', 'If something fixed comes in the middle, the box pauses and the rest starts again after it.', 'Steps for this task are your to-dos that belong to it. In breaks, small to-dos that fit show here too. In deep work, none do.']];
class Strip { // boxes on a column of time that slide and stretch, never jump
  constructor() { this.m = new Map(); }
  to(n, y, h) { let q = this.m.get(n); if (!q) { this.m.set(n, q = { y: new Spring(y, SP.snap), h: h == null ? null : new Spring(h, SP.snap) }); this.put(n, q); } else { q.y.go(y); if (h != null) q.h.go(h); this.run(); } }
  put(n, q) { n.style.transform = `translateY(${q.y.x.toFixed(1)}px)`; if (q.h) n.style.height = Math.max(3, q.h.x).toFixed(1) + 'px'; }
  run() { if (this.on) return; this.on = true; flow(dt => { let m = false; for (const [n, q] of this.m) { const a = q.y.step(dt), b = q.h?.step(dt); this.put(n, q); m = m || a || b; } this.on = !!m; return this.on; }); }
}
let nowPrev = null; // shows another plan on the strip for a moment, while a sheet asks about it
let nowTick = null; // moves the minutes on without drawing the screen again. It gives false when something else has begun
let ngWas = null; // where the boxes stood a moment ago, so a new plan flows on from there
const fixed_ = b => b.t === 'lunch' || b.t === 'dinner' || b.fix, same_ = l => l.map(b => ({ ...b })), name_ = b => b.n || task(b.t)?.n || 'your box';
const leftOf = m => m > 90 ? [dur(m / 60), ''] : [String(m), m === 1 ? 'minute ' : 'minutes ']; // 45 minutes, then 1hr 40min
V['today.now'] = () => {
  nowTick = null;
  const b = cur(), h = S.hold, k = b && kind(b); const p_ = prayerOn(); if (k === 'pray' || p_) return prayNow(p_ || b); const shut = !b && S.acts.shut, nx = shut ? null : sortB().find(x => x.s >= (b ? b.e : S.now) - 1e-6), end = b ? b.e : nx?.s, mins = end ? Math.round((end - S.now) * 60) : 0, away = b?.t === 'away', rest = !b || k === 'rest' || k === 'pray', sw = b && !rest, T = sw && task(b.t), back = away && nx?.part ? nx : null, over_ = !b && !nx, did = over_ ? deepDone() : 0;
  const steps = T ? S.todos.filter(t => t.t === b.t) : [], list = away || k === 'pray' || shut ? [] : offer(rest ? 'rest' : k, end ? mins : 60, sw ? b.t : null).slice(0, rest ? 3 : 1), old = T && [...S.acts].reverse().find(a => a.t === b.t && a.s < b.s && S.lines[a.s]);
  const what = k === 'pray' ? 'Prayer' : away ? 'Paused' : k === 'deep' ? 'Deep work' : k === 'shallow' ? 'Shallow work' : k === 'none' ? 'Planned time' : b ? { life: 'Your own time', go: 'On the way' }[b.k] || 'Rest' : over_ ? S.boxes.length ? 'After work' : 'Today' : 'Free time';
  const title = b ? nameOf(b) : end ? `Free until ${clock(end)}` : shut ? 'The day is closed' : S.boxes.length ? 'Nothing more planned' : 'Nothing planned yet', [n0, u0] = leftOf(mins), btn = (o, l, go) => `<button class="btn f${go ? ' go' : ''}" style="padding:0" data-o="${o}">${l}</button>`;
  pane.innerHTML = `<div data-e="top"><p class="nk">${sw ? `<i class="bx ${k}" style="--c:${hueB(b)}"></i>` : ''}${what}</p><h2 class="nh${title.length > 30 ? ' long' : ''}">${esc(title)}</h2>${end ? `<p class="nl"><span class="big num" id="nm">${n0}</span> <span class="s" id="nu">${u0}${b ? 'left' : 'free'}</span></p>` : `<p class="s" style="font-size:16px;margin-top:6px">${shut ? 'No questions until tomorrow.' : did && S.boxes.length ? `You did ${dur(did)} of deep work today.` : S.boxes.length ? 'The rest of the day is yours.' : 'Give a few hours a job, or leave the day open.'}</p>`}</div>`
    + (openOne() || lateOne() ? tickLine(openOne() || lateOne()) : '')
    + (h ? `<div class="chg" data-e="hold" style="margin:14px 0 0"><h3>${dur(h.left)} of ${esc(name_(h))} is waiting</h3>${h.line ? `<p class="s" style="margin:4px 0 0">${esc(h.line)}</p>` : ''}<button class="btn wide${b ? '' : ' go'}" style="margin-top:12px" data-o="pick">${b ? `Pick it up at ${clock(b.e)}` : 'Pick it up now'}</button></div>` : '')
    + (back ? `<p data-e="back" style="margin-top:8px">The rest of ${esc(name_(back))}, ${dur(back.e - back.s)}, starts again at ${clock(back.s)}.</p>` : old ? `<p class="s" data-e="old" style="margin-top:8px">Last time: ${esc(S.lines[old.s])}</p>` : '')
    + (b || nx ? '<div id="ng" data-e="ng"></div>' : '')
    + `<div class="row acts" data-e="acts">${b ? btn('over', 'More time') + (sw ? btn('stop', 'Stop here') + btn('end', 'Finished', 1) : btn('back', away || k === 'pray' ? 'I’m back' : 'End it now', 1)) : over_ && S.boxes.length && !shut ? btn('plan', 'Plan more') + btn('shut', 'Close the day', 1) : btn('plan', 'Plan this time', !S.boxes.length)}</div>`
    + (T ? `<h3 class="gh" data-e="gs">Steps for ${T.n.length > 26 ? 'this task' : esc(T.n)}</h3>${steps.filter(t => t.done == null).concat(steps.filter(t => t.done != null)).map(t => trow(t, '')).join('')}<button class="link" data-e="ns" data-o="step" style="padding:0">Add a step</button>` : '')
    + (list.length ? `<h3 class="gh" data-e="gl">${rest ? 'Small things that fit' : 'Also waiting'}</h3>${list.map(t => trow(t)).join('')}` : '')
    + (rest && !away && k !== 'pray' && !over_ ? `<p class="s" data-e="or" style="margin:8px 2px 0">${list.length ? 'Or just rest. They’ll wait.' : 'Nothing small fits here. Just rest.'}</p>` : k === 'deep' ? '<p class="s" data-e="or" style="margin:12px 2px 0">Nothing asks until this ends, and no to-dos show.</p>' : '')
    + (over_ || !b && nx === S.boxes[0] ? '' : '<div class="item" data-e="shut" style="margin-top:18px"><button class="btn wide" data-o="shut">Close the day</button></div>');
  { const n = $('#ng', pane); if (n) nowStrip(n, b, nx); } const lines_ = nowTick; nowTick = () => { const c = cur(); if (c !== b || prayerOn() || !end || S.now >= end - 1e-6) return false; if (b) return lines_?.(), true; const [t, u] = leftOf(Math.round((end - S.now) * 60)), m = $('#nm', pane); if (m.textContent !== t) { m.textContent = t; roll(m, -1); } $('#nu', pane).textContent = u + 'free'; return true; };
  pane.onclick = e => {
    if (skipClick || rowClick(e)) return; const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'over') over(b); if (o === 'end') boxEnd(b, b.e - S.now > 1 / 12 + 1e-6); if (o === 'shut') shutdown(); if (o === 'stop') stopHere(b); if (o === 'plan') go('today', 'plan'); if (o === 'pick') pickUp_();
    if (o === 'step') editTodo({ ...td('', 1, 10, b.t) }, true); if (o === 'back') endRest(b);
  };
};
/* the piece of the day you are in, enlarged. What has passed is faded, and the lower edge can be dragged */
function nowStrip(ng, b, nx) {
  const t0 = (b || nx).s, len = (b || nx).e - t0, id = b?.id || 'free' + nx.id, k = S.nk?.id === id ? S.nk.k : Math.max(56, Math.min(124, 128 / Math.max(.25, len))), y = h => (h - t0) * k + 10, st = new Strip(); S.nk = { id, k };
  const base = S.boxes.filter(q => q.e > t0 + 1e-6 && q.s < t0 + len + 2.2).sort((p, q) => p.s - q.s).slice(0, 4); let H = Math.min(236, y(base.at(-1).e) + 6); { const cut = base.find(q => q !== b && y(q.s) < H && y(q.e) > H + 6 && H - y(q.s) < 48); if (cut) H = Math.max(b ? y(b.e) + 10 : 0, y(cut.s)); } ng.style.height = H + 'px';
  ng.innerHTML = base.map(q => `<div class="bx ${kind(q)}${q === b ? ' cur' : ''}" data-b="${q.id}" style="--c:${hueB(q)}">${q === b ? '<u></u>' : `<span>${esc(nameOf(q))}</span><small>${q.k === 'pray' ? prayNote(q) : dur(q.e - q.s)}</small>`}</div>`).join('') + base.map(q => `<b class="nt${q === b ? ' me' : ''}" data-s="${q.id}"></b>`).join('') + '<b class="nt me" data-end></b>' + (b ? '<div class="nln"><b>Now</b></div>' + '<button id="grip" aria-label="Move the end. Use the up and down arrows"><i></i></button>' : '');
  const N = q => $(`[data-b="${q.id}"]`, ng), TL = q => $(`[data-s="${q.id}"]`, ng), endL = $('[data-end]', ng), grip = $('#grip', ng), num = $('#nm', pane), unit = $('#nu', pane); let mins_ = b ? Math.round((b.e - S.now) * 60) : 0;
  const edge = (l, h) => { ng.classList.toggle('more', l.some(q => y(q.s) < h - 4 && y(q.e) > h + 2)); l.forEach(q => { if (y(q.s) > h - 12) TL(q).hidden = true; }); }; // fade only what really goes on below
  const lay = (l, lean = 0) => { // every box and time to its place for this plan
    const L_ = base.map(q => l.find(x => x.id === q.id) || q); let last = -99; const me = b && L_.find(q => q.id === b.id), e = me ? me.e : null;
    L_.forEach((q, i) => { const n = N(q), h = (q.e - q.s) * k - 3 + (q === me ? lean : 0); st.to(n, y(q.s), h); n.classList.toggle('tiny', h < 36); const tl = TL(q), yy = y(q.s) - 9; tl.textContent = clock(q.s); st.to(tl, yy); const hide = yy - last < 16 || (e != null && q !== me && Math.abs(q.s - e) < 16 / k); tl.hidden = hide; if (!hide) last = yy; });
    if (me) { endL.textContent = clock(e); st.to(endL, y(e) - 9 + lean); st.to(grip, y(e) - 37 + lean); const hh = Math.max(H, y(e) + (L_.some(q => q.s > e - 1e-6) ? 62 : 10)), m = Math.max(0, Math.round((e - S.now) * 60)); if (ng.style.height !== hh + 'px') ng.style.height = hh + 'px'; edge(L_, hh); if (num && m !== mins_) { const [t, u] = leftOf(m); num.textContent = t; if (unit.textContent !== u + 'left') unit.textContent = u + 'left'; roll(num, m > mins_ ? 1 : -1); mins_ = m; } } else { endL.hidden = true; edge(L_, H); }
  };
  const old = ngWas && performance.now() - ngWas.t < 80 && !calm() ? ngWas : null; ngWas = null, was_ = n => { const c = n && st.m.get(n); return c && [c.y.x, c.h?.x, c.y.v, c.h?.v]; }, from = (n, w) => { if (!n || !w) return; st.to(n, w[0], w[1]); const c = st.m.get(n); c.y.v = w[2] || 0; if (c.h) c.h.v = w[3]; }; // each part goes on from its place and speed
  if (old) { for (const q of base) { const w = old.m[q.id] || old.m[q.from], n = N(q); if (w) from(n, w); else if (q === b) { const s = y(q.s); from(n, [s, 3, 0, 0]); from(endL, [s - 9]); from(grip, [s - 37]); mv(grip, [{ opacity: 0 }, { opacity: 1 }], 200, null, 120); } else mv(n, [{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], 220, null); from(TL(q), old.s[q.id]); } if (b && old.id === b.id) { from(endL, old.e); from(grip, old.g); } }
  offPage = () => { nowPrev = null; ngWas = { t: performance.now(), id: b?.id, m: Object.fromEntries(base.map(q => [q.id, was_(N(q))])), s: Object.fromEntries(base.map(q => [q.id, was_(TL(q))])), e: was_(endL), g: was_(grip) }; };
  lay(S.boxes); if (!b) return; nowPrev = l => lay(l || S.boxes); const line_ = () => { $('.nln', ng).classList.toggle('up', (b.e - S.now) * k < 13); $('u', N(b)).style.height = Math.max(0, (S.now - b.s) * k) + 'px'; $('.nln', ng).style.transform = `translateY(${y(S.now)}px)`; }; line_(); nowTick = () => { lay(S.boxes); line_(); };
  let g = null; const ok = a => { const e = r5(b.e + a); if (e <= S.now + 1e-6 || e - b.s < .5 - 1e-6 && a < 0) return null; const r = pushed(S.boxes, b.id, a); return r.wall || r.p.at(-1).e > dayFrom() + 24 + 1e-6 ? null : r; };
  const set = (a, lean) => { let n = 0, r = ok(0), s = Math.sign(a), stop = false; for (let i = 1; i <= Math.round(Math.abs(a) / .5); i++) { const q = ok(i * .5 * s); if (!q) { stop = true; break; } n = i * .5 * s; r = q; } if (g && n !== g.a) { hum(8); g.bump = false; } if (g && stop && !g.bump) { g.bump = true; hum(24); } if (g) { g.a = n; g.r = r; g.stop = stop; } lay(r.p, stop ? 0 : lean); return [n, r]; };
  const save = (a, r) => { drag_ = false; if (!a) return lay(S.boxes); const last = lastWork(r.p), sheet_ = r.late > 1e-6 && last.id !== b.id && last.e > workEnd() + 1e-6; if (sheet_) { return over(b, 'That moves your finish', a); } const was = same_(S.boxes); S.boxes = r.p; again(); toast(`Now until ${clock(r.p.find(x => x.id === b.id).e)}.${r.moved ? ` ${r.moved === 1 ? 'One box' : r.moved + ' boxes'} moved.` : ''}`, () => { S.boxes = was; again(); }); };
  grip.onpointerdown = e => { g = { y: e.clientY, a: 0, r: null }; drag_ = true; ng.classList.add('drag'); hum(12); try { grip.setPointerCapture(e.pointerId); } catch {} };
  grip.onpointermove = e => { if (!g) return; const d = (e.clientY - g.y) / k, a = Math.round(d / .5) * .5; set(a, Math.max(-7, Math.min(7, (d - a) * k * .22))); };
  grip.onpointerup = grip.onpointercancel = e => { if (!g) return; const q = g; g = null; ng.classList.remove('drag'); skipClick = true; setTimeout(() => { skipClick = false; }, 60); save(e.type === 'pointerup' ? q.a : 0, q.r); };
  grip.onkeydown = e => { const s = e.key === 'ArrowDown' ? .5 : e.key === 'ArrowUp' ? -.5 : 0; if (!s) return; e.preventDefault(); const r = ok(s); if (r) { save(s, r); $('#grip', pane)?.focus(); } };
}
/* stopping in the middle of a box. The part you did stays, and the rest is a box of its own that can start again later */
const record = b => { const s = Math.max(lastEnd() > S.now ? b.s : lastEnd(), b.s); if (S.now - s > 1e-6) S.acts.push({ s, e: S.now, t: b.t === 'away' ? null : b.t, n: b.n || null, deep: b.deep, ...(b.role ? { role: b.role, k: b.k, c: b.c } : {}) }); };
function cutHere(b) { const left = r5(b.e - S.now); record(b); if (S.now - b.s < 1 / 24) S.boxes = S.boxes.filter(x => x.id !== b.id); else b.e = r5(S.now); return left; }
const own_ = b => Object.fromEntries(['n', 'c', 'role', 'k'].filter(x => b[x]).map(x => [x, b[x]])); // what a box from a routine brings along
const restOf = (b, s, left) => ({ id: 'b' + ++uid, from: b.id, s: r5(s), e: r5(s + left), t: b.t, deep: b.deep, part: 1, ...own_(b) });
function pack(first, from) { // the rest goes in first, and the boxes after it make room around whatever is fixed
  const l = S.boxes.filter(b => b.s < from - 1e-6 && (b.e <= from + 1e-6 || fixed_(b))), F = S.boxes.filter(b => fixed_(b)).sort((a, b) => a.s - b.s), q = [...(first ? [first] : []), ...S.boxes.filter(b => !l.includes(b) && !fixed_(b)).sort((a, b) => a.s - b.s)]; let t = from;
  for (const b of q) { const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of F) if (x < f.e - 1e-6 && x + n > f.s + 1e-6) x = f.e; b.s = r5(x); b.e = r5(x + n); t = b.e; } if (first) S.boxes.push(first); sortB(); return S.boxes.at(-1).e;
}
const gapFor = (n, from, day = TODAY, to = 22) => { for (let s = r5(from); s + n <= to + 1e-6; s = r5(s + 1 / 12)) if (!S.plan[day].some(b => s < b.e - 1e-6 && s + n > b.s + 1e-6)) return s; return null; };
const keep_ = () => { const p = same_(S.boxes), q = same_(S.plan[TODAY + 1] || []), a = same_(S.acts), h = S.hold, l = { ...S.lines }; return () => { S.boxes = p; if (S.plan[TODAY + 1]) S.plan[TODAY + 1] = q; S.acts = a; S.hold = h; S.lines = l; again(); }; };
function stopHere(b) {
  const left = r5(b.e - S.now), undo = keep_(), later_ = (() => { const w = b.e, was = b.e; b.e = r5(S.now); const g = gapFor(left, S.now + .5); b.e = was; return g; })(), tom = gapFor(left, 9, TODAY + 1);
  const fin = (msg, put) => { const line = $('#sl').value.trim(); cutHere(b); const a = S.acts.at(-1); if (line && a) S.lines[a.s] = line; put(line); again(); closeSheet(); toast(msg, undo); };
  openSheet(top_('Stop here?', `${dur(left)} of ${esc(nameOf(b))} is left`) + `<input class="in" id="sl" placeholder="Where did you stop?" aria-label="Where did you stop?" autocomplete="off"><p class="s" style="margin:16px 2px 8px">When will you do the rest?</p><div class="stack">${later_ != null ? `<button class="opt" data-a="later">Later today<small class="num">${clock(later_)}</small></button>` : ''}${tom != null ? `<button class="opt" data-a="tom">Tomorrow<small class="num">${clock(tom)}</small></button>` : ''}<button class="opt" data-a="mine">I’ll pick it up myself<small>it waits here</small></button></div>`, {
    later: () => fin(`The rest starts at ${clock(later_)}.`, () => { S.boxes.push(restOf(b, later_, left)); sortB(); }), tom: () => fin(`The rest is planned for tomorrow at ${clock(tom)}.`, () => S.plan[TODAY + 1].push(restOf(b, tom, left))), mine: () => fin('The rest waits here.', line => { S.hold = { t: b.t, deep: b.deep, left, line, ...own_(b) }; })
  }, b);
}
function pickUp_() { const h = S.hold, undo = keep_(), c = cur(), s = c ? c.e : r5(S.now); S.hold = null; pack(restOf(h, s, h.left), s); again(); toast(`Planned from ${clock(s)}.${workEnd() > finish() + 1e-6 ? ` Your ${S.who ? 'work' : 'day'} now ends at ${clock(workEnd())}.` : ''}`, undo); }
/* stopOutside(name, until, more): something fixed begins now. It takes its time, whether or not a box is running, and the rest of that box follows it.
   `more` is laid over the new box, like { k: 'pray' }. Gives back { undo, first: the box with the rest, or null, e: when the day now ends } */
function stopOutside(n, until, more) {
  const b = cur(), undo = keep_(); let first = null; if (b) { const left = r5(b.e - S.now), work = !['rest', 'pray'].includes(kind(b)); cutHere(b); if (work && left > 1e-6) first = restOf(b, until, left); } S.boxes.push({ id: 'b' + ++uid, s: r5(S.now), e: r5(until), t: 'away', n, deep: 0, fix: 1, ...more }); const e = pack(first, until); return { undo, first, e };
}
/* endRest(box, words): back early. The rest of the box that was cut starts at once */
function endRest(b, said) { const undo = keep_(), was = b.e, nx = b.t === 'away' && S.boxes.find(x => x.part && Math.abs(x.s - was) < 1e-6); record(b); if (S.now - b.s < 1 / 24) S.boxes = S.boxes.filter(x => x !== b); else b.e = r5(S.now); if (nx) { const n = nx.e - nx.s; nx.s = r5(S.now); nx.e = r5(S.now + n); } again(); toast(said || (nx ? `${name_(nx)} goes on.` : 'Done resting.'), undo); }
/* running over: later boxes slide just far enough, and free time soaks it up */
function pushed(list, id, add) {
  const p = list.map(b => ({ ...b })).sort((a, b) => a.s - b.s), i = p.findIndex(b => b.id === id), fixed = p.filter((b, j) => j > i && fixed_(b)); p[i].e = r5(p[i].e + add); let moved = 0, t = p[i].e;
  const wall = fixed.find(f => p[i].s < f.e && t > f.s);
  for (const b of p.slice(i + 1)) { if (fixed.includes(b)) continue; const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of fixed) if (x < f.e && r5(x + n) > f.s) x = f.e; if (x !== b.s) { b.s = x; b.e = r5(x + n); moved++; } t = b.e; }
  p.sort((a, b) => a.s - b.s); return { p, moved, wall, late: Math.max(0, workEnd(p) - finish()) };
}
function over(b, title = 'How much longer?', first = .5) {
  const show = add => {
    const r = pushed(S.boxes, b.id, add), last = lastWork(r.p), past_ = r.p.at(-1).e > dayFrom() + 24;
    const no = r.wall || past_, txt = r.wall ? `${nameOf(r.wall)} is fixed at ${clock(r.wall.s)}, so this doesn’t fit.` : past_ ? dayFrom() ? 'That runs into the next day.' : 'That runs past midnight.' : r.late ? `${nameOf(last)} would end at ${clock(last.e)}, after your finish time of ${clock(finish())}.` : r.moved ? `${r.moved === 1 ? 'One box moves' : r.moved + ' boxes move'} later. You still finish by ${clock(finish())}.` : 'Nothing else has to move.';
    const use = drop => { const undo = keep_(); if (drop) { const n = last.e - last.s, t = S.plan[TODAY + 1], g = t && (gapFor(n, 9, TODAY + 1) ?? Math.max(9, ...t.map(x => x.e))); if (t) t.push({ ...last, id: 'b' + ++uid, s: r5(g), e: r5(g + n) }); S.boxes = pushed(S.boxes.filter(x => x.id !== last.id), b.id, add).p; } else S.boxes = r.p; closeSheet(); if (S.tour < 0) S.tab === 'today' && S.sub.today === 'now' ? again() : go('today', 'plan'); toast(drop ? `${nameOf(last)} is on tomorrow’s page.` : 'Plan updated. Changing it never lowers your score.', undo); };
    nowPrev?.(no ? null : r.p);
    openSheet(top_(title, esc(nameOf(b))) + `<div class="row">${[.5, 1, 1.5].map(v => `<button class="pill f" style="text-align:center" data-a="m" data-v="${v}" aria-pressed="${v === add}">+${dur(v)}</button>`).join('')}</div><p style="margin:16px 0">${txt}</p>`
      + (r.late && !no && last.id !== b.id ? `<div class="stack"><button class="btn go" data-a="tom">Move ${esc(nameOf(last))} to tomorrow</button><button class="btn" data-a="use">Work later today</button></div>` : `<button class="btn go wide" data-a="use" ${no ? 'disabled' : ''}>Use this plan</button>`), { m: x => show(+x.dataset.v), use: () => use(false), tom: () => use(true), bye: () => nowPrev?.() });
  }; show(first);
}
