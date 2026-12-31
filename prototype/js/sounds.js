/* ---------- the sounds: which one plays for what, your own files, and playing them ----------
   Every sound is Struct's own wood clack, nothing, or a part of a file of yours. A file is copied into the app the moment it's picked, so moving or
   deleting the original changes nothing. If a file can't be played after all, the wood clack plays instead. Waking up is never silent.

   SET.vol: { al, ta }, 0 to 200. 100 is the sound as it is, and past it js/loud.js makes it louder without tearing. SET.loud: which slider has shown its precaution.
   SET.snd[key]: { k: 'wood' } | { k: 'none' } | { k: 'file', f: id, at: seconds, len: seconds, 0 is to the end }
   A file: { id, n: name, dur, pk: 40 loudness values a second (0 to 255), lv: its loudness, blob } */
const SOUNDS = {
  wake: { n: 'Wake up', g: 'al', wood: 'Far away at first, then closer', lens: [30, 60, 0], len: 0, loop: 1, must: 1 },
  ready: { n: 'Get ready', g: 'al', wood: 'Quick steps and a knock', lens: [5, 10, 30], len: 10 },
  errand: { n: 'Errand', g: 'al', wood: 'Two knocks', lens: [5, 10, 30], len: 5 },
  habit: { n: 'Habit', g: 'al', wood: 'One soft tap', lens: [5, 10, 30], len: 5 },
  adhaan: { n: 'At the adhaan', g: 'sa', lens: [30, 60, 0], len: 0, def: 'none' }, // off until you pick something: your mosque already calls
  last: { n: 'Before its time ends', g: 'sa', wood: 'Steady knocks', file: 'salah', lens: [5, 10, 30], len: 10 },
  call: { n: 'After “I’ll pray later”', g: 'sa', wood: 'Steady knocks', file: 'salah', lens: [5, 10, 30], len: 10 },
  end: { n: 'A task ends', g: 'ta', wood: 'A short clack', lens: [2, 5, 10], len: 2 },
  deep: { n: 'Deep work begins', g: 'ta', wood: 'Low and slow', lens: [2, 5, 10], len: 5 },
  shallow: { n: 'Shallow work begins', g: 'ta', wood: 'Short and light', lens: [2, 5, 10], len: 5 },
  break: { n: 'A break begins', g: 'ta', wood: 'Loose and easy', lens: [2, 5, 10], len: 5 }
};
const SKEYS = Object.keys(SOUNDS), RULES = { meet: 'push', hush: true, last: 10, wait: true, again: 5, silAl: true, silSa: true, silTa: false }, RISE = 30;
/* everything the settings keep that no older switch keeps already */
const SET = { snd: {}, vol: { al: 100, ta: 100 }, loud: {}, scale: 2, rule: { ...RULES }, phone: {}, bub: true };
{ let o = null; try { o = JSON.parse(store('dw-set') || 'null'); } catch {} if (o) { if (o.scale === 2) { Object.assign(SET.vol, o.vol); Object.assign(SET.loud, o.loud); } /* before, 100 was the top. Now it's the middle */ Object.assign(SET.rule, o.rule); Object.assign(SET.snd, o.snd); Object.assign(SET.phone, o.phone); SET.bub = o.bub !== false; SET.pulled = !!o.pulled; } for (const k of SKEYS) SET.snd[k] ??= { k: SOUNDS[k].def || 'wood' }; }
/* In the app the phone itself plays and rings, also while this page is closed. So it gets every choice, and a copy of each of your files */
const APP = typeof globalThis.Shell === 'object' && typeof Shell.choices === 'function' ? Shell : null;
const appTell = () => APP && filesReady().then(() => APP.choices(JSON.stringify({ vol: SET.vol, rule: SET.rule, snd: Object.fromEntries(SKEYS.map(k => { const q = SET.snd[k], r = fileOf(k); return [k, r ? { k: 'file', f: r.id, at: q.at, len: q.len, dur: r.dur, lv: r.lv, peak: peakOf(r) } : { k: q.k === 'file' ? 'wood' : q.k }]; })) })));
async function appSend(r) {
  const N = 3 * 2 ** 18, size = r.blob.size; for (let i = 0; i < size; i += N) { const b = new Uint8Array(await r.blob.slice(i, i + N).arrayBuffer()); let t = ''; for (let j = 0; j < b.length; j += 32768) t += String.fromCharCode.apply(null, b.subarray(j, j + 32768)); const e = APP.file(r.id, i === 0, i + N >= size, btoa(t)); if (e) throw new Error(e === 'full' ? 'Your phone has no room for that file.' : 'That file can’t be played. MP3, M4A, OGG, WAV and FLAC work.'); if (i % (N * 4) === 0) await wait(0); }
}
/* what the app lacks or has too much, once the page has opened */
async function appFiles() { if (!APP) return; await filesReady(); const l = JSON.parse(APP.files()); if (filesIn.ok) for (const id of l) if (!FILES.has(id)) APP.drop(id); for (const r of FILES.values()) if (!l.includes(r.id)) await appSend(r).catch(() => {}); appTell(); }
const setKeep = () => { store('dw-set', JSON.stringify(SET)); appTell(); }, pctOf = k => SET.vol[SOUNDS[k].g === 'ta' ? 'ta' : 'al'];

