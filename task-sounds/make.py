"""Makes every sound of Struct: a duff, dry wood, the sea, wind and a fountain, worked out from how such things vibrate.
Nothing is sampled or copied, and nothing rings or plays a tune.   Same input, same files. Needs numpy and ffmpeg.
   python3 make.py steps DIR    every set at every pitch, for the listening page
The wood the user chose is no longer made here: page/synth.js makes it, and make-wood.mjs writes its final files.
Pitch is a number from 1 to 12, one and a half semitones apart. 10 is where the second round stood. A lower number means larger wood, a larger drum and larger
bubbles, worked out anew: the rhythm stays as it is."""
import sys, os, subprocess, wave
from concurrent.futures import ProcessPoolExecutor
import numpy as np
SR = 48000; STEPS = range(1, 13); START = 5
def ratio(n): return 2 ** ((n - 10) * 1.5 / 12)
def t(d): return np.arange(int(d * SR)) / SR
def filt(x, h):                                    # h: gain over frequency
    n = len(x) * 2; return np.fft.irfft(np.fft.rfft(x, n) * h(np.maximum(np.fft.rfftfreq(n, 1 / SR), 1)), n)[:len(x)]
def low(fc, k=2): return lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * k))
def high(fc, k=2): return lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * k))
def both(a, b): return lambda f: a(f) * b(f)
def pad(x, n): return np.concatenate([x, np.zeros(max(0, n - len(x)))])[:n] if len(x) < n else x[:n]
def add(o, x, at): i = int(at * SR); k = min(len(x), len(o) - i); o[i:i + k] += x[:k]
def smooth(p, d): a, v = zip(*p); return np.interp(t(d), a, v)      # a curve through points (second, value)

# ---------- the duff: a round skin, 27 cm, on a wooden frame, no jingles
def J(m, x): q = (np.arange(160) + .5) * np.pi / 160; return np.cos(m * q - np.outer(np.atleast_1d(x), np.sin(q))).mean(1)
def skin(top=27.):                                 # every way the skin can swing (m knots across, n knots around): where J is zero
    x = np.linspace(.5, top, 1600); out = []
    for m in range(0, 22):
        y = J(m, x); k = np.nonzero(y[1:] * y[:-1] < 0)[0]; k = k[x[k] > m * .9]
        out += [(m, x[i] - y[i] * (x[i + 1] - x[i]) / (y[i + 1] - y[i])) for i in k]
    return out
SKIN = skin()
def pulse(ms): n = max(2, int(ms * SR / 1000)); w = np.sin(np.pi * np.arange(n) / n) ** 2; return w / w.sum()      # a finger or a stick touches for this long: longer = darker
from functools import lru_cache
@lru_cache(None)
def Jc(m, r): return J(m, r)[0]
def duff(g, stroke, v=1., p=1.):
    """p: pitch. dum: the open low stroke. tak: fingertips on the rim. mute: a hand that stays on the skin"""
    r, ms, d, hold = dict(dum=(.52, 1.9, .9, 1), tak=(.93, .34, .3, .42), mute=(.25, .9, .2, .13))[stroke]
    r *= 1 + g.normal(0, .03); ms *= (1.25 - .25 * v) * (1 + g.normal(0, .05)); f0 = 168. * p; x = t(d); o = np.zeros(len(x)); bend = 1 + .045 * v * np.exp(-x / .028)   # a hit stretches the skin, so the note falls a little
    ph = 2 * np.pi * np.cumsum(bend) / SR
    for m, j in SKIN:
        f = f0 * j / 2.405 * (1 - .13 * np.exp(-(j - 2.405) / 1.6))   # the air on the skin slows the lowest ones
        z = g.normal(size=4)                       # drawn before anything is left out, so every pitch gets the same hand
        if f > 7000: continue
        a = J(m, j * r)[0] / abs(Jc(m + 1, j)) * (1 if m == 0 else 1.41) / (1 + (f / 2600) ** 2) ** .25
        tau = hold / (3.6 + .0125 * f) * (.62 if (m, round(j, 1)) == (0, 2.4) else 1)
        for q, s in enumerate((1,) if m == 0 else (1 - .007, 1 + .007)):          # a real skin is never tight evenly, so each one splits in two
            o += a * (1 if m == 0 else .7) * (1 + .12 * z[q]) * np.sin(ph * f * s * (1 + .002 * z[q + 2])) * np.exp(-x / tau)
    o = np.convolve(o, pulse(ms))[:len(x)]
    n = g.standard_normal(len(x)); hiss = {'dum': (500, 1500, .009, .10), 'tak': (1100, 3600, .006, .30), 'mute': (500, 1800, .011, .5)}[stroke]
    n = filt(n, both(high(hiss[0] * p ** .5), low(hiss[1] * p ** .5))) * np.exp(-x / hiss[2]); o = o / np.abs(o).max() + hiss[3] * n / np.abs(n).max()
    if stroke != 'dum': o += (.22 if stroke == 'tak' else .1) * wood(g, 1150 * p, v, .012, body=0, d=d)                    # the frame answers
    return v * o / np.abs(o).max()

