// node tests/meet.js : what happens when boxes meet. Single cases first, then random days, and the glide with each of the three ways
require('../js/glide.js'); require('../js/meet.js'); let bad = 0, ok = 0; const t0 = Date.now();
const f = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }, fail = (...a) => { bad++; if (bad < 20) console.log('BAD ', ...a); }, eq = (n, got, want) => got === want ? ok++ : fail(n, '\n  got ', got, '\n  want', want);
const B = l => l.map(([s, e, k], i) => ({ id: 'abcdefgh'[i], s, e, ...(k === 'pray' ? { k } : k === 'fix' ? { fix: 1 } : {}) }));
const say = (l, r) => { if (!r.ok) return r.why + (r.b ? ' ' + r.b.id : ''); const m = new Map(r.moves.map(m => [m.b.id, m])); return [...l.map(b => m.get(b.id) || { b, s: b.s, e: b.e }), ...r.parts.map(p => ({ ...p, b: { id: p.b.id + '+' } }))].sort((a, b) => a.s - b.s).map(q => `${q.b.id} ${f(q.s)}-${f(q.e)}`).join(', '); };
const t = (n, l, [s, e, from], way, want, env) => { l = B(l); eq(n, say(l, Meet.solve(l, { s, e, from }, way, env)), want); };
const DAY = [[9, 10], [11, 12], [12, 12.5], [14, 15]];
t('nothing in the way', DAY, [10, 11, 10], 'push', 'a 9:00-10:00, b 11:00-12:00, c 12:00-12:30, d 14:00-15:00');
t('stop', DAY, [10, 11.5, 10], 'stop', 'box b');
t('push: free time soaks it up', DAY, [10, 11.5, 10], 'push', 'a 9:00-10:00, b 11:30-12:30, c 12:30-13:00, d 14:00-15:00');
t('push: the whole row', DAY, [10, 13, 10], 'push', 'a 9:00-10:00, b 13:00-14:00, c 14:00-14:30, d 14:30-15:30');
t('trim', DAY, [10, 11.5, 10], 'trim', 'a 9:00-10:00, b 11:30-12:00, c 12:00-12:30, d 14:00-15:00');
t('trim keeps 30 minutes', DAY, [10, 12, 10], 'trim', 'short b');
t('trim in the middle splits', [[9, 12]], [10, 11], 'trim', 'a 9:00-10:00, a+ 11:00-12:00');
t('a small end goes', [[9, 11.25]], [10, 11], 'trim', 'a 9:00-10:00');
t('no box under it is left out', [[10, 10.5]], [9.5, 11], 'trim', 'short a');
t('Salah stays', [[11, 11.5, 'pray']], [10, 11.5, 10], 'push', 'pin a');
t('a pinned box stays', [[11, 12, 'fix']], [10, 11.5, 10], 'trim', 'pin a');
t('a pushed box goes on after Salah', [[11, 12], [12.5, 13, 'pray'], [13, 14]], [10, 12, 10], 'push', 'b 12:30-13:00, a 13:00-14:00, c 14:00-15:00');
t('the end of the day', [[22, 23], [23, 24]], [21, 22.5, 21], 'push', 'day b');
t('a night owl’s day is longer', [[22, 23], [23, 24]], [21, 22.5, 21], 'push', 'a 22:30-23:30, b 23:30-24:30', { o: 10 });
t('pulled up into free time', [[9, 10]], [9.5, 11, 10.5], 'push', 'a 8:30-9:30');
t('no room above, and past its middle: it goes after', [[8, 9, 'fix'], [9, 10]], [9, 11, 10.5], 'push', 'a 8:00-9:00, b 11:00-12:00');
t('carried down, the one above takes the free place', [[11, 12]], [11.5, 12.5], 'push', 'a 10:30-11:30');
t('carried onto it, it goes later', [[11, 12], [12, 13]], [11, 12], 'push', 'a 12:00-13:00, b 13:00-14:00');
t('not past its middle, and no room: it holds', [[9, 11, 'fix'], [11, 13]], [12.5, 13.5], 'push', 'room b');
t('what has begun stays', [[9, 11]], [10.5, 11.5], 'push', 'begun a', { now: 10 });
t('but it may end earlier', [[9, 11]], [10.5, 11.5], 'trim', 'a 9:00-10:30', { now: 10 });
t('and never before now', [[9, 11]], [9.75, 11.5], 'trim', 'begun a', { now: 10 });
/* random days */
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, five = (a, b) => r5(a + Math.floor(rnd() * ((b - a) * 12 + 1)) / 12), rday = () => { const l = []; let t = five(0, 9), i = 0; while (t < 23 && l.length < 12) { const n = [.5, .5, 1, 1.5, 2, 1 / 6, 35 / 60][Math.floor(rnd() * 7)], e = r5(t + n); if (e > 24) break; const p = rnd(); l.push({ id: 'b' + i++, s: t, e, ...(p < .1 ? { k: 'pray' } : p < .18 ? { fix: 1 } : {}) }); t = rnd() < .5 ? e : five(e, e + 2); } return l; };
const over = l => l.some((b, i) => l.some((q, j) => j > i && b.s < q.e - 1e-6 && b.e > q.s + 1e-6)), day = (l, r, s, e) => { const m = new Map(r.moves.map(m => [m.b.id, m])); return [...l.map(b => ({ ...b, ...(m.has(b.id) ? { s: m.get(b.id).s, e: m.get(b.id).e } : {}) })), ...r.parts.map(p => ({ id: p.b.id + '+', s: p.s, e: p.e })), { id: 'me', s, e }]; };
let N = 0, yes = 0; for (; N < 60000; N++) {
  const l = rday(), way = WAYS[N % 3], s = five(0, 23.5), e = Math.min(24, r5(s + .5 * (1 + Math.floor(rnd() * 6)))), now = rnd() < .3 ? five(0, 24) : -1e9, from = rnd() < .5 ? undefined : five(s, e), was = JSON.stringify(l); if (e - s < .5 - 1e-6 || from !== undefined && l.some(b => from > b.s && from < b.e)) continue;
  const r = Meet.solve(l, { s, e, from }, way, { o: 0, now }); if (JSON.stringify(l) !== was) fail('the day was changed'); if (!r.ok) { if (!r.why) fail('no reason'); continue; } yes++; const d = day(l, r, s, e), W = () => way + ' ' + f(s) + '-' + f(e) + ' in ' + l.map(b => f(b.s) + '-' + f(b.e) + (pinned(b) ? '*' : '')).join(' ') + ' > ' + d.map(b => b.id + f(b.s) + '-' + f(b.e)).join(' ');
  if (over(d)) fail('overlap', W()); if (d.some(b => b.s < -1e-6 || b.e > 24 + 1e-6)) fail('out of the day', W()); if (d.some(b => Math.abs(b.s * 12 - Math.round(b.s * 12)) > 1e-6)) fail('off the 5 minutes', W());
  for (const { b, s, e } of r.moves) { if (pinned(b)) fail('moved what stays', W()); if (b.s < now - 1e-6 && (way === 'push' || s !== b.s || e < now - 1e-6)) fail('changed what has begun', W()); if (way === 'push' && Math.abs(e - s - b.e + b.s) > 1e-6) fail('push changed a length', W()); if (way === 'trim' && (e - s < .5 - 1e-6 || s < b.s - 1e-6 || e > b.e + 1e-6)) fail('trim', W()); }
  if (way === 'push') { const a = l.filter(b => !pinned(b) && b.s >= e - 1e-6).map(b => b.id), z = d.filter(b => a.includes(b.id)).sort((x, y) => x.s - y.s).map(b => b.id); if (a.join() !== z.join()) fail('order', W()); }
}
/* the glide and the second glide: what the finger shows is always possible, and as() answers for the other ways without changing anything */
const P = 24 * 76; let G = 0; for (let i = 0; i < 2500; i++) {
  const l = rday(), way = WAYS[i % 3], v = rnd() * 24, o = { P, boxes: l, view: [0, P], W: 340, way, env: { o: 0, now: -1e9 } }, g = new Glide(o); if (!g.down(190, v * 76, 0)) continue; let y = v * 76; const to = rnd() * P;
  for (let k = 1; k <= 12; k++) { y += (to - y) * k / 12; g.move(190, y, k * 16); const q = g.sel(); if (!q.ok) continue; G++; const r = Meet.solve(l, { s: q.s, e: q.e, from: g.v0 }, way, o.env); if (!r.ok) { fail('glide', way, f(g.v0), f(q.s), f(q.e), r.why, l.map(b => f(b.s) + '-' + f(b.e) + (pinned(b) ? '*' : '')).join(' ')); break; } }
  const a = JSON.stringify(g.sel()); WAYS.forEach(w => g.as(w)); if (JSON.stringify(g.sel()) !== a) fail('as() changed it'); { const x = JSON.stringify(g.as(way)); if (x !== a) fail('as itself', x, a); }
  const s = five(0, 23.5), st = new Stretch({ ...o, s }); if (!st.startAt(s).ok) continue; st.down(190, (s + .5) * 76, 0); st.move(190, rnd() * P); { const e = st.end(), r = Meet.solve(l, { s, e, from: s }, way, o.env); if (!r.ok) fail('stretch', way, f(s), f(e), r.why); if (JSON.stringify([st.as(way).s, st.as(way).e]) !== JSON.stringify([s, e])) fail('stretch as itself'); }
}
console.log(`${ok} cases, ${yes} of ${N} random days, ${G} moments of a glide, bad ${bad}, ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0);
