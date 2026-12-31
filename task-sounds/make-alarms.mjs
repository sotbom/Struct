/* The sounds of the alarms, from the same dry wood and the same six settings as the task sounds. Needs ffmpeg.
     node alarms.mjs SYNTH OUT pitch=5 softness=6 damping=5 hollow=5 space=4 pace=5
   SYNTH: task-sounds/page/synth.js, the code that the listening page plays. OUT gets the .ogg files for the app and the .mp3 files for the page.
     wake    a knock that comes closer: far and soft at first, a little fuller each time, for 48 seconds. The app plays it again until you're up
     ready   quick steps that end in a knock, twice: time to get going
     errand  two knocks, once
     habit   one soft tap */
import fs from 'fs'; import vm from 'vm'; import { execFileSync } from 'child_process';
const [src, out, ...sets] = process.argv.slice(2), code = fs.readFileSync(src, 'utf8'), at_ = 'root.Wood = { '; if (!code.includes(at_)) throw Error('synth.js has changed: it must hand out place, finish and LOUD');
vm.runInThisContext(code.replace(at_, at_ + 'place, finish, LOUD, ')); const W = globalThis.Wood, SR = W.SR, WORDS = { softness: 'soft', damping: 'damp', deep: 'carry' }, p = { ...W.START };
for (const a of sets) { const [k, v] = a.split('='), q = WORDS[k] ?? k; if (!(q in W.START) || !(+v >= 0 && +v <= 12)) throw Error('unknown setting ' + a); p[q] = +v; }
const HI = [1180, 0], MID = [760, .25], LOG = [430, .9];
function wake() { // each knock is a few strokes. Over 17 of them it comes nearer, harder and closer together, and small answers join in. Never a sudden jump
  const o = []; let at = .25; const n = 17; for (let i = 0; i < n; i++) { const u = i / (n - 1), far = Math.max(0, 1 - u * 1.35), v = .16 + .84 * u ** 1.25, k = i % 2 ? [[0, LOG, .86], [.27, MID, .8]] : [[0, LOG, 1], [.27, LOG, .82]];
    if (u > .3) k.push([.54, MID, .7]); if (u > .55) k.push([.405, MID, .5], [.81, LOG, .95]); if (u > .78) k.push([1.08, HI, .55], [1.215, HI, .5], [1.35, LOG, .9]); k.forEach(([d, w, a]) => o.push([at + d * T, w, v * a, far])); at += 3.3 - .75 * u; } return [o, at]; }
const T = 2 ** ((5 - p.pace) * .16), steps = [[0, HI, .55, .1], [.13, HI, .5, .1], [.26, HI, .65, .05], [.39, MID, .8, 0], [.65, LOG, 1, 0]], t = l => [l.map(([a, ...r]) => [a * T, ...r])];
const ALL = { wake: [wake, 1], ready: [() => t([...steps, ...steps.map(([a, w, v, d]) => [a + 1.35, w, Math.min(1, v * 1.12), d])]), 0], errand: [() => t([[0, LOG, .9, 0], [.27, MID, 1, 0]]), -.5], habit: [() => t([[0, MID, .7, .1]]), -3.5] }; // the number: louder or softer than a task's end, in dB
fs.mkdirSync(out, { recursive: true });
Object.entries(ALL).forEach(([name, [f, db]], i) => {
  const g = W.dice(7100 + i), [hits, end] = f(); W.LOUD[name] = db; const up = p.lift && name in W.AIM ? 1 : 0, q = W.reach(p, up), x0 = W.level(W.place(g, hits.map(([at, w, v, d]) => [at, W.knock(g, w, Math.min(v, 1.1), q), d]), q), name, up, up); let x = end ? new Float32Array(Math.round(end * SR)) : W.finish(x0);
  if (end) for (let k = 0; k < x.length; k++) x[k] = (x0[k] || 0) * 10 ** ((-14 + 14 * Math.min(1, k / SR / 30)) / 20) * Math.min(1, (x.length - k) / 2400); // it really starts far away: 14 dB softer, and full after 30 seconds
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (!(m > .01 && m < .95)) throw Error(name + ' has a peak of ' + m); console.log(name, (x.length / SR).toFixed(2) + ' s', 'peak', m.toFixed(2));
  const pack = (args, file) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', '-', ...args, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', `${out}/${file}`], { input: Buffer.from(x.buffer) });
  pack(['-c:a', 'libvorbis', '-q:a', end ? '3' : '6', '-serial_offset', '1'], `struct_${name}.ogg`); pack(['-c:a', 'libmp3lame', '-b:a', end ? '64k' : '96k'], `${name}.mp3`);
});
fs.writeFileSync(`${out}/settings.txt`, Object.entries(p).map(([k, v]) => `${k}=${v}`).join(' ') + '\n');
