/* ---------- Settings ----------
   One place for everything that can be changed, reached by the gear. It opens like a phone's own settings: a short list, and each part on a page of its own.
   Going into a part, its name flies from the row to the top of the page and back again. A choice counts at once, there is nothing to save.
   Sound, Display and Rules hold the choices. Four more rows hold what is none of these: who you are (routine, Salah times), what the phone allows, and help */
const Prefs = (() => {
const R = el('<section id="prefs" aria-label="Settings"></section>'); $('#scrim').before(R); R.inert = true;
const stack = [], P_ = {}, T = {}, A = {}, W = () => R.clientWidth || 360, top1 = () => stack.at(-1), salah = () => praying(S.who);

/* ---------- small drawings ---------- */
const ic = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`, BACK = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M14 4l-7 7 7 7"/></svg>';
const IC = {
  sound: ic('<path d="M4 10v4h3.500L12 18V6L7.500 10zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), show: ic('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>'), rules: ic('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>'),
  me: ic('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M8 12h8M8 16h5"/>'), salah: ic('<path d="M4 20h16M6 20v-7a6 6 0 0 1 12 0v7M12 7V4M10 20v-4a2 2 0 0 1 4 0v4"/>'), phone: ic('<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 17.500h2"/>'), help: ic('<circle cx="12" cy="12" r="8.500"/><path d="M9.800 9.600a2.300 2.300 0 1 1 3.300 2.100c-.8.4-1.100.9-1.100 1.700M12 16.300v.1"/>'),
  add: ic('<path d="M12 5v14M5 12h14"/>'), file: ic('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>')
};

/* ---------- the rows ---------- */
const t_ = k => `<small data-t="${k}">${T[k]?.() ?? ''}</small>`, card_ = (rows, h = '') => `${h ? `<h2>${h}</h2>` : ''}<div class="pc">${rows}</div>`, foot = t => `<p class="pf">${t}</p>`;
const link = (go_, n, sub, icon = '', c = '') => `<button class="pr" data-go="${go_}">${icon ? `<i class="pi" style="--c:${HUES[c]}">${IC[icon]}</i>` : ''}<span><b>${n}</b>${sub ? t_(sub) : ''}</span>${CHEV}</button>`;
const does = (a, n, sub = '', x = CHEV) => `<button class="pr" data-a="${a}"><span><b>${n}</b>${sub}</span>${x}</button>`;
const sw = (a, n, sub, on) => `<button class="pr" role="switch" data-a="${a}" aria-checked="${!!on}"><span><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="swt"></i></button>`;
const seg = (a, l, cur_, label = '') => `<div class="sg" role="group" aria-label="${label}" style="--n:${l.length};--i:${Math.max(0, l.findIndex(q => q[0] === cur_))}">${l.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur_}">${t}</button>`).join('')}</div>`;
const choice = (a, n, sub, l, cur_) => `<div class="pr ch"><span><b>${n}</b><small data-t="${sub}">${T[sub]()}</small></span>${seg(a, l, cur_, n)}</div>`;
const fold = (id, on, html) => `<div class="fold_${on ? '' : ' shut'}" data-f="${id}"${on ? '' : ' inert'}><div>${html}</div></div>`, setFold = (id, on) => $$(`[data-f="${id}"]`, R).forEach(n => { n.classList.toggle('shut', !on); n.inert = !on; });
const flip = (x, on) => { x.setAttribute('aria-checked', on); hum(on ? 14 : 6); }, segTo = x => { const g = x.parentNode, i = [...g.children].indexOf(x); g.style.setProperty('--i', i); [...g.children].forEach(b => b.setAttribute('aria-pressed', b === x)); hum(8); };
/* what the rows say about a choice changes with it, on every page that is open */
const sync = () => $$('[data-t]', R).forEach(n => { const t = T[n.dataset.t]?.() ?? ''; if (n.innerHTML !== t) { const seen = n._t !== undefined || n.textContent; n.innerHTML = t; n._t = t; if (seen) roll(n); } });
const keep = () => { setKeep(); sync(); };

/* ---------- going in and out ---------- */
const make = (k, arg) => { const p = P_[k](arg), n = el(`<div class="pp" data-k="${k}${arg ? '-' + arg : ''}"><div class="ph"><h1 tabindex="-1">${p.t}</h1></div><div class="pb">${p.h}</div></div>`); const q = { k, arg, n, h: $('h1', n), b: $('.pb', n), p }; return q; };
const off = n => { const r = R.getBoundingClientRect(), q = n.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height }; };
const from_ = (q, row) => { const b = row?.isConnected && $('b', row); if (!b) return null; const h = off(q.h), w = where(q.h), o = off(b), v = where(row.closest('.pb')); return { x: o.x - v.x - (h.x - w.x), y: o.y - v.y - (h.y - w.y), k: 17 / q.fs }; }; // the row's name, seen from the title's place
function add(q) { if (stack.at(-2)) stack.at(-2).n.inert = true; R.append(q.n); const w = q.h.scrollWidth, m = q.h.parentNode.clientWidth - 70; q.fs = w > m ? Math.floor(25 * m / w) : 25; q.h.style.fontSize = q.fs + 'px'; q.p.on?.(q); }
function push(k, arg, row) {
  sndStop(); const old = top1(), q = make(k, arg); stack.push(q); add(q); const f = from_(q, row); q.row = row; hum(6);
  if (f) { q.lab = $('b', row); q.lab._q = q; q.lab.style.opacity = 0; } slide(q.h, {}, { from: f ? { ...f, o: 1 } : { x: 40, o: 0 } }); slide(q.b, {}, { from: { x: W() * .42, o: 0 } }); slide(old.b, { x: -W() * .22, o: 0 }); slide(old.h, { x: -W() * .16, o: 0 }).then(ok => { if (ok && q.lab?._q === q) q.lab.style.opacity = ''; }); setTimeout(() => q.h.focus({ preventScroll: true }), 60);
}
function pop() {
  if (stack.length < 2) return close(); sndStop(); const q = stack.pop(), old = top1(); q.p.bye?.(q); q.n.inert = true; old.n.inert = false; hum(6); sync(); const f = from_(q, q.row); if (f && q.lab) { q.lab._q = q; q.lab.style.opacity = 0; }
  slide(old.b); slide(old.h); slide(q.b, { x: W() * .42, o: 0 }); slide(q.h, f ? { ...f, o: 1 } : { x: 40, o: 0 }).then(() => { if (q.lab?._q === q) q.lab.style.opacity = ''; q.n.remove(); }); setTimeout(() => q.row?.isConnected && q.row.focus?.({ preventScroll: true }), 60);
}
const gear = () => { const b = $('.head [data-m=menu]'), r = off(b); return r.w ? `${(r.x + r.w / 2).toFixed(0)}px ${(r.y + r.h / 2).toFixed(0)}px` : '90% 30px'; };
let shut_ = 0;
function open(path = []) { // out of the gear, straight to a part when there's a reason
  if (isOpen()) { if (!path.length) return; } else { closeSheet(); R.replaceChildren(el(`<button class="ic pback" data-a="back" aria-label="Back">${BACK}</button>`)); stack.length = 0; R.classList.add('on'); R.inert = false; ++shut_; const g = gear(); if (R._a) { R._a.cancel(); R._a = null; } mv(R, [{ clipPath: `circle(20px at ${g})`, opacity: 1 }, { clipPath: `circle(130% at ${g})`, opacity: 1 }], 480, '--settle'); stack.push(make('home')); add(top1()); }
  for (const s of path) { const [k, arg] = [].concat(s), q = make(k, arg); const old = top1(); stack.push(q); add(q); q.row = $(`[data-go="${k}${arg ? '-' + arg : ''}"]`, old.n); q.lab = q.row && $('b', q.row); slide(old.b, { x: -W() * .22, o: 0 }); slide(old.h, { x: -W() * .16, o: 0 }); } filesReady().then(sync);
}
function close() {
  if (!isOpen()) return Promise.resolve(); sndStop(); const me = ++shut_, g = gear(); stack.forEach(q => q.p.bye?.(q)); R.inert = true; if (!inHand()) go(S.tab, null, true); return mv(R, [{ clipPath: `circle(130% at ${g})`, opacity: 1 }, { clipPath: `circle(20px at ${g})`, opacity: calm() ? 0 : 1 }], 340, '--settle').then(() => { if (me !== shut_) return; R.classList.remove('on'); stack.length = 0; R.replaceChildren(); });
}
const isOpen = () => R.classList.contains('on') && !R.inert;
R.addEventListener('click', e => {
  const x = e.target.closest('[data-go],[data-a]'); if (!x || !R.contains(x)) return; if (x.dataset.go) { const [k, ...r] = x.dataset.go.split('-'); return push(k, r.join('-') || undefined, x); } if (x.dataset.a === 'back') return pop(); A[x.dataset.a]?.(x, e);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen() && !sheetOpen() && !other.classList.contains('on')) pop(); });

