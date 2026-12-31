/* The glide: how a finger on the day's page becomes a time box. No drawing here, only rules, so it can be tested alone.
   Times are hours as numbers: 9.5 is 9:30. r5 keeps them on exact 5-minute marks. y is measured on the whole page, x across it.

   The page only listens once a double tap has switched it to planning. Then:
   - GLIDE. Move: whole hours, always.
   - HOLD. Keep still for HOLD ms in the hour where the touch began: it opens into four quarters. That works at once, and also
     after a slip into another hour and back. Keep still on a quarter for DEEPER ms: it grows, and three 5-minute blocks open.
     A slight move right (STEP) uses them, a slight move left goes back to the quarter. It counts from where the finger is,
     not from a place on the page, and up and down never count as sideways. Letting go sets the start.
     The blocks belong beside their quarter. While the thumb is in that place they wait above it, and come down beside the
     quarter once the thumb has moved clear. The choice stays the same while they move.
     Then Stretch, a second glide, sets the length.

   A start can be on any 5 minutes. A length is always a multiple of 30 minutes. Boxes never overlap or pass midnight.
   How far a box may go into the ones around it is up to `way` (see meet.js): with stop it ends at the next one, with push and trim it goes on.

   The pointer (py) stops where the box has to stop, however far the finger goes on. stop is 1 or -1 while the finger
   pushes past that point. It is set once per push, so one buzz follows, and it clears when the finger comes back. */
const PUSH = 4, BACK = 8, latch = (was, y, lo, hi) => y > hi + PUSH ? 1 : y < lo - PUSH ? -1 : was > 0 && y > hi - BACK || was < 0 && y < lo + BACK ? was : 0;
const r5 = h => Math.round(h * 12) / 12, HALF = .5, EPS = 1e-6, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const halves = h => Math.floor(h / HALF + EPS) * HALF; // the most half hours that fit

class Lines { // 25 lines on a page of height P. The work hours, and hours with a short box in them, can be taller. The page begins at hour o, and times after midnight go on past 24
  constructor({ P, boxes = [], work = [9, 18], busy = [], tall = 1, low = 1, o = 0, way = 'stop', env }) {
    this.way = way; this.env = env || { o }; this.tops = new Map(); this.P = P; this.boxes = boxes; this.o = o; const w = Array.from({ length: 24 }, (_, i) => i + o >= Math.floor(work[0]) && i + o < Math.ceil(work[1]) || busy.includes(i + o) ? tall : low), sum = w.reduce((a, x) => a + x, 0);
    this.b = [0]; w.forEach((x, i) => this.b.push(this.b[i] + x / sum * P)); this.b[24] = P;
  }
  pos(v) { v -= this.o; const i = Math.min(23, Math.max(0, Math.floor(v))); return this.b[i] + (this.b[i + 1] - this.b[i]) * (v - i); }
  inv(p) { p = clamp(p, 0, this.P); let i = 0; while (i < 23 && this.b[i + 1] <= p) i++; return this.o + Math.min(24, i + (p - this.b[i]) / (this.b[i + 1] - this.b[i])); }
  gap(t) { // the free stretch around a moment, or null when a box is there
    let lo = this.o, hi = this.o + 24; for (const x of this.boxes) { if (t >= x.s - EPS && t < x.e - EPS) return null; if (x.e <= t + EPS) lo = Math.max(lo, x.e); if (x.s > t) hi = Math.min(hi, x.s); } return [lo, hi];
  }
  far(s, hi) { // how far a box that begins at s may reach. hi is where the next one begins
    if (this.way === 'stop') return hi; let t = this.tops.get(s); if (t === undefined) { t = hi; for (let e = r5(s + HALF); e < this.o + 24 + EPS && Meet.solve(this.boxes, { s, e, from: s }, this.way, this.env).ok; e = r5(e + HALF)) t = Math.max(t, e); this.tops.set(s, t); } return t;
  }
  into() { if (this.way === 'stop' || !this.g) return false; const q = this.sel(); return q.ok && (q.e > this.g[1] + EPS || q.s < this.g[0] - EPS); } // it has gone into another box. Whoever rests there looks at what happens, and doesn't want another start
  as(way) { const w = this.way, t = this.tops, c = this.wc; this.way = way; this.tops = new Map(); this.wc = new Map(); const q = this.sel(); this.way = w; this.tops = t; this.wc = c; return q; } // the same finger, had another way been picked
  startAt(s) { // may a box begin here? It needs 30 minutes, free or made free
    const g = this.gap(s); if (!g) return { s, ok: false, why: 'taken' }; const top = this.far(s, g[1]);
    return top - s > HALF - EPS ? { s, ok: true, max: halves(top - s) } : { s, ok: false, why: g[1] >= this.o + 24 ? 'midnight' : 'tight', left: Math.round((g[1] - s) * 60) };
  }
}

