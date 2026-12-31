/* Dry wood, worked out from how it vibrates. The listening page and make-wood.mjs (the final files) both run this same code,
   so the app plays what was heard. Nothing is sampled. Nothing is pushed past what a speaker can take: levels are only ever turned down. */
(root => {
const SR = 48000, START = { pitch: 5, soft: 6, damp: 5, hollow: 5, space: 4, pace: 5, carry: 0, lift: 0 };
/* second, size of the piece in Hz at pitch 10, how hollow, how hard, how far away */
const HI = [1180, 0], TOP = [1420, 0], MID = [760, .25], END = [500, .7], LOG = [430, .9];
const bounce = () => { const o = []; let at = 0, gap = .30, v = 1; while (gap > .024 && o.length < 16) { const n = o.length; o.push([at, [900 * (1 + .02 * (n % 3 - 1)), .2], v, .12 * Math.min(1, n / 6)]); at += gap; gap *= .78; v *= .86; } return o; };
const PLAY = {
  end: [[0, MID, .8, 0], [.19, END, 1, 0]], deep: [[0, LOG, 1, 0], [.62, LOG, .78, .5], [1.30, LOG, .62, 1]], shallow: [[0, HI, .75, 0], [.10, TOP, .55, 0], [.20, HI, 1, 0]], break: bounce(),
  salah: [[0, LOG, .95, 0], [.30, MID, .85, 0], [.46, MID, 1, 0], [1.30, LOG, 1, 0], [1.60, MID, .9, 0], [1.76, MID, 1.05, 0]] };
const GAP = .70, LOUD = { end: 0, deep: .5, shallow: 0, break: -1.5, salah: 2.5 };
const pace = p => 2 ** ((5 - p.pace) * .16);
function dice(seed) { let a = seed >>> 0; const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const g = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return { u, g }; }

/* ---- small tools */
const plans = {};
function fft(re, im, back) { // in place, length a power of two
  const n = re.length, T = plans[n] ??= (() => { const c = new Float64Array(n / 2), s = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = Math.sin(2 * Math.PI * i / n); } return { c, s }; })();
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, st = n / len; for (let i = 0; i < n; i += len) for (let k = 0, q = 0; k < h; k++, q += st) { const c = T.c[q], s = back ? T.s[q] : -T.s[q], a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
const size = n => { let k = 1; while (k < n) k <<= 1; return k; };
function shaped(x, g1, g2) { // the same sound through two gains over frequency: one look at it, one way back
  const n = size(x.length + 2400), re = new Float64Array(n), im = new Float64Array(n), a = new Float64Array(n), b = new Float64Array(n); re.set(x); fft(re, im);
  for (let i = 0; i <= n / 2; i++) { const f = Math.max(1, i * SR / n), p = g1(f), q = g2(f), j = (n - i) % n; for (const k of i === j ? [i] : [i, j]) { a[k] = p * re[k] - q * im[k]; b[k] = p * im[k] + q * re[k]; } }
  fft(a, b, true); return [a, b].map(v => v.subarray(0, x.length)); }
/* each dry sound with its own echo, all added up. Two real sounds share one look, and all share one way back */
function echoes(pairs, len) { const n = size(len), A = new Float64Array(n), B = new Float64Array(n);
  for (const [x, k] of pairs) { const re = new Float64Array(n), im = new Float64Array(n); re.set(x); im.set(k); fft(re, im); for (let i = 0; i < n; i++) { const j = (n - i) % n, xr = (re[i] + re[j]) / 2, xi = (im[i] - im[j]) / 2, kr = (im[i] + im[j]) / 2, ki = (re[j] - re[i]) / 2; A[i] += xr * kr - xi * ki; B[i] += xr * ki + xi * kr; } }
  fft(A, B, true); return A; }
const low = (fc, k) => f => 1 / Math.sqrt(1 + (f / fc) ** (2 * k)), high = (fc, k) => f => 1 / Math.sqrt(1 + (fc / f) ** (2 * k));
const top = x => { let m = 0; for (const v of x) { const a = v < 0 ? -v : v; if (a > m) m = a; } return m; };
function ring(o, f, a, tau) { const w = 2 * Math.PI * f / SR, r = Math.exp(-1 / (tau * SR)), c = 2 * r * Math.cos(w), d = r * r, n = Math.min(o.length, Math.ceil(tau * 9 * SR)); let y2 = 0, y1 = a * r * Math.sin(w); o[0] += 0; if (n > 1) o[1] += y1; for (let i = 2; i < n; i++) { const y = c * y1 - d * y2; o[i] += y; y2 = y1; y1 = y; } }
function touch(x, ms) { // spreads every start over a soft bump of this length. The bump is a sum and a turning sum, so its length costs nothing
  const n = Math.max(2, Math.round(ms * SR / 1000)), th = 2 * Math.PI / n, c = Math.cos(th), s = Math.sin(th), hc = Math.cos(th / 2), hs = Math.sin(th / 2), o = new Float64Array(x.length); let sum = 0, a = 0, b = 0;
  for (let i = 0; i < x.length; i++) { const d = x[i] - (i >= n ? x[i - n] : 0), t = a * c - b * s + d * hc; b = a * s + b * c + d * hs; a = t; sum += d; o[i] = (sum - a) / n; } return o; }

/* ---- one knock: two pieces meet, each swings like a free bar, and dies */
function knock(g, [size10, body10], v, p) {
  const r = 2 ** ((p.pitch - 10) * .125), f1 = (p.up || 1) * size10 * r ** (size10 >= 700 ? 1 : size10 >= 480 ? .75 : .55); // the large logs move less than the small pieces, or a phone would lose them first
  const die = 2 ** ((5 - p.damp) / 3), body = body10 * p.hollow / 5 + Math.max(0, p.hollow - 5) * .07, o = new Float64Array(Math.round(SR * Math.min(1.1, .1 + 90 * die / f1 + .1 * die)));
  [[1, 1], [g.g(1.17, .015), .6]].forEach(([q, amp]) => [[1, 1, 1], [1.83, .38, .8], [2.70, .55, .8], [3.6, .2, .7], [5.15, .3, .7], [8.1, .16, .6]].forEach(([k, a, s]) => {
    const f = f1 * q * k * g.g(1, .006), z = g.g(1, .15); if (f < 9500) ring(o, f, amp * a * z, 70 * s * die / (Math.PI * f1 * q) / k ** .8); }));
  const ms = Math.min(4, (.08 + (p.soft / 10) ** 1.5) * 1000 / f1 * (1.15 - .15 * v)); let x = touch(o, ms), m = top(x); for (let i = 0; i < x.length; i++) x[i] /= m;  // softer wood stays in touch longer, and that is what takes the edge off
  if (body > 0) { const b = new Float64Array(x.length); ring(b, f1 * .74, 1, 11 * die / (Math.PI * f1 * .74)); ring(b, f1 * 1.52, .45, 12 * die / (Math.PI * f1 * 1.52)); const c = touch(b, Math.max(1.1, ms)); for (let i = 0; i < x.length; i++) x[i] += body * c[i]; }
  const grit = .16 * (1 - p.soft / 10) ** 1.2 * Math.min(1, f1 / 800); let l = 0, h = 0; for (let i = 0; i < 900; i++) { const w = g.g(); if (!grit) continue; l += .42 * (w - l); h += .1 * (l - h); if (i < x.length) x[i] += grit * (l - h) * 1.6 * Math.exp(-i / 134) * Math.min(1, i / 12); }
  m = top(x); for (let i = 0; i < x.length; i++) x[i] *= v / m; return x;
}
/* ---- the place: a few early echoes from near walls, and a short dark tail. Knocks at the same distance share one */
function place(g, hits, p) {
  const far = new Map(), s = p.space / 5, len = .22 + .075 * p.space; hits.forEach(([at, x, d]) => { const k = Math.round(d * 4) / 4; far.has(k) ? far.get(k).push([at, x]) : far.set(k, [[at, x]]); });
  const end = Math.max(...hits.map(([at, x]) => at * SR + x.length)), o = new Float64Array(Math.ceil(end + (len * 1.5 + .1) * SR)), pairs = [];
  for (const [d, l] of [...far].sort((a, b) => a[0] - b[0])) {
    let dry = new Float64Array(Math.ceil(end) + 1); l.forEach(([at, x]) => { const i = Math.round(at * SR); for (let k = 0; k < x.length; k++) dry[i + k] += x[k]; }); if (d) { const a = 1 - Math.exp(-2 * Math.PI * (5200 * (1 - d) + 1300 * d) / SR), k = 1 - .45 * d; let y = 0; for (let i = 0; i < dry.length; i++) { y += a * (dry[i] - y); if (y < 1e-15 && y > -1e-15) y = 0; dry[i] = y * k; } }
    for (let i = 0; i < dry.length; i++) o[i] += dry[i];
    const n = Math.round(len * (1 + .5 * d) * SR / 4), e = new Float64Array(n + 700); let a = 0, b = 0, q = 0; for (let i = 0; i < n; i++) { a += .7 * (g.g() - a); b += .13 * (a - b); const t = (a - b) * Math.exp(-6.9 * i / n) * Math.min(1, i / 120); e[i] = t; q += t * t; }
    const wet = 2 * (.16 + .34 * d) * s / Math.sqrt(q); for (let i = 0; i < n; i++) e[i] *= wet; [[11, .2], [17, .15], [26, .12], [37, .08]].forEach(([ms, a]) => { const at = Math.round(ms * g.g(1, .04) * SR / 4000); for (let k = 0; k < 12; k++) e[at + k] += a * s * (1 + d) * .8 * .2 ** k; });
    const slow = new Float64Array(Math.ceil(dry.length / 4) + 2); for (let i = 0; i < dry.length; i++) { const u = i / 4, k = u | 0, w = u - k; slow[k] += dry[i] * (1 - w) / 4; slow[k + 1] += dry[i] * w / 4; } pairs.push([slow, e]);
  }
  if (s) { const w = echoes(pairs, o.length >> 2); let y = 0, z = 0; for (let i = 0; i < o.length; i++) { const u = i / 4, k = u | 0; y += .42 * (w[k] + (w[k + 1] - w[k]) * (u - k) - y); z += .42 * (y - z); o[i] += z; } }
  return o;
}
/* ---- the level. Loudness as an ear finds it, but never at the price of a clean sound */
function ear(x) { const o = new Float64Array(x.length), a = 1 - Math.exp(-2 * Math.PI * 738 / SR), b = 1 - Math.exp(-2 * Math.PI * 108 / SR); let p = 0, q = 0; for (let i = 0; i < x.length; i++) { p += a * (x[i] - p); const y = x[i] - p; q += b * (y - q); o[i] = (y - q) * 1.26; } return o; }   // low notes weigh less, as they do for an ear
function loud(y) { let best = [0, 0]; [.125, .4].forEach((s, j) => { const w = Math.round(s * SR); let c = 0; for (let i = 0; i < y.length + w; i++) { c += i < y.length ? y[i] ** 2 : 0; if (i >= w) c -= y[i - w] ** 2; if (c > best[j]) best[j] = c; } best[j] = 10 * Math.log10(best[j] / w + 1e-12); }); return (best[0] + best[1]) / 2; }
const TARGET = -18.5, LOWCAP = .42, PEAK = .84, CARRY = [0, -31, -26, -21];
/* lift: the same hand for the other low sounds, one step of it, so that a small speaker plays them as loudly as in Struct 0.1.63, whatever the pitch */
const AIM = { end: -30.4, break: -26.8, salah: -27.2, errand: -30, habit: -31.5 };
/* carry: how far a low knock is moved to where a phone's small speaker can play it. 0 leaves it as it is. A slightly smaller log, struck a little harder and
   ringing a little longer, less of the part that only big speakers have, and its loudness set by what the small one plays */
const reach = (p, c) => c ? { ...p, soft: Math.max(0, p.soft - 1.5 * c), damp: Math.max(0, p.damp - c), up: 1 + .16 * c } : p;
function phone(x) { const a = 1 - Math.exp(-2 * Math.PI * 650 / SR), o = new Float64Array(x.length); let p = 0, q = 0; for (let i = 0; i < x.length; i++) { p += a * (x[i] - p); const y = x[i] - p; q += a * (y - q); o[i] = y - q; } return o; }
function level(long, name, c = 0, lift = 0) {
  const m = top(long) * 5e-4; let end = long.length; while (end > 1 && Math.abs(long[end - 1]) < m) end--; const x = long.subarray(0, end);
  const cut = high(150, 4), under = low(420, 3); const [a, l] = shaped(x, cut, f => cut(f) * under(f)), y = ear(c ? phone(a) : a); const want = 10 ** (((lift ? AIM[name] : c ? CARRY[c] : TARGET + LOUD[name]) - loud(y)) / 20);
  const k = Math.min(1, LOWCAP * (1 - .12 * c) / (top(l) * want)), o = new Float64Array(a.length); for (let i = 0; i < o.length; i++) o[i] = (a[i] - (1 - k) * l[i]) * want;  // the lowest part is what makes a small speaker rattle: only that part is turned down
  return calm(o, PEAK);
}
function calm(x, peak) { // a slow hand on the volume: it starts to turn down 4 ms before a peak and lets go over 90 ms, so the shape of the wave stays whole
  const A = Math.round(.004 * SR), n = x.length, need = new Float64Array(n + A).fill(1); let any = false; for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); if (a > peak) { need[i] = peak / a; any = true; } } if (!any) return x;
  let deepest = 1; for (const v of need) if (v < deepest) deepest = v; const base = Math.min(1, deepest * 2); // at most 6 dB this way. What is left over turns the whole sound down
  for (let i = 0; i < n; i++) need[i] = Math.min(1, need[i] / base); const hold = new Float64Array(n), rel = Math.exp(-1 / (.09 * SR)), dq = []; let g = 1;
  for (let i = 0, j = 0; i < n; i++) { for (; j <= i + A && j < n + A; j++) { while (dq.length && need[dq[dq.length - 1]] >= need[j]) dq.pop(); dq.push(j); } while (dq[0] < i) dq.shift(); const m = need[dq[0]]; g = m < g ? m : 1 - (1 - g) * rel; if (g > m) g = m; hold[i] = g; }
  let s = 0; const o = new Float64Array(n); s = A * hold[0]; for (let i = 0; i < n; i++) { s += hold[i] - (i >= A ? hold[i - A] : hold[0]); o[i] = x[i] * s / A * base; } return o;
}
function finish(x) { const m = top(x) * 10 ** (-52 / 20); let k = x.length - 1; while (k > 0 && Math.abs(x[k]) < m) k--; const n = Math.min(k, Math.round(.09 * SR)), o = new Float32Array(k + 1); for (let i = 0; i <= k; i++) o[i] = x[i] * (i > k - n ? .5 + .5 * Math.cos(Math.PI * (i - k + n) / n) : 1) * Math.min(1, i / 24); return o; }
const NAMES = Object.keys(PLAY);
const kept = new Map();
function one(name, p) { const key = name + JSON.stringify(p); if (!kept.has(key)) { if (kept.size > 14) kept.delete(kept.keys().next().value); kept.set(key, fresh(name, p)); } return kept.get(key); }
function fresh(name, p0) { const lift = p0.lift && name in AIM ? 1 : 0, c = name === 'deep' ? p0.carry || 0 : lift, p = reach(p0, c), g = dice(1109 + 97 * NAMES.indexOf(name)), t = pace(p); return level(place(g, PLAY[name].map(([at, w, v, d]) => [at ? Math.max(0, at * t + g.g(0, .003)) : 0, knock(g, w, Math.min(v, 1.1), p), d]), p), name, c, lift); }
/* name: end, deep, shallow, break, salah, or end_deep and so on, where one follows the other */
function make(name, set) { const p = { ...START, ...set }, [a, b] = name.split('_'); if (!b) return finish(one(a, p)); const x = one(a, p), y = one(b, p), at = Math.round(GAP * pace(p) * SR), o = new Float64Array(Math.max(x.length, at + y.length)); o.set(x); for (let i = 0; i < y.length; i++) o[at + i] += y[i]; return finish(calm(o, .9)); }
root.Wood = { reach, AIM, level, SR, START, PLAY, GAP, pace, make, knock, dice, NAMES };
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => { const { id, name, set } = e.data; try { const x = make(name, set); postMessage({ id, x }, [x.buffer]); } catch (err) { postMessage({ id, error: String(err) }); } };
})(globalThis);