/* ---------- the first page ---------- */
const own_ = () => SKEYS.filter(k => SET.snd[k].k === 'file' && (SOUNDS[k].g !== 'sa' || salah())).length, seen_ = () => SKEYS.filter(k => SOUNDS[k].g !== 'sa' || salah()), JOB = { emp: 'Employed', free: 'Freelancer', biz: 'Business owner' }, HOME = { home: 'at home', site: 'on site', both: 'at home and on site' };
T.sound = () => { const n = own_(); return !n ? 'Wood clacks' : n === seen_().filter(k => SET.snd[k].k !== 'none').length ? 'Your own' : `Wood clacks, and ${n} of your own`; };
T.show = () => SKY.on ? 'Light by day, dark at night' : { light: 'Light', dark: 'Dark' }[store('dw-look')] || 'Light or dark, like your phone';
T.rules = () => salah() && SET.rule.hush ? SET.rule.wait ? 'Quiet in Salah and deep work' : 'Quiet in Salah' : SET.rule.wait ? 'Quiet in deep work' : 'Nothing is held back';
T.me = () => S.who?.w ? `${JOB[S.who.w]}, ${HOME[S.who.p]}` : 'Not set up yet'; T.salah = () => S.who?.salah ? `${S.who.city}${S.who.paused ? ', paused' : `, Asr ${S.who.asr === 'h' ? 'Hanafi' : 'as in the other schools'}`}` : 'Off';
T.phone = () => { const n = NEED().filter(q => !SET.phone[q[0]]).length; return n ? `${n} thing${n > 1 ? 's' : ''} to allow` : 'Everything is allowed'; };
P_.home = () => ({ t: 'Settings', h: (stash ? '<button class="btn go wide" data-a="mine" style="margin-bottom:14px">Back to my own day</button>' : '')
  + card_(link('sound', 'Sound', 'sound', 'sound', 'indigo') + link('show', 'Display', 'show', 'show', 'ochre') + link('rules', 'Rules', 'rules', 'rules', 'teal'))
  + card_(link('me', 'Your routine', 'me', 'me', 'blue') + link('salah', 'Salah times', 'salah', 'salah', 'green') + link('phone', 'Bubble and permissions', 'phone', 'phone', 'slate') + `<button class="pr" data-go="help"><i class="pi" style="--c:${HUES.plum}">${IC.help}</i><span><b>Help</b><small>The guide, lessons and examples</small></span>${CHEV}</button>`)
  + foot('Your plan and your sounds stay on this phone. There’s no account, and nothing is sent anywhere.') });
A.mine = () => close().then(comeHome);