/* ---------- your files ---------- */
const FILES = new Map(); let filesIn = null;
const idb = (mode, f) => new Promise((ok, no) => { const o = indexedDB.open('struct', 1); o.onupgradeneeded = () => o.result.createObjectStore('sounds', { keyPath: 'id' }); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('sounds', mode), r = f(t.objectStore('sounds')); t.oncomplete = () => { ok(r.result); o.result.close(); }; t.onerror = t.onabort = () => { no(t.error); o.result.close(); }; }; });
const filesReady = () => filesIn ??= (async () => { try { for (const f of await idb('readonly', s => s.getAll())) FILES.set(f.id, f); filesIn.ok = true; } catch {} for (const k of SKEYS) { const q = SET.snd[k]; if (q.k === 'file' && !FILES.has(q.f)) SET.snd[k] = { k: 'wood', lost: q.n }; } })();
const fileOf = k => SET.snd[k].k === 'file' ? FILES.get(SET.snd[k].f) : null, usedBy = id => SKEYS.filter(k => SET.snd[k].f === id);
const BIG = 60 * 1048576, minSec = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/* a new file: can it be played, how long is it, how loud, and what does it look like. Whatever fails is said in words, and nothing changes */
async function fileAdd(f) {
  if (f.size > BIG) throw new Error('That file is over 60 MB. A shorter one works better here.'); const url = URL.createObjectURL(f), a = new Audio();
  let dur = await new Promise(ok => { const t = setTimeout(() => ok(-1), 9000), end = v => { clearTimeout(t); ok(v); }; a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(-1); a.src = url; }); URL.revokeObjectURL(url);
  if (dur < 0) throw new Error('That file can’t be played. MP3, M4A, OGG, WAV and FLAC work.'); let pk = null, lv = .16;
  if (!(Number.isFinite(dur) && dur > 1200)) try { // a low rate is enough to see it and to measure it, and it keeps a long song small in memory
    const C = globalThis.OfflineAudioContext || webkitOfflineAudioContext, b = await new C(1, 1, 8000).decodeAudioData(await f.arrayBuffer()), l = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)), w = b.sampleRate / 40, n = Math.ceil(b.length / w), e = []; if (!Number.isFinite(dur)) dur = b.duration; pk = new Uint8Array(n);
    for (let i = 0; i < n; i++) { let m = 0, s = 0, c = 0; for (const d of l) for (let j = Math.floor(i * w), z = Math.min(d.length, Math.floor((i + 1) * w)); j < z; j++) { const v = Math.abs(d[j]); if (v > m) m = v; s += v * v; c++; } pk[i] = Math.min(255, Math.round(m * 255)); e.push(c ? s / c : 0); if (i % 4000 === 3999) await wait(0); }
    let s = 0, top = 0; const W = Math.min(80, n); e.forEach((v, i) => { s += v; if (i >= W) s -= e[i - W]; top = Math.max(top, s / W); }); lv = Math.max(.01, Math.sqrt(top)); // the loudest two seconds
  } catch { if (!Number.isFinite(dur)) throw new Error('That file can’t be played. MP3, M4A, OGG, WAV and FLAC work.'); }
  if (dur < .15) throw new Error('That file has no sound in it.');
  const r = { id: 'f' + Date.now().toString(36), n: f.name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim() || 'My sound', dur, pk, lv, blob: new Blob([f], { type: f.type }) }; if (APP) await appSend(r); FILES.set(r.id, r); try { await idb('readwrite', s => s.put(r)); } catch { r.loose = true; } return r;
}
const fileDrop = r => { FILES.delete(r.id); APP?.drop(r.id); idb('readwrite', s => s.delete(r.id)).catch(() => {}); }, fileBack = r => { FILES.set(r.id, r); if (APP) appSend(r).then(appTell, () => {}); idb('readwrite', s => s.put(r)).catch(() => {}); };
/* the part that a sound begins with: where the file first gets loud, without the silence in front of it */
const firstPart = (r, k) => { const S0 = SOUNDS[k], i = r.pk ? r.pk.findIndex(v => v > 22) : 0, at = i > 8 ? Math.floor((i - 2) / 4) / 10 : 0, len = S0.len; return { k: 'file', f: r.id, n: r.n, at: len && r.dur <= len ? 0 : Math.min(at, Math.max(0, r.dur - (len || 5))), len }; };

