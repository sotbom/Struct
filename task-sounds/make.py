"""Makes every sound of Struct from sums of sine waves and a little filtered noise. Nothing is sampled or copied.
   python3 make.py [out]   needs numpy and ffmpeg. Same input, same files."""
import sys, os, subprocess, wave
import numpy as np
SR = 48000
N = dict(D5=587.33, G5=783.99, A5=880.0, B5=987.77, D6=1174.66, E6=1318.51, G6=1567.98)   # one key for all, nothing below what a small speaker can play

def t(d): return np.arange(int(d * SR)) / SR
def rise(x, ms):                                   # a soft start: half a cosine, so nothing clicks
    n = max(1, int(ms * SR / 1000)); w = np.ones(len(x)); w[:n] = .5 - .5 * np.cos(np.pi * np.arange(n) / n); return x * w
def band(x, lo, hi, k=2):                          # gentle filter, done on the spectrum
    f = np.fft.rfftfreq(len(x) * 2, 1 / SR); h = 1 / (1 + (f / hi) ** (2 * k)) ** .5
    if lo: h = h / (1 + (lo / np.maximum(f, 1e-3)) ** (2 * k)) ** .5
    return np.fft.irfft(np.fft.rfft(x, len(x) * 2) * h)[:len(x)]
def noise(d, seed): return np.random.default_rng(seed).standard_normal(int(d * SR))
def room(x, wet, length, bright, seed=7):          # a small room: noise that dies away
    n = noise(length, seed) * np.exp(-6.9 * t(length) / length); n = rise(band(n, 350, bright), 12); n /= np.sqrt((n ** 2).sum())
    m = len(x) + len(n); return np.concatenate([x, np.zeros(len(n))]) + wet * np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(n, m), m)

# ---- three materials. v(frequency, how long it rings: 1 = usual, how soft its start is) -> samples
def glass(f, ring=1., soft=1.):
    d = 1.9 * ring + .3; x = t(d); out = 0
    for r, a, tau, det in [(1, 1, .52, .7), (2.003, .20, .30, .5), (3.01, .055, .14, 0), (5.42, .022, .05, 0)]:
        k = f * r
        if k > 9000: continue
        s = np.sin(2 * np.pi * k * x) + (.55 * np.sin(2 * np.pi * (k + det) * x + .6) if det else 0)
        out = out + a * s / (1.55 if det else 1) * np.exp(-x / (tau * ring))
    return rise(out, 9 * soft)
def wood(f, ring=1., soft=1.):
    d = .9 * ring + .1; x = t(d); out = 0
    for r, a, tau in [(1, 1, .15), (2.0, .10, .09), (3.93, .17, .04), (9.2, .035, .012)]:
        if f * r > 9000: continue
        out = out + a * np.sin(2 * np.pi * f * r * x) * np.exp(-x / (tau * ring if r < 3 else tau))
    tap = band(noise(d, int(f)), 500, 1900) * np.exp(-x / .007); return rise(out + .35 * tap, 3 * soft)
def water(f, ring=1., soft=1., way=1):             # a drop: the note slides up while it fades, as an air bubble under water does. way=-1 slides down
    d = .7 * ring + .1; x = t(d); g = .16 * ring
    def drop(f0, up, tau): fr = f0 * (1 + up * (1 - np.exp(-x / g))) if way > 0 else f0 * (1 + up * np.exp(-x / g)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-x / tau)
    a = drop(f * .88, .24, .13 * ring) + .16 * drop(f * 1.76, .28, .05 * ring); b = np.zeros(len(x)); k = int(.052 * SR)
    b[k:] = (drop(f * 1.18, .22, .045 * ring))[:-k]; return rise(a, 6 * soft) + .22 * rise(b, 2)

