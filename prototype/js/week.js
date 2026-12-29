/* ---------- the same page from further away: a week and a month on one sheet each ---------- */
HELP['week.plan'] = ['Your week hangs from one line', ['The more work a day holds, the lower it hangs. Below the dashed line is more than a full day.', 'A solid date has deep work. A ring has only shallow work.', '<b>Keep still on a box</b> to pick it up, then carry it to another day. It finds the nearest free place, and the line moves with it.', '<b>Double tap</b> to switch to planning, then glide down a day to add whole hours. Keep still instead to go into that day for an exact start.', 'To cancel or remove a box, slide it down to the strip at the bottom and let go.', 'Glide across to look. Tap a day to open it.', 'The bar at the top shows your deep hours. Tap it to set your targets.'], 1];
HELP['week.review'] = ['Ten quiet minutes a week', ['Look at the numbers, then write what helped and what got in the way.']];
HELP['week.next'] = ['Goals get time first', ['Share out next week’s deep hours between your goals. The app books them before anything else.']];
const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], openDay = (d, at, el_) => { S.day = d; S.at = at ?? null; S.whole = false; go('today', 'plan', true, el_ ? [...touched, .35] : undefined); };
const dayDeep = d => S.plan[d].reduce((t, b) => t + (kind(b) === 'deep' ? b.e - b.s : 0), 0), dayShallow = d => S.plan[d].reduce((t, b) => t + (kind(b) === 'shallow' ? b.e - b.s : 0), 0);
/* glide to look, tap to open. The part under the finger swells and its neighbors give way */
function peek(box_, { paint, read, open, say, twice, looked }) {
  let f = null, amp = 0, raf = 0, last = 0, dead = false, said = '', tap1 = null, tapT = 0; const p = { x: 0, y: 0 }, lab = new Label(say); paint(p, 0);
  const frame = ts => { raf = 0; if (dead) return; const dt = Math.min(50, ts - (last || ts - 16)); last = ts; if (f) { const k = calm() ? 1 : 1 - Math.exp(-dt / 45); p.x += (f.x - p.x) * k; p.y += (f.y - p.y) * k; } const w = f?.go && !calm() ? 1 : 0; amp += (w - amp) * (1 - Math.exp(-dt / 80)); if (Math.abs(w - amp) < .004) amp = w; paint(p, amp); const more = lab.step(dt / 1000); if (f || more || amp !== w) raf = requestAnimationFrame(frame); else last = 0; };
  const run_ = () => { if (!raf) raf = requestAnimationFrame(frame); }, XY = e => { const r = box_.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const tell = () => { const t = read(f); if (t !== said) { said = t; lab.set(t); try { navigator.vibrate?.(4); } catch {} } };
  box_.onpointerdown = e => { if (f || e.button > 0) return; const q = XY(e); f = { ...q, id: e.pointerId, x0: q.x, y0: q.y }; p.x = q.x; p.y = q.y; try { box_.setPointerCapture(e.pointerId); } catch {} };
  box_.onpointermove = e => { if (f?.id !== e.pointerId) return; const q = XY(e); f.x = q.x; f.y = q.y; if (!f.go && Math.hypot(q.x - f.x0, q.y - f.y0) < 8) return; f.go = true; tell(); run_(); };
  box_.onpointerup = e => { if (f?.id !== e.pointerId) return; const q = f; f = null; said = ''; lab.show(false); run_(); if (q.go) return looked?.(); if (!twice) return open(q); if (tap1 && performance.now() - tap1.t < 340 && Math.hypot(q.x - tap1.x, q.y - tap1.y) < 40) { clearTimeout(tapT); tap1 = null; return twice(q); } tap1 = { x: q.x, y: q.y, t: performance.now() }; tapT = setTimeout(() => { tap1 = null; if (!dead) open(q); }, 345); };
  box_.onpointercancel = () => { f = null; said = ''; lab.show(false); run_(); };
  offPage = () => { dead = true; clearTimeout(tapT); };
}
const G2 = (d, w) => Math.exp(-((d / w) ** 2));
/* Week: seven days hang from one line. The line is the day's curve on its side, and the work itself bends it:
   the more a day holds, the lower it hangs. Carry a box to another day and both ends move under your finger. */
const FULL_ = { day: 7, deep: 12 }, wk = { y: [], v: [], seen: 0 }; // what a full day holds, and the week's deep target. Both are the person's to change
const work = b => kind(b) === 'deep' || kind(b) === 'shallow' || kind(b) === 'none';
V['week.plan'] = () => {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => S.week + i), past = i => days[i] < TODAY, plan = i => S.plan[days[i]];
  pane.className = 'page';
  pane.innerHTML = `<button id="deepm" data-w="aim" aria-label="Change the targets"><span class="row sp"><span><b class="num" id="dh"></b> <span class="s">deep</span></span><span class="s num" id="da"></span></span><span id="dbar"></span></button><div id="wkw"><div id="wk"><i id="wfull"><b>Full</b></i><svg id="wline" aria-hidden="true"><path/></svg>${DN.map((n, i) => `<span class="wn${days[i] === TODAY ? ' now' : ''}">${n}</span><i class="wt"></i>`).join('')}<div id="wgrid">${[...Array(24).keys()].map(h => `<i class="wr"></i><b class="wl num">${h}:00</b>`).join('')}<div class="wsel" id="wsel"></div><div class="wsel dash" id="wslot"></div></div>${days.map((d, i) => `<button class="wc${past(i) ? ' past' : ''}${dayOff(d) ? ' hol' : ''}" data-d="${d}"><span></span></button>`).join('')}${days.map(d => `<b class="bead num" aria-hidden="true">${dnum(d)}</b>`).join('')}<div id="wheld" class="bx"></div><div class="tm live num"><b></b></div><div class="tm live num"><b></b></div><div id="wsay" class="num"></div><div id="ghost"></div></div><div id="note" role="status" hidden><p></p><button class="btn" data-pe="no">Back to the week</button></div></div>`;
  const wrap = $('#wkw'), B = $('#wk'), grid = $('#wgrid'), cols = $$('.wc', B), beads = $$('.bead', B), names = $$('.wn', B), ropes = $$('.wt', B), path = $('path', B), rules = $$('.wr', B), hrs = $$('.wl', B), sel = $('#wsel'), slotEl = $('#wslot'), held = $('#wheld'), tms = $$('.tm', B), say = $('#wsay'), full = $('#wfull'), note = $('#note', wrap), lab = new Label(say);
  /* the box being drawn, the free place and the two times flow, as on a day */
  const SL = { l: new Spring(0, SP.pop), r: new Spring(0, SP.pop), a: new Spring(0, SP.snap), b: new Spring(0, SP.snap), o: new Spring(0, SP.fade, .01) }, place = new Shape(SP.snap), ty = tms.map(() => new Spring(0, SP.snap)), seen = new Map(); let li = 0, going = 0;
  const X0 = 40, R = 14, Y0 = 34, SAG = 38, TOP = 102; let BW = B.clientWidth || 340, W = BW - X0, H = (B.clientHeight || 420) - TOP - 4, ln, dead = false, raf = 0, last = 0, amp = 0, fx = X0 + W / 2;
  let f = null, tap = null, g = null, gi = 0, car = null, armed = false, note_ = 0, openT = 0, lastTap = null, se = [0, 0], bumped = 0, said = '', wasDay = -1, off = false; const xs = Array(8).fill(0), now = () => performance.now();
  const calmY = l => Y0 + SAG * Math.min(1.3, l), hours = (i, not) => plan(i).reduce((t, b) => t + (work(b) && b !== not ? b.e - b.s : 0), 0), deepOf = i => plan(i).reduce((t, b) => t + (kind(b) === 'deep' ? b.e - b.s : 0), 0);
  const buzz = (ms, sure) => { try { if (f || sure) navigator.vibrate?.(ms); } catch {} }, run_ = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function measure() { // the hours in use get the room, so the names can be read
    let a = 8, z = 19; days.forEach((_, i) => plan(i).forEach(b => { a = Math.min(a, Math.floor(b.s)); z = Math.max(z, Math.ceil(b.e)); })); ln = new Lines({ P: H, work: [a, z], tall: 2, low: .13 });
    rules.forEach((n, h) => { n.style.transform = `translateY(${ln.pos(h).toFixed(1)}px)`; n.style.opacity = h >= a && h <= z ? .7 : 0; }); let p = -99; hrs.forEach((n, h) => { const y = ln.pos(h), on = h >= a && h <= z && y - p > 22; n._y = y; n._on = on; if (on) p = y; n.style.transform = `translateY(${(y - 9).toFixed(1)}px)`; });
  }
  const box_ = b => { const y = ln.pos(b.s), h = ln.pos(b.e) - y; return `<i class="bx ${kind(b)}${h < 17 ? ' xs' : ''}" data-b="${b.id}" style="--c:${hueB(b)};top:${y.toFixed(1)}px;height:${Math.max(3, h - 1.5).toFixed(1)}px"><em>${esc(nameOf(b))}</em></i>`; };
  function sync() {
    if (dead) return; measure(); const had = seen.size, old = new Map(seen); seen.clear(); cols.forEach((c, i) => { const span = $('span', c), nodes_ = new Map([...span.children].map(n => [n.dataset.b, n])); span.innerHTML = plan(i).map(box_).join(''); if (!had) return plan(i).forEach(b => seen.set(b.id, [i, ln.pos(b.s), Math.max(3, ln.pos(b.e) - ln.pos(b.s) - 1.5)]));
      plan(i).forEach(b => { const y = ln.pos(b.s), h = Math.max(3, ln.pos(b.e) - y - 1.5), o = old.get(b.id), n = $(`[data-b="${b.id}"]`, span); seen.set(b.id, [i, y, h]); n.style.transformOrigin = '0 0'; if (!o) mv(n, [{ opacity: 0 }, { opacity: 1 }], 140, null); else if (o[0] === i && (Math.abs(o[1] - y) > .5 || Math.abs(o[2] - h) > .5)) mv(n, [{ transform: `translateY(${(o[1] - y).toFixed(1)}px) scaleY(${(o[2] / h).toFixed(3)})` }, { transform: 'none' }], 400, '--move'); old.delete(b.id); });
      for (const [id, n] of nodes_) if (old.has(id) && old.get(id)[0] === i && !days.some((_, k) => plan(k).some(b => b.id === id)) && !n.classList.contains('gone')) { span.append(n); mv(n, [{ scale: 1, opacity: 1 }, { scale: '.94 .2', opacity: 0 }], 210, null).then(() => n.remove()); } const h = hours(i); c.setAttribute('aria-label', `${FULL[i]} ${dnum(days[i])}, ${h ? (deepOf(i) ? dur(deepOf(i)) + ' deep, ' : '') + dur(h) + ' of work' : 'nothing planned'}${h > FULL_.day ? ', more than a full day' : ''}. Opens the day.`); });
    beads.forEach((n, i) => { n.className = 'bead num' + (deepOf(i) >= 1 ? ' solid' : hours(i) ? ' ring' : '') + (days[i] === TODAY ? ' now' : '') + (past(i) ? ' past' : ''); });
    const all = days.flatMap((_, i) => plan(i).filter(b => kind(b) === 'deep')), d = all.reduce((t, b) => t + b.e - b.s, 0), by = {}; all.forEach(b => { by[b.t] = (by[b.t] || 0) + b.e - b.s; });
    const words_ = (n, t) => { if (n.textContent === t) return; const had = n.textContent; n.textContent = t; if (had) roll(n); }; words_($('#dh'), dur(d)); words_($('#da'), `target ${dur(FULL_.deep)}`);
    const bar_ = $('#dbar'), segs = new Map([...bar_.children].map(n => [n.dataset.t, n])); for (const [t, h] of Object.entries(by)) { let n = segs.get(t); if (!n) { n = el('<i></i>'); n.dataset.t = t; n.style.cssText = `--c:${hue(task(t))};width:0`; bar_.append(n); if (had) n.offsetWidth; } segs.delete(t); n.style.width = h / Math.max(d, FULL_.deep) * 100 + '%'; } segs.forEach(n => { n.style.width = 0; n.dataset.t = ''; setTimeout(() => n.remove(), 480); }); run_();
  }
  const dayAt = x => { let i = 0; while (i < 6 && x >= xs[i + 1]) i++; return i; };
  function loads() { // a carried box weighs on the days it hangs between
    const l = days.map((_, i) => hours(i, car?.b)); if (car && work(car.b)) { const h = car.b.e - car.b.s, p = Math.max(0, Math.min(6, (car.x - X0) / W * 7 - .5)), i = Math.floor(p), k = p - i; l[i] += h * (1 - k); if (i < 6) l[i + 1] += h * k; } return l;
  }
  function draw() {
    const w = cols.map((_, i) => 1 + amp * (car ? 1.3 : 2.4) * G2(i + .5 - (fx - X0) / W * 7, .72)), s = w.reduce((a, b) => a + b, 0); let x = X0; const cx = [];
    cols.forEach((c, i) => { const v = w[i] / s * W; xs[i] = x; cx.push(x + v / 2); c.style.transform = `translateX(${(x + 1.5).toFixed(1)}px)`; c.style.width = (v - 3).toFixed(1) + 'px'; names[i].style.transform = `translateX(${(x + v / 2 - 20).toFixed(1)}px)`; x += v; }); xs[7] = x;
    beads.forEach((n, i) => { n.style.transform = `translate(${(cx[i] - R).toFixed(1)}px,${(wk.y[i] - R).toFixed(1)}px)`; ropes[i].style.transform = `translate(${cx[i].toFixed(1)}px,${wk.y[i].toFixed(1)}px) scaleY(${Math.max(0, TOP - wk.y[i]).toFixed(1)})`; });
    const P = [[X0 - 14, Y0 - 6], ...cx.map((a, i) => [a, wk.y[i]]), [BW + 10, Y0 - 6]]; let d = `M${P[0]}`; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], t = 6; d += `C${(b[0] + (c[0] - a[0]) / t).toFixed(1)},${(b[1] + (c[1] - a[1]) / t).toFixed(1)} ${(c[0] - (e[0] - b[0]) / t).toFixed(1)},${(c[1] - (e[1] - b[1]) / t).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`; } path.setAttribute('d', d);
    full.style.transform = `translateY(${calmY(1)}px)`;
    const mark = (n, x, y, w, h, o) => { n.style.visibility = o > .02 ? 'visible' : 'hidden'; if (o <= .02) return; n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; n.style.width = Math.max(3, w).toFixed(1) + 'px'; n.style.height = Math.max(3, h).toFixed(1) + 'px'; n.style.opacity = o.toFixed(2); };
    const live = g && g.stage !== 'press'; if (g) li = gi; mark(sel, xs[li] + 1.5 + SL.l.x, se[0], xs[li + 1] - xs[li] - 3 + SL.r.x - SL.l.x, se[1] - se[0], SL.o.x); if (car?.to) { const { i, s } = car.to; place.at(i + ':' + s, xs[i] + 1.5, ln.pos(s), xs[i + 1] - xs[i] - 3, ln.pos(s + car.len) - ln.pos(s)); } place.o.go(car?.to && !off ? 1 : 0); mark(slotEl, place.x, place.y, place.w, place.h, place.o.x);
    if (car) { const w = car.sw.x; held.style.width = w.toFixed(1) + 'px'; held.style.transform = `translate(${(car.x + car.sx.x - w / 2).toFixed(1)}px,${(car.y - car.off + TOP).toFixed(1)}px) scale(${(1 + .05 * car.sl.x).toFixed(3)})`; }
    const t = off ? [] : live ? (q => q.ok ? [[q.s, se[0]], [q.e, se[1]]] : [])(g.sel()) : car?.to ? [[car.to.s, ln.pos(car.to.s)], [r5(car.to.s + car.len), ln.pos(car.to.s + car.len)]] : []; if (t.length && t[1][1] - t[0][1] < 15) { const m = (t[0][1] + t[1][1]) / 2; t[0][1] = m - 7.5; t[1][1] = m + 7.5; }
    tms.forEach((n, i) => { const fresh = n.hidden; n.hidden = !t[i]; if (t[i]) { const w = clock(t[i][0]), b = n.firstChild; if (b.textContent !== w) { b.textContent = w; if (!fresh) roll(b, n._v > t[i][0] ? -1 : 1); } n._v = t[i][0]; fresh ? ty[i].set(t[i][1]) : ty[i].go(t[i][1]); n.style.transform = `translateY(${(ty[i].x + TOP - 9).toFixed(1)}px)`; } }); hrs.forEach(n => { n.style.opacity = n._on && !t.some(a => Math.abs(a[1] - n._y) < 16) ? 1 : 0; });
  }
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(.04, (ts - (last || ts - 16)) / 1000); last = ts; let still = true;
    if (g && !off) { g.tick(now()); if (g.stage === 'quarters') return dive(); }
    const goal = loads().map(h => calmY(h / FULL_.day)); if (wk.y.length !== 7) { wk.y = goal.map(() => Y0); wk.v = goal.map(() => 0); } // the days drop into place the first time
    for (let i = 0; i < 7; i++) { if (calm()) { wk.y[i] = goal[i]; continue; } for (let n = 0; n < 2; n++) { wk.v[i] += ((goal[i] - wk.y[i]) * 210 - wk.v[i] * 15) * dt / 2; wk.y[i] += wk.v[i] * dt / 2; } if (Math.abs(goal[i] - wk.y[i]) > .15 || Math.abs(wk.v[i]) > 2) still = false; else { wk.y[i] = goal[i]; wk.v[i] = 0; } }
    const want = (f?.go || g || car) && !calm() ? 1 : 0, k = calm() ? 1 : 1 - Math.exp(-dt / .05); amp += (want - amp) * (calm() ? 1 : 1 - Math.exp(-dt / .08)); if (Math.abs(want - amp) > .004) still = false; else amp = want; if (f) fx += ((g ? X0 + (gi + .5) * W / 7 : f.x) - fx) * k;
    if (g && g.stage !== 'press') { const q = g.sel(); if (SL.o.to === 0) { const y = f ? f.y - TOP : ln.pos(q.s), m = f ? f.x - xs[gi] : 20, w = xs[gi + 1] - xs[gi] - 3; SL.l.set(Math.max(0, m - 12)); SL.r.set(Math.min(0, m + 12 - w)); SL.a.set(y - 9); SL.b.set(y + 9); SL.o.set(.35); } SL.a.go(ln.pos(q.s) + 1); SL.b.go(ln.pos(q.e) - 1); SL.l.go(off ? 7 : 0); SL.r.go(off ? -7 : 0); SL.o.go(1); } // the finger takes charge of the hour
    for (const q of [...Object.values(SL), ...ty, place]) if (q.step(dt)) still = false; if (car) for (const q of [car.sw, car.sx, car.sl]) if (q.step(dt)) still = false; se = [SL.a.x, SL.b.x]; if (lab.step(dt)) still = false;
    draw(); if (f || g || car || !still) raf = requestAnimationFrame(frame); else last = 0;
  }
  const label = (t, n = '') => { if (t + n !== said) { said = t + n; lab.set(t + (n ? `<small>${esc(n)}</small>` : '')); if (g) buzz(4); } }; // over the line, so a thumb on the days never covers it
  const quietly = () => { said = ''; off = false; bin.off(); held.classList.remove('off'); sel.classList.remove('off'); lab.show(false); f = null; bumped = 0; wasDay = -1; B.classList.remove('touch'); run_(); };
  function look_() { const i = dayAt(f.x), h = ln.inv(f.y - TOP), b = f.y > TOP && plan(i).find(q => h >= q.s && h < q.e), n = hours(i), room = FULL_.day - n; if (i !== wasDay) { wasDay = i; buzz(6); } label(b ? `${DN[i]} ${dnum(days[i])}, ${esc(nameOf(b))}` : `${FULL[i]} ${dnum(days[i])}`, b ? `${clock(b.s)} to ${clock(b.e)}` : `${evNames(days[i]) ? evNames(days[i]) + ', ' : ''}${!n ? 'nothing planned' : deepOf(i) ? dur(deepOf(i)) + ' deep' : 'no deep work'}, ${room > 0 ? 'room for ' + dur(room) : room < 0 ? dur(-room) + ' over a full day' : 'a full day'}`); }

  /* carrying a box: it finds the nearest free place in the day under the finger */
  function slot(i, s, len, b) {
    const l = plan(i).filter(q => q !== b).sort((a, z) => a.s - z.s); let at_ = 0, best = null; for (const q of [...l, { s: 24, e: 24 }]) { if (q.s - at_ >= len - 1e-6) { const c = r5(Math.max(at_, Math.min(q.s - len, s))); if (best === null || Math.abs(c - s) < Math.abs(best - s)) best = c; } at_ = Math.max(at_, q.e); } return best;
  }
  function lift(b, i) {
    const n = $(`[data-b="${b.id}"]`, B), y0 = ln.pos(b.s); car = { b, from: i, len: b.e - b.s, off: f.y - TOP - y0, x: f.x, y: f.y - TOP, w: Math.max(74, xs[i + 1] - xs[i]), to: { i, s: b.s }, sw: new Spring(xs[i + 1] - xs[i] - 3, SP.pop).go(Math.max(74, xs[i + 1] - xs[i])), sx: new Spring((xs[i] + xs[i + 1]) / 2 - f.x, SP.move).go(0), sl: new Spring(0, SP.pop, .01).go(1) }; n?.classList.add('gone'); going++; place.put(xs[i] + 1.5, y0, xs[i + 1] - xs[i] - 3, ln.pos(b.e) - y0, i + ':' + b.s);
    held.className = 'bx on ' + kind(b); held.style.setProperty('--c', hueB(b)); held.style.opacity = ''; held.style.height = Math.max(22, ln.pos(b.e) - y0) + 'px'; held.innerHTML = `<em>${esc(nameOf(b))}</em>`; B.classList.add('touch'); bin.on('Let go here to remove'); buzz(18); wasDay = i; carry();
  }
  function carry() {
    car.x = f.x; car.y = f.y - TOP; const i = dayAt(f.x), s0 = ln.inv(car.y - car.off), s = r5(car.b.s + Math.round((s0 - car.b.s) * 2) / 2);
    if (i !== wasDay) { wasDay = i; buzz(9); } const no = past(i) ? 'That day has passed' : (car.near = slot(i, Math.max(0, Math.min(24 - car.len, s)), car.len, car.b)) === null ? 'No room that long' : ''; if (no) { if (!bumped) { bumped = 1; buzz(28); } } else { bumped = 0; car.to = { i, s: car.near }; }
    const n = car.to ? hours(car.to.i, car.b) + (work(car.b) ? car.len : 0) : 0, room = FULL_.day - n; label(`${DN[car.to.i]} ${dnum(days[car.to.i])}`, no || (room > 0 ? 'room left for ' + dur(room) : room < 0 ? dur(-room) + ' over a full day' : 'a full day')); run_();
  }
  function put(keep) {
    if (off && keep) { const b = car.b, me = going, t = held.style.transform; car = null; mv(held, [{ transform: t, opacity: 1 }, { transform: t + ' scale(.3)', opacity: 0 }], 200, null).then(() => { if (me === going && !car) held.className = 'bx'; }); sync(); return removeBox(b); } // it shrinks into the strip
    const c = car, b = c.b, was = [b.s, b.e, c.from], from = held.getBoundingClientRect(); car = null; held.className = 'bx'; if (keep && c.to && (c.to.i !== c.from || c.to.s !== b.s)) { S.plan[days[c.from]] = plan(c.from).filter(q => q !== b); b.s = c.to.s; b.e = r5(b.s + c.len); delete b.ahead; plan(c.to.i).push(b);
      const back = S.plan, A = days[c.from], Z = days[c.to.i]; if (S.tour < 0) toast(`Moved to ${c.to.i === c.from ? '' : FULL[c.to.i] + ', '}${clock(b.s)}`, () => { if (back[A].some(q => q !== b && was[0] < q.e - 1e-6 && was[1] > q.s + 1e-6)) return; back[Z] = back[Z].filter(q => q !== b); [b.s, b.e] = was; back[A].push(b); weekView?.(); }); setTimeout(() => fire('carried')); }
    sync(); draw(); const n = $(`[data-b="${b.id}"]`, B), to = n?.getBoundingClientRect(); if (to) { n.style.transformOrigin = '0 0'; mv(n, [{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${to.width ? (from.width / to.width).toFixed(3) : 1},${to.height ? (from.height / to.height).toFixed(3) : 1})` }, { transform: 'none' }], 460, '--move'); } // it settles from your hand into its place
  }

  /* adding a box: the same double tap and glide as on a day, in whole hours. A hold goes into that day for an exact start */
  function begin(i, x, y) {
    if (past(i)) { toast('That day has passed.'); return false; } const n = new Glide({ P: H, boxes: plan(i), work: [0, 24], W, strict: true }); n.b = ln.b; if (y < TOP || !n.down(x, y - TOP, now())) { toast('That time is taken. Start on an empty place.'); return false; }
    g = n; gi = i; SL.o.set(0); B.classList.add('touch'); note.hidden = true; read(); return true;
  }
  function read() { if (g.stage === 'press') return; bin.on('Let go here to cancel'); const q = g.sel(), d = g.stop; label(q.ok ? dur(q.e - q.s) : `Only ${q.left}min free here`, q.ok ? `${FULL[gi]} ${dnum(days[gi])}` : 'A box needs 30min'); if (d && !bumped) { buzz(28); const w = plan(gi).find(b => Math.abs((d > 0 ? b.s - q.e : q.s - b.e)) < .5), n = w && $(`[data-b="${w.id}"]`, B); if (n) mv(n, [{ translate: '0 0' }, { translate: `0 ${d * 4}px` }, { translate: '0 0' }], 260, null); } bumped = d; }
  function arm(on, words = '<b>Now glide down a day to add a time block.</b> A tap won’t open it until then.') { armed = on; note.firstChild.innerHTML = words; B.classList.toggle('armed', on); note.hidden = !on; }
  function dive() { const d = days[gi], h = g.row; g = null; S.arm = true; openDay(d, h, 1); }
  function made(keep) { const q = g.up(), c = off; g = null; SL.o.go(0); if (c) { const m = (se[0] + se[1]) / 2; SL.a.go(m - 4); SL.b.go(m + 4); } if (!keep || q.tap) return arm(true); if (c) return arm(true, '<b>Cancelled. Nothing was added.</b> You’re still planning, so you can glide again.'); arm(false); if (q.kind !== 'box') return; const b = box(q.s, q.e, null, 0); plan(gi).push(b); sync(); fire('made', b); chooseTask(b, true); }

  const XY = e => { const r = B.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  B.onpointerdown = e => {
    if (f || e.button > 0) return; const [x, y] = XY(e), i = dayAt(x), t = now(); try { B.setPointerCapture(e.pointerId); } catch {} f = { id: e.pointerId, x, y, x0: x, y0: y, t }; clearTimeout(openT); if (!amp) fx = x;
    if (lastTap && t - lastTap.t < 340 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) { lastTap = null; buzz(12, true); f = null; run_(); return arm(true); } lastTap = null; // the second tap only switches to planning
    if (armed) { if (!begin(i, x, y)) f = null; run_(); return; }
    const h = ln.inv(y - TOP), b = y > TOP && plan(i).find(q => h >= q.s && h < q.e); if (b) f.timer = setTimeout(() => { if (!f || f.go || g) return; if (past(i)) { toast('That day has passed.'); return; } lift(b, i); }, 450);
  };
  B.onpointermove = e => { if (f?.id !== e.pointerId) return; [f.x, f.y] = XY(e); if (g || car) { const o = bin.over(e.clientY); if (o !== off) { off = o; bin.set(o); said = ''; buzz(14); (g ? sel : held).classList.toggle('off', o); if (g) g.still0 = now(); } if (off) { label(car ? 'Let go to remove' : 'Let go to cancel'); return run_(); } } if (g) { g.move(f.x, f.y - TOP, now()); if (g.stage === 'quarters') return dive(); read(); return run_(); } if (car) return carry(); if (!f.go && Math.hypot(f.x - f.x0, f.y - f.y0) < 8) return; clearTimeout(f.timer); f.go = true; look_(); run_(); };
  const end = keep => e => { if (f?.id !== e.pointerId) return; clearTimeout(f.timer); const q = f; if (g) { made(keep); return quietly(); } if (car) { put(keep); return quietly(); } quietly(); if (!keep || q.go || now() - q.t > 600) return; const i = dayAt(q.x), h = q.y > TOP ? ln.inv(q.y - TOP) : null; lastTap = { x: q.x, y: q.y, t: now() }; openT = setTimeout(() => { if (!dead && !armed) { const b = h !== null && plan(i).find(a => h >= a.s && h < a.e); openDay(days[i], b ? b.s : h ?? undefined, 1); } }, 345); };
  B.onpointerup = end(true); B.onpointercancel = end(false); B.oncontextmenu = e => e.preventDefault();
  wrap.onclick = e => { if (e.target.closest('[data-pe]')) return arm(false); const d = e.target.closest('[data-d]'); if (d && e.detail === 0) openDay(+d.dataset.d, null, 1); };
  $('#deepm').onclick = targets;
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const w = B.clientWidth, h = B.clientHeight - TOP - 4; if (!w || h < 50 || w === BW && h === H || g || car) return; BW = w; W = w - X0; H = h; sync(); draw(); }) : null; ro?.observe(B);
  async function demo() { // the guide's finger carries a box from the fullest day to the lightest one
    if (f || car || g) return; const can = days.map((_, i) => i).filter(i => !past(i)), src = can.filter(i => plan(i).some(b => work(b))).sort((a, b) => hours(b) - hours(a))[0], b = src !== undefined && plan(src).filter(work).sort((a, z) => z.s - a.s)[0], dst = can.filter(i => i !== src).sort((a, z) => hours(a) - hours(z))[0]; if (!b || dst === undefined) return;
    const G = $('#ghost', B), at0 = [(xs[src] + xs[src + 1]) / 2, TOP + (ln.pos(b.s) + ln.pos(b.e)) / 2]; let x = at0[0], y = at0[1]; const put_ = () => G.style.transform = `translate(${x}px,${y}px)`; put_(); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (dead) return; await wait(420); if (dead || f) return;
    f = { id: 'show', x, y, x0: x, y0: y, t: now() }; lift(b, src); const x1 = X0 + (dst + .5) * W / 7, t0 = now(); await new Promise(res => { const s = () => { const q = Math.min(1, (now() - t0) / 1100), k = q * q * (3 - 2 * q); x = at0[0] + (x1 - at0[0]) * k; put_(); if (!dead) { f.x = x; f.y = y; carry(); } q < 1 && !dead ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(300); G.style.visibility = 'hidden'; if (!dead) { put(true); quietly(); }
  }
  page = { sync, demo, look() {}, drop: () => arm(false), pending: () => false, armed: () => armed, busy: () => !!(g || car), geometry: () => ({ xs, ln, TOP, y: wk.y, armed, car, g, amp }) }; weekView = sync;
  offPage = () => { dead = true; clearTimeout(openT); clearTimeout(f?.timer); ro?.disconnect(); page = weekView = null; };
  const key = S.week; wk.week = key; sync(); fx = X0 + W / 2; if (calm()) { wk.y = loads().map(h => calmY(h / FULL_.day)); wk.v = Array(7).fill(0); } else if (!wk.y.length) { wk.y = Array(7).fill(Y0); wk.v = Array(7).fill(0); } draw();
};
let weekView = null;
function targets() { // the two numbers behind the line and the bar
  const row = (k, l, s) => `<div class="row sp"><span class="f"><b style="font-weight:600">${l}</b><small style="display:block">${s}</small></span><div class="step"><button data-a="${k}" data-v="-1" aria-label="Less">−</button><b class="num" id="t${k}">${dur(FULL_[k])}</b><button data-a="${k}" data-v="1" aria-label="More">+</button></div></div>`;
  const turn = k => x => { FULL_[k] = Math.max(1, Math.min(k === 'day' ? 14 : 40, FULL_[k] + +x.dataset.v)); $('#t' + k).textContent = dur(FULL_[k]); weekView?.(); };
  openSheet(top_('Your targets', '', '') + `<div class="stack" style="gap:18px">${row('deep', 'Deep work a week', 'The bar fills toward it')}${row('day', 'A full day', 'Where the dashed line sits')}</div><button class="btn go wide" style="margin-top:20px" data-a="x">Done</button>`, { deep: turn('deep'), day: turn('day') });
}
const GOALS = [{ n: 'Two steady clients', c: 'blue', t: 'prop', why: 'Income I don’t have to chase every month', ms: ['Write the proposal', 'Send it to three firms', 'Hold two calls', 'Agree on terms', 'Sign one client'], done: 2, h: 14, last: 'today' },
  { n: 'New website live', c: 'plum', t: 'web', why: 'People can find me and see the work', ms: ['Plan the pages', 'Write the text', 'Build it', 'Put it online'], done: 1, h: 8, last: 'today' },
  { n: 'Read six hard books', c: 'indigo', t: 'read', why: 'My focus gets stronger', ms: ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5', 'Book 6'], done: 1, h: 2, last: '16 days ago' }];
V['week.review'] = () => {
  pane.innerHTML = '<h2>How did the week go?</h2><p style="margin:8px 0 20px">You followed 84% of your plan. Most time slipped between 11:00 and 12:00.</p><div class="stack"><label for="r1">What helped?</label><input class="in" id="r1" placeholder="Starting before opening messages" autocomplete="off"><label for="r2" style="margin-top:10px">What got in the way?</label><input class="in" id="r2" placeholder="Tuesday’s site visit" autocomplete="off"></div><button class="btn go wide" style="margin-top:22px" data-k>Save, then plan next week</button>';
  pane.onclick = e => { if (e.target.closest('[data-k]')) go('week', 'next'); };
};
V['week.next'] = () => {
  const sum = S.share.reduce((a, b) => a + b, 0);
  pane.innerHTML = `<h2>Who gets your deep hours?</h2><p style="margin:8px 0 8px">Next week has 22 free hours. <b class="num" id="nf">${dur(sum * 1.5)}</b> go to your goals.</p>` + GOALS.map((g, j) => `<div class="item row sp"><span class="row f"><i class="sw" style="--c:${HUES[g.c]}"></i><b style="font-weight:600">${g.n}</b></span><div class="step"><button data-j="${j}" data-d="-1" aria-label="Less for ${g.n}">−</button><b class="num">${dur(S.share[j] * 1.5)}</b><button data-j="${j}" data-d="1" aria-label="More for ${g.n}">+</button></div></div>`).join('') + '<button class="btn go wide" style="margin-top:18px" data-k>Book these hours</button>';
  pane.onclick = e => { const b = e.target.closest('[data-j]'); if (b) { const j = +b.dataset.j, n = S.share[j] + +b.dataset.d; if (n < 0 || sum + +b.dataset.d > 10) return; S.share[j] = n; const y = pane.scrollTop; again(); pane.scrollTop = y; $(`[data-j="${j}"][data-d="${b.dataset.d}"]`).focus({ preventScroll: true }); } if (e.target.closest('[data-k]')) toast('Booked at 9:00, on the days with the most room.'); };
};
const dots = (g, on = g.done) => `<div class="ms" style="--c:${HUES[g.c]}" role="img" aria-label="${on} of ${g.ms.length} steps">${g.ms.map((_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>`;
