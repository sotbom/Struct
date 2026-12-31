"""The sounds of the alarms, from the same dry wood as the task sounds (task-sounds/make.py makes every stroke, nothing is sampled).
   python3 alarms.py MAKE_DIR NUMBER OUT     MAKE_DIR: the folder of task-sounds/make.py, NUMBER: the pitch the user picks, as there
Four ways to be called, each like something a hand does to a door or a table:
   wake    a knock that comes closer: far and soft at first, a little fuller each time, for 48 seconds. The app plays it again until you're up
   ready   quick steps that end in a knock, twice: time to get going
   errand  two knocks, once
   habit   one soft tap
"""
import sys, os, subprocess
sys.path.insert(0, sys.argv[1]); import numpy as np, make as M
MID, LOG, HI = M.MID, M.LOG, M.HI; SR = M.SR
def wake():
    """each knock is a few strokes. Over 16 of them it comes nearer (far 1 to 0), harder and closer together, and small answers join in. Never a sudden jump"""
    out, at, n = [], .25, 17
    for i in range(n):
        u = i / (n - 1); far = max(0, 1 - u * 1.35); v = .16 + .84 * u ** 1.25
        k = [(0, LOG, 1.), (.27, LOG, .82)] if i % 2 == 0 else [(0, LOG, .86), (.27, MID, .8)]
        if u > .3: k += [(.54, MID, .7)]
        if u > .55: k += [(.405, MID, .5), (.81, LOG, .95)]
        if u > .78: k += [(1.08, HI, .55), (1.215, HI, .5), (1.35, LOG, .9)]
        out += [(at + d, w, v * a, far) for d, w, a in k]; at += 3.3 - .75 * u
    return out, at
def ready(): s = [(0, HI, .55, .1), (.13, HI, .5, .1), (.26, HI, .65, .05), (.39, MID, .8, 0), (.65, LOG, 1., 0)]; return s + [(a + 1.35, w, min(1, v * 1.12), f) for a, w, v, f in s], None
def errand(): return [(0, LOG, .9, 0), (.27, MID, 1., 0)], None
def habit(): return [(0, MID, .7, .1)], None
LOUD = dict(wake=-13.5, ready=-15.5, errand=-17.5, habit=-20.5)     # what an ear finds at the loudest moment, on a small speaker
if __name__ == '__main__':
    n, out = float(sys.argv[2]), sys.argv[3]; os.makedirs(out, exist_ok=True)
    for i, (name, f) in enumerate(dict(wake=wake, ready=ready, errand=errand, habit=habit).items()):
        notes, end = f(); x = M.dry(np.random.default_rng([71, i]), notes, M.ratio(n))
        for q in range(4): g = 10 ** ((LOUD[name] - M.heard(x)) / 20); x = M.warm(x * g, 1.15) if q else x * g
        x = x if end else M.finish(x)
        if end: x = M.pad(x, int(end * SR)); x *= 10 ** (np.interp(np.arange(len(x)) / SR, [0, 34], [-24, 0]) / 20)     # it really starts far away: 24 dB softer, and full after 34 seconds
        p = M.save('/tmp/struct-wav/alarms', name, x); print(name, round(len(x) / SR, 2), 's peak', round(float(np.abs(x).max()), 2), 'heard', round(M.heard(x), 1))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-c:a', 'libvorbis', '-q:a', '3', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '1', f'{out}/struct_{name}.ogg'], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-c:a', 'libmp3lame', '-b:a', '64k' if end else '96k', '-map_metadata', '-1', f'{out}/{name}.mp3'], check=True)