class Glide extends Lines {
  constructor(o) { // view is the part of the page on screen, W its width, left where boxes begin, reach how far the curve pushes them, head the room kept for the label
    super(o); Object.assign(this, { view: o.view || [0, this.P], W: o.W || 340, left: o.left ?? 56, reach: o.reach ?? 52, head: o.head ?? 74, BW: 64, GAP: 6, HOLD: 450, DEEPER: 600, SLOP: 8, Q: 48, F: 44, STEP: 14, strict: !!o.strict, stage: null, on: false });
  }
  down(x, y, t) {
    y = clamp(y, 0, this.P); const v = Math.min(this.o + 23.999, this.inv(y)), g = this.gap(v); if (!g) return false;
    Object.assign(this, { on: true, x, y, v, v0: v, wc: new Map(), g, row: Math.floor(v), stage: 'press', x0: x, y0: y, still0: t, xs: x, ys: y, xo: x, yo: y, stop: 0, left_: false });
    this.lo = Math.min(y, this.pos(this.whole(this.o).s)); this.hi = Math.max(y, this.pos(this.whole(this.o + 23).e)); return true;
  }
  move(x, y, t) {
    if (!this.on) return; const raw = y; y = clamp(y, 0, this.P); this.x = x;
    if (this.stage === 'press') { if (Math.hypot(x - this.x0, y - this.y0) <= this.SLOP) { if (t - this.still0 >= this.HOLD) this.quarters(t); return; } this.stage = 'glide'; this.xs = this.xo = x; this.ys = this.yo = y; this.still0 = t; }
    if (this.stage === 'glide') { this.stop = latch(this.stop, raw, this.lo, this.hi); this.y = y; this.v = Math.min(this.o + 23.999, this.inv(y)); if (Math.floor(this.v) !== this.row) this.left_ = true; this.rest(x, y, t); return; }
    this.y = y; this.rest(x, y, t);
    this.pick(t); if (this.stage === 'fives') this.place(); this.tick(t);
  }
  rest(x, y, t) { // is the finger still? The point it rests on settles toward the middle of a shake, but only a few points, so a slow glide still counts as moving
    if (Math.hypot(x - this.xs, y - this.ys) > this.SLOP) { this.xs = this.xo = x; this.ys = this.yo = y; this.still0 = t; return; }
    this.xs = clamp(this.xs + (x - this.xs) * .12, this.xo - 5, this.xo + 5); this.ys = clamp(this.ys + (y - this.ys) * .12, this.yo - 5, this.yo + 5);
  }
  tick(t) {
    if (!this.on) return;
    if (this.stage === 'press' && t - this.still0 >= this.HOLD) this.quarters(t);
    else if (this.stage === 'glide' && Math.floor(this.v) === this.row && (this.left_ || !this.strict && !this.into()) && t - this.still0 >= this.HOLD) this.quarters(t); // back in the first hour, and still
    else if (this.stage === 'quarters' && t - this.still0 >= this.DEEPER) this.fives(t);
  }
  get py() { return this.stage === 'press' || this.stage === 'glide' ? clamp(this.y, this.lo, this.hi) : this.y; }
  /* the open hour: four quarters under each other, always 4Q tall */
  quarters(t) {
    const f = this.v - this.row, h = this.Q * 4; this.R = this.row; this.stage = 'quarters'; this.side = 0; this.k = 0; this.stop = 0; this.qo = 0; this.still0 = t; this.xs = this.xo = this.x; this.ys = this.yo = this.y;
    this.top = Math.max(this.view[0] + this.head, Math.min(this.view[1] - h, this.y - f * h)); this.pick(t);
  }
  fives(t) { // the quarter grows, its neighbours give way, and three blocks open beside it
    this.stage = 'fives'; this.five = this.q; this.side = 0; this.k = 0; this.still0 = t; this.off = this.qo; this.fx = null; this.rx = this.x; this.ry = this.y; this.spot = null; this.place();
  }
  place() {
    const r = this.rows()[this.q], h = this.F * 3, mid = this.top + r.y + r.h / 2 - h / 2, edge = this.left + this.reach + this.BW * 2 + this.GAP;
    const home = clamp(mid, this.view[0] + this.head, this.view[1] - h), free = this.x + (this.side ? 0 : this.STEP) - edge >= (this.spot && this.spot !== 'beside' ? 20 : 12), was = this.spot, p = this.y - this.off - this.ftop;
    if (free ? was === 'beside' : was && was !== 'beside') return; this.fx = null;
    if (free) { this.spot = 'beside'; this.ftop = home; } // the thumb is to their right
    else if (this.y - 30 - h >= this.view[0] + 4) { this.spot = 'above'; this.ftop = this.y - 30 - h; if (!was) this.off = this.y - this.ftop - h / 2; } // above the thumb, and it picks as if it were on them
    else { this.spot = 'right'; this.ftop = home; if (this.x + this.STEP + 28 + this.BW <= this.W) this.fx = this.x + this.STEP + 28; } // near the top of the screen: to the right of the thumb
    if (was) this.off = this.y - this.ftop - p;
  }
  turn() { // a slight move sideways. The reference goes along with the finger when it moves up, down or further the same way
    const dx = (this.x - this.rx) * (this.side ? -1 : 1), dy = Math.abs(this.y - this.ry), here = () => { this.rx = this.x; this.ry = this.y; };
    if (dx < 0 || dy > 12 && dy >= dx) return here(); if (dx < this.STEP || dx < dy * 1.2) return; here(); this.side = this.side ? 0 : 1;
    if (!this.side) { const r = this.rows()[this.five]; this.qo = this.y - this.top - r.y - r.h / 2; } // back on the same quarter, wherever the finger went meanwhile
  }
  rows() { // where the four quarters sit inside the open hour
    const { Q } = this; if (this.stage !== 'fives') return [0, 1, 2, 3].map(i => ({ y: i * Q, h: Q }));
    const big = Q * 1.4, o = (4 * Q - big) / 3; let y = 0; return [0, 1, 2, 3].map(i => { const h = i === this.five ? big : o, r = { y, h }; y += h; return r; });
  }
  pick(t) {
    if (this.stage === 'fives') { this.turn(); if (this.side) { this.k = clamp(Math.floor((this.y - this.off - this.ftop) / this.F), 0, 2); return; } }
    const p = this.y - this.qo - this.top;
    const r = this.rows(); let q = 0; while (q < 3 && p >= r[q].y + r[q].h) q++; this.q = q;
    if (this.stage === 'fives' && q !== this.five) { this.stage = 'quarters'; this.still0 = t; this.q = clamp(Math.floor(p / this.Q), 0, 3); }
  }
  sel() {
    if (this.stage === 'quarters' || this.stage === 'fives') return this.side ? { pick: 5, ...this.startAt(r5(this.R + this.five / 4 + this.k / 12)) } : { pick: 15, ...this.startAt(r5(this.R + this.q / 4)) };
    return this.whole(Math.min(this.o + 23, Math.floor(this.v)));
  }
  whole(c) { let q = this.wc.get(c); if (!q) this.wc.set(c, q = this.whole_(c)); return q; }
  whole_(c) { // whole hours up to line c. Next to a box the glide starts at that box's edge, and still counts in hours from there
    if (this.way !== 'stop') { // the same, but it may go on into the boxes around it
      const [lo, hi] = this.g, A = this.row, s = Math.max(lo, A); if (c >= A) { const top = this.far(s, hi); if (top - s > HALF - EPS) return { ok: true, s: r5(s), e: r5(s + Math.min(c - A + 1, halves(top - s))) }; }
      else for (let q = c; q < lo - EPS; q += HALF) { const e = r5(q + halves(Math.min(hi, A + 1) - q)); if (e - q > HALF - EPS && e > lo + EPS && Meet.solve(this.boxes, { s: q, e, from: this.v0 }, this.way, this.env).ok) return { ok: true, s: q, e }; }
    }
    const [lo, hi] = this.g, A = this.row; if (hi - lo < HALF - EPS) return { ok: false, why: 'tight', s: lo, e: hi, left: Math.round((hi - lo) * 60) };
    let s, e;
    if (c >= A) { s = Math.max(lo, A); if (hi - s < HALF - EPS) s = hi - HALF; e = s + Math.min(c - A + 1, halves(hi - s)); }
    else { s = Math.max(lo, c); e = s + halves(Math.min(hi, A + 1) - s); if (e - s < HALF) { s = Math.max(lo, hi - HALF); e = s + HALF; } }
    return { ok: true, s: r5(s), e: r5(e) };
  }
  lines() { // the hours above and below make room for the open one
    const { b } = this; if (!this.on || this.stage === 'press' || this.stage === 'glide') return b;
    const r = this.R - this.o, up = this.top - b[r], dn = this.top + this.Q * 4 - b[r + 1]; return b.map((x, i) => x + (i <= r ? up : dn));
  }
  up() { if (!this.on) return null; const s = this.sel(), st = this.stage; this.on = false; this.stage = null; return { kind: !s.ok ? 'none' : st === 'press' || st === 'glide' ? 'box' : 'start', tap: st === 'press', ...s }; }
}