# ---------- dry wood: two pieces meet, each swings like a free bar, and dies at once
def wood(g, f1, v=1., q=None, body=.0, d=.35, ms=None):
    """f1: how large the piece is. body: how hollow. q as a time = fixed decay"""
    x = t(d); o = np.zeros(len(x)); ms = ms or np.clip(620 / f1, .3, 1.9); p = min(1., f1 / 900) ** .5
    for piece, amp in ((1, 1), (g.normal(1.17, .015), .6)):
        for k, a, s in ((1, 1, 1), (1.83, .38, .8), (2.70, .55, .8), (3.6, .2, .7), (5.15, .3, .7), (8.1, .16, .6)):      # bending 1, 2.76, 5.40, 8.93, a little lower because wood gives, and twisting between them
            f = f1 * piece * k * g.normal(1, .006); z = g.normal(1, .15)
            if f < 9500: o += amp * a * z * np.sin(2 * np.pi * f * x) * np.exp(-x / ((q or 70 * s / (np.pi * f1 * piece)) / k ** .8))
    o = np.convolve(o, pulse(ms * (1.2 - .2 * v)))[:len(x)]
    n = filt(g.standard_normal(len(x)), both(high(900 * p), low(4200 * p))) * np.exp(-x / .0028); o = o / np.abs(o).max() + .16 * min(1, f1 / 800) * n / np.abs(n).max()
    if body:                                       # the air inside a hollow log: a low, short "tok"
        for f, a, qa in ((f1 * .74, 1, 11), (f1 * 1.52, .45, 12)): o += body * a * np.convolve(np.sin(2 * np.pi * f * x) * np.exp(-x * np.pi * f / qa), pulse(1.1))[:len(x)]
    return v * o / np.abs(o).max()

# ---------- water: many small bubbles, each a tiny falling-silent note that slides up. (Minnaert: pitch = 3 / radius)
def bubbles(g, rate, d, lo, hi, tilt=1.):          # rate: how many a second, over time
    o = np.zeros(int((d + .2) * SR)); r = rate(d) if callable(rate) else np.full(int(d * SR), float(rate)); at = np.nonzero(g.random(len(r)) < r / SR)[0]
    for i in at:
        f = lo * (hi / lo) ** (g.random() ** tilt); R = 3 / f; dmp = .13 / R + .0072 * R ** -1.5; x = np.arange(int(min(5 / dmp, .16) * SR)) / SR
        y = np.sin(2 * np.pi * f * (x + g.random() * .14 * dmp * x * x)) * np.exp(-dmp * x) * g.random() ** 1.6 * (f / lo) ** -.2; n = min(40, len(y)); y[:n] *= np.arange(n) / n; o[i:i + len(y)] += y
    return o[:int(d * SR)]
def fountain(g, d, shape, p=1., rate=95):
    a = bubbles(g, rate, d, 640 * p, 4600 * p, 1.0); x = t(d); s = filt(g.standard_normal(len(x)), both(high(900 * p), low(4200 * p, 1)))
    grain = filt(np.abs(filt(g.standard_normal(len(x)), low(45))), low(45)); s *= grain / grain.max(); o = a / np.abs(a).max() + .10 * s / np.abs(s).max(); return o * smooth(shape, d)
def moving(g, d, centre, wide):                    # noise through a window that moves: 20 pictures a second, faded into one another
    n = int(d * SR); h = SR // 20; w = np.hanning(2 * h); o = np.zeros(n + 4 * h); z = g.standard_normal(n + 4 * h); f = np.maximum(np.fft.rfftfreq(4 * h, 1 / SR), 1)
    for i in range(0, n + 2 * h, h):
        c, b = centre(i / SR), wide(i / SR); s = z[i:i + 2 * h] * np.sqrt(w[:len(z[i:i + 2 * h])]); y = np.fft.irfft(np.fft.rfft(s, 4 * h) * np.exp(-.5 * (np.log2(f / c) / b) ** 2) * (300 / np.maximum(f, 300)) ** .5, 4 * h)[:2 * h] * np.sqrt(w); o[i:i + 2 * h] += y[:len(o[i:i + 2 * h])]
    return o[h:h + n]
