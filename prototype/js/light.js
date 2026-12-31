/* ---------- the guide is a light ----------
   One small light, the sun of the hour the story is at, and the moon after sunset. It goes to what it speaks about, shows a movement before you make it,
   and runs round a box you finished. It has no face and no name. Its place is in app pixels, on springs, so it can be caught half way.
   Light.to(x, y)      flies there and stays, breathing. Resolves when it has arrived
   Light.hour(h)       takes the color of that hour of the story's day
   Light.tap(x, y, n)  shows a press, n times
   Light.glide(x, y0, y1, ms, box)  presses, slides down and lifts. box: { x, w } leaves the shape of a time box behind it
   Light.loop(fn, idle)  shows a movement again and again until the person touches the page. After idle ms without a touch it starts again. Light.still() ends it
   Light.cheer(rect)   runs round a finished box, once
   Light.home(node)    shrinks into a button of the header. Light.away() is gone
   Light.busy, Light.on, Light.x, Light.y */
const Light = (() => {
  const n = el('<div id="lamp" aria-hidden="true"><i class="la-h"></i><i class="la-c"></i></div>'); app.append(n);
  const X = new Spring(0, SP.soft), Y = new Spring(0, SP.soft), K = new Spring(0, SP.move, .005); let run = false, on = false, me = 0, wake = [], shape = null;
  const draw = () => { n.style.transform = `translate(${X.x.toFixed(1)}px,${Y.x.toFixed(1)}px) scale(${K.x.toFixed(3)})`; n.style.visibility = K.x > .02 ? 'visible' : 'hidden'; };
  const go_ = () => { if (run) return; run = true; flow(dt => { const m = X.step(dt) | Y.step(dt) | K.step(dt); draw(); if (!m) { run = false; wake.splice(0).forEach(f => f()); } return !!m; }); };
  const L = {
    n, get on() { return on; }, get x() { return X.x; }, get y() { return Y.x; }, busy: false,
    to(x, y, o = {}) { if (!on) { X.set(x); Y.set(y); on = true; } if (o.now) { X.set(x); Y.set(y); } X.go(x); Y.go(y); K.go(o.k ?? 1); go_(); return new Promise(r => wake.push(r)); },
    hour(h) { const z = zone(TODAY), P = SKY.P || skyPlace(), a = Sun.high(TODAY, h, P, z), sun = a > -4; n.classList.toggle('moon', !sun); n.style.setProperty('--l', sun ? Sun.hex(Sun.glow(Math.max(a, 1), 0).c) : '#dfe5f7'); },
    async tap(x, y, k = 1) { const t = me; await L.to(x, y); for (let i = 0; i < k && t === me; i++) { K.go(.7); go_(); await wait(110); K.go(1); go_(); await wait(150); } },
    async glide(x, y0, y1, ms = 900) { const t = me; await L.to(x, y0); if (t !== me) return; K.go(.8); const t0 = performance.now(); await new Promise(r => { const f = () => { const u = Math.min(1, (performance.now() - t0) / ms), v = u * u * (3 - 2 * u); L.to(x, y0 + (y1 - y0) * v, { now: 1, k: .8 }); u < 1 && t === me ? requestAnimationFrame(f) : r(); }; f(); }); K.go(1); go_(); },
    loop(fn, idle = 2600) { L.still(); const t = me; (async () => { while (t === me) { await fn(() => t === me); await wait(idle); } })(); },
    still() { me++; }, async cheer(r) { L.still(); if (r) await L.to(r.x + r.w, r.y); },
    home(b) { const r = b.getBoundingClientRect(), a = app.getBoundingClientRect(); L.still(); return L.to(r.left - a.left + r.width / 2, r.top - a.top + r.height / 2, { k: 0 }).then(() => { on = false; }); }, away() { L.still(); K.go(0); go_(); on = false; }
  }; return L;
})();
