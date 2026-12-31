/* ---------- louder than the file ----------
   100% is the sound exactly as it is. A percent is how loud it is to the ear: 50% is half as loud, 200% aims at twice as loud, which is 10 dB.
   The clacks already use 85% of what a speaker can take, so plain gain would tear them. Past 100% three things happen instead, all of them growing with the slider:
     1. the deep part, which a phone's small speaker can't play and which uses up all the room, steps back
     2. the middle, which that speaker does play, comes forward
     3. the whole gets louder, and a limiter that looks ahead leans on the hardest knocks, slowly enough that no swing is bent
   Only plain sums, no parts of the browser, so the same lines work in Kotlin. Nothing is ever above TOP */
const Loud = (() => {
  const TOP = .89, dB = p => p <= 0 ? -Infinity : 33.22 * Math.log10(p / 100), gain = p => p <= 0 ? 0 : (p / 100) ** 1.661;
  /* one filter, run over the samples in place */
  function run(x, [b0, b1, b2, a1, a2]) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
  function shelf(sr, f, d) { const A = 10 ** (d / 40), w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w) / 2 * Math.SQRT2 * Math.sqrt(A) * 2 / 2, a0 = (A + 1) + (A - 1) * c + 2 * s; return [A * ((A + 1) - (A - 1) * c + 2 * s), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - 2 * s), -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - 2 * s].map(v => v / a0); }
  function bell(sr, f, q, d) { const A = 10 ** (d / 40), w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w) / (2 * q), a0 = 1 + s / A; return [1 + s * A, -2 * c, 1 - s * A, -2 * c, 1 - s / A].map(v => v / a0); }
  const K = { low: 380, down: .75, mid: 1150, q: .55, up: .9, look: .005, back: .022 };
  /* the limiter: for every sample the gain that the next and the last 6 thousandths of a second allow, let go slowly, then drawn as a smooth line */
  function limit(x, sr) {
    const L = Math.round(sr * K.look), n = x.length, need = new Float32Array(n), k = Math.exp(-1 / (sr * K.back)); let any = false; for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); need[i] = v > TOP ? (any = true, TOP / v) : 1; } if (!any) return x;
    const m = new Float32Array(n), q = new Int32Array(n); let h = 0, t = 0; for (let i = 0, j = 0; i < n; i++) { for (; j < Math.min(n, i + L + 1); j++) { while (t > h && need[q[t - 1]] >= need[j]) t--; q[t++] = j; } while (q[h] < i - L) h++; m[i] = need[q[h]]; }
    let g = 1; for (let i = 0; i < n; i++) { g = m[i] < g ? m[i] : 1 - (1 - g) * k; if (g > m[i]) g = m[i]; m[i] = g; } // never above what is allowed
    const w = L >> 1, two = a => { const o = new Float32Array(n); let s = 0; for (let i = -w; i <= w; i++) s += a[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n; i++) { o[i] = s / (2 * w + 1); s += a[Math.min(n - 1, i + w + 1)] - a[Math.max(0, i - w)]; } return o; }, z = two(two(m)); for (let i = 0; i < n; i++) x[i] *= z[i]; return x;
  }
  /* a clack at this percent, as new samples */
  function clack(x, sr, p) { const y = Float32Array.from(x), d = Math.max(0, dB(p)); if (!d) return y; run(y, shelf(sr, K.low, -d * K.down)); run(y, bell(sr, K.mid, K.q, d * K.up)); const g = 10 ** (d / 20); for (let i = 0; i < y.length; i++) y[i] *= g; return limit(y, sr); }
  /* a file of one's own only gets as loud as it can without a limiter. base: what evens it out, peak: its highest swing */
  const own = (p, base, peak) => p <= 100 ? base * gain(p) : Math.max(base, Math.min(base * gain(p), .84 / Math.max(.05, peak)));
  return { dB, gain, clack, own, limit, K, TOP };
})();
globalThis.Loud = Loud;