/* the second glide. The box already starts at s and is 30 minutes long; the finger may press anywhere */
class Stretch extends Lines {
  constructor(o) { super(o); this.s = o.s; this.n = 1; this.max = Math.max(1, Math.round((this.startAt(this.s).max || HALF) / HALF)); this.SLOP = 8; this.HOLD = 450; }
  down(x, y, t) { Object.assign(this, { on: true, x, y, y0: y, t0: t, moved: false, nw: this.n, stop: 0, off: this.inv(y) - (this.s + this.n * HALF) }); }
  move(x, y) {
    if (!this.on) return; this.x = x; if (!this.moved && Math.abs(y - this.y0) <= this.SLOP) return; this.moved = true;
    const top = this.s + this.max * HALF + this.off; this.stop = latch(this.stop, y, -Infinity, top >= this.o + 24 ? this.P : this.pos(top)); this.y = clamp(y, 0, this.P);
    this.nw = Math.max(1, Math.round((this.inv(this.y) - this.off - this.s) / HALF)); this.n = Math.min(this.nw, this.max);
  }
  sel() { const q = this.startAt(this.s), n = Math.min(this.nw || 1, Math.round((q.max || 0) / HALF)); return q.ok ? { ok: true, s: this.s, e: r5(this.s + n * HALF) } : q; }
  get py() { return this.pos(Math.min(this.o + 24, this.s + clamp(this.inv(this.y) - this.off - this.s, HALF, this.max * HALF))); } // the end of the box, which the finger pulls
  held(t) { return this.on && !this.moved && t - this.t0 >= this.HOLD; } // kept still: they want another start
  end() { return r5(this.s + this.n * HALF); }
}
Object.assign(globalThis, { Glide, Stretch, Lines, r5 });
