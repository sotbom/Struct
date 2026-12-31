# Task sounds

Three sets of sounds for Struct, for the end of a task, deep work, shallow work, a break and the Salah reminder. `page/` is the page to listen to them, `sounds/` holds the files for Android, and `BUILD.md` says how to build them in.

- `python3 make.py` makes the sounds (numpy, ffmpeg), `python3 measure.py` measures them, `python3 pack.py` puts them into the page.
- `look/shots.js` opens the page in a real browser (GitHub Actions, task-sounds.yml).