/* ---------- Sound ---------- */
const RING = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="r0" cx="22" cy="22" r="17"/><circle class="r1" cx="22" cy="22" r="17" pathLength="100"/><path class="go" d="M18.500 15.800v12.400l9.800-6.200z"/><rect class="st" x="17" y="17" width="10" height="10" rx="2"/></svg>', playBtn = (k, n) => `<button class="pl" data-a="play" data-k="${k}" aria-pressed="false" aria-label="Play ${n}">${RING}</button>`;
for (const k of SKEYS) T['s-' + k] = () => { const q = SET.snd[k], r = fileOf(k); return r ? `${esc(r.n)}` : q.lost ? 'Wood clacks. Your file is gone' : sayPick(k); };
T['s-all'] = () => { const l = seen_().map(k => SET.snd[k]).filter(q => q.k !== 'none'), a = new Set(l.map(q => q.k + (q.f || ''))); return !l.length ? 'None' : a.size > 1 ? 'Different ones' : l[0].k === 'wood' ? 'Wood clacks' : esc(FILES.get(l[0].f)?.n || 'Wood clacks'); };
const vol = (k, n) => `<div class="vl${SET.vol[k] > 100 ? ' up' : ''}"><span><b>${n}</b><small class="num" data-t="v-${k}">${T['v-' + k]()}</small></span><input type="range" min="0" max="200" step="5" value="${SET.vol[k]}" data-vol="${k}" style="--v:${place(k)}" aria-label="Loudness, ${n}" aria-valuetext="${SET.vol[k]}%"><button class="v1" data-a="v100" data-k="${k}" aria-label="Back to 100%"><i></i>100%</button></div>`;
const place = (k, v = SET.vol[k]) => v / 200;
T['v-al'] = () => SET.vol.al + '%'; T['v-ta'] = () => SET.vol.ta ? SET.vol.ta + '%' : 'Silent';
const sRow = k => `<div class="pr sr"><button data-go="s-${k}"><span><b>${SOUNDS[k].n}</b>${t_('s-' + k)}</span></button>${playBtn(k, SOUNDS[k].n)}</div>`, group = g => SKEYS.filter(k => SOUNDS[k].g === g).map(sRow).join('');
P_.sound = () => ({ t: 'Sound', h: card_(vol('al', salah() ? 'Alarms and Salah' : 'Alarms') + vol('ta', 'Tasks')) + foot(`While you pull, you hear ${salah() ? 'the Salah reminder' : 'an errand'} or the deep work sound.`) + card_(link('s-all', 'One sound for all', 's-all')) + card_(group('al'), 'Alarms') + (salah() ? card_(group('sa'), 'Salah') : '') + card_(group('ta'), 'Tasks') + foot('A habit that goes with a Salah stays silent, because the adhaan’s bubble shows it.'),
  on: q => $$('[data-vol]', q.n).forEach(loudness) });
/* how loud. 100% is the middle, and it holds the thumb a little. The first time you push past it, it stays there and says what to mind. What you hear changes
   with your finger, and it goes on playing for as long as you hold it */
const HEAR = { al: () => SET.snd.last.k === 'none' || !salah() ? 'errand' : 'last', ta: () => SET.snd.deep.k === 'none' ? 'end' : 'deep' }, holds = {};
const hear = g => { if (!SET.vol[g]) return sndStop(); const k = HEAR[g](), p = sndPlay([k], { end: ok => { if (ok && holds[g]) setTimeout(() => holds[g] && !PLAY.me && hear(g), 420); } }); if (p) p.g = g; };
const showVol = g => { const i = $(`[data-vol=${g}]`, R); if (!i) return; i.value = SET.vol[g]; i.style.setProperty('--v', place(g)); i.setAttribute('aria-valuetext', SET.vol[g] + '%'); i.parentNode.classList.toggle('up', SET.vol[g] > 100); $(`[data-t="v-${g}"]`, R).textContent = T['v-' + g](); };
const setVol = (g, v) => { const was = SET.vol[g]; SET.vol[g] = v; showVol(g); if (v === 100 && was !== 100) hum(12); if (PLAY.me?.g === g) v ? PLAY.me.live?.() : sndStop(); else hear(g); };
function loudness(i) {
  const g = i.dataset.vol; for (const [e, on] of [['pointerdown', 1], ['pointerup', 0], ['pointercancel', 0], ['touchend', 0], ['touchcancel', 0]]) i.addEventListener(e, () => { holds[g] = !!on; });
  i.oninput = () => { let v = +i.value; if (Math.abs(v - 100) === 5 && holds[g]) v = 100; if (g === 'al') v = Math.max(10, v); /* never silent */ if (v > 100 && !SET.loud[g]) { v = 100; if (!sheetOpen()) mind(g); } if (v !== SET.vol[g]) setVol(g, v); else showVol(g); }; i.onchange = () => { holds[g] = false; setKeep(); if (!PLAY.me && !sheetOpen()) hear(g); };
}
function mind(g) { hum([12, 40, 12]); openSheet(top_('Louder than normal?', '', '') + `<ul class="mind"><li>Turn up your phone’s own volume first. That sounds cleaner.</li><li>Keep the phone away from your ear, and go up a little at a time.</li><li>With earphones, Struct stays at 100%.</li></ul><div class="row"><button class="btn f" data-a="x">Stay at 100%</button><button class="btn go f" data-a="ok">Go louder</button></div>`, { x: closeSheet, ok: () => { closeSheet(); SET.loud[g] = true; holds[g] = false; setVol(g, 110); setKeep(); } }, null); }
A.v100 = x => { setVol(x.dataset.k, 100); setKeep(); };
/* the round button beside every sound. Its ring fills while the sound plays, and a second tap stops it */
const buttons = (k, on) => $$('.pl', R).forEach(b => { const y = on && b.dataset.k === k; if (y || b.getAttribute('aria-pressed') === 'true') { b.setAttribute('aria-pressed', y); if (!y) b.style.setProperty('--p', 0); } });
const ringTo = (k, u) => $$('.pl[aria-pressed=true]', R).forEach(b => b.dataset.k === k && b.style.setProperty('--p', (u * 100).toFixed(1)));
function listen(k, o = {}) { const q = o.pick || SET.snd[k]; if (q.k === 'none') { sndStop(); return toast('That one is silent.'); } sndPlay([k], { rise: SOUNDS[k].loop && q.k === 'file' ? 3 : 0, ...o, step: (u, t) => { ringTo(k, u); o.step?.(u, t); }, end: () => { buttons(k, false); o.end?.(); } }); buttons(k, true); }
A.play = x => { const k = x.dataset.k; hum(8); if (x.getAttribute('aria-pressed') === 'true') return sndStop(); const t = TR.now; if (t?.k === k) return t.play(); listen(k); };