def curve(*p): a, v = zip(*p); return lambda x: float(np.interp(x, a, v))
def sea(g, d, crest, p=1., big=1.):                      # rolls in dark, breaks, and draws back over the sand
    roll = moving(g, d, curve((0, 420 * p), (crest * .7, 700 * p), (crest, 2100 * p), (crest + .5, 1700 * p), (d, 1000 * p)), curve((0, .7), (crest, 1.6), (d, 1.1)))
    slow = 1 + .5 * filt(g.standard_normal(len(roll)), low(7)) / .017 * .5; roll *= np.clip(slow, .35, 1.8)
    roll *= smooth([(0, 0), (crest * .55, .22), (crest * .88, .62), (crest, 1), (crest + .3, .62), (crest + .9, .25), (d, 0)], d); roll /= np.abs(roll).max()
    foam = bubbles(g, lambda q: smooth([(0, 0), (crest * .8, 60), (crest, 1500 * big), (crest + .5, 900 * big), (crest + 1.2, 260), (d, 20)], q), d, 520 * p, 5200 * p, 1.1)
    foam = foam / np.abs(foam).max() * smooth([(0, 1), (crest + .5, 1), (d, 0)], d); return roll + .75 * foam
def ebb(g, d, p=1.):                                     # a little water runs back over the sand
    x = bubbles(g, lambda q: smooth([(0, 200), (q * .2, 1100), (q, 40)], q), d, 600 * p, 4600 * p, 1.1); return x / np.abs(x).max() * smooth([(0, 0), (d * .2, 1), (d, 0)], d)
def wind(g, d, shape, p=1.):                      # a gust: the air finds two hollows, and both rise and fall with it
    s = lambda k: curve(*[(a, 680 * p * k * (.72 + .5 * v)) for a, v in shape]); o = moving(g, d, s(1), lambda x: .24) + .45 * moving(g, d, s(1.9), lambda x: .2) + .25 * moving(g, d, s(.9), lambda x: .9)
    return o / np.abs(o).max() * smooth(shape, d) ** 1.4

# ---------- the room: a few early echoes from near walls, and a short dark tail. far = 0 beside you, 1 at the other end of the yard
def room(x, g, far=0., size=.34):
    if far: x = filt(x, low(5200 * (1 - far) + 1300 * far, 1)) * (1 - .45 * far)
    n = len(x) + int((size + .25) * SR); o = pad(x, n)
    for ms, a in ((11, .20), (17, .15), (26, .12), (37, .08)): add(o, a * (1 + far) * filt(x, low(3200, 1)), ms * g.normal(1, .04) / 1000)
    ln = size * (1 + .5 * far); tail = filt(g.standard_normal(int(ln * SR)), both(high(260), low(2400, 1))) * np.exp(-6.9 * t(ln) / ln); tail[:480] *= np.arange(480) / 480; tail /= np.sqrt((tail ** 2).sum())
    return o + (.16 + .34 * far) * pad(np.fft.irfft(np.fft.rfft(x, 2 * n) * np.fft.rfft(tail, 2 * n), 2 * n), n)

# ---------- what is played. Each line: second, what, how hard, how far away
D, T, M = 'dum', 'tak', 'mute'
def stick(f, body=0.): return ('wood', f, body)
HI, MID, LOG = stick(1180), stick(760, .25), stick(430, .9)
def seq(*l): return list(l)
def bounce(f, first, keep, v=1., body=0.):         # a stick falls on wood: each hop is shorter and softer than the last
    out, at, gap = [], 0., first
    while gap > .024 and len(out) < 16: out.append((at, stick(f * (1 + .02 * (len(out) % 3 - 1)), body), v, .12 * min(1, len(out) / 6))); at += gap; gap *= keep; v *= .5 + .5 * keep - .03
    return out
