/* The glide: how a finger on the 24-hour page becomes a time box. No drawing here, only rules, so it can be tested alone.
   Times are hours as numbers: 9.5 is 9:30.
   - The whole page always fits, so a glide never has to scroll. Work hours get taller lines.
   - While the finger travels, it takes whole hours.
   - When it stays within STILL px for WAIT ms, the row under it opens into two halves.
   - Holding still before gliding opens the first row too, so a box can start on the half hour.
   - Leaving the open row closes it, and the glide goes on from exactly where the finger is.
   - The time under the finger never jumps: the lines above and below stretch or squeeze to fit. */
class Glide {
  constructor({ P, work = [9, 18], boxes = [], OPEN = 62, tall = 1.6, low = .7 }) {
    Object.assign(this, { P, boxes, OPEN: Math.min(OPEN, P / 5), WAIT: 200, STILL: 9, HOLD: 5, NUDGE: 6 });
    const w = Array.from({ length: 24 }, (_, i) => i >= Math.floor(work[0]) && i < Math.ceil(work[1]) ? tall : low), sum = w.reduce((a, x) => a + x, 0);
    this.b = [0]; w.forEach((x, i) => this.b.push(this.b[i] + x / sum * P)); this.b[24] = P;
    this.on = false;
  }
  pos(v) { const i = Math.min(23, Math.max(0, Math.floor(v))); return this.b[i] + (this.b[i + 1] - this.b[i]) * (v - i); }
  inv(p) { p = Math.min(this.P, Math.max(0, p)); let i = 0; while (i < 23 && this.b[i + 1] <= p) i++; return Math.min(24, i + (p - this.b[i]) / (this.b[i + 1] - this.b[i])); }
  gap(t) { // the free stretch around a moment, or null when a box is there
    let lo = 0, hi = 24; for (const x of this.boxes) { if (t >= x.s && t < x.e) return null; if (x.e <= t) lo = Math.max(lo, x.e); if (x.s > t) hi = Math.min(hi, x.s); } return [lo, hi];
  }
  down(y, t) {
    const v = Math.min(23.999, this.inv(y)), g = this.gap(v); if (!g) return false;
    const r = Math.floor(v); Object.assign(this, { on: true, y, v, g, t0: t, open: null, whole: true, glided: false, rest: null, row: r, a: [Math.max(g[0], r), Math.min(g[1], r + 1)], trail: [[t, y]] });
    return true;
  }
  move(y, t) {
    if (!this.on) return; y = Math.min(this.P, Math.max(0, y)); this.trail.push([t, y]);
    if (this.open !== null) {
      const f = (y - this.top) / this.OPEN;
      if (Math.abs(y - this.yo) > this.NUDGE) this.whole = false;
      if (f >= 0 && f <= 1) { this.v = this.open + Math.min(.999, f); this.y = y; this.half(); return this.still(t); }
      const out = f > 1 ? this.open + 1 : this.open, edge = f > 1 ? this.top + this.OPEN : this.top; // step over the edge, then go on
      if ((f > 1 && this.open === 23) || (f < 0 && this.open === 0)) { this.v = f > 1 ? 23.999 : 0; this.y = y; return this.half(); }
      if (this.open === this.row && this.rest) this.a = this.rest; // a held start half stays the start
      this.open = null; this.whole = true; this.y = edge; this.v = f > 1 ? out + 1e-6 : out - 1e-6; this.trail = [[t, y]];
    }
    const d = y - this.y, p = this.pos(this.v), P = this.P;
    const s = d > 0 ? (P - this.y) / Math.max(1e-6, P - p) : this.y / Math.max(1e-6, p); // how stretched the lines are ahead of the finger
    this.v = Math.min(23.999, this.inv(p + d / Math.max(.05, s))); this.y = y;
    if (Math.floor(this.v) !== this.row) this.glided = true;
    this.still(t);
  }
  tick(t) { if (this.on) this.still(t); }
  still(t) {
    if (this.open !== null) { if (this.open === this.row && !this.whole && this.calmFor(t, this.WAIT, this.STILL)) this.rest = this.a; return; }
    if (t - this.t0 < this.WAIT || !this.calmFor(t, this.WAIT, this.glided ? this.STILL : this.HOLD)) return;
    const R = Math.floor(this.v), m = 5, top = Math.max(m * R, Math.min(this.P - this.OPEN - m * (23 - R), this.y - (this.v - R) * this.OPEN));
    this.open = R; this.top = top; this.v = R + Math.min(.999, Math.max(0, (this.y - top) / this.OPEN)); this.yo = this.y;
    this.whole = this.glided; this.half(); this.rest = this.whole ? null : this.a;
  }
  calmFor(t, ms, px) {
    while (this.trail.length > 1 && t - this.trail[1][0] >= ms) this.trail.shift();
    return t - this.trail[0][0] >= ms && !this.trail.some(q => Math.abs(q[1] - this.y) > px);
  }
  half() { if (this.open === this.row && !this.whole) { const h = this.v - this.row < .5 ? 0 : .5; const a = [this.row + h, this.row + h + .5]; if (a[0] >= this.g[0] && a[1] <= this.g[1]) this.a = a; } }
  sel() {
    const c = Math.floor(this.v); let u = [c, c + 1];
    if (this.open !== null && !this.whole) { const h = this.v - c < .5 ? 0 : .5; u = [c + h, c + h + .5]; }
    const s = Math.max(this.g[0], Math.min(this.a[0], u[0])), e = Math.min(this.g[1], Math.max(this.a[1], u[1]));
    return [s, e];
  }
  lines() { // where the 25 lines should be now
    const { b, P } = this; if (!this.on) return b;
    if (this.open !== null) { const R = this.open, bot = this.top + this.OPEN, up = b[R] ? this.top / b[R] : 1, dn = P - b[R + 1] ? (P - bot) / (P - b[R + 1]) : 1; return b.map((x, i) => i <= R ? (R ? x * up : this.top) : P - (P - x) * dn - (R === 23 ? P - bot : 0)); }
    const p = this.pos(this.v), up = p ? this.y / p : 1, dn = P - p > 1e-6 ? (P - this.y) / (P - p) : 1;
    return b.map((x, i) => i <= this.v ? x * up : P - (P - x) * dn);
  }
  up() { if (!this.on) return null; const s = this.sel(); this.on = false; this.open = null; return s; }
}
globalThis.Glide = Glide;
