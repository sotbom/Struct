/* What happens when a box runs into another one. No drawing here, only rules, so it can be tested alone.
   There are three ways, and the person picks one:
   - stop: the box ends where the next one begins.
   - push: the box keeps its length and the next one moves, just far enough. Free time soaks it up, so the boxes behind it only move once that is used.
   - trim: the box takes the time it needs from the other one. A box it lands in the middle of goes on after it.
   What never moves and never gets shorter: a Salah, a box that is pinned to its time (fix), and, today, whatever has already begun.
   No box is ever left with less than 30 minutes, none disappears, and none leaves the day. Where that would happen, the box in your hand stops.
   Times are hours as numbers, as in glide.js. */
const WAYS = ['stop', 'push', 'trim'], pinned = b => b.k === 'pray' || !!b.fix;
const Meet = {
  /* list: the other boxes of that day, as they were before. want: where the box should be, { s, e }, and `from` when an edge is pulled: the place the pull began.
     env: { o: the hour the day begins, now: the moment before which nothing may change }. Nothing is changed here. It gives back
     { ok, moves: [{ b, s, e }], parts: [{ b, s, e }] }, or { ok: false, why, b } with the box in the way */
  solve(list, { s, e, from }, way, { o = 0, now = -1e9 } = {}) {
    const E = 1e-6, MIN = .5, no = (why, b) => ({ ok: false, why, b, moves: [], parts: [] }), hits = (b, s, e) => s < b.e - E && e > b.s + E, begun = b => b.s < now - E, still = b => pinned(b) || begun(b), done = (moves, parts = []) => ({ ok: true, moves: moves.filter(m => Math.abs(m.s - m.b.s) + Math.abs(m.e - m.b.e) > E), parts });
    if (s < o - E) return no('early'); if (e > o + 24 + E) return no('day');
    const all = [...list].sort((a, b) => a.s - b.s), met = all.filter(b => hits(b, s, e)); if (!met.length) return done([]);
    if (way === 'stop') return no('box', from === undefined || met[0].s >= from - E ? met[0] : met.at(-1));
    const pin = met.find(pinned); if (pin) return no('pin', pin);
    if (way === 'trim') {
      const moves = [], parts = [];
      for (const b of met) {
        const l = s - b.s > MIN - E && s > now - E, r = b.e - e > MIN - E; // what is left of it before, and after
        if (l) { moves.push({ b, s: b.s, e: s }); if (r) parts.push({ b, s: e, e: b.e }); } else if (r && !begun(b)) moves.push({ b, s: e, e: b.e }); else return no(begun(b) ? 'begun' : 'short', b);
      } return done(moves, parts);
    }
    { const b = met.find(begun); if (b) return no('begun', b); }
    /* push. Which way a box gives: an edge pushes away from itself, and a box that is carried sends each one the way that is nearer */
    const before = b => from === undefined ? b.s + b.e < s + e - E : b.s < from - E, moves = [], gone = new Set(met); let t = s;
    for (const b of met.filter(before).reverse()) { // earlier only takes the free time right there. It never starts a row of others moving
      const n = b.e - b.s, a = r5(t - n); if (a > Math.max(o, now) - E && !all.some(q => !gone.has(q) && hits(q, a, t))) { moves.push({ b, s: a, e: t }); t = a; gone.delete(b); all[all.indexOf(b)] = { ...b, s: a, e: t + n, was: 1 }; }
      else if (s > (b.s + b.e) / 2 + E) return no('room', b); // not yet past its middle: it can't give way
    }
    const F = all.filter(still); t = e;
    for (const b of all) { // everything after it, in the same order. A box that would land on something fixed goes on after that
      if (b.was || F.includes(b) || b.e <= s + E) continue; const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of F) if (hits(f, x, x + n)) x = f.e; x = r5(x);
      if (x + n > o + 24 + E) return no('day', b); if (Math.abs(x - b.s) > E) moves.push({ b, s: x, e: r5(x + n) }); t = r5(x + n);
    } return done(moves);
  }
};
Object.assign(globalThis, { WAYS, Meet, pinned });
