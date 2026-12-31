"""Reads the finished .ogg files back and measures what can be measured without ears: python3 measure.py DIR, as made by make.py steps DIR. Exit 1 if something is out of bounds"""
import os, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from make import SR, SETS, STEPS, SKIN, heard, speaker, filt, duff, wood, moving, sea, wind, fountain, t
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/struct-steps'; W = ('end', 'deep', 'shallow', 'break', 'salah'); ALL = W + ('end_deep', 'end_shallow', 'end_break')
def read(a): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/{a[0]}/struct_{a[1]}.ogg', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def power(x): return np.fft.rfftfreq(len(x), 1 / SR), np.abs(np.fft.rfft(x)) ** 2
def share(x, a, b): f, p = power(x); return p[(f >= a) & (f < b)].sum() / p.sum()
def centre(x): f, p = power(x); return (f * p).sum() / p.sum()
def env(x, ms=5): n = int(ms * SR / 1000); m = len(x) // n; return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-9
def dies(x, db=20): e = env(x); k = e.argmax(); q = np.nonzero(e[k:] > e[k] * 10 ** (-db / 20))[0][-1]; return q * 5
def flat(x):  # 1 = plain hiss, 0 = clear tones, 400 to 6000 Hz after the small speaker, in short pictures
    n = 2048; w = np.hanning(n); f = np.fft.rfftfreq(n, 1 / SR); k = (f > 400) & (f < 6000); y = filt(x, speaker); P = np.array([np.abs(np.fft.rfft(y[i:i + n] * w)) ** 2 for i in range(0, len(y) - n, n // 2)]); P = P[P.sum(1) > P.sum(1).max() * .02][:, k] + 1e-15
    return np.mean(np.exp(np.log(P).mean(1)) / P.mean(1))
def rough(x): e = env(filt(x, speaker), 8); s = np.convolve(e, np.ones(15) / 15, 'same'); k = s > s.max() * .2; return np.std(e[k] / s[k])
def look(x):
    x = np.concatenate([filt(x, speaker), np.zeros(4 * SR)])[:int(3.4 * SR)]; h = SR // 40; n = 2048; w = np.hanning(n); e = np.geomspace(300, 7000, 21); f = np.fft.rfftfreq(n, 1 / SR)
    P = np.array([np.abs(np.fft.rfft(x[i:i + n] * w)) ** 2 for i in range(0, len(x) - n, h)]); B = np.array([P[:, (f >= a) & (f < b)].sum(1) for a, b in zip(e, e[1:])]).T; return np.log10(B + B.max() * 2e-3) - np.log10(B.max() * 2e-3)
def alike(A, B):
    best = 0
    for k in range(-10, 11):
        x, y = (A[k:], B[:len(B) - k]) if k >= 0 else (A[:k], B[-k:]); best = max(best, (x * y).sum() / np.sqrt((x ** 2).sum() * (y ** 2).sum()))
    return best
def one(sn):
    s, n = sn; X = {w: read((f'{s}-{n}', w)) for w in ALL}; bad = []; q = {}
    for w, x in X.items():
        pk = 20 * np.log10(np.abs(x).max()); last = 20 * np.log10(np.abs(x[-240:]).max() + 1e-9); q[w] = (heard(x), heard(x, False) - heard(x), len(x) / SR)
        if pk > -.5 or last > -55 or share(x, 5000, 24000) > .06: bad.append(f'{w} peak {pk:.1f} end {last:.0f}')
    L = {w: look(X[w]) for w in W}; p = sorted(((alike(L[a], L[b]), a, b) for i, a in enumerate(W) for b in W[i + 1:]), reverse=True)
    return s, n, q, p, bad
if __name__ == '__main__':
    with ThreadPoolExecutor(os.cpu_count()) as ex: R = list(ex.map(one, [(s, n) for s in SETS if s != 'wood' for n in STEPS]))
    print('For each pitch: how loud an ear finds it on a small speaker, and in brackets what that speaker loses, in dB\n  set        pitch ' + ''.join(f'{w:>15}' for w in W) + '   seconds of deep  most alike')
    for s, n, q, p, bad_ in R: print(f'  {s:10} {n:4}  ' + ''.join(f'{q[w][0]:7.1f} ({q[w][1]:4.1f}) ' for w in W) + f'{q["deep"][2]:8.2f}         {p[0][1]}/{p[0][2]} {p[0][0]:.2f}, average {np.mean([x[0] for x in p]):.2f}  ' + '; '.join(bad_))
    bad = sum(len(r[4]) for r in R); g = lambda: np.random.default_rng(5)
    print('\nstrokes, dry\n  what        -20 dB after  centre Hz  strongest Hz                      left on a small speaker')
    for n, x in (('duff dum', duff(g(), 'dum')), ('duff tak', duff(g(), 'tak')), ('wood 1180', wood(g(), 1180)), ('wood 760', wood(g(), 760, body=.25)), ('log 430', wood(g(), 430, body=.9))):
        f, p = power(x); q = p.copy(); top = []
        for _ in range(5): k = q.argmax(); top.append(int(f[k])); q[abs(f - f[k]) < f[k] * .06] = 0
        print(f'  {n:12}{dies(x):6d} ms {centre(x):12.0f}  {str(sorted(top)):32} {10 * np.log10((filt(x, speaker) ** 2).sum() / (x ** 2).sum()):6.1f} dB')
    print('\ntextures (plain hiss is flat 0.56, rough 0.07 or so)\n  what       flat  rough  centre Hz: start, middle, end')
    z = g().standard_normal(3 * SR)
    for n, x in (('plain hiss', z), ('sea', sea(g(), 3., .75)), ('wind', wind(g(), 2.5, [(0, 0), (.5, .9), (1., .7), (1.5, 1), (2.5, 0)])), ('fountain', fountain(g(), 2.3, [(0, 0), (.35, 1), (1.3, .75), (2.3, 0)]))):
        k = len(x) // 5; print(f'  {n:10} {flat(x):5.2f} {rough(x):6.2f}  {centre(x[k // 2:k]):6.0f} {centre(x[k * 2 - k // 2:k * 2]):6.0f} {centre(x[4 * k:]):6.0f}')
    sys.exit(bool(bad))
