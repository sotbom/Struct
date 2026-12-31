/* ---------- the sounds: which one plays for what, your own files, and playing them ----------
   Every sound is Struct's own wood clack, nothing, or a part of a file of yours. A file is copied into the app the moment it's picked, so moving or
   deleting the original changes nothing. If a file can't be played after all, the wood clack plays instead. Waking up is never silent.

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
const SKEYS = Object.keys(SOUNDS), RULES = { hush: true, last: 10, wait: true, again: 5, silAl: true, silSa: true, silTa: false }, RISE = 30;
/* everything the settings keep that no older switch keeps already */
const SET = { snd: {}, vol: { al: 80, ta: 60 }, rule: { ...RULES }, phone: {}, bub: true };
{ let o = null; try { o = JSON.parse(store('dw-set') || 'null'); } catch {} if (o) { Object.assign(SET.vol, o.vol); Object.assign(SET.rule, o.rule); Object.assign(SET.snd, o.snd); Object.assign(SET.phone, o.phone); SET.bub = o.bub !== false; SET.pulled = !!o.pulled; } for (const k of SKEYS) SET.snd[k] ??= { k: SOUNDS[k].def || 'wood' }; }
const setKeep = () => store('dw-set', JSON.stringify(SET)), volOf = k => (SET.vol[SOUNDS[k].g === 'ta' ? 'ta' : 'al'] / 100) ** 1.4;

/* ---------- your files ---------- */
const FILES = new Map(); let filesIn = null;
const idb = (mode, f) => new Promise((ok, no) => { const o = indexedDB.open('struct', 1); o.onupgradeneeded = () => o.result.createObjectStore('sounds', { keyPath: 'id' }); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('sounds', mode), r = f(t.objectStore('sounds')); t.oncomplete = () => { ok(r.result); o.result.close(); }; t.onerror = t.onabort = () => { no(t.error); o.result.close(); }; }; });
const filesReady = () => filesIn ??= (async () => { try { for (const f of await idb('readonly', s => s.getAll())) FILES.set(f.id, f); } catch {} for (const k of SKEYS) { const q = SET.snd[k]; if (q.k === 'file' && !FILES.has(q.f)) SET.snd[k] = { k: 'wood', lost: q.n }; } })();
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
  const r = { id: 'f' + Date.now().toString(36), n: f.name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim() || 'My sound', dur, pk, lv, blob: new Blob([f], { type: f.type }) }; FILES.set(r.id, r); try { await idb('readwrite', s => s.put(r)); } catch { r.loose = true; } return r;
}
const fileDrop = r => { FILES.delete(r.id); idb('readwrite', s => s.delete(r.id)).catch(() => {}); }, fileBack = r => { FILES.set(r.id, r); idb('readwrite', s => s.put(r)).catch(() => {}); };
/* the part that a sound begins with: where the file first gets loud, without the silence in front of it */
const firstPart = (r, k) => { const S0 = SOUNDS[k], i = r.pk ? r.pk.findIndex(v => v > 22) : 0, at = i > 8 ? Math.floor((i - 2) / 4) / 10 : 0, len = S0.len; return { k: 'file', f: r.id, n: r.n, at: len && r.dur <= len ? 0 : Math.min(at, Math.max(0, r.dur - (len || 5))), len }; };

/* ---------- playing ----------
   One at a time. keys: one sound, or two in a row, like the end of a task and the start of the next. The phone plays these from its own service */
const PLAY = { me: null }, WOOD = new Map(), woodOf = async k => { const n = SOUNDS[k].file || k; if (!WOOD.has(n)) { const r = await fetch(`sound/${n}.mp3`); if (!r.ok) throw 0; WOOD.set(n, await r.blob()); } return WOOD.get(n); }; // in the phone these are res/raw
const lenOf = (q, r) => { const l = r.dur - q.at; return q.len ? Math.min(q.len, l) : l; };
function sndStop(slow = 180) {
  const p = PLAY.me; if (!p) return; PLAY.me = null; clearInterval(p.T); const a = p.a, v = a?.volume || 0, t0 = performance.now(); p.end?.(false);
  if (a) { const T = setInterval(() => { const u = 1 - (performance.now() - t0) / slow; if (u > 0) a.volume = v * u; else { clearInterval(T); a.pause(); if (p.url) URL.revokeObjectURL(p.url); } }, 16); }
}
function sndPlay(keys, o = {}) { // o: loop, rise (seconds until it is at full strength), step(share played, seconds into the file, key), end(true when it ended by itself), pick (another choice than the one that's set)
  sndStop(90); const p = PLAY.me = { end: o.end }, l = [].concat(keys); let i = 0;
  const next = () => { if (PLAY.me !== p) return; clearInterval(p.T); if (p.url) { URL.revokeObjectURL(p.url); p.url = null; } if (i >= l.length) { PLAY.me = null; o.end?.(true); return; } one(l[i++]); };
  const one = (k, wood) => {
    const S0 = SOUNDS[k], q = wood ? { k: 'wood' } : o.pick || SET.snd[k], r = q.k === 'file' && FILES.get(q.f); if (q.k === 'none') return next(); const a = p.a = new Audio(), at = r ? q.at : 0, top = Math.min(1, volOf(k) * (r ? Math.min(1, .17 / r.lv) : 1)); let len = r ? lenOf(q, r) : 0, t0 = 0, dead = false;
    const fail = () => { if (dead || PLAY.me !== p) return; dead = true; if (r) one(k, true); else next(); }; // a file that can't be played gives way to the wood
    const load = b => { if (PLAY.me !== p) return Promise.reject(0); a.src = p.url = URL.createObjectURL(b); a.volume = o.rise ? top * .12 : top; if (at) a.currentTime = at; return a.play(); }; a.onerror = fail;
    (r ? load(r.blob) : woodOf(k).then(load)).then(() => { t0 = performance.now(); if (PLAY.me !== p) return a.pause(); p.T = setInterval(() => {
      if (PLAY.me !== p) return clearInterval(p.T); const D = len || (Number.isFinite(a.duration) ? a.duration : 0), t = a.currentTime - at, u = o.rise ? Math.min(1, .12 + .88 * (performance.now() - t0) / 1000 / o.rise) : 1, out = r && D ? Math.min(1, Math.max(0, (D - t) / Math.min(.6, D / 4))) : 1; a.volume = Math.max(0, Math.min(1, top * u * out)); if (D) o.step?.(Math.min(1, t / D), a.currentTime, k);
      if (a.ended || D && t >= D - .01) { if (o.loop) { a.currentTime = at; if (a.paused) a.play().catch(() => {}); } else { a.pause(); next(); } }
    }, 33); }, e => e?.name === 'NotAllowedError' ? sndStop() : fail());
  }; next(); return p;
}
/* what is told about a choice, in a few words */
const sayPick = k => { const q = SET.snd[k]; return q.k === 'none' ? 'None' : q.k === 'wood' ? 'Wood clacks' : FILES.get(q.f)?.n || 'Wood clacks'; };
filesReady(); for (const k of SKEYS) if (SOUNDS[k].wood) woodOf(k).catch(() => {});