/* one sound: wood, nothing, or one of your files. A tap picks it and plays it */
const plural = l => l.length > 2 ? `${SOUNDS[l[0]].n} and ${l.length - 1} more` : l.map(q => SOUNDS[q].n).join(' and ');
const pickOf = k => { if (k !== 'all') return SET.snd[k]; const l = seen_().map(q => SET.snd[q]).filter(q => q.k !== 'none'), a = new Set(l.map(q => q.k + (q.f || ''))); return !l.length ? { k: 'none' } : a.size === 1 ? l[0] : { k: 'mix' }; };
const radio = (v, n, sub, on) => `<button class="pr rd_" role="radio" data-a="pick" data-v="${v}" aria-checked="${!!on}"><i class="prd"></i><span><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
const fRow = (r, k, on) => { const u = usedBy(r.id).filter(q => q !== k); return `<div class="frow" data-r="${r.id}">${radio(r.id, esc(r.n), `<span class="num">${minSec(r.dur)}</span>${u.length && k !== 'all' ? `, also for ${plural(u)}` : ''}`, on)}${fold('t-' + r.id, on, '')}</div>`; };
const list = k => { const q = pickOf(k), all = k === 'all', S0 = SOUNDS[k], fs = [...FILES.values()];
  return card_((all || S0.wood ? radio('wood', 'Wood clacks', all ? 'Each sound has its own' : S0.wood, q.k === 'wood') : '') + (S0?.must ? '' : radio('none', 'None', all ? 'Only waking up still rings' : S0.must ? '' : k === 'adhaan' ? 'The bubble comes without a sound' : 'It shows without a sound', q.k === 'none')))
    + `<div class="fl_"><h2>Your files</h2><div class="pc fs">${fs.map(r => fRow(r, k, q.f === r.id)).join('')}<label class="pr addf"><i class="pi pl_">${IC.add}</i><span><b>Add an audio file</b><small>MP3, M4A, OGG, WAV or FLAC</small></span><input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac" aria-label="Add an audio file"></label></div></div>`
    + foot(S0?.must ? 'A wake-up is never silent. If your file can’t play, the wood clacks ring instead.' : all ? 'Sounds that you switched off stay off. Each one can still get its own afterwards.' : 'Struct keeps its own copy, so it still plays when you move or delete the file. Loud and quiet files are evened out.'); };
P_.s = k => ({ t: k === 'all' ? 'One sound for all' : SOUNDS[k].n, h: list(k), on: q => { q.key = k; wire(q); const r = k !== 'all' && fileOf(k); if (r) trim(q, r); }, bye: () => { TR.now?.off(); TR.now = null; } });
const wire = q => { const i = $('.addf input', q.n); i.onchange = async () => { const f = i.files[0]; if (!f) return; const row = i.closest('.addf'), b = $('b', row), s = $('small', row), was = [b.textContent, s.textContent], say = (x, y) => { b.textContent = x; s.textContent = y; roll(b); roll(s); }; row.classList.remove('bad'); row.classList.add('busy'); sndStop(); say('Reading it', f.name);
    try { const r = await fileAdd(f); row.classList.remove('busy'); if (!q.n.isConnected) return; say(...was); i.value = ''; const n = el(fRow(r, q.key, false)); row.before(n); mv(n, [{ opacity: 0, height: 0 }, { opacity: 1, height: n.offsetHeight + 'px' }], 320, '--settle'); choose(q, r.id); if (r.loose) toast('This page can’t keep the file after you close it. Struct will.'); }
    catch (e) { row.classList.remove('busy'); row.classList.add('bad'); i.value = ''; say(was[0], /^That file/.test(e.message) ? e.message : 'That file can’t be played. MP3, M4A, OGG, WAV and FLAC work.'); hum([20, 40, 20]); } }; };
A.pick = x => choose(top1(), x.dataset.v);
function choose(q, v) {
  const k = q.key, r = FILES.get(v), same = pickOf(k); if (r ? same.f === v : same.k === v) { if (k !== 'all') v === 'none' || (TR.now ? TR.now.play() : listen(k)); return; } hum(12);
  const was = JSON.stringify(SET.snd), to = z => r ? firstPart(r, z) : { k: v }; if (k === 'all') { for (const z of seen_()) if (SET.snd[z].k !== 'none' && !(v === 'none' && SOUNDS[z].must)) SET.snd[z] = v === 'wood' && !SOUNDS[z].wood ? { k: 'none' } : to(z); if (same.k === 'none') for (const z of seen_()) if (v !== 'none' && SET.snd[z].k === 'none' && !SOUNDS[z].def) SET.snd[z] = to(z); } else SET.snd[k] = to(k);
  keep(); $$('[data-a=pick]', q.n).forEach(b => b.setAttribute('aria-checked', b.dataset.v === v)); TR.now?.off(); TR.now = null; $$('.fold_[data-f^="t-"]', q.n).forEach(n => { const on = r && k !== 'all' && n.dataset.f === 't-' + v; n.classList.toggle('shut', !on); n.inert = !on; });
  if (k === 'all') { toast(r ? `${r.n} plays for everything now.` : v === 'none' ? 'Only waking up still rings.' : 'Wood clacks for everything.', () => { SET.snd = JSON.parse(was); keep(); const o = pickOf('all'); $$('[data-a=pick]', q.n).forEach(b => b.setAttribute('aria-checked', b.dataset.v === (o.f || o.k))); }); if (v === 'none') sndStop(); else listen('deep'); return; }
  if (r) { trim(q, r); TR.now.play(); } else if (v === 'none') sndStop(); else listen(k);
}
A.drop = () => { const q = top1(), r = fileOf(q.key); if (!r) return; const was = JSON.stringify(SET.snd), u = usedBy(r.id); sndStop(); TR.now?.off(); TR.now = null; for (const k of u) SET.snd[k] = { k: SOUNDS[k].def || 'wood' }; fileDrop(r); keep(); const n = $(`[data-r="${r.id}"]`, q.n), again_ = () => { const y = q.b.scrollTop; q.b.innerHTML = list(q.key); q.b.scrollTop = y; wire(q); const f = fileOf(q.key); if (f) trim(q, f); }; mv(n, [{ opacity: 1, height: n.offsetHeight + 'px' }, { opacity: 0, height: 0 }], 260, '--settle').then(again_); n.style.overflow = 'hidden';
  toast(`${r.n} is removed.`, () => { fileBack(r); SET.snd = JSON.parse(was); keep(); if (q.n.isConnected) again_(); }); };

