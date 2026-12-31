/* ---------- louder than the file ----------
   100% is the sound exactly as it is. A percent is how loud it is to the ear: 50% is half as loud, 200% is twice as loud, which is 10 dB.
   The clacks already use 85% of what a speaker can take, so plain gain would tear them. Past 100% this happens instead, all of it growing with the slider:
     1. the deep part, which a phone's small speaker can't play and which uses up all the room, steps back
     2. the middle, which that speaker does play, comes forward
     3. the whole gets louder, and the loudest knocks get a push of their own, because
     4. a limiter that looks ahead leans on them, slowly enough that no swing is bent
   Only plain sums, no parts of the browser, so the same lines work in Kotlin. Nothing is ever above TOP */
const Loud = (() => {
  const TOP = .94, dB = p => p <= 0 ? -Infinity : 33.22 * Math.log10(p / 100), gain = p => p <= 0 ? 0 : (p / 100) ** 1.661;
  /* one filter, run over the samples in place */
  function run(x, [b0, b1, b2, a1, a2]) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
  function shelf(sr, f, d) { const A = 10 ** (d / 40), w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w) / 2 * Math.SQRT2 * Math.sqrt(A) * 2 / 2, a0 = (A + 1) + (A - 1) * c + 2 * s; return [A * ((A + 1) - (A - 1) * c + 2 * s), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - 2 * s), -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - 2 * s].map(v => v / a0); }
  function bell(sr, f, q, d) { const A = 10 ** (d / 40), w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w) / (2 * q), a0 = 1 + s / A; return [1 + s * A, -2 * c, 1 - s * A, -2 * c, 1 - s / A].map(v => v / a0); }
  function high(sr, f) { const w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w) / Math.SQRT2, a0 = 1 + s; return [(1 + c) / 2, -(1 + c), (1 + c) / 2, -2 * c, 1 - s].map(v => v / a0); }
  const K = { base: .85, low: 380, down: .75, mid: 1150, q: .55, up: 1, look: .005, back: .022 };
  /* the extra push for the loudest knocks at 125, 150, 175 and 200%, in dB. Made by settings/loud/solve.mjs from the final wood files, so that 200% measures 10 dB more on a phone's speaker, which is twice as loud. New sounds need new numbers */
  const PUSH = { break: [1.7, 3.6, 6.2, 11.9], deep: [2.9, 3.5, 3.3, 4.0], end: [-0.2, 2.3, 4.7, 7.4], end_break: [1.7, 3.5, 6.1, 11.6], end_deep: [3.4, 4.0, 4.1, 4.7], end_shallow: [-0.2, 4.9, 6.9, 8.9], errand: [3.3, 5.8, 8.0, 10.3], habit: [-0.1, 2.4, 4.1, 9.4], ready: [-0.1, 7.2, 9.0, 11.5], salah: [2.8, 6.6, 12.5, 17.3], shallow: [-0.2, 5.0, 7.1, 9.2], wake: [0.1, 5.3, 8.2, 13.1] };
  const push = (n, p) => { const t = [0, ...(PUSH[n] || PUSH.end)], u = Math.min(100, p - 100) / 25, i = Math.min(3, Math.floor(u)); return t[i] + (t[i + 1] - t[i]) * (u - i); };
  /* the limiter: for every sample the gain that the next and the last 6 thousandths of a second allow, let go slowly, then drawn as a smooth line */
  function limit(x, sr) {
    const L = Math.round(sr * K.look), n = x.length, need = new Float32Array(n), k = Math.exp(-1 / (sr * K.back)); let any = false; for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); need[i] = v > TOP ? (any = true, TOP / v) : 1; } if (!any) return x;
    const m = new Float32Array(n), q = new Int32Array(n); let h = 0, t = 0; for (let i = 0, j = 0; i < n; i++) { for (; j < Math.min(n, i + L + 1); j++) { while (t > h && need[q[t - 1]] >= need[j]) t--; q[t++] = j; } while (q[h] < i - L) h++; m[i] = need[q[h]]; }
    let g = 1; for (let i = 0; i < n; i++) { g = m[i] < g ? m[i] : 1 - (1 - g) * k; if (g > m[i]) g = m[i]; m[i] = g; } // never above what is allowed
    const w = L >> 1, two = a => { const o = new Float32Array(n); let s = 0; for (let i = -w; i <= w; i++) s += a[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n; i++) { o[i] = s / (2 * w + 1); s += a[Math.min(n - 1, i + w + 1)] - a[Math.max(0, i - w)]; } return o; }, z = two(two(m)); for (let i = 0; i < n; i++) x[i] *= z[i]; return x;
  }
  /* how much each moment needs the push, 0 to 1, in steps of a hundredth of a second: 1 around the loudest knock, 0 where it is 12 dB softer. So a wake-up still begins softly, and the soft half of a joined sound doesn't jump out */
  function where(x, sr) {
    const y = Float32Array.from(x), H = high(sr, 700); run(y, H); run(y, H); const B = Math.round(sr / 100), n = Math.ceil(y.length / B) + 1, e = new Float64Array(n), l = new Float64Array(n), w = new Float64Array(n), o = new Float64Array(n);
    for (let i = 0; i < y.length; i++) e[i / B | 0] += y[i] * y[i]; let top = -200; for (let i = 0; i < n; i++) { let s = 1e-12; for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) s += e[j]; l[i] = 10 * Math.log10(s); top = Math.max(top, l[i]); }
    for (let i = 0; i < n; i++) { let m = -200; for (let j = Math.max(0, i - 15); j <= Math.min(n - 1, i + 15); j++) m = Math.max(m, l[j]); w[i] = Math.max(0, Math.min(1, 1 - (top - m) / 12)); }
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i - 6; j <= i + 6; j++) s += w[Math.max(0, Math.min(n - 1, j))]; o[i] = s / 13; } return { B, w: o };
  }
  /* a clack at this percent, as new samples. name: which sound, because each needs its own push */
  function clack(x, sr, p, name) {
    const y = Float32Array.from(x), d = Math.max(0, dB(p)); if (!d) return y; const { B, w } = where(x, sr), more = push(name, p); run(y, shelf(sr, K.low, -d * K.down)); run(y, bell(sr, K.mid, K.q, d * K.up));
    for (let j = 0, i = 0; i < y.length; j++) { let g = 10 ** ((d * K.base + more * w[j]) / 20); const to = 10 ** ((d * K.base + more * w[Math.min(w.length - 1, j + 1)]) / 20), s = (to - g) / B; for (const z = Math.min(y.length, i + B); i < z; i++, g += s) y[i] *= g; } return limit(y, sr);
  }
  /* a file of one's own only gets as loud as it can without a limiter. base: what evens it out, peak: its highest swing */
  const own = (p, base, peak) => p <= 100 ? base * gain(p) : Math.max(base, Math.min(base * gain(p), .98 / Math.max(.05, peak)));
  return { dB, gain, clack, own, limit, K, TOP, PUSH };
})();
globalThis.Loud = Loud;
