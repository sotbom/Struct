/* ---------- a dial for minutes ----------
   Made to be shared: it knows nothing of Salah. new Dial(node, { value, min, max, step, at, onturn }) draws itself into the node.
   One turn is an hour, and it goes on turning for more. Take hold of it anywhere and turn, or tap a place on it. Let go in the middle of a turn and it rolls on
   and comes to rest on a whole step. Each step buzzes lightly, every fifth a little more, and at either end it gives way and springs back.
   dial.value is the number, at(value) gives the line under it, onturn(value) hears of every step */
const hm_ = m => m < 60 ? [String(m), 'min'] : [`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, m < 120 ? 'hour' : 'hours'];
class Dial {
  constructor(node, o = {}) {
    Object.assign(this, { min: 1, max: 60, step: 1, value: 10, at: () => '', onturn: () => {} }, o); this.n = node; this.value = Math.max(this.min, Math.min(this.max, this.value)); this.q = new Spring(this.value, SP.pop, .004); this.last = this.value; this.v = 0; this.hand = false; this.lit = [];
    const R = 100, tick = i => { const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r = big ? 74 : 78; return `<line x1="${(Math.sin(a) * r).toFixed(2)}" y1="${(-Math.cos(a) * r).toFixed(2)}" x2="${(Math.sin(a) * 87).toFixed(2)}" y2="${(-Math.cos(a) * 87).toFixed(2)}"${big ? ' class="b"' : ''}/>`; };
    node.classList.add('dial'); node.dataset.own = ''; Object.entries({ role: 'slider', tabindex: 0, 'aria-valuemin': this.min, 'aria-valuemax': this.max, 'aria-label': 'Minutes' }).forEach(([k, v]) => node.setAttribute(k, v));
    node.innerHTML = `<svg viewBox="-${R} -${R} ${2 * R} ${2 * R}" aria-hidden="true"><g class="tk">${Array.from({ length: 60 }, (_, i) => tick(i)).join('')}</g><g class="kn"><circle cy="-80" r="13"/><circle cy="-80" r="4" class="i"/></g></svg><div class="mid"><b class="num"></b><span></span><small class="num"></small></div>`;
    this.t = [...node.querySelectorAll('.tk line')]; this.k = node.querySelector('.kn'); [this.big, this.unit, this.sub] = ['b', 'span', 'small'].map(s => node.querySelector('.mid ' + s)); this.bind(); this.draw(); this.words(0);
  }
  draw() { // the knob follows the finger exactly. The ticks it has passed light up, and after a full turn they light up more
    const x = this.q.x, m = Math.max(0, x); this.k.setAttribute('transform', `rotate(${(x * 6).toFixed(2)})`); const turn = Math.floor(m / 60 + 1e-6), part = m - turn * 60;
    for (let i = 0; i < 60; i++) { const s = (turn ? 1 : 0) + (i > 0 && i <= part + .02 || i === 0 && m > .5 ? 1 : 0), c = s > 2 ? 2 : s; if (this.lit[i] !== c) { this.lit[i] = c; this.t[i].style.opacity = ['.26', turn ? '.62' : '1', '1'][c]; this.t[i].style.strokeWidth = c === 2 ? '3.4' : ''; } }
  }
  words(dir) { const [a, b] = hm_(this.value); if (this.big.textContent !== a) { this.big.textContent = a; if (dir) roll(this.big, dir); } this.unit.textContent = b; this.sub.textContent = this.at(this.value); this.n.setAttribute('aria-valuenow', this.value); this.n.setAttribute('aria-valuetext', `${dur(this.value / 60)}. ${this.sub.textContent}`); }
  look() { // which step we are on now
    const v = Math.max(this.min, Math.min(this.max, Math.round(this.q.x / this.step) * this.step)); if (v === this.value) return; const d = Math.sign(v - this.value); this.value = v; this.words(d); hum(v === this.min || v === this.max ? [18, 30, 18] : v % 5 === 0 ? 14 : 5); this.onturn(v);
  }
  run() { if (this.on) return; this.on = true; flow(dt => {
    if (!this.n.isConnected) return this.on = false; if (this.hand) { this.draw(); this.look(); return this.on = true; }
    if (Math.abs(this.v) > 9 && !calm()) { this.v *= Math.exp(-dt * 3.4); this.q.x += this.v * dt; if (this.q.x < this.min || this.q.x > this.max) { this.q.v = this.v * .5; this.v = 0; this.q.to = this.q.x < this.min ? this.min : this.max; } this.draw(); this.look(); return true; } // rolling on
    if (this.v) { this.q.v = this.v; this.v = 0; this.q.go(this.value); } const m = this.q.step(dt); this.draw(); this.look(); return this.on = !!m; }); }
  set(v) { this.v = 0; this.q.go(Math.max(this.min, Math.min(this.max, v))); this.run(); }
  bind() {
    const n = this.n, ang = e => { const q = n.getBoundingClientRect(); return { a: Math.atan2(e.clientX - q.left - q.width / 2, -(e.clientY - q.top - q.height / 2)) / Math.PI * 30, r: Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) / (q.width / 2) }; }; let g = null;
    n.addEventListener('pointerdown', e => { e.stopPropagation(); const p = ang(e); g = { id: e.pointerId, a: p.a, r: p.r, raw: this.q.x, x: e.clientX, y: e.clientY, l: [], moved: false }; this.v = 0; this.q.set(this.q.x); this.hand = true; this.n.classList.add('held'); try { n.setPointerCapture(e.pointerId); } catch {} this.run(); });
    n.addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; e.stopPropagation(); if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return; g.moved = true; const p = ang(e); if (p.r < .16) { g.a = p.a; return; } // at the very middle a finger has no direction
      let d = p.a - g.a; if (d > 30) d -= 60; if (d < -30) d += 60; g.a = p.a; g.raw += d; const over = g.raw < this.min ? g.raw - this.min : g.raw > this.max ? g.raw - this.max : 0; if (Math.abs(over) > 12) g.raw -= over - Math.sign(over) * 12; this.q.x = this.q.to = over ? g.raw - over + over / 4 : g.raw; const t = performance.now(); g.l.push([t, g.raw]); if (g.l.length > 5) g.l.shift(); });
    const end = e => { if (!g || e.pointerId !== g.id) return; e.stopPropagation(); const q = g; g = null; this.hand = false; this.n.classList.remove('held'); if (!q.moved) { if (q.r > .55) { const base = Math.floor(this.value / 60) * 60, near = [-60, 0, 60].map(k => base + k + (q.a + 60) % 60).sort((a, b) => Math.abs(a - this.value) - Math.abs(b - this.value))[0]; this.set(Math.round(near / this.step) * this.step); } else this.set(this.value); return; }
      const l = q.l, a = l[0], z = l.at(-1), fresh = z && performance.now() - z[0] < 60; this.v = fresh && z[0] > a[0] ? Math.max(-150, Math.min(150, (z[1] - a[1]) / (z[0] - a[0]) * 1000)) : 0; if (Math.abs(this.v) <= 9 || this.q.x < this.min || this.q.x > this.max) { this.v = 0; this.q.go(this.value); } this.run(); };
    n.addEventListener('pointerup', end); n.addEventListener('pointercancel', end); n.addEventListener('click', e => e.stopPropagation());
    n.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); this.set(Math.round(this.q.to) + d * this.step); });
  }
}
