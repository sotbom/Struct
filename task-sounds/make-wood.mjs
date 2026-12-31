// The final files of the wood, made by the same code that the listening page plays, into sounds/wood:
//   node make-wood.mjs pitch=5 soft=6 damp=5 hollow=5 space=4 pace=5        (what is left out stays at the start value)
// deep=1 to 3 is the louder deep work sound (carry). On the page the words are: pitch, softness (soft), damping (damp), hollow, space, pace. Needs ffmpeg.
import './page/synth.js'; import { execFileSync } from 'child_process'; import { mkdirSync, writeFileSync } from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const WORDS = { softness: 'soft', damping: 'damp', deep: 'carry' }, set = {}; for (const a of process.argv.slice(2)) { const [k, v] = a.split('='), q = WORDS[k] ?? k; if (!(q in Wood.START) || !(+v >= 0 && +v <= 12)) throw Error('unknown setting ' + a); set[q] = +v; }
const out = process.env.OUT || path.join(path.dirname(fileURLToPath(import.meta.url)), 'sounds/wood'); mkdirSync(out, { recursive: true });
for (const n of [...Wood.NAMES, 'end_deep', 'end_shallow', 'end_break']) { const x = Wood.make(n, set); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '6', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-serial_offset', '1', `${out}/struct_${n}.ogg`], { input: Buffer.from(x.buffer) }); }
writeFileSync(`${out}/settings.txt`, Object.entries({ ...Wood.START, ...set }).map(([k, v]) => `${k}=${v}`).join(' ') + '\n');
