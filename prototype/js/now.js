/* ---------- Now ---------- */
HELP['today.now'] = ['One thing at a time', ['The box you’re in is on top, enlarged. The faded part has passed.', '<b>Drag the handle</b> on its lower edge if it takes longer, or ends sooner. The boxes after it move, and nothing counts against you.', '<b>Stop here</b> keeps what you did and saves the rest for later today, tomorrow, or whenever you pick it up.', 'If something fixed comes in the middle, the box pauses and the rest starts again after it.', 'Steps for this task are your to-dos that belong to it. In breaks, small to-dos that fit show here too. In deep work, none do.']];
class Strip { // boxes on a column of time that slide and stretch, never jump
  constructor() { this.m = new Map(); }
  to(n, y, h) { let q = this.m.get(n); if (!q) { this.m.set(n, q = { y: new Spring(y, SP.snap), h: h == null ? null : new Spring(h, SP.snap) }); this.put(n, q); } else { q.y.go(y); if (h != null) q.h.go(h); this.run(); } }
  put(n, q) { n.style.transform = `translateY(${q.y.x.toFixed(1)}px)`; if (q.h) n.style.height = Math.max(3, q.h.x).toFixed(1) + 'px'; }
  run() { if (this.on) return; this.on = true; flow(dt => { let m = false; for (const [n, q] of this.m) { const a = q.y.step(dt), b = q.h?.step(dt); this.put(n, q); m = m || a || b; } this.on = !!m; return this.on; }); }
}
let ngWas = null; // where the boxes stood a moment ago, so a new plan flows on from there
const fixed_ = b => b.t === 'lunch' || b.fix, same_ = l => l.map(b => ({ ...b }));
V['today.now'] = () => {
  const b = cur(), h = S.hold, k = b && kind(b); if (k === 'pray') return prayNow(b); const nx = sortB().find(x => x.s >= (b ? b.e : S.now) - 1e-6), end = b ? b.e : nx?.s, mins = end ? Math.round((end - S.now) * 60) : 0, away = b?.t === 'away', rest = !b || k === 'rest', sw = b && !rest, back = away && nx?.part ? nx : null;
  const steps = sw && b.t ? S.todos.filter(t => t.t === b.t) : [], list = away ? [] : offer(rest ? 'rest' : k, end ? mins : 60, sw ? b.t : null).slice(0, rest ? 3 : 1), old = sw && b.t && [...S.acts].reverse().find(a => a.t === b.t && a.s < b.s && S.lines[a.s]);
  pane.innerHTML = `<div data-e="top"><p class="nk">${sw ? `<i class="bx ${k}" style="--c:${hueB(b)}"></i>` : ''}${away ? 'Paused' : k === 'deep' ? 'Deep work' : k === 'shallow' ? 'Shallow work' : b ? 'Rest' : 'Free time'}</p><h2 style="font-size:28px">${b ? esc(nameOf(b)) : end ? `Free until ${clock(end)}` : 'Nothing more planned'}</h2>${end ? `<p style="margin-top:6px"><span class="big num" id="nm">${mins}</span> <span class="s" style="font-size:16px">minutes left</span></p>` : ''}</div>`
    + (h ? `<div class="chg" data-e="hold" style="margin:14px 0 0"><h3>${dur(h.left)} of ${esc(nameOf(h))} is waiting</h3>${h.line ? `<p class="s" style="margin:4px 0 0">${esc(h.line)}</p>` : ''}<button class="btn go wide" style="margin-top:12px" data-o="pick">${b ? `Pick it up at ${clock(b.e)}` : 'Pick it up now'}</button></div>` : '')
    + (back ? `<p data-e="back" style="margin-top:8px">The rest of ${esc(nameOf({ ...back, part: 0 }))}, ${dur(back.e - back.s)}, starts again at ${clock(back.s)}.</p>` : old ? `<p class="s" data-e="old" style="margin-top:8px">Last time: ${esc(S.lines[old.s])}</p>` : '')
    + (b || nx ? '<div id="ng" data-e="ng"></div>' : '')
    + (b ? `<div class="row" data-e="acts" style="margin-top:14px"><button class="btn f" style="padding:0" data-o="over">More time</button>${sw ? '<button class="btn f" style="padding:0" data-o="stop">Stop here</button><button class="btn go f" style="padding:0" data-o="end">Finished</button>' : `<button class="btn go f" style="padding:0" data-o="back">${away ? 'I’m back' : 'End it now'}</button>`}</div>` : '<button class="btn wide" data-e="plan" style="margin-top:14px" data-o="plan">Plan this time</button>')
    + (sw ? `<h3 class="gh" data-e="gs">Steps for ${esc(nameOf(b))}</h3>${steps.filter(t => t.done == null).concat(steps.filter(t => t.done != null)).map(t => trow(t, '')).join('')}<button class="link" data-e="ns" data-o="step" style="padding:0">Add a step</button>` : '')
    + (list.length ? `<h3 class="gh" data-e="gl">${rest ? 'Small things that fit' : 'Also waiting'}</h3>${list.map(t => trow(t)).join('')}` : '')
    + (rest && !away ? `<p class="s" data-e="or" style="margin:8px 2px 0">${list.length ? 'Or just rest. They’ll wait.' : 'Nothing small fits here. Just rest.'}</p>` : k === 'deep' ? '<p class="s" data-e="or" style="margin:12px 2px 0">The phone stays quiet. Only a small dot appears, and no to-dos.</p>' : '')
    + '<div class="item" data-e="shut" style="margin-top:18px"><button class="btn wide" data-o="shut">Close the day</button></div>';
  { const n = $('#ng', pane); if (n) nowStrip(n, b, nx); }
  pane.onclick = e => {
    if (skipClick || rowClick(e)) return; const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'over') over(b); if (o === 'end') boxEnd(b); if (o === 'shut') shutdown(); if (o === 'stop') stopHere(b); if (o === 'plan') go('today', 'plan'); if (o === 'pick') pickUp_();
    if (o === 'step') editTodo({ ...td('', 1, 10, b.t) }, true); if (o === 'back') endRest(b);
  };
};
/* the piece of the day you are in, enlarged. What has passed is faded, and the lower edge can be dragged */
function nowStrip(ng, b, nx) {
  const t0 = b ? b.s : S.now, len = (b ? b.e : nx.s) - t0, id = b?.id || 'free', k = S.nk?.id === id ? S.nk.k : Math.max(56, Math.min(124, 128 / Math.max(.25, len))), y = h => (h - t0) * k + 10, st = new Strip(); S.nk = { id, k };
  const base = S.boxes.filter(q => q.e > t0 + 1e-6 && q.s < t0 + len + 2.2).sort((p, q) => p.s - q.s).slice(0, 4), H = Math.min(236, Math.max(y(b ? b.e : nx.s) + 62, y(base.at(-1).e) + 14)); ng.style.height = H + 'px';
  ng.innerHTML = base.map(q => `<div class="bx ${kind(q)}${q === b ? ' cur' : ''}" data-b="${q.id}" style="--c:${hueB(q)}">${q === b ? '<u></u>' : `<span>${esc(nameOf(q))}</span><small>${q.k === 'pray' ? prayNote(q) : dur(q.e - q.s)}</small>`}</div>`).join('') + base.map(q => `<b class="nt${q === b ? ' me' : ''}" data-s="${q.id}"></b>`).join('') + '<b class="nt me" data-end></b>' + (b ? '<div class="nln"><b>Now</b></div>' + '<button id="grip" aria-label="Move the end. Use the up and down arrows"><i></i></button>' : '');
  const N = q => $(`[data-b="${q.id}"]`, ng), TL = q => $(`[data-s="${q.id}"]`, ng), endL = $('[data-end]', ng), grip = $('#grip', ng), num = $('#nm', pane);
  const lay = (l, lean = 0) => { // every box and time to its place for this plan
    const L_ = base.map(q => l.find(x => x.id === q.id) || q); let last = -99; const me = b && L_.find(q => q.id === b.id), e = me ? me.e : null;
    L_.forEach((q, i) => { const n = N(q), h = (q.e - q.s) * k - 3 + (q === me ? lean : 0); st.to(n, y(q.s), h); n.classList.toggle('tiny', h < 36); const tl = TL(q), yy = y(q.s) - 9; tl.textContent = clock(q.s); st.to(tl, yy); const hide = yy - last < 16 || (e != null && q !== me && Math.abs(q.s - e) < 16 / k); tl.hidden = hide; if (!hide) last = yy; });
    if (me) { endL.textContent = clock(e); st.to(endL, y(e) - 9 + lean); st.to(grip, y(e) - 37 + lean); const hh = Math.max(H, y(e) + 62) + 'px'; if (ng.style.height !== hh) ng.style.height = hh; const t = String(Math.max(0, Math.round((e - S.now) * 60))); if (num && num.textContent !== t) { const up = +t > +num.textContent; num.textContent = t; roll(num, up ? 1 : -1); } } else endL.hidden = true;
  };
  const old = ngWas && performance.now() - ngWas.t < 80 && !calm() ? ngWas : null; ngWas = null;
  if (old) { for (const q of base) { const w = old.m[q.id] || old.m[q.from], n = N(q); if (w) st.to(n, w[0], w[1]); else mv(n, [{ opacity: 0 }, { opacity: 1 }], 260, null, 80); } if (old.title !== $('h2', pane).textContent) roll($('[data-e=top]', pane)); }
  offPage = () => { ngWas = { t: performance.now(), title: $('h2', pane)?.textContent, m: Object.fromEntries(base.map(q => { const c = st.m.get(N(q)); return [q.id, [c.y.x, c.h.x]]; })) }; };
  lay(S.boxes); if (!b) return; $('u', N(b)).style.height = Math.max(0, (S.now - b.s) * k) + 'px'; $('.nln', ng).style.transform = `translateY(${y(S.now)}px)`;
  let g = null; const ok = a => { const e = r5(b.e + a); if (e <= S.now + 1e-6 || e - b.s < .5 - 1e-6 && a < 0) return null; const r = pushed(S.boxes, b.id, a); return r.wall || r.p.at(-1).e > dayFrom() + 24 + 1e-6 ? null : r; };
  const set = (a, lean) => { let n = 0, r = ok(0), s = Math.sign(a), stop = false; for (let i = 1; i <= Math.round(Math.abs(a) / .5); i++) { const q = ok(i * .5 * s); if (!q) { stop = true; break; } n = i * .5 * s; r = q; } if (g && n !== g.a) { hum(8); g.bump = false; } if (g && stop && !g.bump) { g.bump = true; hum(24); } if (g) { g.a = n; g.r = r; g.stop = stop; } lay(r.p, stop ? 0 : lean); return [n, r]; };
  const save = (a, r) => { drag_ = false; if (!a) return lay(S.boxes); const last = lastWork(r.p), sheet_ = r.late > 1e-6 && last.id !== b.id && last.e > workEnd() + 1e-6; if (sheet_) { over(b, 'That moves your finish', a); lay(S.boxes); return; } const was = same_(S.boxes); S.boxes = r.p; again(); toast(`Now until ${clock(r.p.find(x => x.id === b.id).e)}.${r.moved ? ` ${r.moved === 1 ? 'One box' : r.moved + ' boxes'} moved.` : ''}`, () => { S.boxes = was; again(); }); };
  grip.onpointerdown = e => { g = { y: e.clientY, a: 0, r: null }; drag_ = true; ng.classList.add('drag'); hum(12); try { grip.setPointerCapture(e.pointerId); } catch {} };
  grip.onpointermove = e => { if (!g) return; const d = (e.clientY - g.y) / k, a = Math.round(d / .5) * .5; set(a, Math.max(-7, Math.min(7, (d - a) * k * .22))); };
  grip.onpointerup = grip.onpointercancel = e => { if (!g) return; const q = g; g = null; ng.classList.remove('drag'); skipClick = true; setTimeout(() => { skipClick = false; }, 60); save(e.type === 'pointerup' ? q.a : 0, q.r); };
  grip.onkeydown = e => { const s = e.key === 'ArrowDown' ? .5 : e.key === 'ArrowUp' ? -.5 : 0; if (!s) return; e.preventDefault(); const r = ok(s); if (r) { save(s, r); $('#grip', pane)?.focus(); } };
}
/* stopping in the middle of a box. The part you did stays, and the rest is a box of its own that can start again later */
const record = b => { const s = Math.max(lastEnd() > S.now ? b.s : lastEnd(), b.s); if (S.now - s > 1e-6) S.acts.push({ s, e: S.now, t: b.t === 'away' ? null : b.t, n: b.n || null, deep: b.deep, ...(b.role ? { role: b.role, k: b.k, c: b.c } : {}) }); };
function cutHere(b) { const left = r5(b.e - S.now); record(b); if (S.now - b.s < 1 / 24) S.boxes = S.boxes.filter(x => x.id !== b.id); else b.e = r5(S.now); return left; }
const restOf = (b, s, left) => ({ id: 'b' + ++uid, from: b.id, s: r5(s), e: r5(s + left), t: b.t, deep: b.deep, part: 1, ...(b.role ? { n: b.n, role: b.role, k: b.k, c: b.c } : {}) });
function pack(first, from) { // the rest goes in first, and the boxes after it make room around whatever is fixed
  const l = S.boxes.filter(b => b.s < from - 1e-6 && (b.e <= from + 1e-6 || fixed_(b))), F = S.boxes.filter(b => fixed_(b)).sort((a, b) => a.s - b.s), q = [...(first ? [first] : []), ...S.boxes.filter(b => !l.includes(b) && !fixed_(b)).sort((a, b) => a.s - b.s)]; let t = from;
  for (const b of q) { const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of F) if (x < f.e - 1e-6 && x + n > f.s + 1e-6) x = f.e; b.s = r5(x); b.e = r5(x + n); t = b.e; } if (first) S.boxes.push(first); sortB(); return S.boxes.at(-1).e;
}
const gapFor = (n, from, day = TODAY, to = 22) => { for (let s = r5(from); s + n <= to + 1e-6; s = r5(s + 1 / 12)) if (!S.plan[day].some(b => s < b.e - 1e-6 && s + n > b.s + 1e-6)) return s; return null; };
const keep_ = () => { const p = same_(S.boxes), q = same_(S.plan[TODAY + 1] || []), a = same_(S.acts), h = S.hold, l = { ...S.lines }; return () => { S.boxes = p; if (S.plan[TODAY + 1]) S.plan[TODAY + 1] = q; S.acts = a; S.hold = h; S.lines = l; again(); }; };
function stopHere(b) {
  const left = r5(b.e - S.now), undo = keep_(), later_ = (() => { const w = b.e, was = b.e; b.e = r5(S.now); const g = gapFor(left, S.now + .5); b.e = was; return g; })(), tom = TODAY < 365 ? gapFor(left, 9, TODAY + 1) : null;
  const fin = (msg, put) => { const line = $('#sl').value.trim(); cutHere(b); const a = S.acts.at(-1); if (line && a) S.lines[a.s] = line; put(line); closeSheet(); again(); toast(msg, undo); };
  openSheet(top_('Stop here?', `${dur(left)} of ${esc(nameOf(b))} is left`) + `<input class="in" id="sl" placeholder="Where did you stop?" aria-label="Where did you stop?" autocomplete="off"><p class="s" style="margin:16px 2px 8px">When will you do the rest?</p><div class="stack">${later_ != null ? `<button class="opt" data-a="later">Later today<small class="num">${clock(later_)}</small></button>` : ''}${tom != null ? `<button class="opt" data-a="tom">Tomorrow<small class="num">${clock(tom)}</small></button>` : ''}<button class="opt" data-a="mine">I’ll pick it up myself<small>it waits here</small></button></div>`, {
    later: () => fin(`The rest starts at ${clock(later_)}.`, () => { S.boxes.push(restOf(b, later_, left)); sortB(); }), tom: () => fin(`The rest is planned for tomorrow at ${clock(tom)}.`, () => S.plan[TODAY + 1].push(restOf(b, tom, left))), mine: () => fin('The rest waits here.', line => { S.hold = { ...restOf(b, 0, left), part: 0, left, line }; })
  }, b);
}
function pickUp_() { const h = S.hold, undo = keep_(), c = cur(), s = c ? c.e : r5(S.now); S.hold = null; const e = pack(restOf(h, s, h.left), s); again(); toast(`Planned from ${clock(s)}.${workEnd() > finish() + 1e-6 ? ` Your ${S.who ? 'work' : 'day'} now ends at ${clock(workEnd())}.` : ''}`, undo); }
function stopOutside(n, until) { // something fixed begins in the middle of a box: it takes its time, and the rest of the box follows it
  const b = cur(), undo = keep_(); let first = null; if (b) { const left = r5(b.e - S.now), work = kind(b) !== 'rest'; cutHere(b); if (work && left > 1e-6) first = restOf(b, until, left); } S.boxes.push({ id: 'b' + ++uid, s: r5(S.now), e: r5(until), t: 'away', n, deep: 0, fix: 1 }); const e = pack(first, until); return { undo, first, e };
}
function endRest(b) { const undo = keep_(), was = b.e, nx = b.t === 'away' && S.boxes.find(x => x.part && Math.abs(x.s - was) < 1e-6); record(b); if (S.now - b.s < 1 / 24) S.boxes = S.boxes.filter(x => x !== b); else b.e = r5(S.now); if (nx) { const n = nx.e - nx.s; nx.s = r5(S.now); nx.e = r5(S.now + n); } again(); toast(nx ? `${task(nx.t)?.n} goes on.` : 'Done resting.', undo); }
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
    const use = drop => { S.boxes = drop ? pushed(S.boxes.filter(x => x.id !== last.id), b.id, add).p : r.p; closeSheet(); if (S.tour < 0) go('today', 'plan'); toast('Plan updated. Changing it never lowers your score.'); };
    openSheet(top_(title, esc(nameOf(b))) + `<div class="row">${[.5, 1, 1.5].map(v => `<button class="pill f" style="text-align:center" data-a="m" data-v="${v}" aria-pressed="${v === add}">+${dur(v)}</button>`).join('')}</div><p style="margin:16px 0">${txt}</p>`
      + (r.late && !no && last.id !== b.id ? `<div class="stack"><button class="btn go" data-a="tom">Move ${esc(nameOf(last))} to tomorrow</button><button class="btn" data-a="use">Work later today</button></div>` : `<button class="btn go wide" data-a="use" ${no ? 'disabled' : ''}>Use this plan</button>`), { m: x => show(+x.dataset.v), use: () => use(false), tom: () => use(true) });
  }; show(first);
}
