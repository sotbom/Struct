/* The glide: how a finger on the 24-hour page becomes a time box. No drawing here, only rules, so it can be tested alone.
   Times are hours as numbers: 9.5 is 9:30. r5 keeps them on exact 5-minute marks.

   Two ways to make a box, told apart only by the first moment of the touch:
   - GLIDE. Move within HOLD ms: whole hours, always. Slowing down or stopping later changes nothing.
   - HOLD. Keep still for HOLD ms: the hour opens into four quarters. Slide to one and keep still for DEEPER ms:
     it opens into three 5-minute steps. Letting go sets the start. Then Stretch, a second glide, sets the length.

   A start can be on any 5 minutes. A length is always a multiple of 30 minutes. Boxes never overlap or pass midnight.

   The pointer (py) stops where the box has to stop, however far the finger goes on. stop is 1 or -1 while the finger
   pushes past that point. It is set once per push, so one buzz follows, and it clears when the finger comes back. */
const PUSH = 4, BACK = 8, latch = (was, y, lo, hi) => y > hi + PUSH ? 1 : y < lo - PUSH ? -1 : was > 0 && y > hi - BACK || was < 0 && y < lo + BACK ? was : 0;
const r5 = h => Math.round(h * 12) / 12, HALF = .5, EPS = 1e-6;
const halves = h => Math.floor(h / HALF + EPS) * HALF; // the most half hours that fit

class Lines { // 25 lines on a page of height P. Hours in [from, to) are taller
  constructor({ P, boxes = [], work = [9, 18], tall = 1.6, low = .7 }) {
    this.P = P; this.boxes = boxes; const w = Array.from({ length: 24 }, (_, i) => i >= Math.floor(work[0]) && i < Math.ceil(work[1]) ? tall : low), sum = w.reduce((a, x) => a + x, 0);
    this.b = [0]; w.forEach((x, i) => this.b.push(this.b[i] + x / sum * P)); this.b[24] = P;
  }
  pos(v) { const i = Math.min(23, Math.max(0, Math.floor(v))); return this.b[i] + (this.b[i + 1] - this.b[i]) * (v - i); }
  inv(p) { p = Math.min(this.P, Math.max(0, p)); let i = 0; while (i < 23 && this.b[i + 1] <= p) i++; return Math.min(24, i + (p - this.b[i]) / (this.b[i + 1] - this.b[i])); }
  gap(t) { // the free stretch around a moment, or null when a box is there
    let lo = 0, hi = 24; for (const x of this.boxes) { if (t >= x.s - EPS && t < x.e - EPS) return null; if (x.e <= t + EPS) lo = Math.max(lo, x.e); if (x.s > t) hi = Math.min(hi, x.s); } return [lo, hi];
  }
  startAt(s) { // may a box begin here? It needs 30 free minutes
    const g = this.gap(s); if (!g) return { s, ok: false, why: 'taken' };
    return g[1] - s > HALF - EPS ? { s, ok: true, max: halves(g[1] - s) } : { s, ok: false, why: g[1] >= 24 ? 'midnight' : 'tight', left: Math.round((g[1] - s) * 60) };
  }
}