/* ---------- which part of the file ----------
   The file runs under a frame as wide as the sound is long. Pull it along, and what's in the frame is what plays. The small picture below is the whole file */
const lenWord = l => !l ? 'To the end' : l < 60 ? `${l} sec` : '1 min';
class Trim {
  constructor(node, r, k) {
    Object.assign(this, { node, r, k, S0: SOUNDS[k], q: SET.snd[k] }); const l = this.S0.lens.filter(v => !v || v < r.dur - .2), whole = r.dur <= Math.max(...this.S0.lens) && !l.includes(0); this.ls = whole ? [...l, 0] : l; if (this.q.len && !this.ls.includes(this.q.len)) this.q.len = 0;
    node.innerHTML = `<div class="tr_"><div class="tw"><canvas></canvas><i class="tf"></i><div class="ts" role="slider" tabindex="0" aria-label="Where it begins" aria-valuemin="0" aria-valuemax="${Math.round(r.dur)}"><div></div></div></div><canvas class="to" data-own></canvas>
      <div class="row sp"><p class="s num" aria-live="polite"></p>${playBtn(k, this.S0.n)}</div>${this.ls.length > 1 ? seg('len', this.ls.map(v => [v, v ? lenWord(v) : whole && !this.q.at ? 'All of it' : 'To the end']), this.q.len || 0, 'How long') : ''}<button class="link" data-a="drop">Remove this file</button></div>`;
    [this.w, this.o] = [$('.tw', node), $('.to', node)]; this.c = $('canvas', this.w); this.f = $('.tf', node); this.sc = $('.ts', node); this.sp = this.sc.firstChild; this.z = new Spring(this.span(), SP.move, .02); this.at = this.q.at; this.hot = -1; this.bind(); this.size(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(this.w);
  }
  span() { return Math.min(this.q.len || Math.min(30, this.r.dur), this.r.dur); } // seconds in the frame
  room() { return Math.max(0, this.r.dur - (this.q.len || Math.min(5, this.r.dur))); } // how far it can begin
  size() { const w = this.w.clientWidth, d = Math.min(3, devicePixelRatio || 1); if (!w) return; this.W = w; for (const [c, h] of [[this.c, 72], [this.o, 26]]) { c.width = Math.round(w * d); c.height = Math.round(h * d); } this.d = d; this.fw = Math.round(w * .58); this.fx = this.q.len ? Math.round((w - this.fw) / 2) : Math.round(w * .13); this.lay(); }
  lay() { this.pps = this.fw / this.z.x; this.sp.style.width = this.W + Math.max(0, this.room() * this.pps) + 'px'; this.f.style.left = this.fx + 'px'; this.f.style.right = this.q.len ? this.W - this.fx - this.fw + 'px' : '-14px'; this.still = performance.now() + 90; this.sc.scrollLeft = this.at * this.pps; this.draw(); this.say(); }
  bar(a, b) { const p = this.r.pk; if (!p) return .35 + .2 * Math.sin(a * 7); let m = 0; for (let i = Math.max(0, Math.floor(a * 40)), z = Math.min(p.length, Math.max(i + 1, Math.ceil(b * 40))); i < z; i++) if (p[i] > m) m = p[i]; return m / 255; }
  tint() { const t = performance.now(); if (!this.cl || t - this.ct > 400) { const s = getComputedStyle(R); this.cl = [s.getPropertyValue('--ink'), s.getPropertyValue('--mute'), s.getPropertyValue('--now')].map(v => { const n = document.createElement('i'); n.style.color = v; R.append(n); const c = getComputedStyle(n).color; n.remove(); return c; }); this.ct = t; } return this.cl; }
  draw() {
    if (!this.W) return; const [ink, mute, now_] = this.tint(), g = this.c.getContext('2d'), d = this.d, H = 72, w = this.W, ps = this.pps, top_ = this.top ||= Math.max(.12, this.r.pk ? Math.max(...this.r.pk) / 255 : .6), P = 5; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, H);
    const i0 = Math.floor((this.at * ps - this.fx) / P), end = this.q.len ? this.fx + this.fw : w + 9;
    for (let i = Math.max(0, i0); i * P < this.r.dur * ps && i * P - this.at * ps + this.fx < w; i++) { const x = i * P - this.at * ps + this.fx, t = i * P / ps, h = Math.max(3, this.bar(t, t + P / ps) / top_ * 52), in_ = x >= this.fx - 1 && x + 3 <= end + 1; g.globalAlpha = in_ ? 1 : .38; g.fillStyle = in_ && this.hot >= 0 && t <= this.hot && t >= this.at - .05 ? now_ : in_ ? ink : mute; g.beginPath(); g.roundRect(x, (H - h) / 2, 3, h, 1.5); g.fill(); }
    const q = this.o.getContext('2d'), h2 = 26, n = Math.floor(w / 4), a = this.at / this.r.dur * w, b = this.q.len ? (this.at + Math.min(this.q.len, this.r.dur)) / this.r.dur * w : w; q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, w, h2);
    for (let i = 0; i < n; i++) { const t = i / n * this.r.dur, h = Math.max(2, this.bar(t, t + this.r.dur / n) / top_ * 20), x = i * 4, in_ = x + 3 > a && x < Math.max(b, a + 5); q.globalAlpha = in_ ? 1 : .32; q.fillStyle = in_ ? this.hot >= t ? now_ : ink : mute; q.fillRect(x, (h2 - h) / 2, 2.5, h); }
  }
  say() { const e = this.q.len ? this.at + Math.min(this.q.len, this.r.dur) : this.r.dur, t = !SET.pulled && this.room() ? 'Pull the sound sideways to pick another part.' : this.S0.loop ? `From ${minSec(this.at)}${this.q.len ? ` to ${minSec(e)}` : ''}, again and again until you’re up. It gets louder over ${RISE} seconds.` : `${minSec(this.at)} to ${minSec(e)}`, n = $('p', this.node); if (n.textContent !== t) n.textContent = t; this.sc.setAttribute('aria-valuenow', Math.round(this.at)); this.sc.setAttribute('aria-valuetext', minSec(this.at)); }
  move(t, how) { SET.pulled = true; this.at = Math.max(0, Math.min(this.room(), t)); this.hot = -1; if (how) { this.still = performance.now() + 90; this.sc.scrollLeft = this.at * this.pps; } this.draw(); this.say(); clearTimeout(this.T); if (PLAY.me) sndStop(60); this.T = setTimeout(() => this.rest(), 260); }
  rest() { if (this.hold) return; this.q.at = Math.round(this.at * 20) / 20; setKeep(); this.play(); }
  play() { listen(this.k, { step: (u, t) => { this.hot = t; this.draw(); }, end: () => { this.hot = -1; this.draw(); }, loop: 0 }); }
  long(v) { const was = this.fx; this.q.len = v; this.at = Math.min(this.at, this.room()); this.q.at = this.at; setKeep(); sndStop(60); this.z.go(this.span()); const x = v ? Math.round((this.W - this.fw) / 2) : Math.round(this.W * .13), X = new Spring(was, SP.move); X.go(x); flow(dt => { const m = this.z.step(dt), n = X.step(dt); this.fx = X.x; if (!this.node.isConnected) return false; this.lay(); return m || n; }); clearTimeout(this.T); this.T = setTimeout(() => this.play(), 380); }
  bind() {
    const s = this.sc, o = this.o; s.addEventListener('scroll', () => { if (performance.now() < (this.still || 0)) return; this.move(s.scrollLeft / this.pps); }, { passive: true }); s.addEventListener('touchstart', () => { this.hold = true; if (PLAY.me) sndStop(60); }, { passive: true }); for (const e of ['touchend', 'touchcancel']) s.addEventListener(e, () => { this.hold = false; if (!PLAY.me) { clearTimeout(this.T); this.T = setTimeout(() => this.rest(), 260); } });
    let m = null; s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; m = { x: e.clientX, l: s.scrollLeft }; try { s.setPointerCapture(e.pointerId); } catch {} }); s.addEventListener('pointermove', e => { if (m) s.scrollLeft = m.l - e.clientX + m.x; }); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { m = null; });
    s.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (k) { e.preventDefault(); this.move(this.at + k * (this.r.dur > 30 ? 1 : .2), 1); } });
    let on = false; const to = e => { const r = o.getBoundingClientRect(); this.move((e.clientX - r.left) / r.width * this.r.dur - (this.q.len || 0) / 2, 1); }; o.addEventListener('pointerdown', e => { on = this.hold = true; try { o.setPointerCapture(e.pointerId); } catch {} hum(6); to(e); }); o.addEventListener('pointermove', e => { if (on) to(e); }); for (const t of ['pointerup', 'pointercancel']) o.addEventListener(t, () => { if (!on) return; on = this.hold = false; clearTimeout(this.T); this.T = setTimeout(() => this.rest(), 120); });
  }
  off() { clearTimeout(this.T); this.ro.disconnect(); }
}
const TR = { now: null }, trim = (q, r) => { TR.now?.off(); const n = $(`[data-f="t-${r.id}"]`, q.n); n.classList.remove('shut'); n.inert = false; TR.now = new Trim(n.firstElementChild, r, q.key); };
A.len = x => { segTo(x); TR.now?.long(+x.dataset.v); };

