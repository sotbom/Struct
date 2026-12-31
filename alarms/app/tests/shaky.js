// node tests/shaky.js : a shaky finger in the 5-minute blocks, many times
const src = process.argv[2] || '../js/glide.js'; require(src); const ROW = 76, P = 24 * ROW, out = {};
const N = 3000; for (const shake of [3, 5, 7, 9, 11]) { let early = 0, fell = 0, wrong = 0; for (let n = 0; n < N; n++) {
  const x0 = 70 + Math.random() * 260, v = 16.5, y0 = v * ROW, t0 = y0 - 200, g = new Glide({ P, W: 340, view: [t0 + 6, t0 + 514] }); let t = 0, x = x0, y = y0; const j = () => (Math.random() - .5) * shake, st = () => { t += 11; g.move(x + j(), y + j(), t); g.tick(t); };
  g.down(x, y, 0); const wait = ms => { for (const e = t + ms; t < e;) st(); }, go = (dx, dy, k) => { const a = x, b = y; for (let i = 1; i <= k; i++) { x = a + dx * i / k; y = b + dy * i / k; st(); } };
  wait(500); if (g.stage !== 'quarters') { early++; continue; } go(0, g.top + g.rows()[1].h * 1.5 - y, 18); let w = 0; while (g.stage !== 'fives' && w < 2500) { wait(11); w += 11; } if (w > 760) early++; if (g.stage !== 'fives') continue; // the person sees the blocks, then moves
  wait(150); go(18, 0, 11); if (!g.side) { wrong++; continue; } let bad = 0; for (let i = 0; i < 180; i++) { st(); if (!g.side) bad = 1; } fell += bad; }
  out[shake] = `${wrong} missed, ${fell} fell back, ${early} opened late`; }
console.log('of', N, out);