class Glide extends Lines {
  constructor(o) {
    super(o); const { P } = this;
    Object.assign(this, { HOLD: 450, DEEPER: 600, SLOP: 8, Q: Math.min(36, P * .085), F: Math.min(36, P * .085), N: Math.min(24, P * .055), stage: null, on: false });
  }
  down(y, t) {
    y = Math.min(this.P, Math.max(0, y)); const v = Math.min(23.999, this.inv(y)), g = this.gap(v); if (!g) return false;
    Object.assign(this, { on: true, y, v, g, row: Math.floor(v), stage: 'press', y0: y, still0: t, ys: y, stop: 0 });
    this.lo = Math.min(y, this.pos(this.whole(0).s)); this.hi = Math.max(y, this.pos(this.whole(23).e)); return true;
  }
  move(y, t) {
    if (!this.on) return; const raw = y; y = Math.min(this.P, Math.max(0, y));
    if (this.stage === 'press') { if (Math.abs(y - this.y0) <= this.SLOP) { if (t - this.still0 >= this.HOLD) this.quarters(t); return; } this.stage = 'glide'; }
    if (this.stage === 'glide') { this.stop = latch(this.stop, raw, this.lo, this.hi); this.y = y; this.v = Math.min(23.999, this.inv(y)); return; }
    this.y = y; if (Math.abs(y - this.ys) > this.SLOP) { this.ys = y; this.still0 = t; }
    this.pick(t); this.tick(t);
  }
  tick(t) {
    if (!this.on) return;
    if (this.stage === 'press' && t - this.still0 >= this.HOLD) this.quarters(t);
    else if (this.stage === 'quarters' && t - this.still0 >= this.DEEPER) this.fives(t);
  }
  get py() { return this.stage === 'press' || this.stage === 'glide' ? Math.min(this.hi, Math.max(this.lo, this.y)) : this.y; }
  /* the open hour. The time under the finger stays under it when a level opens or closes */
  height() { return this.stage === 'fives' ? this.F * 3 + this.N * 3 : this.Q * 4; }
  set(R, f, t) { // open hour R with the moment f (0 to 1) under the finger
    this.R = R; const h = this.height(), m = Math.min(5, this.P / 100); this.top = R === 0 ? 0 : R === 23 ? this.P - h : Math.max(m * R, Math.min(this.P - h - m * (23 - R), this.y - this.sub(f) * h)); this.still0 = t; this.ys = this.y;
  }
  sub(f) { // where a moment of the open hour sits, as a share of its height
    if (this.stage !== 'fives') return f; const h = this.height(), q = this.q, a = f * 4; return (a <= q ? a * this.N : a <= q + 1 ? q * this.N + (a - q) * this.F * 3 : q * this.N + this.F * 3 + (a - q - 1) * this.N) / h;
  }
  quarters(t) { this.stage = 'quarters'; const R = Math.floor(this.v); this.set(R, this.v - R, t); this.pick(t); }
  fives(t) { this.stage = 'fives'; const a = (this.v - this.R) * 4, q = this.q = Math.min(3, Math.floor(a)); this.k = Math.min(2, Math.floor((a - q) * 3)); this.set(this.R, this.v - this.R, t); this.pick(t); }
  next(d, t) { // the neighbour opens only if its nearest quarter fits under the finger, so a slide never skips quarters
    const { R, top, still0, ys } = this; if (R + d < 0 || R + d > 23) return false; this.set(R + d, d > 0 ? 0 : 1 - EPS, t);
    const q = Math.floor(Math.min(1 - EPS, Math.max(0, (this.y - this.top) / this.height())) * 4); if (q === (d > 0 ? 0 : 3)) return true;
    Object.assign(this, { R, top, still0, ys }); return false;
  }
  pick(t) {
    if (this.stage === 'quarters') {
      let f = (this.y - this.top) / this.height(); // past the open hour: open its neighbour
      if (f > 1 + EPS && this.next(1, t) || f < -EPS && this.next(-1, t)) f = (this.y - this.top) / this.height();
      const c = Math.min(1 - EPS, Math.max(0, f)); this.v = this.R + c; this.q = Math.floor(c * 4); return;
    }
    const p = this.y - this.top, a = this.q * this.N, z = a + this.F * 3; // inside the open quarter?
    if (p < a - 2 && (this.q > 0 || this.R > 0) || p > z + 2 && (this.q < 3 || this.R < 23)) { // left it: back to quarters, one over
      const dn = p > z, g = this.q + (dn ? 1 : -1); this.stage = 'quarters';
      if (g > 3 || g < 0) { if (!this.next(g > 3 ? 1 : -1, t)) this.set(this.R, g > 3 ? 1 - EPS : 0, t); } else this.set(this.R, dn ? g / 4 : (g + 1) / 4 - EPS, t); return this.pick(t);
    }
    const c = Math.min(1 - EPS, Math.max(0, (p - a) / (this.F * 3))); this.k = Math.floor(c * 3); this.v = this.R + (this.q + c) / 4;
  }
  sel() {
    if (this.stage === 'quarters') return { pick: 15, ...this.startAt(r5(this.R + this.q / 4)) };
    if (this.stage === 'fives') return { pick: 5, ...this.startAt(r5(this.R + this.q / 4 + this.k / 12)) };
    return this.whole(Math.min(23, Math.floor(this.v)));
  }
  whole(c) { // whole hours up to line c. Next to a box the glide starts at that box's edge, and still counts in hours from there
    const [lo, hi] = this.g, A = this.row; if (hi - lo < HALF - EPS) return { ok: false, why: 'tight', s: lo, e: hi, left: Math.round((hi - lo) * 60) };
    let s, e;
    if (c >= A) { s = Math.max(lo, A); if (hi - s < HALF - EPS) s = hi - HALF; e = s + Math.min(c - A + 1, halves(hi - s)); }
    else { s = Math.max(lo, c); e = s + halves(Math.min(hi, A + 1) - s); if (e - s < HALF) { s = Math.max(lo, hi - HALF); e = s + HALF; } }
    return { ok: true, s: r5(s), e: r5(e) };
  }
  lines() {
    const { b, P } = this; if (!this.on || this.stage === 'press' || this.stage === 'glide') return b;
    const R = this.R, bot = this.top + this.height(), up = b[R] ? this.top / b[R] : 1, dn = P - b[R + 1] > EPS ? (P - bot) / (P - b[R + 1]) : 1;
    return b.map((x, i) => i < R ? x * up : i === R ? this.top : i === R + 1 ? bot : P - (P - x) * dn);
  }
  marks() { return Array.from({ length: 13 }, (_, i) => this.sub(i / 12)); } // the open hour's 5-minute marks
  up() { if (!this.on) return null; const s = this.sel(), st = this.stage; this.on = false; this.stage = null; return { kind: !s.ok ? 'none' : st === 'press' || st === 'glide' ? 'box' : 'start', ...s }; }
}

