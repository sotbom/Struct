# Task sounds

Four sets of sounds for Struct, made of the sea, wind, a fountain, a duff and dry wood, for the end of a task, deep work, shallow work, a break and the Salah reminder. `page/` is the page to listen to them, `sounds/` holds the files for Android, and `BUILD.md` says how to build them in.

- `node make-wood.mjs pitch=3 softness=9 damping=9 hollow=8 space=4 pace=5` makes the final files of the wood, the set that was chosen. `page/synth.js` is where the wood is made, for the page and for the files. `node check-wood.mjs` checks it, `python3 measure-wood.py` measures the finished files, `node make-alarms.mjs` makes the alarm sounds.
- `python3 make.py steps DIR` makes the other three sets at 12 pitches. Then `python3 measure.py DIR` measures them and `python3 pack.py DIR` puts them into the page. Only some pitches are kept here, for the check.
- `look/shots.js` opens the page in a real browser (GitHub Actions, task-sounds.yml).
- `round-1/` holds the first sets, which were turned down.