def roll(at, n, step, shape, far=.1): return [(at + i * step * (1 + .10 * (-1) ** i * .5), T, shape(i / (n - 1)), far) for i in range(n)]
AWAY = [(0, D, 1, 0), (.62, D, .78, .55), (1.30, D, .62, 1)]                                                           # three open strokes, each further off: you go in
SETS = {
 'courtyard': dict(gap=.78, end=seq((0, HI, .75, 0), (.19, D, 1, 0)), deep=seq(*AWAY, (.012, LOG, .30, 0)),
    shallow=seq((0, HI, .7, 0), (.105, stick(1420), .6, 0), (.21, HI, 1, 0), (.08, ('fountain', .75, [(0, 0), (.2, 1), (.75, 0)]), .38, .1)),
    **{'break': seq((0, D, .42, .3), (.05, ('fountain', 2.3, [(0, 0), (.35, 1), (1.3, .75), (2.3, 0)]), .8, .1))},
    salah=seq((0, D, .95, 0), (.30, MID, .9, 0), (.46, MID, 1, 0), (1.30, D, 1, 0), (1.60, MID, .95, 0), (1.76, MID, 1.05, 0), (.25, ('fountain', 2.5, [(0, 0), (.7, 1), (1.7, 1), (2.5, 0)]), .22, .2))),
 'duff': dict(gap=.76, end=seq((0, M, .7, 0), (.19, D, 1, 0)), deep=seq(*AWAY),
    shallow=seq((0, T, .8, 0), (.085, T, .5, 0), (.17, T, .6, 0), (.255, T, 1, 0)),
    **{'break': seq(*roll(0, 19, .058, lambda u: .18 + .62 * np.sin(np.pi * min(1, u * 1.05)) ** 1.3 * (1 - .35 * u)), (1.16, D, .62, .35))},   # a finger roll that swells, and lets go
    salah=seq((0, D, .95, 0), (.30, T, .85, 0), (.46, T, 1, 0), (1.30, D, 1, 0), (1.60, T, .9, 0), (1.76, T, 1.05, 0))),
 'wood': dict(gap=.70, end=seq((0, MID, .8, 0), (.19, stick(500, .7), 1, 0)), deep=seq((0, LOG, 1, 0), (.62, LOG, .78, .55), (1.30, LOG, .62, 1)),
    shallow=seq((0, HI, .75, 0), (.10, stick(1420), .55, 0), (.20, HI, 1, 0)),
    **{'break': bounce(900, .30, .78, 1, .2)},
    salah=seq((0, LOG, .95, 0), (.30, MID, .85, 0), (.46, MID, 1, 0), (1.30, LOG, 1, 0), (1.60, MID, .9, 0), (1.76, MID, 1.05, 0))),
 'shore': dict(gap=.80, end=seq((0, stick(880, .15), .7, .05), (.19, D, .9, .1), (.12, ('ebb', .95), .16, .1)), deep=seq(*AWAY, (.10, ('wind', 2.5, [(0, 0), (.5, .9), (1.0, .7), (1.5, 1), (2.5, 0)]), .08, .1)),
    shallow=seq((0, stick(1050, .1), .8, .05), (.11, stick(1290, .1), .65, .05), (.22, stick(1050, .1), 1, .05), (.16, ('ebb', .6), .14, .1)),
    **{'break': seq((0, ('sea', 3.0, .75), 1, .1))},                                                                  # a wave rolls in, and draws back
    salah=seq((0, D, .95, 0), (.30, MID, .9, 0), (.46, MID, 1, 0), (1.30, D, 1, 0), (1.60, MID, .95, 0), (1.76, MID, 1.05, 0), (.55, ('ebb', .9), .15, .1))),
}
def one(g, what, v, p=1.):
    if isinstance(what, str): return duff(g, what, min(v, 1.1), p)
    k = what[0]                                    # the large logs move less than the small pieces, or a phone's speaker would lose them first
    if k == 'wood': return wood(g, what[1] * p ** (1 if what[1] >= 700 else .75 if what[1] >= 480 else .55), min(v, 1.1), body=what[2])
    x = {'fountain': lambda: fountain(g, what[1], what[2], p), 'wind': lambda: wind(g, what[1], what[2], p), 'sea': lambda: sea(g, what[1], what[2], p), 'ebb': lambda: ebb(g, what[1], p)}[k](); return v * x / np.abs(x).max()
def dry(g, notes, p=1.):
    parts = [(max(0, at + g.normal(0, .003)) if at else 0, room(one(g, w, v, p), g, far)) for at, w, v, far in notes]      # no hand is a machine
    o = np.zeros(int(max(at * SR + len(x) for at, x in parts) + 10))
    for at, x in parts: add(o, x, at)
    return filt(o, both(high(70), low(8500)))

