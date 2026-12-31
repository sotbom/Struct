/* ---------- the guide is a light ----------
   One small light, the sun of the hour the story is at, and the moon after sunset, with tonight's real face. It goes to what it speaks about, shows a movement
   before you make it, and runs round a box you finished. It has no face of its own and no name. Its place is in app pixels, on springs, so it can be caught
   half way and turns round with the speed it has. Everything that moves is a transform or an opacity.
   Light.to(x, y, o)   flies there on a slight arc and stays, breathing. Resolves when it has arrived. o: { now: be there at once, k: how large }
   Light.hour(h)       takes the color of that hour of the day
   Light.tap(x, y, n)  goes there and presses n times
   Light.glide(x, y0, y1, ms, box)  presses, slides down and lifts. box: { x, w } leaves the shape of a time box behind it, over whole hours, as the page makes them
   Light.loop(fn, idle)  shows a movement again and again, with idle ms between. Light.still() ends whatever it is showing
   Light.cheer(rect)   runs round a finished box, once, and rests on its edge
   Light.home(node)    flies into a button of the header, which glows for a moment. Light.away() is gone
   Light.ride(node)    goes along with a finger that the app moves by itself, for as long as that one is seen
   Light.on, Light.x, Light.y, Light.n. Light.busy: it is showing something. Light.rest: where it goes after a ride, as a function */