/* ---------- Display ---------- */
const themes = () => { const v = store('dw-look') || ''; return `<div class="ths" role="radiogroup" aria-label="Theme">${[['', 'Like the phone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, n]) => `<button role="radio" data-a="look" data-v="${k}" aria-checked="${k === v}"><i class="th ${k || 'both'}"><u></u><u></u><u></u></i><b>${n}</b></button>`).join('')}</div>`; };
T.city = () => `${SKY.P?.n || 'Not known'}${SKY.city ? '' : ', from your time zone'}`; T.sun = () => { const d = SKY.P && Sun.day(TODAY, SKY.P, zone(TODAY)); return d && !d.up ? `Light from sunrise at ${clock(d.rise)}, dark after sunset at ${clock(d.set)}` : 'Follows the sun'; };
T.dots = () => [...new Set(paints().map(hexOf))].filter(c => c !== 'transparent').slice(0, 7).map(c => `<u style="--c:${c}"></u>`).join('') || 'Pick your own';
P_.show = () => ({ t: 'Display', h: card_(`<button class="pr" role="switch" data-a="sky" aria-checked="${SKY.on}"><span><b>Day and night</b><small data-t="skyw">${T.skyw()}</small></span><i class="swt"></i></button>` + fold('sky', SKY.on, sw('line', 'Sun on the line', 'A small sun rides along the top from sunrise to sunset', SKY.line) + (S.who?.salah ? '' : does('city', 'City', t_('city'))))) + fold('look', !SKY.on, card_(themes(), 'Theme')) + card_(does('cols', 'Task colors', `<small class="dots" data-t="dots">${T.dots()}</small>`) + sw('thr', 'Goal threads in Month', 'A colored line from one deep session to the next', S.threads) + sw('calm', 'Less motion', 'Screens fade instead of moving', calm())) });
T.skyw = () => SKY.on ? T.sun() : 'Light by day and dark at night, like outside';
A.sky = x => { SKY.on = !SKY.on; flip(x, SKY.on); skyKeep(); skyPaint(true); setFold('sky', SKY.on); setFold('look', !SKY.on); sync(); }; A.line = x => { SKY.line = !SKY.line; flip(x, SKY.line); skyKeep(); skyPaint(true); };
A.city = () => skyCity(() => { closeSheet(); sync(); }); A.look = x => { store('dw-look', x.dataset.v); hum(8); $$('[data-a=look]', R).forEach(b => b.setAttribute('aria-checked', b === x)); const f = () => { look(x.dataset.v); sync(); }; if (document.startViewTransition && !calm()) { root.style.setProperty('--turn', '.45s'); document.startViewTransition(f); } else f(); };
A.cols = () => taskColors(() => { closeSheet(); sync(); }); A.thr = x => { S.threads = !S.threads; store('dw-threads', S.threads ? '1' : '0'); flip(x, S.threads); }; A.calm = x => { calmSet = !calm(); store('dw-calm', calmSet ? '1' : '0'); setCalm(); flip(x, calm()); };

