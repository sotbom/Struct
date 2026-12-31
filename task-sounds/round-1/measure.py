"""Reads the finished .ogg files back and measures what can be measured without ears: python3 measure.py"""
import os, subprocess, numpy as np
from make import SR, SETS, heard, speaker
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sounds')
def read(s, w): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/{s}/struct_{w}.ogg', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def share(x, lo, hi): p = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); return p[(f >= lo) & (f < hi)].sum() / p.sum()
def small(x): f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) * speaker(f), len(x))
def env(x, ms=10): n = int(ms * SR / 1000); m = len(x) // n; return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1))
def look(x):  # what an ear follows: loudness in 24 bands, 40 pictures a second, through the small speaker, with a little room noise under it
    x = np.concatenate([small(x), np.zeros(4 * SR)])[:int(3.6 * SR)]; h = SR // 40; W = 2048; w = np.hanning(W); e = np.geomspace(350, 6000, 25); f = np.fft.rfftfreq(W, 1 / SR)
    P = np.array([np.abs(np.fft.rfft(x[i:i + W] * w)) ** 2 for i in range(0, len(x) - W, h)]); B = np.array([P[:, (f >= a) & (f < b)].sum(1) for a, b in zip(e, e[1:])]).T
    return np.log10(B + B.max() * 1e-3) - np.log10(B.max() * 1e-3)
def alike(a, b):  # 1 = the same. The best match, also when one is shifted by up to 0.3 s
    A, B = look(a), look(b); best = 0
    for k in range(-12, 13):
        x, y = (A[k:], B[:len(B) - k]) if k >= 0 else (A[:k], B[-k:]); best = max(best, (x * y).sum() / np.sqrt((x ** 2).sum() * (y ** 2).sum()))
    return best
bad = 0
for s in SETS:
    X = {w: read(s, w) for w in ('end', 'deep', 'shallow', 'break', 'salah', 'end_deep', 'end_shallow', 'end_break')}
    print(f'\n{s}\n  sound        sec   peak dB  heard dB  over 500 Hz  2.5-5 kHz  strongest  start ms  last ms dB  KB')
    for w, x in X.items():
        pk = 20 * np.log10(np.abs(x).max()); p = np.abs(np.fft.rfft(x)); st = np.fft.rfftfreq(len(x), 1 / SR)[p.argmax()]; e = env(x, 1); i = np.nonzero(e > e.max() * .9)[0][0]; last = 20 * np.log10(np.abs(x[-480:]).max() + 1e-9); kb = os.path.getsize(f'{D}/{s}/struct_{w}.ogg') / 1024
        ok = pk < -1.5 and last < -60 and share(x, 500, 20000) > .3; bad += not ok
        print(f'  {w:12} {len(x)/SR:4.2f} {pk:8.1f} {heard(x):9.1f} {share(x,500,20000):11.0%} {share(x,2500,5000):10.1%} {st:9.0f} {i:9d} {last:10.0f} {kb:6.0f} {"" if ok else "  <-- look"}')
    k = ['end', 'deep', 'shallow', 'break', 'salah']; pairs = sorted(((alike(X[a], X[b]), a, b) for i, a in enumerate(k) for b in k[i + 1:]), reverse=True)
    print('  most alike:', ', '.join(f'{a}/{b} {v:.2f}' for v, a, b in pairs[:4]), '| average %.2f' % np.mean([p[0] for p in pairs]))
raise SystemExit(bool(bad))
