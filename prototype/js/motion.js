/* Motion: springs that keep their place and speed when the goal changes, so any movement can be caught half way.
   No drawing here, so it can be tested alone.
   A spring is [stiffness, damping] for a mass of 1. */
const SP = { snap: [760, 46], move: [420, 36], pop: [620, 30], soft: [260, 32], fly: [300, 32], page: [280, 33], fade: [900, 60], gone: [2200, 94] };
class Spring {
  constructor(x = 0, s = SP.move, eps = .1) { this.x = this.to = x; this.v = 0; this.s = s; this.eps = eps; }
  go(to, s) { this.to = to; if (s) this.s = s; return this; }
  set(x) { this.x = this.to = x; this.v = 0; return this; }
  step(dt) { // true while it moves
    if (Spring.still) { this.x = this.to; this.v = 0; return false; }
    if (this.x === this.to && !this.v) return false; const [k, c] = this.s, n = Math.max(1, Math.ceil(dt / .006)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += ((this.to - this.x) * k - this.v * c) * h; this.x += this.v * h; }
    if (Math.abs(this.to - this.x) < this.eps && Math.abs(this.v) < this.eps * 12) { this.x = this.to; this.v = 0; return false; } return true;
  }
}
Spring.still = false; // the reduced-motion switch
/* a spring worked out ahead: where it is at every 60th of a second, starting with the speed it has. The phone plays this by itself, so a busy page can't make it stutter */
function bake(from, to, v = 0, s = SP.move, eps = .1) { const q = new Spring(from, s, eps), l = [from]; q.v = v; q.to = to; while (l.length < 100 && q.step(1 / 60)) l.push(q.x); if (l.at(-1) !== to || l.length < 2) l.push(to); return l; }
/* A shape that belongs somewhere. While its key stays the same it follows its place exactly. When the key changes, it flows there from where it is */
class Shape {
  constructor(s = SP.snap) { this.d = [0, 1, 2, 3].map(() => new Spring(0, s)); this.o = new Spring(0, SP.fade, .01); this.key = null; this.x = this.y = this.w = this.h = 0; }
  put(x, y, w, h, key = null) { Object.assign(this, { x, y, w, h, key, t: null }); this.d.forEach(q => q.set(0)); return this; }
  at(key, x, y, w, h, s) { // x may be a function of the shape's own top and height
    const t = [0, y, w, h], c = [this.x, this.y, this.w, this.h], [dx, dy, dw, dh] = this.d, turn = key !== this.key; this.key = key;
    if (turn) { [dy, dw, dh].forEach((q, i) => { q.x = c[i + 1] - t[i + 1]; q.to = 0; if (s) q.s = s; }); } this.y = y + dy.x; this.w = Math.max(1, w + dw.x); this.h = Math.max(1, h + dh.x);
    const X = typeof x === 'function' ? x(this.y, this.h) : x; if (turn) { dx.x = c[0] - X; dx.to = 0; if (s) dx.s = s; } this.x = X + dx.x; this.t = [X, y, w, h]; return this;
  }
  step(dt) { // it is in its new place at once, also when the last step ends the movement and nobody asks for its place again
    let m = this.o.step(dt); for (const q of this.d) m = q.step(dt) || m; const t = this.t, d = this.d; if (t) { this.x = t[0] + d[0].x; this.y = t[1] + d[1].x; this.w = Math.max(1, t[2] + d[2].x); this.h = Math.max(1, t[3] + d[3].x); } return m;
  }
}
Object.assign(globalThis, { SP, Spring, Shape, bake });
