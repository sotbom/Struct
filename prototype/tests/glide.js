// node tests/rules9.js : the glide's rules with a scripted finger, no drawing
require('../js/glide.js'); let bad = 0, ok = 0;
const f = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
const say = r => !r ? 'blocked' : r.kind === 'box' ? f(r.s) + '-' + f(r.e) : r.kind === 'start' ? 'start ' + f(r.s) : 'none ' + r.why;
const fail = (...a) => { bad++; if (bad < 25) console.log('FAIL', ...a); }, eq = (n, got, want) => got === want ? ok++ : fail(n, 'got', got, 'want', want);
const ROW = 76, P = 24 * ROW, near = v => { const y = v * ROW, t = Math.max(0, Math.min(P - 520, y - 200)); return [t + 6, t + 514]; };
function check(g, n) {
  const L = g.lines(); for (let i = 1; i < 25; i++) if (L[i] < L[i - 1] - 1e-6) fail('ORDER', n, i);
  if (g.stage !== 'quarters' && g.stage !== 'fives') return;
  const r = g.rows(), tot = r.reduce((a, q) => a + q.h, 0); if (Math.abs(tot - g.Q * 4) > .01) fail('ROWS', n, tot);
  if (g.top < g.view[0] + g.head - .01 || g.top + g.Q * 4 > g.view[1] + .01) fail('OFF SCREEN', n, g.top, g.view);
  if (g.stage === 'fives' && (g.ftop < g.view[0] + (g.off || g.fx ? 4 : g.head) - .01 || g.ftop + g.F * 3 > g.view[1] + .01)) fail('BLOCKS OFF SCREEN', n);
  if (!g.side) { const q = r[g.q], p = g.y - g.qo - g.top; if (p < q.y - .01 && g.q > 0 || p > q.y + q.h + .01 && g.q < 3) fail('NOT UNDER FINGER', n, g.stage, g.q, p); }
  else { const p = g.y - g.off - g.ftop; if (p < g.k * g.F - .01 && g.k > 0 || p > (g.k + 1) * g.F + .01 && g.k < 2) fail('BLOCK NOT UNDER FINGER', n); thumb(g, n); }
}
const seen = { beside: 0, above: 0, closest: 1e9 }; // how far the thumb's middle is from the picked block, in points
function thumb(g, n) { // when the blocks have just been entered, the picked one must be clear of the finger
  if (n === 'random' || /drift/.test(n)) return; const x1 = g.fx ?? g.left + g.reach + g.BW + g.GAP, x2 = x1 + g.BW, y0 = g.ftop + g.k * g.F, y1 = y0 + g.F - 4, dx = Math.max(0, g.x - x2, x1 - g.x), dy = Math.max(0, g.y - y1, y0 - g.y), d = Math.hypot(dx, dy);
  g.fx ? seen.right = (seen.right || 0) + 1 : g.off ? seen.above++ : seen.beside++; seen.closest = Math.min(seen.closest, d); if (d < 11.9) fail('UNDER THUMB', n, d.toFixed(1), 'x', g.x | 0, 'fx', g.fx, 'off', g.off | 0);
}
function run(name, o, script, want) { // script: start hour, then [ms] to wait, or [dx, target hour or fn(g) => y, px per s]
  const v0 = script[0], g = new Glide({ P, boxes: o.boxes || [], view: near(v0), W: 340 }); let t = 1000, x = o.x || 190, y = g.pos(v0);
  if (!g.down(x, y, t)) return eq(name, 'blocked', want);
  for (const s of script.slice(1)) {
    if (s.length === 1) { for (const e = t + s[0]; t < e; t += 11) { if (o.shake) g.move(x + (Math.random() - .5) * o.shake, y + (Math.random() - .5) * o.shake, t); g.tick(t); check(g, name); } continue; }
    const x1 = typeof s[0] === 'function' ? s[0](g) : x + s[0], y1 = typeof s[1] === 'function' ? s[1](g) : g.pos(s[1]), n = Math.max(1, Math.round(Math.hypot(x1 - x, y1 - y) / (s[2] || 500) / .011)), a = [x, y];
    for (let i = 1; i <= n; i++) { x = a[0] + (x1 - a[0]) * i / n; y = a[1] + (y1 - a[1]) * i / n; t += 11; g.move(x, y, t); g.tick(t); check(g, name); }
  }
  eq(name, say(g.up()), want);
}
const Q = q => g => { const r = g.rows()[q]; return g.top + r.y + r.h / 2; }, K = k => g => g.ftop + g.off + g.F * (k + .5), IN = 18, OUT = -18;
run('tap', {}, [16.6], '16:00-17:00');
for (const v of [16.05, 16.3, 16.5, 16.7, 16.95]) for (const w of [1, 60, 120, 200, 300, 400]) run(`rest ${w} ms at ${v} then glide`, {}, [v, [w], [0, 18.4, 600]], '16:00-19:00');
for (const w of [100, 250, 420]) run('shaky rest ' + w, { shake: 7 }, [16.6, [w], [0, 18.4, 700]], '16:00-19:00');
run('slow glide 40 px/s', {}, [16.6, [0, 18.4, 40]], '16:00-19:00');
run('stop mid glide 2 s', {}, [9.4, [0, 11.5, 600], [2000]], '9:00-12:00');
run('glide up with a stop', {}, [15.5, [0, 13.5, 600], [900]], '13:00-16:00');
run('there and back', {}, [9.5, [0, 12, 600], [0, 9.5, 600]], '9:00-10:00');
run('sideways glide is still a glide', {}, [9.5, [40, 9.5, 600], [300]], '9:00-10:00');
for (let q = 0; q < 4; q++) run('hold, quarter ' + q, {}, [16.5, [500], [0, Q(q), 150]], 'start 16:' + String(q * 15).padStart(2, '0'));
for (const x of [70, 120, 190, 260, 320]) for (const h of [0, 4, 9, 16, 23]) for (let q = 0; q < 4; q++) for (let k = 0; k < 3; k++) run(`x${x} hold ${h} q${q} k${k}`, { x }, [h + .5, [500], [0, Q(q), 200], [700], [IN, g => g.y, 250], [0, K(k), 150]], h === 23 && q * 15 + k * 5 > 30 ? 'none midnight' : `start ${h}:${String(q * 15 + k * 5).padStart(2, '0')}`);
run('keep holding, stay left', {}, [16.5, [500], [0, Q(1), 200], [700]], 'start 16:15');
run('right, then left to another quarter', {}, [16.5, [500], [0, Q(1), 200], [700], [IN, g => g.y, 250], [0, K(2), 150], [OUT, g => g.y, 250], [0, g => g.y + 90, 200], [100]], 'start 16:45');
run('and into its blocks', {}, [16.5, [500], [0, Q(1), 200], [700], [IN, g => g.y, 250], [0, K(2), 150], [OUT, g => g.y, 250], [0, g => g.y + 90, 200], [700], [IN, g => g.y, 250], [0, K(1), 100]], 'start 16:50');
run('above the hour stays in it', {}, [10.5, [500], [0, 9.2, 300], [100]], 'start 10:00');
run('below the hour stays in it', {}, [10.5, [500], [0, 12, 300], [100]], 'start 10:45');
// slipping into another hour and coming back
const Y = g => g.y, H5 = [9.5, [0, 10.4, 500], [0, 9.5, 500]];
run('slip, back, quick lift', {}, [...H5, [200]], '9:00-10:00'); run('slip, back, short hold', {}, [...H5, [500]], 'start 9:30'); run('slip up, back, hold', {}, [9.5, [0, 8.6, 500], [0, 9.6, 500], [500]], 'start 9:30');
run('slip, back, hold, quarter, block', {}, [...H5, [500], [0, Q(3), 200], [700], [16, Y, 200], [0, K(2), 150]], 'start 9:55');
for (const v of [100, 200, 500, 900]) run('only passing through at ' + v, {}, [11.5, [0, 12.5, v], [0, 8.2, v], [0, 13.4, v]], '11:00-14:00');
run('holding in another hour stays whole', {}, [9.5, [0, 10.5, 500], [1500]], '9:00-11:00'); run('small move, then hold in the first hour', {}, [9.4, [0, 9.6, 500], [600]], 'start 9:30');
run('shaky hold after a slip', { shake: 6 }, [9.5, [0, 10.4, 500], [0, 9.62, 500], [700]], 'start 9:30');
// slight sideways moves, from many places
for (const x of [70, 130, 190, 215, 235, 260, 320]) { const go = [16.5, [500], [0, Q(1), 200], [700]];
  run(`slight right at ${x}`, { x }, [...go, [16, Y, 120]], 'start 16:20'); run(`too slight at ${x}`, { x }, [...go, [10, Y, 120]], 'start 16:15'); run(`right then slight left at ${x}`, { x }, [...go, [30, Y, 120], [-16, Y, 120]], 'start 16:15');
  run(`right, left, right at ${x}`, { x }, [...go, [16, Y, 120], [-16, Y, 120], [16, Y, 120]], 'start 16:20'); run(`up and down with a drift at ${x}`, { x }, [...go, [16, Y, 120], [-9, K(0), 200], [-9, K(2), 200], [-9, K(1), 200]], 'start 16:20');
  run(`shaky in the blocks at ${x}`, { x, shake: 5 }, [...go, [18, Y, 120], [900]], 'start 16:20'); run(`straight down leaves for the next quarter at ${x}`, { x }, [...go, [6, g => g.y + 62, 200], [100]], 'start 16:30'); }
{ const g = new Glide({ P, W: 340, strict: true }); g.down(190, 9.4 * ROW, 0); g.move(190, 9.6 * ROW, 50); g.tick(900); eq('week: a rest in the first hour stays whole', g.stage, 'glide'); g.move(190, 10.4 * ROW, 950); g.move(190, 9.5 * ROW, 1000); g.tick(1500); eq('week: slip, back and hold opens', g.stage, 'quarters'); }
const bx = [{ s: r5(16 + 35 / 60), e: r5(17 + 5 / 60) }];
run('glide into a box at 16:35', { boxes: bx }, [14.5, [0, 18, 600]], '14:00-16:30');
run('tap before it', { boxes: bx }, [16.2], '16:00-16:30'); run('tap after it', { boxes: bx }, [17.5], '17:05-18:05');
run('glide on after it', { boxes: bx }, [17.5, [0, 19.5, 600]], '17:05-20:05'); run('glide up to it', { boxes: bx }, [19.5, [0, 15, 600]], '17:05-19:35'); run('press on it', { boxes: bx }, [16.8], 'blocked');
run('start 25 before a box', { boxes: bx }, [16.4, [500], [0, Q(0), 150], [700], [IN, g => g.y, 200], [0, K(2), 200]], 'none tight'); run('start on a taken quarter', { boxes: bx }, [16.2, [500], [0, Q(3), 150], [50]], 'none taken');
run('10 minutes left in the line', { boxes: [{ s: r5(16 + 10 / 60), e: 17 }] }, [16.08], '15:40-16:10');
function st(name, boxes, s, dy, want) { const g = new Stretch({ P, boxes, s: r5(s) }), a = g.pos(s + .4); g.down(190, a, 0); for (let i = 1; i <= 20; i++) g.move(190, a + dy * ROW * i / 20); eq(name, f(g.s) + '-' + f(g.end()) + (g.stop ? ' stop' : ''), want); }
const S = 16 + 35 / 60;
st('30 more', [], S, .5, '16:35-17:35'); st('to 3 h', [], S, 2.5, '16:35-19:35'); st('up stays 30', [], S, -3, '16:35-17:05'); st('a tap', [], S, .03, '16:35-17:05'); st('box at 18:20', [{ s: r5(18 + 20 / 60), e: 19 }], S, 4, '16:35-18:05 stop'); st('midnight', [], 22 + 50 / 60, 4, '22:50-23:50 stop'); st('23:30', [], 23.5, 3, '23:30-24:00 stop');
{ const g = new Stretch({ P, s: 9 }); g.down(100, 100, 0); eq('hold again', [g.held(400), g.held(460)].join(), 'false,true'); }
function stop(name, g, from, to, back, want) { // the pointer stays with the box, one stop per push, sliding back frees it
  let y = from, t = 0, n = 0, was = 0; g.down(190, y, t); const mv = z => { y = z; t += 11; g.move(190, y, t); if (g.stop && !was) n++; was = g.stop; }, go = z => { const a = y; for (let i = 1; i <= 60; i++) mv(a + (z - a) * i / 60 + (Math.random() - .5) * 4); };
  go(to); const e = g.pos(g.stop < 0 ? g.sel().s : g.end ? g.end() : g.sel().e), still = Math.abs(g.py - e) < .6, s1 = g.stop; for (let i = 0; i < 40; i++) mv(to + (Math.random() - .5) * 6); const n1 = n; go(back); eq('stop ' + name, [s1, still, n1, g.stop].join(), want);
}
{ const g = () => new Glide({ P, boxes: bx }), z = () => new Stretch({ P, boxes: [{ s: r5(18 + 20 / 60), e: 19 }], s: r5(14 + 35 / 60) });
  stop('down', g(), 13.5 * ROW, 20 * ROW, 14.5 * ROW, '1,true,1,0'); stop('up', g(), 20.5 * ROW, 9 * ROW, 19.5 * ROW, '-1,true,1,0'); stop('longer', z(), 15 * ROW, 20 * ROW, 15.6 * ROW, '1,true,1,0'); stop('longer, pressed low', z(), 16.5 * ROW, 21.5 * ROW, 16.8 * ROW, '1,true,1,0'); }
