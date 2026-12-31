"""Puts the finished sound files and what is played in them into the listening page: python3 pack.py DIR, as made by make.py steps DIR"""
import os, sys, json, base64, math
from make import SETS
H = os.path.dirname(os.path.abspath(__file__)); D = {}
def mark(n):   # second, kind, height from 0 (low) to 1, how hard, how far, how long
    at, w, v, far = n
    if w in ('dum', 'tak', 'mute'): return [at, w, dict(dum=0, mute=.35, tak=.8)[w], v, far, 0]
    if w[0] == 'wood': return [round(at, 3), 'wood', round(math.log2(w[1] / 400) / 1.9, 2), round(v, 2), round(far, 2), 0]
    return [at, w[0], 0, v, far, w[1]]
src = sys.argv[1]
for s, S in SETS.items(): D[s] = dict(gap=S['gap'], notes={w: [mark(n) for n in sorted(S[w], key=lambda n: n[0]) if n[0] != .012] for w in ('end', 'deep', 'shallow', 'break', 'salah')})
open(f'{H}/page/sounds.js', 'w').write('/* made by pack.py: what is played in each set. The sounds themselves are in p/, one file for each set and pitch */\nconst SOUNDS = ' + json.dumps(D).replace('}, "', '},\n"') + ';\n')
os.makedirs(f'{H}/page/p', exist_ok=True)
for d in sorted(os.listdir(src)): open(f'{H}/page/p/{d}.json', 'w').write(json.dumps({f[7:-4]: base64.b64encode(open(f'{src}/{d}/{f}', 'rb').read()).decode() for f in sorted(os.listdir(f'{src}/{d}'))}))