# ---------- how loud an ear finds it through a small speaker: the speaker's reach, the A curve, the mean of the loudest 125 and 400 ms
def speaker(f): f = np.maximum(f, 1); return 1 / np.sqrt(1 + (650 / f) ** 4) / np.sqrt(1 + (f / 11000) ** 4)
def acurve(f): f2 = np.maximum(f, 1) ** 2; return 12194**2 * f2**2 / ((f2 + 20.6**2) * np.sqrt((f2 + 107.7**2) * (f2 + 737.9**2)) * (f2 + 12194**2)) * 1.2589
def heard(x, spk=True):
    y = filt(np.concatenate([x, np.zeros(SR // 2)]), (lambda f: acurve(f) * speaker(f)) if spk else acurve) ** 2; c = np.concatenate([[0], np.cumsum(y)])
    return np.mean([10 * np.log10(max((c[w:] - c[:-w]).max() / w, 1e-12)) for w in (int(.125 * SR), int(.4 * SR))])
def level(x, want):                                # loud as an ear finds it, but never at the price of a clean sound: gains only, nothing is bent
    x = filt(x, high(90, 3)); x = x * 10 ** ((want - heard(x)) / 20); l = filt(x, low(330, 3)); k = min(1, .45 / np.abs(l).max()); return calm(x - (1 - k) * l, .84)
def calm(x, peak):                                 # a slow hand on the volume, at most 6 dB. What is left over turns the whole sound down
    h = 48; n = len(x) // h + 1; e = np.abs(pad(x, n * h)).reshape(n, h).max(1); need = np.minimum(1, peak / np.maximum(e, 1e-9)); base = min(1, need.min() * 2); need = np.minimum(1, need / base)
    m = np.array([need[i:i + 6].min() for i in range(n)]); g = m.copy(); rel = np.exp(-1 / 90)
    for i in range(1, n): g[i] = min(m[i], 1 - (1 - g[i - 1]) * rel)
    g = np.convolve(np.concatenate([[g[0]] * 3, g]), np.ones(4) / 4)[3:3 + n]; y = x * base * np.interp(np.arange(len(x)), (np.arange(n) + .5) * h, g); return y * min(1, peak * 1.04 / np.abs(y).max())
LOUD = dict(end=-18, deep=-17.5, shallow=-18, salah=-15.5); LOUD['break'] = -19.5
def finish(x):
    e = np.abs(x); k = np.nonzero(e > e.max() * 10 ** (-50 / 20))[0][-1] + 1; x = x[:k].copy(); n = min(k, int(.09 * SR)); x[-n:] *= .5 + .5 * np.cos(np.pi * np.arange(n) / n); x[:24] *= np.arange(24) / 24; return x
ORDER = ['courtyard', 'duff', 'wood', 'shore']      # the seeds hang on this order
def build(s, n=10):
    S = SETS[s]; o = {}
    for i, w in enumerate(('end', 'deep', 'shallow', 'break', 'salah')): 
        x = dry(np.random.default_rng([11, ORDER.index(s), i]), S[w], ratio(n))
        o[w] = level(x, LOUD[w] - 2)
    for w in ('deep', 'shallow', 'break'): y = np.zeros(max(len(o['end']), int(S['gap'] * SR) + len(o[w]))); add(y, o['end'], 0); add(y, o[w], S['gap']); o['end_' + w] = calm(y, .9)
    return o
def save(d, name, x):
    os.makedirs(d, exist_ok=True); p = f'{d}/{name}.wav'; q = np.clip(np.round(x * 32767 + np.random.default_rng(1).triangular(-1, 0, 1, len(x))), -32768, 32767).astype('<i2')
    with wave.open(p, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(q.tobytes())
    return p
def write(job):
    s, n, d = job; os.makedirs(d, exist_ok=True)
    for w, x in build(s, n).items():
        p = save(f'/tmp/struct-wav/{s}-{n}', w, finish(x))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-c:a', 'libvorbis', '-q:a', '5', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '1', f'{d}/struct_{w}.ogg'], check=True)
if __name__ == '__main__':
    a = sys.argv[1:]; H = os.path.dirname(os.path.abspath(__file__))
    jobs = [(s, n, f'{a[1]}/{s}-{n}') for s in SETS if s != 'wood' for n in STEPS] if a[0] == 'steps' else [(a[0], float(a[1]), f'{H}/sounds/{a[0]}')]
    with ProcessPoolExecutor() as ex: list(ex.map(write, jobs))
