/* ---------- Plan: the notebook page ---------- */
HELP['today.plan'] = ['The page is your day', ['<b>Scroll</b> through the hours as usual.', '<b>Double tap</b> anywhere to switch to planning. Then <b>glide</b> down for whole hours. The page scrolls again once the box is made, or when you tap <b>Back to scrolling</b>.', 'For an exact start, <b>keep still</b> where you begin. The hour opens into four quarters. Keep still on one, and three 5-minute blocks open. Move right a little to use them, up or down to pick, and left a little to go back.', '<b>Changed your mind?</b> Slide down to <b>Let go here to cancel</b> before you lift. After that, tap the box and choose <b>Remove</b>.', '<b>Glide from the box</b> to make it longer, 30 minutes at a time. The start and end show in orange-red on the left. When it meets the next box, that one moves later. After you let go you can also pick <b>Stop</b> or <b>Trim</b>, and your last pick stays.', '<b>Whole day</b>, or a pinch, puts the day on one sheet. Tap an hour to go back in.', 'Tap a box to change it. <b>Color</b> gives its task another color on every screen. Keep still on a box to pick it up, then move it, or drop it on <b>Let go here to remove</b>. <b>Keep at this time</b> pins a box, so that others never move it. Solid is deep, an outline is shallow.']];
const hourLabel = i => { const h = dayFrom() + i; return `<b class="lb num${h === 24 ? ' eve' : ''}" aria-hidden="true" style="font-weight:500"><span>${h === 24 ? DN[wd(S.day + 1)] : h % 24 + ':00'}</span></b>`; }; // a page that runs past midnight says there which day begins
const M = 44, L = 56; // the margin line, and where boxes begin
V['today.plan'] = () => {
  pane.className = 'page';
  pane.innerHTML = '<div id="sum"><span class="s num" id="sums"></span><span class="row"><button class="pill" data-m="add">Add by hand</button><button class="pill" id="zoom" data-m="zoom"><span>Whole day</span></button></span></div><div id="pagew"></div>'; pageView($('#pagew')); seasonNote();
};
let page = null;
const ROW = 76; // an hour is this tall when you plan. The whole-day sheet squeezes all 24 onto the screen
function pageView(wrap) {
  /* The page scrolls until a double tap arms it. Then one finger draws: g is the first touch (a glide or a hold), st is the
     second glide, pend is a start that waits for its length. moving drags a box that was picked up with a hold. */
  wrap.innerHTML = '<div id="page"><div id="day">' + Array.from({ length: 25 }, () => '<i class="ln"></i>').join('') + Array.from({ length: 24 }, (_, i) => hourLabel(i)).join('')
    + [0, 1, 2, 3].map(i => `<i class="qb num" aria-hidden="true" style="--h:${35 + i * 25}"><span></span></i>`).join('') + [0, 1, 2].map(i => `<i class="qb fb num" aria-hidden="true" data-k="${i}"><span></span></i>`).join('') + '<i id="ring" aria-hidden="true"></i>'
    + '<svg aria-hidden="true"><polyline/></svg><div id="empty"><span>Double tap to start planning</span></div><div id="nowl"><i></i><b>Now</b></div><div id="tms" aria-hidden="true"></div><div id="sel" class="num"><b></b></div><div id="say" class="num" aria-live="off"></div><div id="ghost"></div></div></div><i id="wake"></i><div id="pend" hidden><p>Glide down from the box to make it longer.</p><div class="row"><button class="btn f" data-pe="no">Cancel</button><button class="btn go f" data-pe="ok">Keep 30min</button></div></div><div id="note" role="status" hidden><p></p><button class="btn" data-pe="no">Back to scrolling</button></div>';
  const P = $('#page', wrap), day = $('#day', P), bar = $('#pend', wrap), note = $('#note', wrap), ln = $$('.ln', P), lb = $$('.lb', P), qb = $$('.qb:not(.fb)', P), fb = $$('.fb', P), poly = $('polyline', P), sel = $('#sel', P), say = $('#say', P), nowl = $('#nowl', P), empty = $('#empty', P), tms = $('#tms', P), tm = new Map(), nowi = nowl.firstChild, nowb = nowl.lastChild, ringEl = $('#ring', P), label = new Label(say);
  /* the box being drawn has four edges, each on its own spring. The quarters, the 5-minute blocks and the one outline are shapes that flow */
  const SL = { l: new Spring(0, SP.pop), r: new Spring(0, SP.pop), a: new Spring(0, SP.pop), b: new Spring(0, SP.pop), o: new Spring(0, SP.fade, .01) }, qs = [0, 1, 2, 3].map(() => new Shape()), fs = [0, 1, 2].map(() => new Shape()), ring = new Shape(), WP = [1, 2, 3].map(i => new Spring(i / 4, SP.snap, .0004)), LV = new Float64Array(25), zoomS = new Spring(0, [440, 42], .0006);
  const O = dayFrom(), WK = dayWork(); if (O) ln[24 - O].classList.add('eve');
  let H = P.clientHeight || 520, T = 0, W = P.clientWidth || 340, g = null, st = null, pend = null, was = null, idle, lines, amp = 0, fy = 0, reach = 40, raf = 0, last = 0, se = [0, 0], own = false, hold = null, moving = null, dead = false, open = null, stage = null, bumped = 0,
    fv = 0, armed = false, woke = null, off = false, tap = null, lastTap = null, pinch = null, fin = { x: 0, cy: 0, cy0: 0 }, zooming = 0, hintT = 0, step_ = 0, rigid = false, adopt = null, first_ = true, sr = [0, 0, 0, 0], roller = null, fake = null, nowOn = null, mt = null; // mt: the other boxes, while a new one is being drawn
  const nodes = new Map(), now = () => performance.now(), sc = () => fake ?? P.scrollTop, big = () => Math.max(24 * ROW, H * 1.6), whole = () => T < H * 1.3;
  const geo = () => { const t = Math.min(1, Math.max(0, (T - H) / (big() - H))); return { P: T, boxes: S.boxes, work: WK, o: O, busy: S.boxes.flatMap(b => b.e - b.s < 1.01 ? [Math.floor(b.s), Math.ceil(b.e) - 1] : []), tall: 1.6 - .6 * t, low: S.who ? .4 + .6 * t : .7 + .3 * t, view: [sc() + 6, sc() + H - 6], W, left: L, reach }; };
  const settle = () => { idle = new Lines(geo()); };
  const at = v => { // in an open hour the held quarter is taller, so a time sits where its block sits
    v -= O; const i = Math.min(23, Math.max(0, Math.floor(v + 1e-6))); let t = Math.max(0, v - i); if (open?.R === i + O) { const q = Math.min(3, Math.floor(t * 4 + 1e-6)), a = q ? WP[q - 1].x : 0, b = q < 3 ? WP[q].x : 1; t = a + (b - a) * (t * 4 - q); } return lines[i] + (lines[i + 1] - lines[i]) * t; };
  const bell = y => amp < .004 ? 0 : amp * reach * Math.exp(-(((y - fy) / 52) ** 2));
  const buzz = (ms, sure) => { try { if (hold || sure) navigator.vibrate?.(ms); } catch {} };
  const picking = () => g && (g.stage === 'quarters' || g.stage === 'fives');

  /* how close you look: one page, any height between the whole day and tall hours */
  function setT(t, v, cy) { rigid = true; T = t; fake = 0; day.style.height = T + 'px'; settle(); lines = [...idle.b]; fake = Math.max(0, Math.min(T - H, idle.pos(v) - cy)); wrap.classList.toggle('whole', whole()); const z = $('#zoom')?.firstChild, w = whole() ? 'Hours' : 'Whole day'; if (z && z.textContent !== w) { z.textContent = w; if (zooming || pinch) roll(z, whole() ? 1 : -1); } LV.fill(0); ui(); draw(); rigid = false; P.scrollTop = fake; fake = null; } // the scroll comes last, so the page is laid out once a frame
  function zoomTo(t, v, cy) {
    const me = ++zooming; if (calm() || !globalThis.requestAnimationFrame) return setT(t, v, cy); arm(false); roller = null; zoomS.x = Math.log(T); zoomS.go(Math.log(t));
    flow(dt => { if (dead || me !== zooming) return false; const m = zoomS.step(dt); setT(m ? Math.exp(zoomS.x) : t, v, cy); return m; }); // caught half way, it turns round from where it is
  }
  /* where an hour goes on the screen: a third of the way down, or a little lower, so the box at the top is whole and shows its name */
  const place = v => { const r = big() / 24, t = v - H * .3 / r + .06, c = S.boxes.find(b => b.s < t && b.e > t); return c && (t - c.s) * r < ROW * 1.3 ? (v - c.s) * r + 12 : H * .3; };
  const look = v => { const w = whole(); v ??= S.day === TODAY ? S.now : (S.boxes[0]?.s ?? 9); if (w) zoomTo(big(), v, place(v)); else zoomTo(H, idle.inv(sc() + H / 2), H / 2); fire(w ? 'closer' : 'whole'); };

  /* the others make room while the finger is still down. A new box is drawn from its pull, and one that waits for its length holds its 30 minutes */
  const near_ = r => { if (mt?.show(r)) { sync(); return true; } }, gopt = () => ({ ...geo(), boxes: mt.list, way: way_(), env: mt.env }), waits = () => { near_(pend && mt?.try(pend.s, r5(pend.s + .5), pend.s)); if (!pend) mt = null; };
  const nowHide = () => { nowl.hidden = S.day !== TODAY || S.tour >= 0 || S.now < O || S.now >= O + 24; };
  function sync() { // one button for each box
    if (pend && !new Lines(geo()).startAt(pend.s).ok) pend = null; let ref = $('#ghost', P);
    const keep = new Set(S.boxes.map(b => b.id));
    for (const [id, n] of nodes) if (!keep.has(id)) { nodes.delete(id); n.inert = true; mv(n.firstChild, [{ opacity: 1 }, { opacity: 0 }], 110, null); mv(n, [{ transform: n.style.transform, opacity: 1 }, { transform: n.style.transform + ' scale(.94,.2)', opacity: 0 }], 210, null).then(() => n.remove()); }
    for (const b of sortB()) {
      let n = nodes.get(b.id); if (!n) { n = el('<button></button>'); n.dataset.b = b.id; n._x = 0; n._l = new Spring(0, SP.pop, .01); const m = (b.s + b.e) / 2; const pa = !first_ && !adopt && b.part && nodes.get(b.from); n._a = new Spring(first_ ? b.s : pa ? pa._a.x : adopt ? adopt.s : m, SP.snap, .002); n._b = new Spring(first_ ? b.e : pa ? pa._b.x : adopt ? adopt.e : m, SP.snap, .002); /* the second half of a box that splits begins as the whole box */ if (adopt) { n._x = adopt.x; n._sq = true; carryTags(b.id); } else if (!first_) mv(n, [{ opacity: 0 }, { opacity: 1 }], 160, null); nodes.set(b.id, n); }
      const k = kind(b), nm = nameOf(b); n._k = 'bx ' + k + (b.fix && k !== 'pray' ? ' pin' : ''); n.style.setProperty('--c', tone(b));
      const in_ = `<span${k === 'pray' && ringOf(b) ? ` class="rk ${ringOf(b)}"` : ''}>${esc(nm)}</span><small>${k === 'deep' ? 'Deep' : k === 'none' ? 'Tap to choose' : k === 'pray' ? prayNote(b) : ''}</small>`; if (n._in !== in_) { const was_ = n._in; n._in = in_; n.innerHTML = in_; n._h = n._nw = null; if (was_) mv(n.firstChild, [{ opacity: .1 }, { opacity: 1 }], 220, null); }
      n.setAttribute('aria-label', k === 'pray' ? prayLabel(b) : `${nm}, ${clock(b.s)} to ${clock(b.e)}${k === 'deep' || k === 'shallow' ? ', ' + k : ''}. Arrow keys move it by 5 minutes.`);
      let nx = ref.nextElementSibling; while (nx?.inert) nx = nx.nextElementSibling; if (nx !== n) ref.after(n); ref = n; // a box that stays put in the page keeps its running color change
    }
    const d = total(b => kind(b) === 'deep'), s = total(b => kind(b) === 'shallow'); const all = total(() => true), sm = $('#sums'), t = !all ? 'Nothing<br>planned yet' : d || s ? `Deep ${dur(d)}<br>Shallow ${dur(s)}` : `${dur(all)}<br>planned`; if (sm._t !== t) { sm.innerHTML = t; if (sm._t) mv(sm, [{ opacity: .15 }, { opacity: 1 }], 220, null); sm._t = t; }
    first_ = false; adopt = null; nowHide(); ui(); run_(); draw();
  }
  function ui() { // what the page says it is waiting for
    if (!(g || st || moving)) settle(); const m = armed || pend; bar.hidden = !pend; if (!m || pend) note.hidden = true; wrap.classList.toggle('armed', !!m); empty.hidden = !!S.boxes.length || !!m || S.tour >= 0 || whole();
    if (hold || g || st) return; if (!/^num( waits)?$/.test(sel.className)) sel.className = 'num'; if (pend) sel.firstChild.textContent = '30min'; sel.classList.toggle('waits', !!pend); if (!pend) SL.o.go(0);
  }
  /* armed, and the finger is gone: say so beside the line that was tapped. It stays until a glide or Back to scrolling, because the page can't scroll until then */
  const AWAKE = '<b>Now glide over the hours to add a time block.</b> Scrolling is paused.', GONE = '<b>Cancelled. Nothing was added.</b> You’re still planning, so you can glide again.';
  function tell(cy, words = AWAKE) {
    if (!armed || pend || S.tour >= 0) return; const was_ = note.hidden; note.firstChild.innerHTML = words; note.hidden = false; const h = note.offsetHeight || 126, y = cy - h - 26; note.style.top = (y >= 4 ? Math.min(H - h - 12, y) : Math.min(H - h - 12, cy + 34)) + 'px';
    if (!was_) roll(note.firstChild);
  }
  function arm(on) { if (on === armed) return; armed = on; if (!on) { pend = null; if (mt) { const m = mt; mt = null; if (m.show(null)) setTimeout(() => { if (!dead) sync(); }); } } ui(); run_(); }
  const PW = () => W - 14, mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), num = v => v.toFixed(1);
  const tOf = y => { let i = 0; while (i < 23 && lines[i + 1] <= y) i++; return O + i + (y - lines[i]) / (lines[i + 1] - lines[i]); };
  function draw() {
    const top = sc(), end = top + H, own_ = q => at(q.x);
    for (let i = 0; i < 25; i++) ln[i].style.transform = `translate(${num(bell(lines[i]))}px,${num(lines[i])}px)`;
    for (const b of S.boxes) { const n = nodes.get(b.id); if (!n) continue; n._a.go(b.s); n._b.go(b.e); n._l.go(moving?.b === b ? 1 : 0); if (rigid) { n._a.set(b.s); n._b.set(b.e); } else if (n._a.step(step_) | n._b.step(step_) | n._l.step(step_)) slack = true; }
    const tags = times();
    for (let i = 0; i < 24; i++) { // a plain hour steps aside for a time that comes close
      const h = lines[i + 1] - lines[i], day_ = O ? i + O - 24 : 99; let y = Math.max(0, lines[i] - 9); if (!day_) for (const t of tags) if (Math.abs(t.c - y - 9) < t.r + 7) y = t.c + t.r - 1; // the day's name steps below a time that stands there
      const k = reach ? bell(y + 9) / reach : 0, r = 9 * (1 + .4 * k), o = Math.min(bell(y + 9 - r), bell(y + 9 + r)), n = lb[i];
      n.style.transform = `translate(${num(o)}px,${num(y)}px) scale(${(1 + .4 * k).toFixed(3)})`;
      n.style.opacity = day_ && (h < 8 || h < 22 && (i + O) % 2 && k < .5 || h < 14 && Math.abs(day_) < 3) || tags.some(t => t.live && t.v === i + O || Math.abs(t.c - y - 9) < t.r + r - 2) ? 0 : 1; n.classList.toggle('near', k > .55);
    }
    let p = `${M},0 `; if (amp > .004) for (let y = Math.max(0, fy - 170); y <= Math.min(T, fy + 170); y += 5) p += num(M + bell(y)) + ',' + num(y) + ' '; poly.setAttribute('points', p + `${M},${T}`);
    for (const b of S.boxes) { // the curve pushes a box right by its own height at the nearest point, so they never touch
      const n = nodes.get(b.id); if (!n) continue; const y = own_(n._a) + 1, z = own_(n._b) - 1, h = Math.max(3, z - y), want = bell(Math.max(y, Math.min(z, fy))); n._x = calm() ? 0 : want >= n._x ? want : n._x + (want - n._x) * (1 - Math.exp(-step_ * 10.5)); if (want < .1 && n._x < .4) { n._x = 0; if (n._sq && moving?.b !== b) { n._sq = false; n.style.width = ''; } } else if (n._x > want + .1) slack = true;
      const l = n._l.x; n.style.transform = `translate(${num(n._x)}px,${num(y)}px)${l ? ` scale(${(1 + .02 * l).toFixed(4)})` : ''}`; n.style.height = num(h) + 'px'; if (n._sq) n.style.width = num(PW() - L - n._x) + 'px'; // the box in hand keeps its right edge on the page
      const k = Math.max(.76, Math.min(1, h / 24)), ty = Math.min(13, (h - 18.4 * k) / 2 + (1 - k) * 3), o = n._k === 'bx pray' ? +(h > 8) : Math.max(0, Math.min(1, (h - 9) / 3)); if (n._h !== h || n._w !== n._x) { n._h = h; n._w = n._x; n.firstChild.style.cssText = `transform:translateY(${num(ty)}px) scale(${k.toFixed(3)});opacity:${o.toFixed(2)}`; n.lastChild.style.cssText = `transform:translate(${num(n._sq ? 0 : -n._x)}px,${num(ty)}px) scale(${k.toFixed(3)});opacity:${o.toFixed(2)}`; } n._t = [y, ty, k, o];
      const c = n._k + (h < 15 ? ' low' : '') + (moving?.b === b ? ' held' : '') + (moving?.b === b && off ? ' off' : ''); if (n._c !== c) n.className = n._c = c;
    }
    globalThis.skyPage?.(day, at, O); nowLine(); empty.style.transform = `translateY(${num(at(9.5))}px)`;
    const so = SL.o.x; sel.style.visibility = so > .02 ? 'visible' : 'hidden'; if (so > .02) { const x = L + bell(Math.max(se[0], Math.min(se[1], fy))) + SL.l.x; sr = [x, se[0], Math.max(8, PW() + SL.r.x - x), Math.max(4, se[1] - se[0])]; sel.style.transform = `translate(${num(x)}px,${num(se[0])}px)`; sel.style.width = num(sr[2]) + 'px'; sel.style.height = num(sr[3]) + 'px'; sel.style.opacity = so.toFixed(2); }
    if (open) shapes(); if (label.on) { // always above the thumb. With no room above it, it moves to the other side
      const o = open && picking(), m = g || st, py = m ? m.py : fy, by = m ? m.stop > 0 ? Math.min(m.y, py) : m.stop < 0 ? py : m.y : fy, hi = o ? Math.min(g.top, g.stage === 'fives' ? g.ftop : 1e9) - 50 : by - 80, w = label.w.x, tight = hi < top + 4, x = tight && !o ? (fin.x > W / 2 ? 4 + w / 2 : W - w / 2) : W / 2; const fresh_ = !label.X; label.X ??= new Spring(x, SP.snap); label.X.go(x); if (label.X.step(step_)) slack = true; const ys = Math.max(4, Math.min(H - 44, hi - top)); if (fresh_) label.Y = new Spring(0, SP.snap); else if (Math.abs(ys - label.y) > 24) label.Y.x += label.y - ys; label.y = ys; label.Y.go(0); if (label.Y.step(step_)) slack = true; say.style.transform = `translate(${num(label.X.x - w / 2)}px,${num(ys + top + label.Y.x)}px)`;
    } else if (label.X) label.X = undefined;
  }
  /* now: a dot on the margin and a line across. The line steps aside for the name of the box it crosses */
  function nowLine() {
    const y = at(S.now), w = PW() - 50, b = S.boxes.find(q => S.now >= q.s && S.now < q.e), n = b && nodes.get(b.id), t = n?._t; nowl.style.transform = `translateY(${num(y)}px)`; const lo = Math.max(0, 9 - y) - Math.max(0, y + 11 - at(O + 24)); if (nowl._lo !== lo) nowl.style.setProperty('--lo', (nowl._lo = lo).toFixed(1) + 'px'); /* at midnight the word and the dot stay inside the page */ let c = 'none', m = null;
    if (t && t[3] > .4 && y > t[0] + t[1] - 1 && y < t[0] + t[1] + 19 * t[2] + 2) { n._nw ??= n.firstChild.scrollWidth || 0; const e = n.lastChild.textContent ? w - 64 - (kind(b) === 'none' ? 48 : 0) : w, a = Math.min(e, L + n._x + 22 + n._nw * t[2] - 50); m = n; n.style.setProperty('--nw', num(((e < w ? e : w - 64) - 60 - (L + n._x - 36)) / t[2]) + 'px'); c = `translateX(${num(a)}px) scaleX(${((e - a) / w).toFixed(3)})`; }
    if (nowOn !== m) { nowOn?.style.removeProperty('--nw'); nowOn = m; } // a long name ends before the word Now
    const s = t && kind(b) === 'none' && Math.abs(y - t[0] - t[1] - 10) < 24 ? 'translateX(-48px)' : ''; if (nowb.style.transform !== s) nowb.style.transform = s; // clear of Tap to choose
    if (nowi._c !== c) nowi.style.transform = nowi._c = c;
  }
  /* the open hour. The hour's own row splits into four, a quarter's three blocks grow out of it, and folding back is the same way home */
  function shapes() {
    const on = picking(), five = on && g.stage === 'fives', R = open.R - O, y0 = lines[R], rh = (lines[R + 1] - lines[R]) / 4, near = (y, h) => L + bell(Math.max(y, Math.min(y + h, fy))), B = 64, into = !on && open.into, sc_ = on ? (lines[R + 1] - y0) / (4 * g.Q) : 1, rows = on && g.rows().map(r => ({ y: r.y * sc_, h: r.h * sc_ }));
    qs.forEach((q, i) => { on ? q.at('q' + (five ? g.five : ''), near, y0 + rows[i].y, B, rows[i].h - 4, SP.snap) : into ? q.at('in', sr[0], sr[1] + i * sr[3] / 4, sr[2], sr[3] / 4, SP.move) : q.at('row', L, y0 + i * rh, PW() - L, rh, SP.move); q.o.go(on && !off ? 1 : on ? .35 : 0); });
    if (five && open.home !== g.five || five && !open.out) { if (!open.out || fs[0].o.x < .1) { const q = qs[g.five]; fs.forEach((f, k) => { f.put(q.x, q.y + k * q.h / 3, q.w, q.h / 3, 'h'); f.o.set(.2); }); } open.home = g.five; } open.out = five;
    const ends = qs.map(q => [q.y, q.y + q.h + 4, q.x + q.w]); fs.forEach((f, k) => { const q = qs[open.home || 0]; five ? f.at('f' + g.five + g.spot, (y, h) => (g.fx ?? Math.max(near(y, h) + B, ...ends.filter(e => e[0] < y + h && e[1] > y).map(e => e[2])) + 6), g.ftop + k * g.F, B, g.F - 4, SP.snap) : into ? f.at('in', sr[0], sr[1] + k * sr[3] / 3, sr[2], sr[3] / 3, SP.move) : f.at('h', q.x, q.y + k * q.h / 3, q.w, q.h / 3, SP.move); f.o.go(five ? off ? .35 : 1 : 0); });
    if (on) { const i = five ? g.five : g.q, c = five && g.side ? fs[g.k] : qs[i]; ring.at(five && g.side ? 'f' + g.k : 'q' + i, c.x, c.y, c.w, c.h, SP.snap); } ring.o.go(on && !off ? 1 : 0);
    const put = (n, q, five_) => { const o = q.o.x, t = n.firstChild; if (t) t.style.opacity = on && !(five_ && !five) ? '' : (o ** (five_ ? 4 : 2)).toFixed(2); n.style.visibility = o > .02 ? 'visible' : 'hidden'; n.style.opacity = o.toFixed(2); n.style.transform = `translate(${num(q.x)}px,${num(q.y)}px)`; n.style.width = num(q.w) + 'px'; n.style.height = num(q.h) + 'px'; }; qs.forEach((q, i) => put(qb[i], q)); fs.forEach((q, i) => put(fb[i], q, 1)); put(ringEl, ring); // the 5-minute times leave before their blocks lie over the quarter
    if (!on && ![...qs, ...fs, ring].some(q => q.o.x > .02) && !WP.some(q => q.v || q.x !== q.to)) open = null;
  }
  /* the start and end of every box, on the hour column at their true height. Two boxes that meet share one time */
  function times() {
    const l = [], add = (v, y, live, key) => { const s = l.find(t => Math.abs(t.v - v) < 1e-6); if (!s) l.push({ v, y, live, key }); else if (live) { s.y = y; s.live = 1; } }, small = whole();
    const q = off || g?.stage === 'press' ? null : g ? g.sel() : st ? { ok: true, s: st.s, e: st.end() } : pend ? { ok: true, s: pend.s, e: r5(pend.s + .5) } : null;
    if (q?.ok) { if (q.pick) add(q.s, fy, 1, 'ls'); else { add(q.s, se[0], 1, 'ls'); add(q.e, se[1], 1, 'le'); } }
    for (const b of S.boxes) { const n = nodes.get(b.id), m = moving?.b === b; if (m && off) continue; add(b.s, n ? at(n._a.x) : at(b.s), m, b.id + 's'); add(b.e, n ? at(n._b.x) : at(b.e), m, b.id + 'e'); }
    l.sort((a, b) => a.v - b.v); for (const t of l) { const k = reach ? bell(t.y) / reach : 0; t.k = k; t.r = 9 * (1 + .4 * k); t.c = Math.max(t.r, Math.min(T - t.r, t.y)); if (t.live && (g || st) && Math.abs(t.y - fy) < 40) { t.in = [sc() + t.r + 2, sc() + H - t.r - 4]; t.c = Math.max(t.in[0], Math.min(t.in[1], t.c)); } } // the time you pull stays on the screen
    if (small) for (let i = 1, p = l[0]; i < l.length; i++) { if (l[i].c - p.c < 13) l[i].off = 1; else p = l[i]; } // on the whole-day sheet a crowded time keeps only its mark
    const v = l.filter(t => !t.off); for (let n = 0; n < 4; n++) for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], d = a.r + b.r - 3 - (b.c - a.c); if (d > 0) { const w = a.live === b.live ? .5 : a.live ? 0 : 1; a.c -= d * w; b.c += d * (1 - w); } } // very short gaps: the words part, the marks stay
    const used = new Set(); for (const t of l) { // each time belongs to one edge of one box, so it travels with it
      used.add(t.key); let n = tm.get(t.key); if (!n) { n = el('<span class="tm num"><i></i><b><span></span></b></span>'); n._d = new Spring(t.c - t.y, SP.snap); tms.append(n); tm.set(t.key, n); } clearTimeout(n._t); n._t = 0; n.hidden = false; const w = clock(t.v), [m, b] = n.children, c = 'tm num' + (t.live ? ' live' : '');
      if (b.textContent !== w) { const up = n._v > t.v; b.firstChild.textContent = w; if (n._v !== undefined && !rigid) roll(b.firstChild, up ? -1 : 1); } n._v = t.v; if (n._c !== c) n.className = n._c = c; b.hidden = !!t.off; n._d.go(t.c - t.y); if (rigid) n._d.set(t.c - t.y); else if (n._d.step(step_)) slack = true; let C = t.y + n._d.x; if (t.in) C = Math.max(t.in[0], Math.min(t.in[1], C));
      m.style.transform = `translate(${num(bell(t.y))}px,${num(t.y)}px)`; b.style.transform = `translate(${num(Math.min(bell(C - t.r), bell(C + t.r)))}px,${num(C - 9)}px) scale(${(1 + .4 * t.k).toFixed(3)})`;
    }
    for (const [k, n] of tm) if (!used.has(k) && !n._t) { n.hidden = true; n._t = setTimeout(() => { n.remove(); tm.delete(k); }, 240); }
    return v;
  }
  function carryTags(id) { for (const [a, b] of [['ls', 's'], ['le', 'e']]) { const n = tm.get(a); if (n) { tm.delete(a); tm.set(id + b, n); } } } // the times of a new box stay the same objects
  function blocks() { // names, colors, and which one is picked
    const on = picking(), five = on && g.stage === 'fives', say_ = (n, t) => { const q = n.firstChild; if (q.textContent !== t) q.textContent = t; };
    if (on && (!open || open.R !== g.R)) { const y = lines[g.R - O], h = (lines[g.R - O + 1] - y) / 4, big_ = SL.o.x > .2 && !pend, b_ = bell(Math.max(se[0], Math.min(se[1], fy))); qs.forEach((q, i) => { q.put(L, y + i * h, PW() - L, h, 'row'); q.o.set(.15); }); if (big_) ring.put(L + b_ + SL.l.x, se[0], PW() - L - b_ + SL.r.x - SL.l.x, se[1] - se[0], 'row'); else ring.put(L, y, PW() - L, h * 4, 'row'); ring.o.set(0); open = { R: g.R, home: 0, out: false }; WP.forEach((q, j) => q.set((j + 1) / 4)); } if (on) { SL.o.go(0); open.into = false; }
    qb.forEach((n, i) => { const c = 'qb num' + (on ? ' on' : '') + (on && i === (five ? g.five : g.q) ? five && g.side ? ' from' : ' me' : '') + (on && !g.startAt(r5(g.R + i / 4)).ok ? ' no' : ''); if (n._c !== c) n.className = n._c = c; if (on) say_(n, clock(g.R + i / 4)); });
    fb.forEach((n, k) => { const c = 'qb fb num' + (five ? ' on' : '') + (five && g.side && k === g.k ? ' me' : '') + (five && !g.startAt(r5(g.R + g.five / 4 + k / 12)).ok ? ' no' : ''); if (n._c !== c) n.className = n._c = c; if (five) { n.style.setProperty('--h', 35 + g.five * 25); say_(n, clock(g.R + g.five / 4 + k / 12)); } });
  }
  /* the finger takes charge of an hour: the box springs out from under it to the full width */
  function seize() { const y = g.y, b = bell(y), x = fin.x; if (SL.o.x < .3) { SL.l.set(x - 30 - L - b); SL.r.set(x + 30 - PW()); SL.a.set(y - 13); SL.b.set(y + 13); SL.o.set(.35); se = [y - 13, y + 13]; } for (const k of ['l', 'r', 'a', 'b']) SL[k].s = SP.pop; }
  let slack = false;
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(50, ts - (last || ts - 16)), ds = dt / 1000; last = ts; slack = false; step_ = ds;
    if (g && !off) g.tick(now()); if (!off && st?.held(now())) again_(); if (!off) edge(dt); let still = true;
    if (moving?.due && !off && now() >= moving.due) { moving.due = 0; const o = moving.last[way_()]; if (moving.mt.show(o.r)) { sync(); buzz(10); } }
    if (roller) { if (g || st || moving || pinch) roller = null; else { const m = roller.step(ds); P.scrollTop = roller.x; if (m) still = false; else roller = null; } }
    const goal = picking() ? g.lines() : idle.b, k2 = calm() ? 1 : 1 - Math.exp(-dt / 38);
    for (let i = 0; i < 25; i++) { if (calm()) { lines[i] = goal[i]; continue; } if (lines[i] === goal[i] && !LV[i]) continue; const m = Math.ceil(ds / .006), h = ds / m; for (let n = 0; n < m; n++) { LV[i] += ((goal[i] - lines[i]) * 520 - LV[i] * 46) * h; lines[i] += LV[i] * h; } if (Math.abs(goal[i] - lines[i]) > .15 || Math.abs(LV[i]) > 3) still = false; else { lines[i] = goal[i]; LV[i] = 0; } }
    const want = (g || st || moving) && !calm() ? 1 : 0; amp += (want - amp) * (1 - Math.exp(-dt / 70)); if (Math.abs(want - amp) > .004) still = false; else amp = want;
    if (moving) { const d = moving.py - fy; fy += d * k2; if (Math.abs(d) > .2) still = false; }
    if (g || st) read(); const draws = g ? g.stage === 'glide' : st || pend, r = draws && (g ? range(g.sel()) : st ? [st.s, st.end()] : [pend.s, pend.s + .5]); let i = 1;
    if (r) { // the edge you pull sits at the top of the curve. It leans a little toward the finger, then flows to the next time
      const y = [at(r[0]) + 1, at(r[1]) - 1]; if (g || st) { i = g && Math.floor(g.v) < g.row ? 0 : 1; y[i] += Math.max(-6, Math.min(6, ((g || st).py - y[i]) * .2)); }
      SL.a.go(y[0]); SL.b.go(y[1]); SL.l.go(off ? 16 : 0); SL.r.go(off ? -16 : 0); SL.o.go(1); if (Math.abs(SL.l.x) < 1 && SL.a.s === SP.pop) SL.a.s = SL.b.s = SP.snap; }
    const se0 = se; for (const k in SL) if (SL[k].step(ds)) still = false; se = [SL.a.x, SL.b.x]; if (open) for (const q of [...qs, ...fs, ring]) if (q.step(ds)) still = false; if (label.step(ds)) still = false;
    if (open) { const w = picking() && g.stage === 'fives' ? g.rows() : null; WP.forEach((q, j) => { q.go(w ? w[j + 1].y / (4 * g.Q) : (j + 1) / 4); if (q.step(ds)) still = false; }); }
    if (picking()) { // the peak belongs to the chosen time, wherever the thumb is. It leaves the finger with the speed it had
      const p = at(g.sel().s), n = Math.max(1, Math.ceil(ds / .006)), h = ds / n; if (calm()) { fy = p; fv = 0; } else for (let j = 0; j < n; j++) { fv += ((p - fy) * SP.snap[0] - fv * SP.snap[1]) * h; fy += fv * h; } if (Math.abs(p - fy) > .15 || Math.abs(fv) > 3) still = false; else { fy = p; fv = 0; } }
    else if (g || st) { const peak = draws ? se[i] : g ? g.y : fy, was_ = fy, go_ = draws && amp > .15 ? se[i] - se0[i] : 0, d = peak - fy - go_; fy += go_ + d * (amp > .15 ? k2 : 1); // it rides the edge you pull
      fv = ds ? Math.max(-1500, Math.min(1500, (fy - was_) / ds)) : 0; if (Math.abs(d) > .2) still = false; }
    draw(); step_ = 0; if (g || st || moving || open || !still || slack) raf = requestAnimationFrame(frame); else last = 0;
  }
  const run_ = () => { if (!raf) raf = requestAnimationFrame(frame); };
  /* near the top or bottom of the screen the page rolls on, unless the box has to stop */
  function edge(dt) {
    if (!(g?.stage === 'glide' || st?.moved || moving)) return; const E = 60, d = fin.cy < E ? fin.cy - E : fin.cy > H - E ? fin.cy - (H - E) : 0, dir = Math.sign(d); if (!d || dir !== Math.sign(fin.cy - fin.cy0) || dir === ((g || st)?.stop || bumped)) return;
    const s = sc(); P.scrollTop = s + dir * Math.min(1, Math.abs(d) / E) ** 2 * .4 * dt; if (sc() !== s) follow(); // up to five hours a second
  }
  const range = q => q.pick ? [q.s, q.s + q.pick / 60] : [q.s, q.e];
  let said = '';
  /* the box can't go further: one buzz, a nudge on the box in the way, and the words why */
  const inWay = (t, up) => S.boxes.find(b => b !== moving?.b && Math.abs((up ? b.e : b.s) - t) < .5 - 1e-6 && (up ? b.e <= t + 1e-6 : b.s >= t - 1e-6));
  function bump(d, b) { if (d !== bumped) { bumped = d; sel.classList.toggle('stop', !!d); if (d) { buzz(28); const n = b && nodes.get(b.id); if (n) mv(n, [{ translate: '0 0' }, { translate: `0 ${d * 5}px` }, { translate: '0 0' }], 260, null); } } }
  const reason = q => q.why === 'taken' ? ['A box is already there', ''] : q.why === 'midnight' ? [O ? 'Too close to the next day' : 'Too close to midnight', 'A box needs 30 minutes'] : [`Only ${q.left} min free here`, 'A box needs 30 minutes'];
  function read() {
    const quiet_ = g?.stage === 'press'; if (off || quiet_) { if (quiet_) label.show(false); else if (said !== 'off') { said = 'off'; label.set('Let go to cancel'); } bump(0); return blocks(); } // nothing shows until the finger glides or holds
    bin.on('Let go here to cancel'); let t = '', n = '', no = false; const d = (g || st).stop, q = g ? g.sel() : { ok: true, s: st.s, e: st.end() }, from = g ? g.v0 : q.s, w = d && (way_() === 'stop' ? inWay(d > 0 ? q.e : q.s, d < 0) : mt.try(d > 0 ? q.s : q.s - .5, d > 0 ? q.e + .5 : q.e, from).b); if (near_(q.ok && !q.pick ? mt.try(q.s, q.e, from) : null) && mt.on) buzz(10);
    if (!q.ok) { [t, n] = reason(q); no = true; } else if (q.pick) n = q.pick === 5 ? '' : g.stage === 'fives' ? g.ftop - sc() < 60 ? '' : 'Move right a little for 5-minute blocks' : 'Keep still for 5-minute blocks'; else t = dur(q.e - q.s);
    bump(d, w); const key = `${q.s} ${q.e} ${t}${n}`; // the length alone: the times stand on the hour column
    sel.classList.toggle('no', no); if (key !== said) { said = key; label.set(t + (n ? `<small>${esc(n)}</small>` : '')); buzz(4); }
    if (g && g.stage !== stage) { if (picking()) buzz(12); else if (stage !== 'glide') seize(); stage = g.stage; } blocks();
  }

  /* drawing, once the page is armed */
  const press = (x, cy) => {
    const t = now(), y = cy + sc(); fin = { x, cy, cy0: cy }; reach = Math.max(18, Math.min(52, x - M - 30)); settle(); Meets.gone(); mt ??= new Meeting(S.day); if (pend) { st = new Stretch({ ...gopt(), s: pend.s }); st.down(x, y, t); } else { const n = new Glide(gopt()); if (!n.down(x, y, t)) { mt = null; return false; } g = n; }
    fy = y; sel.classList.remove('waits'); said = ''; stage = null; bump(0); wrap.classList.add('touch'); read(); run_(); return true;
  };
  function again_() { // held still while a start waits: pick another one
    const n = new Glide(gopt()), t = now(); if (!n.down(st.x, st.y, t - n.HOLD)) { st.t0 = Infinity; return; } g = n; g.tick(t); was = pend; pend = null; st = null;
  }
  const follow = () => { const y = fin.cy + sc(); if (g) g.move(fin.x, y, now()); else if (st) st.move(fin.x, y); else if (moving) carry(y); };
  const slide = (x, cy, Y) => {
    fin.x = x; fin.cy = cy; const o = bin.over(Y); if (o !== off) { off = o; bin.set(o); buzz(14); sel.classList.toggle('off', o); said = ''; if (g) g.still0 = now(); if (moving) label.set(o ? 'Let go to remove' : dur(moving.b.e - moving.b.s)); if (o) { near_(null); if (moving) { moving.want = null; if (moving.mt.show(null)) sync(); } } }
    if (!off) follow(); run_();
  };
  const calmDown = () => { hold = null; own = off = false; bin.off(); sel.classList.remove('off'); bump(0); label.show(false); wrap.classList.remove('touch'); };
  const lift = keep => {
    const f = g || st, alt = keep && !off && f.stage !== 'press' && Object.fromEntries(WAYS.map(w => { const q = f.as(w), from = g ? g.v0 : q.s; return [w, q.ok ? { s: q.s, e: q.e, r: mt.try(q.s, q.e, from, w), at: w === 'stop' && q.e } : { no: { why: 'tight' } }]; }));
    const q = g?.up(), z = st, c = off && keep; g = st = null; calmDown(); blocks(); run_();
    if (c) { const m = (se[0] + se[1]) / 2; SL.a.go(m - 6); SL.b.go(m + 6); SL.l.go(60); SL.r.go(-60); SL.o.go(0); pend = was = null; waits(); ui(); tell(fin.cy, GONE); return fire('cancel'); }
    if (z) { if (keep && (z.moved || z.y > at(z.s) - 6 && z.y < at(z.s + .5) + 6)) return commit(z.s, z.end(), alt); waits(); return ui(); }
    if (!keep || q.kind === 'none') { pend = was; was = null; waits(); ui(); tell(fin.cy); if (keep) toast(reason(q).filter(Boolean).join('. ') + '.'); return; }
    if (q.tap) { waits(); ui(); return tell(fin.cy); } // a tap makes nothing. A box needs a glide or a hold
    was = null; if (q.kind === 'box') return commit(q.s, q.e, alt);
    { const b = bell(Math.max(ring.y, Math.min(ring.y + ring.h, fy))); SL.l.set(ring.x - L - b); SL.r.set(ring.x + ring.w - PW()); SL.a.set(ring.y); SL.b.set(ring.y + ring.h); SL.o.set(1); for (const k of ['l', 'r', 'a', 'b']) SL[k].s = SP.move; se = [ring.y, ring.y + ring.h]; ring.o.set(0); sr = [ring.x, ring.y, ring.w, ring.h]; if (open) open.into = true; } // the picked block opens into the box, and the others join it
    pend = { s: q.s }; waits(); ui(); roller = new Spring(sc(), SP.soft, .3).go(Math.max(0, Math.min(T - H, idle.pos(q.s) - H * .25))); run_(); fire('start');
  };
  function commit(s, e, alt) { const m = mt; mt = null; if (!alt && m) alt = Object.fromEntries(WAYS.map(w => { const r = m.try(s, e, s, w); return [w, r.ok ? { s, e, r } : { no: r }]; })); adopt = { s: tOf(SL.a.x - 1), e: tOf(SL.b.x + 1), x: Math.max(0, bell(fy) + SL.l.x) }; arm(false); if (!free(s, e)) { adopt = null; m?.show(null); return sync(); } const n = box(s, e, null, 0); S.boxes.push(n); if (m && S.tour < 0) Meets.offer(m, n, alt, () => { S.boxes = S.boxes.filter(x => x !== n); }); sync(); fire('made', n); chooseTask(n, true); }
  function drop() { if (g || st || !armed) return; if (pend) { pend = null; waits(); ui(); run_(); tell(H * .5, GONE); } else arm(false); fire('cancel'); }
  function wake(x, cy) { // the double tap: the page goes from scrolling to planning, and nothing else happens
    arm(true); buzz(12, true); tell(cy); const n = $('#wake', wrap); n.style.left = x + 'px'; n.style.top = cy + 'px'; mv(n, [{ transform: 'scale(.2)', opacity: .5 }, { transform: 'scale(16)', opacity: 0 }], 620); fire('awake');
  }

  /* moving a box that was picked up */
  function pickUp(b, x, cy) { const y = cy + sc(); fin = { x, cy, cy0: cy }; settle(); { const n = nodes.get(b.id); if (n) n._sq = true; } Meets.gone(); moving = { b, py: y, off: idle.inv(y) - b.s, was: [b.s, b.e], mt: new Meeting(S.day, b), r: null, last: Object.fromEntries(WAYS.map(w => [w, { s: b.s, e: b.e, r: { ok: true, moves: [], parts: [] } }])) }; own = true; hold = true; buzz(18); fy = y; reach = 40; bin.on('Let go here to remove'); label.set(dur(b.e - b.s)); wrap.classList.add('touch'); run_(); }
  function carry(y) {
    const b = moving.b, len = b.e - b.s, s = r5(moving.was[0] + Math.round((idle.inv(y) - moving.off - moving.was[0]) * 2) / 2), m = moving; if (s !== m.want) { m.want = s; m.r = {}; for (const w of WAYS) { const r = m.r[w] = m.mt.try(s, r5(s + len), undefined, w); if (r.ok) m.last[w] = { s, e: r5(s + len), r }; } m.due = now() + 110; } // the others wait a moment, so a box that only passes by moves nobody
    const R = m.r[way_()], ok = R.ok; if (ok) { b.s = s; b.e = r5(s + len); }
    moving.py = Math.max(0, Math.min(T, ok ? y : idle.pos(Math.min(O + 24, Math.max(O, b.s + moving.off))))); const d = ok ? 0 : s > b.s ? 1 : -1, w = d && R.b; if (d && !bumped) bump(d, w); else if (!d) bump(0);
  }
  function putDown(keep) { const m = moving, c = off && keep; moving = null; calmDown(); run_(); const home = () => { [m.b.s, m.b.e] = m.was; m.mt.show(null); }; if (c || !keep) { home(); sync(); return c && removeBox(m.b); }
    const l = m.last[way_()]; [m.b.s, m.b.e] = [l.s, l.e]; m.mt.show(l.r); sync(); const gone_ = m.was[0] !== m.b.s, met = m.r && !m.r.stop.ok && (m.r.push.ok || m.r.trim.ok); if (gone_) fire('moved'); if (S.tour >= 0) return;
    if (met && Meets.offer(m.mt, m.b, { stop: { ...m.last.stop, say: Meets.lands(m.last.stop.s, m.was[0]) }, push: m.r.push.ok ? m.last.push : { no: m.r.push }, trim: m.r.trim.ok ? m.last.trim : { no: m.r.trim } }, home)) return Meets.note(); if (gone_) toast('Moved to ' + clock(m.b.s), () => { home(); page?.sync(); });
  }

  /* one finger. Unarmed it scrolls, taps a box, or picks one up with a hold */
  const XY = e => { const r = P.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const forget = () => { clearTimeout(tap?.timer); tap = null; };
  P.onpointerdown = e => {
    if (hold || moving || g || st || tap || pinch || woke !== null || e.button > 0) return; const [x, cy] = XY(e), id = e.pointerId, t = now(), hit = e.target.closest?.('.bx'), b = hit && S.boxes.find(q => q.id === hit.dataset.b); clearTimeout(hintT); roller = null;
    const grab = () => { try { P.setPointerCapture(id); } catch {} };
    if (armed) { own = true; hold = { id }; if (!press(x, cy)) { hold = null; own = false; toast('That time is taken. Start on an empty line.'); } else grab(); return; }
    if (!whole() && lastTap && t - lastTap.t < 340 && Math.hypot(x - lastTap.x, cy - lastTap.cy) < 44) { lastTap = null; own = true; woke = id; grab(); return wake(x, cy); } // this touch does nothing more, even if it moves
    tap = { id, x, cy, t, b, mouse: e.pointerType === 'mouse' }; if (b && !whole()) tap.timer = setTimeout(() => { if (tap?.id !== id) return; const p = tap; tap = null; if (kind(b) === 'pray') return stays(b, nodes.get(b.id)); hold = { id }; grab(); pickUp(b, p.x, p.cy); hold = { id }; }, 450);
  };
  P.onpointermove = e => {
    const [x, cy] = XY(e); if (hold?.id === e.pointerId) return slide(x, cy, e.clientY);
    if (tap?.id === e.pointerId && Math.hypot(x - tap.x, cy - tap.cy) > 8) { const p = tap; forget(); if (p.mouse && p.b && !whole() && kind(p.b) !== 'pray') { pickUp(p.b, p.x, p.cy); hold = { id: e.pointerId }; try { P.setPointerCapture(e.pointerId); } catch {} } }
  };
  P.onpointerup = e => {
    if (woke === e.pointerId) { woke = null; own = false; return; }
    if (hold?.id === e.pointerId) return moving ? putDown(true) : lift(true);
    if (tap?.id !== e.pointerId) return; const p = tap; forget(); if (now() - p.t > 600) return;
    if (whole()) return look(idle.inv(p.cy + sc())); if (p.b) return p.b.k === 'pray' && ringOf(p.b) && p.x < L + 50 ? tickPage(p.b) : editBox(p.b);
    lastTap = { x: p.x, cy: p.cy, t: now() }; hintT = setTimeout(() => { if (!armed && !dead && page) toast('Double tap to start planning.'); }, 420);
  };
  P.onpointercancel = e => { if (woke === e.pointerId) { woke = null; own = false; } if (tap?.id === e.pointerId) forget(); if (hold?.id === e.pointerId) moving ? putDown(false) : lift(false); };
  P.oncontextmenu = e => e.preventDefault();
  /* the browser scrolls unless the finger is ours, and two fingers change how close you look */
  const two = e => { const [a, b] = e.touches, r = P.getBoundingClientRect(); return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, cy: (a.clientY + b.clientY) / 2 - r.top }; };
  P.addEventListener('touchstart', e => { if (e.touches.length === 2 && !g && !st && !moving) { forget(); zooming++; const p = two(e); pinch = { ...p, T, v: idle.inv(p.cy + sc()) }; if (e.cancelable) e.preventDefault(); } else if (own && e.cancelable) e.preventDefault(); }, { passive: false });
  P.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { if (e.cancelable) e.preventDefault(); const p = two(e); setT(Math.max(H, Math.min(24 * 130, pinch.T * p.d / pinch.d)), pinch.v, p.cy); } else if (own && e.cancelable) e.preventDefault(); }, { passive: false });
  P.addEventListener('touchend', e => { if (!pinch || e.touches.length > 1) return; const p = pinch, w = T < Math.max(H * 1.5, 24 * 38); pinch = null; if (w) zoomTo(H, p.v, p.cy); else if (T < 24 * 50) zoomTo(24 * 50, p.v, p.cy); if (w !== p.T < H * 1.3) fire(w ? 'whole' : 'closer'); });
  wrap.onclick = e => { const w = e.target.closest('[data-pe]')?.dataset.pe; if (w === 'no') return drop(); if (w === 'ok' && pend) return commit(pend.s, pend.s + .5); const n = e.target.closest('.bx'); if (n && e.detail === 0 && !armed) editBox(S.boxes.find(b => b.id === n.dataset.b)); }; // detail 0 is a keyboard press
  P.onkeydown = e => {
    if (e.key === 'Escape') return drop(); const b = S.boxes.find(q => q.id === e.target.dataset?.b), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!b || kind(b) === 'pray') return;
    if (d) { e.preventDefault(); const s = r5(e.shiftKey ? b.s : b.s + d / 12), t = r5(b.e + (e.shiftKey ? d / 2 : d / 12)); const m = new Meeting(S.day, b), r = t - s > least(b) - 1e-6 && m.try(s, t, e.shiftKey ? s : undefined); if (r?.ok) { b.s = s; b.e = t; m.show(r); sync(); nodes.get(b.id).focus(); fire('moved'); } }
    if (e.key === 'Delete') removeBox(b);
  };
  const first = S.at ?? (S.tour >= 0 ? 9.3 : S.day === TODAY ? S.now : Math.max(9, S.boxes[0]?.s ?? 9)); S.at = null; setT(S.whole ? H : big(), first, S.tour < 0 ? place(first) : H * .3);
  if (S.arm) { S.arm = false; setTimeout(() => { if (!dead) { arm(true); tell(H * .3); } }, 60); }
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const h = P.clientHeight, w = P.clientWidth; if (!h || h === H && w === W || g || st || moving) return; const wh = whole(), v = idle.inv(sc()); H = h; W = w; setT(wh ? H : Math.max(T, H * 1.6), v, 0); }) : null; ro?.observe(P);

  async function finger(v, path) { // the guide's own finger uses the very same rules
    if (g || st || moving || dead) return; if (whole()) { setT(big(), v, H * .3); } const want = idle.pos(v) - H * .35; if (Math.abs(sc() - want) > H * .3 || idle.pos(v) < sc() + 20 || idle.pos(v) > sc() + H - 80) { P.scrollTo?.({ top: Math.max(0, want), behavior: calm() ? 'auto' : 'smooth' }); await wait(calm() ? 30 : 450); }
    const G = $('#ghost', P); let x = W * .52, cy = idle.pos(v) - sc(); const put = () => G.style.transform = `translate(${x}px,${cy + sc()}px)`;
    put(); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null);
    if (!armed) { await mv(G, ['', ' scale(.7)', ''].map(s => ({ transform: G.style.transform + s })), 200, null); await wait(calm() ? 10 : 90); if (dead || armed) return; wake(x, cy); await wait(calm() ? 10 : 500); }
    if (!dead && press(x, cy)) {
      for (const [to, ms] of path) { const a = [x, cy], z = to ? to(x, cy) : a, t0 = now(); if (to) await new Promise(res => { const f = () => { const q = Math.min(1, (now() - t0) / ms); x = a[0] + (z[0] - a[0]) * q; cy = a[1] + (z[1] - a[1]) * q; put(); if (!dead) slide(x, cy); q < 1 && !dead ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }); else await wait(ms); if (dead) return; }
      lift(true);
    } G.style.visibility = 'hidden';
  }
  page = {
    sync, time: () => { nowHide(); run_(); }, look, home: () => P.scrollTo?.({ top: Math.max(0, idle.pos(S.now) - H * .4), behavior: calm() ? 'auto' : 'smooth' }), drop: () => arm(false), pending: () => !!pend, armed: () => armed, busy: () => !!(g || st), geometry: () => ({ H, T, W, O, lines, amp, fy, pend, se, g, sc: sc(), whole: whole(), shifts: [...nodes].map(([id, n]) => [id, n._x]), SL, qs, fs, ring, open, nodes, off, fy, amp, at, label, T }),
    show: (a, b) => finger(a, [[null, 80], [(x, cy) => [x, cy + idle.pos(b) - idle.pos(a)], 850], [null, 200]]),
    showStart: h => finger(h + .5, [[null, 950], [x => [x, g.top + g.Q * 2.5 - sc()], 500], [null, 1050], [x => [x + 24, g.top + g.rows()[g.q].y + g.rows()[g.q].h / 2 - sc()], 400], [(x, y) => [x, y + g.F], 400], [null, 450]]),
    showLonger: () => pend && finger(pend.s + .5, [[null, 80], [(x, cy) => [x, cy + idle.pos(pend.s + 1) - idle.pos(pend.s)], 900], [null, 250]])
  };
  offPage = () => { dead = true; mt?.show(null); if (moving) { [moving.b.s, moving.b.e] = moving.was; moving.mt.show(null); } S.whole = whole(); clearTimeout(hintT); forget(); ro?.disconnect(); page = null; };
  sync();
}
/* the way out while a finger is down: a strip where the tabs are, so a thumb finds it below the page */
const bin = {
  on(t) { const n = $('#bin'); if (n._t === t) return; n._t = t; n.querySelector('span').textContent = t; n.classList.add('on'); },
  off() { const n = $('#bin'); n._t = null; n.classList.remove('on', 'over'); }, set(o) { $('#bin').classList.toggle('over', o); },
  over(y) { const n = $('#bin'); if (y === undefined || !n._t) return false; const r = n.getBoundingClientRect(); return r.height > 0 && y > r.top + 8; }
};
function removeBox(b, fresh) {
  if (fresh && Meets.last?.b === b) { const m = Meets.last.mt, r = m.on && m.r, d = m.n; m.show(null); S.plan[d] = S.plan[d].filter(x => x !== b); Meets.last = null; closeSheet(); page?.sync(); fire('removed'); return toast(S.tab === 'today' ? 'Removed. The page scrolls again.' : 'Removed.', () => { if (r) m.show(r); S.plan[d].push(b); page?.sync(); }); } // the ones that made room go home
  const d = Object.keys(S.plan).find(k => S.plan[k].includes(b)); if (!d) return; S.plan[d] = S.plan[d].filter(x => x !== b); closeSheet(); page?.sync(); if (fresh) fire('removed'); toast(fresh && S.tab === 'today' ? 'Removed. The page scrolls again.' : 'Removed.', () => { if (!S.plan[d].some(x => b.s < x.e - 1e-6 && b.e > x.s + 1e-6)) { S.plan[d].push(b); page?.sync(); } }); }