/* ---------- Rules ---------- */
T.last = () => 'If it isn’t checked. For Isha it’s always 30 minutes before Fajr'; T.wait = () => SET.rule.wait ? 'They wait until deep work ends' : 'They ring in the middle of deep work'; T.again = () => 'Until you’re up, or it’s too late'; T.todo = () => { const l = QD.filter((_, i) => S.show[i]).map(q => q[0]); return l.length === 4 ? 'All of them' : l.length ? l.join(', ') : 'None, only in breaks'; };
P_.rules = () => { const r = SET.rule, s = salah(), box_ = S.who?.box !== false; return { t: 'Rules', h: (s ? card_(sw('hush', 'Silence the phone', 'From when you leave until you’re back. A wake-up still rings', r.hush) + sw('box', 'A checkbox for each Salah', 'Each check is kept until the next Fajr', box_) + fold('box', box_, choice('last', 'Remind me before its time ends', 'last', [[10, '10 min'], [15, '15'], [20, '20'], [30, '30']], r.last)), 'During Salah') : '')
  + card_(choice('wait', 'Errands and habits', 'wait', [[1, 'Wait'], [0, 'Ring']], +!!r.wait) + does('todo', 'To-dos during shallow work', t_('todo')), 'During work')
  + card_(sw('silAl', 'Get ready, errands and habits', '', r.silAl) + (s ? sw('silSa', 'Salah reminders', '', r.silSa) : '') + sw('silTa', 'Task sounds', '', r.silTa), 'Ring even when the phone is silent') + foot('A wake-up always rings.')
  + card_(choice('again', 'Wake me again after', 'again', [[5, '5 min'], [10, '10 min']], r.again), 'If you don’t answer') }; };
A.hush = x => { SET.rule.hush = !SET.rule.hush; flip(x, SET.rule.hush); keep(); }; for (const k of ['silAl', 'silSa', 'silTa']) A[k] = x => { SET.rule[k] = !SET.rule[k]; flip(x, SET.rule[k]); keep(); };
A.box = x => { const on = S.who.box === false; applyWho({ ...S.who, box: on }); flip(x, on); setFold('box', on); sync(); }; A.last = x => { SET.rule.last = +x.dataset.v; segTo(x); keep(); }; A.wait = x => { SET.rule.wait = x.dataset.v === '1'; segTo(x); keep(); alPlan(); }; A.again = x => { SET.rule.again = Alarms.CALL.wake.again = +x.dataset.v; segTo(x); keep(); }; A.todo = () => { whenSheet(); const o = onSheet.x; onSheet.x = () => { o(); sync(); }; onSheet.bye = sync; };

/* ---------- your routine, and Salah times ---------- */
P_.me = () => ({ t: 'Your routine', h: card_(S.who?.w ? does('rout', 'See your routine') + does('edit', 'Change your answers', `<small>${T.me()}</small>`) : does('setup', 'Set up my day', '<small>Four questions</small>')) + card_(does('clear', 'Empty today’s page', '<small>Your Salah stay on it</small>', '')) });
A.rout = () => close().then(routineSheet); A.edit = () => close().then(() => Setup.edit()); A.setup = () => close().then(() => Setup.start());
A.clear = () => { const was = S.plan[TODAY]; S.day = TODAY; S.boxes = S.boxes.filter(b => b.k === 'pray'); close().then(() => { go('today', 'plan'); toast('The page is empty.', () => { S.plan[TODAY] = was; page?.sync(); }); }); };
T.times = () => salah() ? Object.entries(Routine.times(TODAY, S.who.city, S.who.asr)).filter(([k]) => 'FZAMI'.includes(k)).map(([, m]) => clock(Math.ceil(m) / 60)).join(', ') : ''; T.walk = () => `${S.who?.walk ?? 0} min one way`;
P_.salah = () => { const w = S.who, on = !!w?.salah, wo = on ? w : Routine.fresh(); return { t: 'Salah times', h: card_(`<button class="pr" role="switch" data-a="sal" aria-checked="${on}"><span><b>Make room for Salah</b><small data-t="times">${T.times()}</small></span><i class="swt"></i></button>`) + fold('sal', on, on ? card_(`<div class="pr"><label for="pcity"><b>City</b></label><select id="pcity">${Object.keys(Routine.CITY).map(c => `<option${c === wo.city ? ' selected' : ''}>${c}</option>`).join('')}</select></div>` + choice('asr', 'Asr', 'asr', [['h', 'Hanafi'], ['s', 'Other schools']], wo.asr) + does('mosque', 'Your mosque’s times', t_('cong')) + `<div class="pr"><span><b>The walk</b>${t_('walk')}</span><div class="step"><button data-a="walk" data-v="-5" aria-label="5 minutes shorter">−</button><button data-a="walk" data-v="5" aria-label="5 minutes longer">+</button></div></div>`) + card_(sw('jum', 'Jumu’ah on Fridays', 'Takes the place of Zuhr', w.jum !== false) + (w.w ? sw('din', 'Dinner before Isha', 'For the short nights of summer', w.short === 'short') : '') + sw('pau', 'Pause for now', 'Your days go on without them', w.paused)) + foot('The times are calculated on this phone. Your mosque’s own times always win.') : ''),
  on: q => { const c = $('#pcity', q.n); if (c) c.onchange = () => { put({ ...S.who, city: c.value, cong: null }); if (SKY.on) skyPaint(true); }; } }; };