# ---- one grammar for all sets. (when, note, how loud, how long it rings, how soft)
SAY = {
 'end':     [(0, 'D6', .8, .8, 1), (.17, 'G5', 1, 1, 1.2)],                                                       # two steps down: closed
 'deep':    [(0, 'D5', 1, 1.7, 5), (.06, 'A5', .7, 1.6, 6), (.12, 'D6', .32, 1.4, 7)],                             # one low, long sound: go under
 'shallow': [(0, 'E6', .9, .5, .7), (.12, 'G6', 1, .6, .7)],                                                      # two quick, light steps up
 'break':   [(0, 'B5', .85, .8, 2), (.34, 'D6', 1, .8, 2), (.74, 'B5', .75, 1, 2)],                               # out and back, like a hammock
 'salah':   [(0, 'G5', .85, 1, 1.5), (.36, 'D6', 1, 1.2, 1.5), (1.55, 'G5', .95, 1, 1.5), (1.91, 'D6', 1.1, 1.4, 1.5)],  # a rising call, twice
}
SETS = {   # voice, room (wet, seconds, bright), when the next sound follows an ending
 'glass': (glass, (.30, .9, 4200), .92),
 'wood':  (wood,  (.22, .35, 3200), .74),
 'water': (water, (.42, 1.0, 3800), .80),
}
OWN = {    # where a material says the same thing better in its own way
 ('wood', 'deep'):  [(0, 'D5', 1, 2.4, 2), (.015, 'A5', .5, 2.0, 2), (.46, 'D5', .6, 2.8, 3), (.475, 'A5', .3, 2.4, 3)],   # a log drum, and its echo
 ('water', 'end'):  [(0, 'D6', .8, .8, 1, -1), (.17, 'G5', 1, 1.1, 1.2, -1)],                                            # drops that slide down
 ('water', 'deep'): [(0, 'D5', 1, 2.6, 2), (.05, 'A5', .6, 2.4, 3)],                                                    # one large drop
}

def place(parts, tail=.4):
    n = int(max(at * SR + len(x) for at, x in parts) + tail * SR); o = np.zeros(n)
    for at, x in parts: i = int(at * SR); o[i:i + len(x)] += x
    return o
# how loud an ear finds it through a small speaker: the speaker's reach, then the A curve, then the loudest 400 ms
def heard(x):
    x = np.concatenate([x, np.zeros(SR // 2)]); f = np.fft.rfftfreq(len(x), 1 / SR); f2 = np.maximum(f, 1) ** 2
    A = 12194**2 * f2**2 / ((f2 + 20.6**2) * np.sqrt((f2 + 107.7**2) * (f2 + 737.9**2)) * (f2 + 12194**2)) * 1.2589
    y = np.fft.irfft(np.fft.rfft(x) * A * speaker(f), len(x)) ** 2; c = np.concatenate([[0], np.cumsum(y)]); w = int(.4 * SR)
    return 10 * np.log10(max((c[w:] - c[:-w]).max() / w, 1e-12))
def speaker(f): f = np.maximum(f, 1); return 1 / np.sqrt(1 + (650 / f) ** 4) / np.sqrt(1 + (f / 11000) ** 4)
LOUD = dict(end=-20, deep=-19, shallow=-20, salah=-17.5); LOUD['break'] = -20.5

def finish(x):                                     # cut where it can no longer be heard, and fade out to nothing
    e = np.abs(x); k = np.nonzero(e > e.max() * 10 ** (-54 / 20))[0][-1] + 1; x = x[:k].copy(); n = int(.12 * SR); x[-n:] *= .5 + .5 * np.cos(np.pi * np.arange(n) / n); return x
def build(s):
    v, (wet, ln, br), gap = SETS[s]; dry = {}
    for w, notes in SAY.items():
        x = place([(at, a * v(N[n], r, *q)) for at, n, a, r, *q in OWN.get((s, w), notes)]); x = band(room(x, wet, ln, br), 160, 7000); dry[w] = x * 10 ** ((LOUD[w] - heard(x)) / 20)
    out = {w: x for w, x in dry.items()}
    for w in ('deep', 'shallow', 'break'): out['end_' + w] = place([(0, dry['end']), (gap, dry[w])], 0)
    top = max(np.abs(x).max() for x in out.values()); k = min(1, 10 ** (-3 / 20) / top)
    if k < 1: print(s, 'whole set lowered by %.1f dB' % (20 * np.log10(k)))
    return {w: finish(x * k) for w, x in out.items()}
def save(d, name, x):
    os.makedirs(d, exist_ok=True); p = f'{d}/{name}.wav'
    q = np.clip(np.round(x * 32767 + np.random.default_rng(1).triangular(-1, 0, 1, len(x))), -32768, 32767).astype('<i2')
    with wave.open(p, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(q.tobytes())
    return p
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sounds')
    for s in SETS:
        for w, x in build(s).items():
            p = save(f'/tmp/struct-wav/{s}', w, x); os.makedirs(f'{out}/{s}', exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-c:a', 'libvorbis', '-q:a', '5', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '1', f'{out}/{s}/struct_{w}.ogg'], check=True)
