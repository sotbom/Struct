/* The sun and the moon are worked out twice: in the design's sun.js, and in Sun.kt for the bubble. This compares the two. Usage: node sun.mjs lines-from-Main.kt */
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const P = new URL('../../prototype/js/', import.meta.url), c = { Math, console }; c.globalThis = c; vm.createContext(c); vm.runInContext(['routine', 'zones', 'sun'].map(f => readFileSync(new URL(f + '.js', P), 'utf8')).join('\n') + ';globalThis.Sun = Sun', c); const { Sun } = c, hex = q => Sun.hex(q).slice(1);
const lines = readFileSync(process.argv[2], 'utf8').trim().split('\n').filter(l => l.includes('|')); let i = 0, bad = 0, far = 0;
for (const [lat, lng, tz] of [[24.8607, 67.0011, 5], [59.9, 10.75, 1], [-33.9, 151.2, 10], [69.6, 18.9, 1]]) for (const n of [-1, 0, 3, 20, 80, 172, 266, 355, 400]) for (let k = 0; k < 48; k++) {
  const p = { lat, lng }, h = k / 2 + .13, l = Sun.light(n, h, p, tz), a = Sun.high(n, h, p, tz), g = Sun.glow(a), s = Sun.at(n, h, p, tz), m = Sun.moon(Sun.nightOf(n, h, p, tz), p, tz), x = Sun.shine(Sun.moonUp(n, h, p, tz), m.k);
  const want = [l.dark, ['sky', 'bg', 'raise', 'ink', 'mute', 'k1', 'k2'].map(q => hex(l.c[q])).join(''), a, a > -7 ? hex(g.c) : '', a > -7 ? g.o : 0, hex(g.air), s.sun, s.f, s.oSun, s.oMoon, m.k, m.wax, m.turn, m.lean, hex(x.c), hex(x.x), x.o, Sun.seen(a)], got = (lines[i++] ?? '').split('|');
  want.forEach((w, j) => { const ok = typeof w === 'number' ? Math.abs(w - got[j]) < 1e-6 : String(w) === got[j]; if (typeof w === 'number') far = Math.max(far, Math.abs(w - got[j])); if (!ok && bad++ < 8) console.log('FAIL', lat, n, h, j, w, got[j]); });
}
console.log(`${i} moments, ${lines.length} from the app, ${bad} differ, at most ${far.toExponential(1)} apart`); process.exit(bad || i !== lines.length ? 1 : 0);