/* the second glide. The box already starts at s and is 30 minutes long; the finger may press anywhere */
class Stretch extends Lines {
  static look(s) { return { work: [Math.floor(s), Math.min(24, Math.floor(s) + 8)], tall: 2.2, low: .5 }; } // the hours after the start get the room
  constructor(o) { super({ ...o, ...Stretch.look(o.s) }); this.s = o.s; this.n = o.n || 1; this.max = Math.max(1, Math.round((this.startAt(this.s).max || HALF) / HALF)); this.SLOP = 8; this.HOLD = 450; }
  down(y, t) { Object.assign(this, { on: true, y, y0: y, t0: t, moved: false, stop: 0, off: this.inv(y) - (this.s + this.n * HALF) }); }
  move(y) {
    if (!this.on) return; if (!this.moved && Math.abs(y - this.y0) <= this.SLOP) return; this.moved = true;
    const top = this.s + this.max * HALF + this.off; this.stop = latch(this.stop, y, -Infinity, top >= 24 ? this.P : this.pos(top)); this.y = Math.min(this.P, Math.max(0, y));
    const want = Math.round((this.inv(this.y) - this.off - this.s) / HALF); this.n = Math.max(1, Math.min(this.max, want));
  }
  get py() { const e = this.inv(this.y) - this.off; return this.pos(Math.min(24, this.s + Math.max(HALF, Math.min(this.max * HALF, e - this.s)))); } // the end of the box, which the finger pulls
  held(t) { return this.on && !this.moved && t - this.t0 >= this.HOLD; } // kept still: they want another start
  end() { return r5(this.s + this.n * HALF); }
}
Object.assign(globalThis, { Glide, Stretch, Lines, r5 });