const Light = (() => {
  const n = el(`<div id="lamp" aria-hidden="true"><i class="la-t"></i><i class="la-t"></i><i class="la-t"></i><i class="la-t"></i><div class="la-p"><i class="la-r"></i><i class="la-f"></i><div class="la-s"><i class="la-h"></i><i class="la-c"></i>
    <svg class="la-m" viewBox="-13 -13 26 26"><circle r="13" class="lm-0"/><path class="lm-1"/><g class="lm-2"><ellipse cx="-3.8" cy="-4.6" rx="4.100" ry="3.300"/><ellipse cx="3.800" cy="-2.600" rx="3.300" ry="2.600"/><ellipse cx="-6" cy="2.400" rx="3" ry="4"/><circle cx="7.200" cy="-1.200" r="1.800"/></g></svg></div><div class="la-b">${Array.from({ length: 8 }, (_, i) => `<i style="rotate:${i * 45}deg"><u></u></i>`).join('')}</div></div></div>`);
  const mark = el('<div id="lamp-box" aria-hidden="true"><i></i><i></i><i></i></div>'), line = el('<svg id="lamp-line" aria-hidden="true"><path class="w" pathLength="1"/><path pathLength="1"/></svg>'); app.append(mark, line, n);
  const [t0_, t1_, t2_, t3_, P] = n.children, tails = [t0_, t1_, t2_, t3_], [ripple, touch, S_, burst] = P.children, moon = $('.la-m', n), [mTop, mMid, mLow] = mark.children;
  const X = new Spring(0, SP.soft, .2), Y = new Spring(0, SP.soft, .2), K = new Spring(0, SP.move, .004), T = new Spring(0, SP.snap, .01), B = new Spring(0, SP.fade, .01), C = new Spring(0, SP.snap, .4); // place, size, the touch, and the box it leaves
  let run = false, on = false, me = 0, wake = [], base = 1, arc = null, shift = [0, 0], px = 0, py = 0, vx = 0, vy = 0, ang = 0, st = 0, past = [], shape = null, from = null, riding = null, hom = 0;
  const put = (q, x, y, r = 0, a = 1, b = a) => { q.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${r ? ` rotate(${r.toFixed(1)}deg)` : ''} scale(${a.toFixed(3)},${b.toFixed(3)})`; };
  function draw(dt) {
    let ox = 0, oy = 0; if (arc) { const l = Math.hypot(X.to - X.x, Y.to - Y.x), u = Math.min(1, l / arc.l), h = Math.sin(Math.PI * u) * arc.h; ox = arc.x * h; oy = arc.y * h; if (l < .5) arc = null; } shift = [ox, oy]; const x = X.x + ox, y = Y.x + oy;
    if (dt) { const q = Math.min(1, dt * 22); vx += ((x - px) / dt - vx) * q; vy += ((y - py) / dt - vy) * q; } px = x; py = y; const v = Math.hypot(vx, vy), go = riding ? 0 : Math.min(1, v / 1500); if (v > 60) ang = Math.atan2(vy, vx) * 180 / Math.PI; st += (go - st) * .35;
    put(P, x, y, 0, K.x); put(S_, 0, 0, ang, 1 + st * .42, 1 - st * .2); moon.style.transform = `rotate(${(-ang).toFixed(1)}deg)`; const o = Math.max(0, Math.min(1, T.x)); touch.style.opacity = o.toFixed(2); touch.style.transform = `scale(${(1.25 - .25 * o).toFixed(3)})`;
    past.unshift([x, y]); past.length = Math.min(past.length, 14); let k = 0, gone = 0; tails.forEach((q, i) => { /* by the way it went and not by frames, so the tail holds together on a slow phone too */ const far = (16 + i * 11) * st * K.x; let p = past[past.length - 1]; for (; k < past.length - 1; k++) { const [a, b] = [past[k], past[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (gone + l >= far && l) { const u = (far - gone) / l; p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; break; } gone += l; } q.style.opacity = (st * (.75 - i * .16)).toFixed(2); if (st > .02) put(q, ...p, 0, K.x * (1 - i * .17)); });
    const s = B.x; mark.style.visibility = s > .02 ? 'visible' : 'hidden'; if (s > .02 && shape) { const h = Math.max(20, C.x); mark.style.opacity = s.toFixed(2); mark.style.transform = `translate(${shape.x.toFixed(1)}px,${shape.y.toFixed(1)}px)`; mMid.style.transform = `translateY(10px) scaleY(${((h - 20) / 100).toFixed(4)})`; mLow.style.transform = `translateY(${(h - 10).toFixed(1)}px)`; }
  }
  const go_ = () => {
    if (run) return; run = true; n.classList.add('on'); flow(dt => {
      const m = X.step(dt) | Y.step(dt) | K.step(dt) | T.step(dt) | B.step(dt) | C.step(dt); draw(dt); if (m || st > .01 || riding) return true; run = false; st = 0; vx = vy = 0; past = []; tails.forEach(q => { q.style.opacity = 0; }); if (K.x < .02) n.classList.remove('on'); wake.splice(0).forEach(f => f()); return false; });
  };
  const at_ = (x, y) => { X.set(x); Y.set(y); arc = null; }, k_ = (k, s) => K.go(k * base, s);
  /* the hour it is showing: gold, that is deeper when the sun is low. At its own noon the sun is almost white, and nobody would see that on a white page */
  const GOLD = [[-4, [238, 122, 74]], [2, [246, 141, 58]], [9, [250, 164, 44]], [24, [252, 183, 38]], [50, [253, 194, 42]]];
  const gold = a => { let i = 0; while (i < GOLD.length - 2 && GOLD[i + 1][0] <= a) i++; const [p, c] = GOLD[i], [q, d] = GOLD[i + 1], t = Math.max(0, Math.min(1, (a - p) / (q - p))); return c.map((v, j) => Math.round(v + (d[j] - v) * t)); };
  function tint(node, h) { // the same color for the light and for its home in the header
    let a = 40; try { a = Sun.high(TODAY, h, SKY.P || skyPlace(), zone(TODAY)); } catch {} const night = a <= -4; node.style.setProperty('--la', night ? '214 222 246' : gold(a).join(' ')); node.classList.toggle('moon', night); return night;
  }
  /* the hours of the page under it. A time box lies over whole hours, so its shape does as well */
  const lineAt = (y, up) => { const g = page?.geometry?.(), w = $('#page', pane); if (!g || g.whole || !w) return null; const t = w.getBoundingClientRect().top - app.getBoundingClientRect().top - w.scrollTop; let l = null; for (let i = 0; i <= 24; i++) { const v = t + g.at(g.O + i); if (up ? v <= y + 1 : v >= y - 1) { l = v; if (!up) break; } } return l; };
  const press = () => { k_(.74, SP.snap); T.go(1); ripple.getAnimations?.().forEach(a => a.cancel()); if (!calm()) ripple.animate?.([{ transform: 'scale(.45)', opacity: .75 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.3,1)' }); go_(); }, lift = () => { k_(1, SP.pop); T.go(0); go_(); };
  const L = {
    n, busy: false, rest: () => Story.on ? Story.park() : S.tour >= 0 && !coach.hidden ? parked() : !hintBox.hidden && !hintBox.inert ? corner() : null, get on() { return on; }, get x() { return X.x + shift[0]; }, get y() { return Y.x + shift[1]; }, tint,
    to(x, y, o = {}) {
      base = o.k ?? 1; hom++; if (!on) { on = true; const f = !calm() && !o.now && from?.isConnected && from.offsetWidth ? mid(from) : [x, y]; at_(...f); K.x = f[0] === x && f[1] === y ? .01 : .3; past = []; vx = vy = 0; px = f[0]; py = f[1]; }
      k_(1); if (o.now || calm()) { if (calm() && !o.now && Math.hypot(X.x - x, Y.x - y) > 4) mv(P, [{ opacity: 0 }, { opacity: 1 }], 160, null); at_(x, y); go_(); if (o.now) return Promise.resolve(); }
      else { const [sx, sy] = shift; if (X.to !== x || Y.to !== y) { X.x += sx; Y.x += sy; const dx = x - X.x, dy = y - Y.x, l = Math.hypot(dx, dy); arc = l > 70 ? { l, h: Math.min(34, l * .13), x: Math.abs(dy) > Math.abs(dx) ? 1 : 0, y: Math.abs(dy) > Math.abs(dx) ? 0 : -1 } : null; shift = [0, 0]; X.go(x); Y.go(y); } }
      go_(); return new Promise(r => wake.push(r));
    },
    hour(h) { const night = tint(n, h); if (night) { let f = SKY.face; if (!f) try { const P_ = skyPlace(), z = zone(TODAY); f = Sun.moon(Sun.nightOf(TODAY, h, P_, z), P_, z); } catch {} if (f && moon._f !== f) { moon._f = f; const [, a, b] = moon.children; a.setAttribute('d', Sun.lit(f, 13, 5)); a.setAttribute('transform', `rotate(${f.turn.toFixed(1)})`); b.setAttribute('transform', `rotate(${f.lean.toFixed(1)})`); } } },
    async tap(x, y, k = 1) { const t = me; L.busy = true; await L.to(x, y); if (t !== me) return; await wait(k > 1 ? 260 : 120); for (let i = 0; i < k && t === me; i++) { press(); await wait(115); if (t !== me) return; lift(); await wait(i < k - 1 ? 150 : k > 1 ? 320 : 140); } if (t === me) L.busy = false; },
    async glide(x, y0, y1, ms = 900, box = null) {
      const t = me; L.busy = true; await L.to(x, y0); if (t !== me) return; await wait(120); if (t !== me) return; press(); if (box) { const a = lineAt(y0, 1) ?? y0 - 22; shape = { x: box.x, y: a + 1, w: box.w }; mark.style.width = box.w + 'px'; C.set(24); B.set(0); B.go(1); } await wait(170);
      const b0 = performance.now(), end = calm() ? 1 : ms; await new Promise(r => { const f = () => { if (t !== me) return r(); const u = Math.min(1, (performance.now() - b0) / end), v = u * u * (3 - 2 * u), y = y0 + (y1 - y0) * v; at_(x, y); if (shape && box) C.go((lineAt(y, 0) ?? y + 22) - shape.y - 1); go_(); u < 1 ? requestAnimationFrame(f) : r(); }; f(); });
      if (t !== me) return; await wait(240); if (t !== me) return; lift(); await wait(520); B.go(0); go_(); if (t === me) L.busy = false;
    },
    loop(fn, idle = 2600) { L.still(); const t = me; (async () => { while (t === me && n.isConnected) { await fn(() => t === me); await wait(idle); } })(); },
    still() { me++; L.busy = false; if (T.to) lift(); if (B.to) { B.go(0); go_(); } line.classList.remove('on'); },
    /* round the finished box, with a line of light behind it. Then a few rays, and it rests on the corner */
    async cheer(r) {
      L.still(); if (!r) return; const t = me, c = Math.min(10, r.h / 2), e = [r.x + r.w - 26, r.y + r.h], d = `M${e[0]} ${e[1]}H${r.x + c}A${c} ${c} 0 0 1 ${r.x} ${r.y + r.h - c}V${r.y + c}A${c} ${c} 0 0 1 ${r.x + c} ${r.y}H${r.x + r.w - c}A${c} ${c} 0 0 1 ${r.x + r.w} ${r.y + c}V${r.y + r.h - c}A${c} ${c} 0 0 1 ${r.x + r.w - c} ${r.y + r.h}H${e[0]}`; if (calm()) return L.to(...e, { k: .8 });
      L.busy = true; const [w, q] = line.children; w.setAttribute('d', d); q.setAttribute('d', d); await L.to(...e, { k: .8 }); if (t !== me) return; line.classList.add('on'); line.getAnimations?.().forEach(a => a.cancel()); line.style.opacity = ''; const len = q.getTotalLength(), ms = Math.min(1150, 620 + len * .55), b0 = performance.now();
      await new Promise(res => { const f = () => { if (t !== me) return res(); const u = Math.min(1, (performance.now() - b0) / ms), v = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, p = q.getPointAtLength(len * v); w.style.strokeDashoffset = q.style.strokeDashoffset = (1 - v).toFixed(4); at_(p.x, p.y); go_(); u < 1 ? requestAnimationFrame(f) : res(); }; f(); }); if (t !== me) return;
      k_(1.25, SP.pop); go_(); [...burst.children].forEach((b, i) => mv(b.firstChild, [{ transform: 'translateY(-15px) scaleY(.3)', opacity: 0 }, { transform: 'translateY(-24px) scaleY(1)', opacity: 1, offset: .35 }, { transform: 'translateY(-38px) scaleY(.2)', opacity: 0 }], 520, null, i % 2 * 40)); hum(10); await wait(150); if (t !== me) return; k_(1, SP.pop); go_(); mv(line, [{ opacity: 1 }, { opacity: 0 }], 520, null, 120).then(() => { if (t === me) line.classList.remove('on'); }); L.busy = false; await wait(260);
    },
    home(b) { L.still(); from = b; if (!on || !b) return Promise.resolve(); const t = me; if (!b.offsetWidth) { L.away(); return Promise.resolve(); } const go = L.to(...mid(b), { k: .62 }), h = hom; return go.then(() => { if (t !== me || h !== hom || !on) return; K.go(0, SP.snap); go_(); on = false; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 1500); }); },
    away() { L.still(); K.go(0); on = false; go_(); }, dim(v) { n.classList.toggle('dim', !!v); },
    ride(g) { // the app's own finger moves by itself. The light is that finger
      L.still(); const a = g.getBoundingClientRect(); if (!a.width) return; const t = me; riding = g; let down = false, p0 = null, w0 = g.offsetWidth || 46; const seen = () => t === me && g.isConnected && getComputedStyle(g).visibility === 'visible';
      const f = () => { if (!seen()) { riding = null; if (down) lift(); if (t === me && on) { const p = L.rest?.(); if (p) L.to(...p); } return; } const r = g.getBoundingClientRect(), o = app.getBoundingClientRect(), k = r.width / w0; if (!on) L.to(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, { now: 1 }); at_(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2); p0 ??= [X.x, Y.x]; const pg = $('#pagew', pane), d = g.dataset.down !== undefined || k < .86 || (pg ? pg.classList.contains('touch') : Math.hypot(X.x - p0[0], Y.x - p0[1]) > 5); if (d !== down) { down = d; d ? press() : lift(); } go_(); requestAnimationFrame(f); }; k_(1); f();
    }
  };
  const mid = b => { const r = b.getBoundingClientRect(), a = app.getBoundingClientRect(); return [r.left - a.left + r.width / 2, r.top - a.top + r.height / 2]; };
  /* every finger that shows something by itself is this light: the one on the page, in the week, in the month and in the lessons */
  if (globalThis.MutationObserver) { const eye = new MutationObserver(l => { for (const m of l) if (m.target.id === 'ghost' && m.target.style.visibility === 'visible' && riding !== m.target) L.ride(m.target); }), look = () => { const g = $('#ghost', pane); if (g && !g._eye) { g._eye = 1; eye.observe(g, { attributes: true, attributeFilter: ['style'] }); } }; new MutationObserver(look).observe(pane, { childList: true, subtree: true }); }
  /* its home, the ? of the header, has the color of the real hour */
  addEventListener('DOMContentLoaded', () => { const b = $('.head [data-m=help]'), put_ = () => b && tint(b, S.now); from = b; if (typeof skyDraw === 'function') { const a = skyDraw; skyDraw = (...x) => { a(...x); put_(); }; } put_(); });
  return L;
})();
