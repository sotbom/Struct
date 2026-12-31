"""Puts the finished sound files and the notes they are made of into the listening page: python3 pack.py"""
import os, json, base64, math
from make import SETS, SAY, OWN, N
H = os.path.dirname(os.path.abspath(__file__)); D = {}
for s in SETS:
    D[s] = dict(gap=SETS[s][2], notes={w: [[at, round(math.log2(N[n]), 3), a, r] for at, n, a, r, *_ in OWN.get((s, w), SAY[w])] for w in SAY},
                files={f[7:-4]: base64.b64encode(open(f'{H}/sounds/{s}/{f}', 'rb').read()).decode() for f in sorted(os.listdir(f'{H}/sounds/{s}'))})
open(f'{H}/page/sounds.js', 'w').write('/* made by pack.py from the .ogg files that go into the app */\nconst SOUNDS = ' + json.dumps(D).replace('}, "', '},\n"') + ';\n')