/* ---------- playing ----------
   One at a time. keys: one sound, or two in a row, like the end of a task and the start of the next. The phone plays these from its own service */
const PLAY = { me: null, c: null }, WOOD = new Map(), LOUDER = new Map(), EVEN = .11; // EVEN: how loud a file of your own is made, measured against the clacks
const ctx_ = () => { const c = PLAY.c ??= new (globalThis.AudioContext || webkitAudioContext)(); if (c.state !== 'running') c.resume?.().catch(() => {}); return c; };
const woodOf = n => { if (!WOOD.has(n)) WOOD.set(n, (async () => { const r = await fetch(`sound/${n}.mp3`); if (!r.ok) throw 0; const C = globalThis.OfflineAudioContext || webkitOfflineAudioContext; return new C(1, 1, 48000).decodeAudioData(await r.arrayBuffer()); })().catch(e => { WOOD.delete(n); throw e; })); return WOOD.get(n); }; // in the phone these are res/raw
/* a clack at this percent. Up to 100 it's the file itself, turned down. Past it, new samples, worked out once and kept */
async function clackAt(n, p) { const b = await woodOf(n); if (p <= 100) return b; const k = n + p; if (!LOUDER.has(k)) { if (LOUDER.size > 40) LOUDER.clear(); const y = Loud.clack(b.getChannelData(0), b.sampleRate, p, n), o = ctx_().createBuffer(1, y.length, b.sampleRate); o.copyToChannel(y, 0); LOUDER.set(k, o); } return LOUDER.get(k); }
const peakOf = r => r.peak ??= r.pk ? Math.max(...r.pk) / 255 : 1, fileGain = (r, p) => Loud.own(p, Math.min(1, EVEN / r.lv), peakOf(r)), lenOf = (q, r) => { const l = r.dur - q.at; return q.len ? Math.min(q.len, l) : l; };
/* one voice: something that plays, with its own loudness that never jumps */
function voice(src) { const c = ctx_(), g = c.createGain(); g.gain.value = 0; src.connect(g).connect(c.destination); return { g, to: (v, t = .015) => g.gain.setTargetAtTime(v, c.currentTime, t) }; }
function sndStop(slow = 180) { const p = PLAY.me; if (!p) return; PLAY.me = null; clearInterval(p.T); p.end?.(false); p.quiet?.(slow / 1000); }
function sndPlay(keys, o = {}) { // o: loop, rise (seconds until it is at full strength), step(share played, seconds into the file, key), end(true when it ended by itself)
  sndStop(90); const p = PLAY.me = { end: o.end }, wood = k => SET.snd[k].k === 'wood'; let l = [].concat(keys), i = 0; if (l.length === 2 && l[0] === 'end' && l.every(wood)) l = ['end+' + l[1]]; // made to meet, so they come as one file
  const next = () => { if (PLAY.me !== p) return; clearInterval(p.T); p.quiet?.(.02); p.quiet = p.live = null; if (i >= l.length) { PLAY.me = null; o.end?.(true); return; } one(l[i++]); };
  const one = (id, plain) => { const [k, k2] = id.split('+'), q = plain ? { k: 'wood' } : SET.snd[k], r = q.k === 'file' && FILES.get(q.f); if (q.k === 'none') return next(); (r ? file(k, q, r) : clacks(k2 || k, k2 ? 'end_' + k2 : SOUNDS[k].file || k)).catch(() => { if (PLAY.me === p) r ? one(k, true) : next(); }); }; // a file that can't be played gives way to the wood
  async function clacks(k, n) {
    let v = null, pos = 0, t0 = 0, pct = 0, want = 0, busy = false; const c = ctx_();
    const put = async () => { if (busy) return; busy = true; do { pct = want; const b = await clackAt(n, pct); if (PLAY.me !== p) return; const s = c.createBufferSource(), w = voice(s); s.buffer = b; s.loop = !!o.loop; if (v) pos = (c.currentTime - t0) % b.duration; t0 = c.currentTime - pos; s.start(0, pos); if (v) { const u = v; u.to(0, .02); u.s.stop(c.currentTime + .15); w.to(Loud.gain(Math.min(100, pct)), .02); } else w.g.gain.setValueAtTime(Loud.gain(Math.min(100, pct)), c.currentTime); v = w; v.s = s; v.d = b.duration; } while (want !== pct); busy = false; };
    want = pctOf(k); await put(); if (PLAY.me !== p) return; p.quiet = t => { v.to(0, t / 3); v.s.stop(c.currentTime + t * 2); };
    p.live = () => { want = pctOf(k); if (want === pct) return; if (want <= 100 && pct <= 100) { pct = want; v.to(Loud.gain(pct)); } else put(); }; // louder or softer while it plays: the new one takes over where the old one is
    p.T = setInterval(() => { if (PLAY.me !== p) return clearInterval(p.T); const t = c.currentTime - t0; o.step?.(o.loop ? t % v.d / v.d : Math.min(1, t / v.d), t % v.d, k); if (!o.loop && t >= v.d) next(); }, 33);
  }
  async function file(k, q, r) {
    const a = new Audio(), url = URL.createObjectURL(r.blob), at = q.at, D = lenOf(q, r), c = ctx_(); let dead = null; const bad = new Promise((_, no) => { a.onerror = () => no(0); }); a.src = url; if (at) a.currentTime = at; const w = voice(c.createMediaElementSource(a));
    p.quiet = t => { if (dead) return; dead = 1; w.to(0, t / 3); setTimeout(() => { a.pause(); URL.revokeObjectURL(url); }, t * 1000 + 60); }; try { await Promise.race([a.play(), bad]); } catch (e) { dead = 1; URL.revokeObjectURL(url); throw e; } if (PLAY.me !== p) return p.quiet?.(.02), a.pause(); const t0 = performance.now();
    const step = () => { if (PLAY.me !== p) return clearInterval(p.T); const t = a.currentTime - at, u = o.rise ? Math.min(1, .12 + .88 * (performance.now() - t0) / 1000 / o.rise) : 1, out = Math.min(1, Math.max(0, (D - t) / Math.min(.6, D / 4))); w.to(fileGain(r, pctOf(k)) * u * out); o.step?.(Math.min(1, t / D), a.currentTime, k); if (a.ended || t >= D - .01) { if (o.loop) { a.currentTime = at; if (a.paused) a.play().catch(() => {}); } else next(); } }; step(); p.T = setInterval(step, 33);
  }
  next(); return PLAY.me === p ? p : null;
}
/* what is told about a choice, in a few words */
const sayPick = k => { const q = SET.snd[k]; return q.k === 'none' ? 'None' : q.k === 'wood' ? 'Wood clacks' : FILES.get(q.f)?.n || 'Wood clacks'; };
filesReady(); for (const k of SKEYS) if (SOUNDS[k].wood) woodOf(SOUNDS[k].file || k).catch(() => {});