T.asr = () => salah() ? `Begins at ${clock(Math.ceil(Routine.times(TODAY, S.who.city, S.who.asr).A) / 60)} today` : ''; T.cong = () => S.who?.cong ? 'Set by you' : 'Not set, so 15 minutes after the adhaan'; const put = w => { applyWho(w); sync(); };
A.sal = x => { const w = S.who, on = !w?.salah; applyWho(on ? { ...(w || Routine.fresh()), salah: true, short: w?.short === 'short' ? 'short' : 'usual' } : w.w ? { ...w, salah: false, paused: false } : null); flip(x, on); const q = top1(), n = el(`<div>${P_.salah().h}</div>`), f = $('[data-f=sal]', q.n); if (on) { f.firstElementChild.innerHTML = $('[data-f=sal]>div', n).innerHTML; P_.salah().on(q); } f.offsetHeight; setFold('sal', on); sync(); };
A.asr = x => { segTo(x); put({ ...S.who, asr: x.dataset.v }); }; A.mosque = () => mosqueSheet(() => { closeSheet(); sync(); }); A.walk = x => { const v = S.who.walk + +x.dataset.v; if (v < 0 || v > 45) return hum([10, 30, 10]); hum(6); put({ ...S.who, walk: v }); };
A.jum = x => { const v = S.who.jum === false; put({ ...S.who, jum: v }); flip(x, v); }; A.din = x => { const v = S.who.short !== 'short'; put({ ...S.who, short: v ? 'short' : 'usual', season: null }); flip(x, v); }; A.pau = x => { const v = !S.who.paused; put({ ...S.who, paused: v }); flip(x, v); };

/* ---------- the bubble, and what the phone has to allow ---------- */
const NEED = () => [['over', 'Show over other apps', 'For the bubble'], ['note', 'Notifications', 'For the running task'], ...(salah() ? [['dnd', 'Do Not Disturb', 'To silence the phone during Salah']] : []), ['lock', 'Show on the lock screen', 'For waking up'], ['auto', 'Autostart', 'So your phone doesn’t close Struct'], ['batt', 'No battery limits', 'So alarms come on time']];
const nRow = ([k, n, s]) => `<div class="pr"><span><b>${n}</b><small>${s}</small></span><button class="pill al_" data-a="allow" data-k="${k}" aria-pressed="${!!SET.phone[k]}">${SET.phone[k] ? 'Allowed' : 'Allow'}</button></div>`;
P_.phone = () => ({ t: 'Bubble and permissions', h: card_(sw('bub', 'Bubble', 'Your running task and the time left, over any app', SET.bub)) + card_(NEED().map(nRow).join(''), 'What your phone has to allow') + card_(does('test', 'Test a wake-up', '<small>It rings in one minute, also while your phone is locked</small>', '')) + foot('On this page, the buttons only show how it goes, and the test rings only while the page is open. In Struct, each button opens the right place in your phone.') });
A.bub = x => { SET.bub = !SET.bub; flip(x, SET.bub); keep(); }; A.allow = x => { const k = x.dataset.k; SET.phone[k] = !SET.phone[k]; x.setAttribute('aria-pressed', !!SET.phone[k]); x.textContent = SET.phone[k] ? 'Allowed' : 'Allow'; roll(x); hum(10); keep(); };
let test_ = 0; A.test = x => { clearTimeout(test_); const s = $('small', x); if (x._on) { x._on = false; s.textContent = 'It rings in one minute, also while your phone is locked'; roll(s); return; } x._on = true; const t0 = Date.now(), tick = () => { const l = 60 - Math.round((Date.now() - t0) / 1000); if (!x._on) return; if (l <= 0) { x._on = false; s.textContent = 'It rings in one minute, also while your phone is locked'; return globalThis.__wake?.(); } s.textContent = `Rings in ${l} seconds. Tap to stop`; test_ = setTimeout(tick, 1000); }; tick(); roll(s); };

/* ---------- help ---------- */
P_.help = () => { const l = [...TRY, ...MOMENTS]; return { t: 'Help', h: card_(does('tour', 'Start the guide again', '<small>Five steps</small>') + does('less', 'Pick a lesson', `<small>${LFLAT.length} short ones</small>`)) + card_(l.map((t, i) => `<button class="pr" data-a="ex" data-i="${i}"><span><b>${t[0]}</b></span>${CHEV}</button>`).join(''), 'Examples') + foot('These use sample data, at a time of their own. Your own day waits until you’re back.') }; };
A.tour = () => close().then(startTour); A.less = () => lessons(); A.ex = x => close().then(() => { quiet(); if (own) aside(); [...TRY, ...MOMENTS][x.dataset.i][1](); });
/* a lesson is picked on a sheet over these pages. It plays on the pages behind them */
{ const a = startLesson; startLesson = l => isOpen() ? close().then(() => a(l)) : a(l); }
return { open, close, back: pop, isOpen, R, sync, listen };
})();
/* the gear opens it. What the old menu held is all in here */
menu = () => Prefs.open();
