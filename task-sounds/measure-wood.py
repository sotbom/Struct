"""Measures the final files as Android will decode them: python3 measure-wood.py [DIR]. Exit 1 if something is out of bounds.
  true peak   between the samples too, of 1.0        low        loudest swing under 300 Hz, what makes a small speaker rattle
  own-file    the loudest two seconds at 8,000 Hz, exactly as settings/page/js/sounds.js measures a person's own file (lv)
  hit         the loudest tenth of a second, by the same measure      ear, small   dB by the A curve, whole and through a small speaker"""
import sys, os, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from make import SR, speaker, acurve
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sounds/wood')
def read(f, sr=SR): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def ear(x, h): # the loudest eighth of a second. The spectrum is taken in pieces, so a long file stays quick
    n = 1 << 16; best = 0; f = np.fft.rfftfreq(n, 1 / SR)
    for i in range(0, max(1, len(x)), n // 2):
        p = np.fft.irfft(np.fft.rfft(np.pad(x[i:i + n // 2 + 6000], (0, n - len(x[i:i + n // 2 + 6000])))) * h(f), n) ** 2; c = np.concatenate([[0], np.cumsum(p)]); best = max(best, (c[6000:] - c[:-6000]).max() / 6000)
    return 10 * np.log10(best + 1e-12)
def low(x): f = np.fft.rfftfreq(len(x), 1 / SR); return np.abs(np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f / 300) ** 8), len(x))).max()
def one(n):
    f = f'{D}/{n}'; x = read(f); up = read(f, SR * 4); s = read(f, 8000); w = 200; e = np.array([(s[i:i + w] ** 2).mean() for i in range(0, len(s), w)]); top = lambda k: np.sqrt(np.convolve(e, np.ones(min(k, len(e))) / min(k, len(e)), 'valid').max())
    a, b = ear(x, lambda f: acurve(f)), ear(x, lambda f: acurve(f) * speaker(f)); tp = np.abs(up).max(); bad = tp > .97 or abs(x[-1]) > .003 or abs(x[0]) > .02
    return bad, f'{n[7:-4]:13}{len(x)/SR:6.2f} {tp:9.2f} {low(x):6.2f} {top(80):9.3f} {top(4):6.3f} {a:7.1f} {b:7.1f} {a-b:7.1f}{"   <-- look" if bad else ""}'
names = sorted(n for n in os.listdir(D) if n.endswith('.ogg'))
with ThreadPoolExecutor(os.cpu_count()) as ex: R = list(ex.map(one, names))
print('sound        seconds true peak    low  own-file    hit     ear   small   small speaker loses, dB'); print('\n'.join(r[1] for r in R)); sys.exit(any(r[0] for r in R))
