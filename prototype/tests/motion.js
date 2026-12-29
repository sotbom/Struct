// the springs behind every movement: they arrive, they keep their speed when they turn, and they never leap
const { bake, Spring, SP, Shape } = (require('../js/motion.js'), globalThis); let n = 0, bad = 0; const ok = (l, b, m = '') => { n++; if (!b) { bad++; console.log('BAD', l, m); } };
for (const [k, s] of Object.entries(SP)) {
  const l = bake(0, 100, 0, s); ok(k + ' starts where it is', l[0] === 0); ok(k + ' arrives', l.at(-1) === 100); ok(k + ' is over within 0.8 seconds', l.length < 48, l.length); ok(k + ' goes past by a little at most', Math.max(...l) < (k === 'pop' ? 108.5 : 104), Math.max(...l)); // pop is the lively one
  const i = Math.floor(l.length / 4), v = (l[i + 1] - l[i]) * 60, b = bake(l[i], 0, v, s); ok(k + ' turns round without a leap', Math.abs(b[1] - b[0] - (l[i + 1] - l[i])) <= (s[0] * l[i] + s[1] * Math.abs(v)) / 3600, b.slice(0, 3)); // no harder than the spring itself can pull in one frame ok(k + ' comes home', b.at(-1) === 0);
}
ok('no way to go', bake(5, 5).join() === '5,5');
const q = new Shape(SP.fly).put(0, 0, 10, 10, 0); q.at(1, 200, 100, 50, 50); ok('a shape leaves from where it is', Math.abs(q.x) < 1e-6 && Math.abs(q.y) < 1e-6 && q.w === 10); for (let i = 0; i < 6; i++) { q.step(1 / 60); q.at(1, 200, 100, 50, 50); } const x = q.x; q.at(2, 0, 0, 10, 10); ok('and turns from where it got to', Math.abs(q.x - x) < 1e-6, [q.x, x]); for (let i = 0; i < 90; i++) { q.step(1 / 60); q.at(2, 0, 0, 10, 10); } ok('and lands', q.x === 0 && q.w === 10, [q.x, q.w]);
{ // nobody asks for the place again after the last step, and it still stands where it belongs. With reduced motion the first step is the last one
  for (const still of [false, true]) { Spring.still = still; const s = new Shape(SP.snap).put(0, 0, 10, 10, 0); s.at(1, 200, 100, 50, 60); let i = 0; while (s.step(1 / 60) && i++ < 200); ok('at rest without being asked' + (still ? ', reduced motion' : ''), [s.x, s.y, s.w, s.h].join() === '200,100,50,60', [s.x, s.y, s.w, s.h]); } Spring.still = false;
}
console.log('motion', n, 'checks, bad', bad); process.exit(bad ? 1 : 0);