let n = 0, kinds = {}; const five = x => Math.abs(x * 12 - Math.round(x * 12)) < 1e-9;
for (let r = 0; r < 4000; r++) {
  const boxes = []; if (r % 2) { let c = Math.random() * 3; while (c < 23) { const s = r5(c), e = r5(s + .5 * (1 + Math.floor(Math.random() * 4))); if (e <= 24) boxes.push({ s, e }); c = e + Math.random() * 3; } }
  const v = Math.random() * 24, g = new Glide({ P, boxes, view: near(v), W: 340 }); let t = 0, x = 60 + Math.random() * 270, y = v * ROW; if (!g.down(x, y, t)) continue; const still = Math.random() < .65;
  for (let i = 0; i < 50; i++) { t += 8 + Math.random() * (still ? 120 : 30); if (Math.random() < .5) g.tick(t); else { const j = still && Math.random() < .75 ? 8 : 130; y = Math.max(0, Math.min(P, y + (Math.random() - .5) * j)); x = Math.max(50, Math.min(352, x + (Math.random() - .5) * j)); g.move(x, y, t); } check(g, 'random'); n++; }
  const u = g.up(); kinds[u.kind] = (kinds[u.kind] || 0) + 1; let e = u.e;
  if (u.kind === 'start') { const z = new Stretch({ P, boxes, s: u.s }); let yy = u.s * ROW + 20; z.down(190, yy, 0); for (let i = 0; i < 9; i++) { yy += (Math.random() - .3) * 130; z.move(190, yy); } e = z.end(); }
  if (u.kind !== 'none') { const len = (e - u.s) * 2; if (!five(u.s) || !five(e) || Math.abs(len - Math.round(len)) > 1e-6 || len < 1 - 1e-6 || u.s < 0 || e > 24 || boxes.some(b => u.s < b.e - 1e-9 && e > b.s + 1e-9)) fail('BAD BOX', f(u.s), f(e)); }
}
console.log('thumb', JSON.stringify(seen)); console.log('ok', ok, 'bad', bad, 'random steps', n, JSON.stringify(kinds)); process.exit(bad ? 1 : 0);
