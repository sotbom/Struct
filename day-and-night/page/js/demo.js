/* ---------- the page around the app: drag through a day, and look at the app, the bubble and the notification. Not part of Struct itself ---------- */
(() => {
const Q = s => document.querySelector(s), day0 = deviceDay()[0], D = { h: null, view: 'app', n: day0, owl: false, salah: true, phone: 'light', on: true, line: false, moon: 0, city: '', play: 0, tall: false };
const Zn = skyZone(), named = Sun.place('', Zn, zone(day0)).n, cityNow = () => D.city || (Routine.CITY[named] ? named : '');
let first = true; globalThis.__plain = true; store('dw-start', '1');
/* a sample day, filled up to the hour being looked at */
const acts = h => { S.acts = S.boxes.filter(b => b.k !== 'pray' && b.s < h).map(b => ({ s: b.s, e: Math.min(b.e, h), t: b.t, n: b.n, deep: b.deep, role: b.role, k: b.k, c: b.c })); };
function fresh(h) {
  const tab = S.tab, sub = S.sub[tab]; quiet(); welcome.classList.remove('on'); store('dw-tour', '1'); SKY.city = cityNow() || null; SKY.on = D.on; SKY.line = D.line; SKY.moon = D.moon; SKY.phone = D.phone; root.dataset.phone = D.phone;
  reset(h ?? 9, D.n); useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: D.owl, salah: D.salah, short: 'usual', city: cityNow() || 'Karachi' }, D.n);
  if (wd(TODAY) > 4) S.boxes = S.plan[TODAY + 7 - wd(TODAY)].map(b => ({ ...b, id: b.id + 'w' })); // the sample shows a workday, also at a weekend
  const names = { d1: 'prop', d2: 'web' }; for (const b of S.boxes) { const k = names[(b.role || '').replace(/\d+$/, m => m[0] || '').slice(0, 2)]; if (k && b.deep) { b.t = k; delete b.c; b.n = null; } }
  if (!D.owl && !S.boxes.some(b => b.s >= 21.4 && b.k !== 'pray')) { const a = Math.max(21.5, S.boxes.at(-1)?.e ?? 0); S.boxes = [...S.boxes, box(a, a + 1.5, 'read', 1)]; sortB(); }
  const O = dayFrom(); if (h === undefined) h = first ? Sun.day(TODAY, skyPlace(), zone(TODAY)).set - 1 : realTime()[1]; first = false; if (h < O) h += 24; if (h >= O + 24) h -= 24; D.h = h; S.now = h; acts(h); go(tab, sub, true); track(); time(h, true); if (D.view === 'bubble') { D.view = 'app'; view('bubble'); }
}
/* ---------- the bubble and the notification at this hour ---------- */
const face = () => { const p = S.boxes.find(b => b.k === 'pray' && S.now >= b.s && S.now < b.e), b = p || cur(); if (b) return b.k === 'pray' ? isleSalah(b) : taskFace(b); const a = sortB().filter(x => x.e <= S.now).at(-1), z = sortB().find(x => x.s > S.now); return a && z ? { b: null, k: 'rest', name: 'Free time', over: '', about: `${dur(z.s - a.e)}, until ${clock(z.s)}`, then: nextOf(null, S.now), from: a.e, until: z.s } : null; };
let was = '';
function bubble(open) {
  if (D.view !== 'bubble') return; const f = face(), key = f && f.name + f.from + f.over; Q('#none').hidden = !!f; if (!f) { was = ''; I.f = null; clearTimeout(I.z); clearTimeout(I.c); if (I.size) { I.size = ''; isle.style.visibility = 'hidden'; skyIsle(); } return; }
  if (key !== was || !I.size) { was = key; isleIn(f, open ? 'big' : I.size && I.size !== 'dot' ? I.size : 'big'); } else { I.f = f; I.t = performance.now(); isleTick(); isleTo(I.size === 'dot' ? 'big' : I.size); if (I.size === 'big' && !open) clearTimeout(I.z); }
}
{ const a = exampleBar; exampleBar = () => { a(); $('#other .fake p').textContent = 'Another app on your phone (simulated)'; }; }
SKY.quick = true; const lines = new WeakMap();
function pill(host, f, tall) { // what the notification shows: the bubble again, resting in the panel
  if (!host.firstChild) { host.innerHTML = '<div class="np"><div class="np-w"><div class="np-p"></div><div class="np-r"></div></div><i class="mk"></i><b class="np-n"></b><b class="np-c num"></b><div class="np-t"><p></p><p></p><p></p></div></div>'; const m = new MoonDisc(); host.querySelector('.np-r').after(m.n); lines.set(host, new DayLine(host.firstChild, 'd-note', true)); lines.get(host).disc = m; }
  const n = host.firstChild, st = SKY.st, l = lines.get(host), w = n.clientWidth || 280, P = f.k === 'pray', r = tall ? 26 : 21; n.className = `np ${f.k}${tall ? ' tall' : ''}`; n.dataset.q = P ? f.b.key : ''; n.style.setProperty('--c', P || !f.b ? 'var(--np-s)' : hueB(f.b));
  $('.np-n', n).textContent = f.name; $('.np-c', n).textContent = mmss((f.until - S.now) * 3600); $('.np-p', n).style.width = Math.max(0, Math.min(100, (S.now - f.from) / (f.until - f.from) * 100)) + '%'; const [a, b, c] = $$('.np-t p', n); a.textContent = f.about; b.textContent = f.then; c.textContent = SKY.on && !st.up ? st.sun ? `Daylight until ${clock(st.next)}` : `Night until ${clock(st.next)}` : '';
  n.style.setProperty('--r', r + 'px'); l.n.style.display = SKY.on ? '' : 'none'; if (SKY.on) l.draw(st, topEdge(w, r), q => Sun.way(q, w, r), [0, 0], .92); if (SKY.on) { const c = $('.np-c', n).offsetWidth || 60; l.disc.put(w - 18 - c / 2, tall ? 53 : 21, tall ? 46 : 18.5, SKY.seen, tall ? -.54 : 0, tall ? .24 : .34, tall && $$('.np-t p', n).some(q => { const g = document.createRange(); g.selectNodeContents(q); return 22 + (g.getBoundingClientRect?.().width || 0) > w - 64 - c / 2; })); }
}
function shade() { if (D.view !== 'note') return; const f = face(); Q('#sh-t').textContent = clock(S.now); Q('#sh-d').textContent = headDay(TODAY); Q('#sh-c').hidden = !f; Q('#sh-n').hidden = !!f; if (f) pill(Q('#sh-p'), f, D.tall); Q('#sh-c').classList.toggle('tall', D.tall); }
/* ---------- time ---------- */
const hours = Q('#hours');
const pct = m => m.dark ? '' : m.full ? '' : `, ${Math.max(1, Math.round(m.k * 100))}% lit`;
function words() {
  const st = SKY.st, m = SKY.face, t = dur(Math.max(1 / 60, Math.round(st.left * 60) / 60)).replace(/hr/, ' hr').replace(/min/, ' min'); Q('#dt').textContent = clock(S.now); const [d, mo] = plain_(Sun.nightOf(TODAY, S.now, SKY.P, zone(TODAY)) + D.moon).split(' ');
  Q('#dw').textContent = st.up > 0 ? 'The sun stays up all day' : st.sun ? `Sunset ${clock(st.next)}, in ${t}` : `${m.n}${pct(m)}${D.moon ? `, ${d} ${mo.slice(0, 3)}` : ''}`; hours.setAttribute('aria-valuetext', `${clock(S.now)}, ${Q('#dw').textContent}`); moonsEl.setAttribute('aria-valuetext', `${d} ${mo}: ${m.n}${pct(m)}`);
}
/* the moon of the next 30 nights, to drag through. Its handle is the moon itself */
const moonsEl = Q('#moons'), svgUrl = (w, h, b) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${b}</svg>`)}")`, faceSvg = (m, R) => `<circle r="${R}" fill="#2b3258" stroke="#8f9ac4" stroke-width="${R / 14}"/><path transform="rotate(${m.turn.toFixed(1)})" d="${Sun.lit(m, R, R * .15)}" fill="#f0f2f8"/>`;
function moonTrack() { const P = SKY.P, z = zone(TODAY), W = moonsEl.clientWidth || 328, n = Sun.nightOf(TODAY, S.now, P, z); moonsEl.style.backgroundImage = svgUrl(W, 40, Array.from({ length: 11 }, (_, i) => `<g transform="translate(${(16 + (W - 32) * i * 3 / 30).toFixed(1)},20)">${faceSvg(Sun.moon(n + i * 3, P, z), 8)}</g>`).join('')); }
function moonThumb() { const m = SKY.face; if (m === moonThumb.m) return; moonThumb.m = m; moonsEl.style.setProperty('--thumb', svgUrl(32, 32, `<rect width="32" height="32" fill="#161b36"/><g transform="translate(16,16)">${faceSvg(m, 14)}</g>`)); }
moonsEl.oninput = () => { D.moon = SKY.moon = +moonsEl.value; if (SKY.st.sun || SKY.st.oMoon < 1) { if (!D.play) glide(Sun.day(TODAY, SKY.P, zone(TODAY)).set + 1.6); else skyPaint(true); } else { skyPaint(true); shade(); } words(); moonThumb(); };
let last = 0, follow = false;
const stay = () => { const p = $('#page', pane); if (p && page && !page.geometry().whole && SKY.at) p.scrollTop = SKY.at(S.now) - p.clientHeight * .42; }; // while the day goes by, the page keeps the line for now in sight
function time(h, all) {
  D.h = h; S.now = h; const ms = performance.now(), k = S.tab + '.' + S.sub[S.tab]; hours.value = Math.round((h - dayFrom()) * 60); if (all || k !== 'today.journal' && k !== 'stats.compare' || ms - last > 260) { last = ms; acts(h); if (!sheetOpen()) showTime(); else skyPaint(true); } else skyPaint(true); words(); moonThumb(); bubble(); shade(); if (follow) stay();
  const g = SKY.ray; hours.style.setProperty('--thumb', SKY.st.sun ? `linear-gradient(rgb(${g.c.join()}),rgb(${g.c.join()}))` : 'linear-gradient(#dfe6f6,#dfe6f6)');
}
let raf = 0; const soon = h => { D.h = h; if (!raf) raf = requestAnimationFrame(() => { raf = 0; follow = true; time(D.h); follow = false; }); };
hours.oninput = () => { stop(); soon(dayFrom() + hours.value / 60); }; hours.onchange = () => { time(D.h, true); if (I.size === 'big' && D.view === 'bubble') isleTo('big'); };
function track() { // the slider is the day itself, in the app's own colors
  const O = dayFrom(), P = skyPlace(), z = zone(TODAY), l = []; for (let i = 0; i <= 96; i++) { const q = Sun.light(TODAY, O + i / 4, P, z); l.push(`${Sun.hex(q.dark ? q.c.sky : q.c.sky)} ${(i / .96).toFixed(1)}%`); } hours.style.background = `linear-gradient(90deg,${l.join()})`;
  moonTrack();
}
function glide(to) { const a = D.h, t0 = performance.now(), me = D.play = Math.random(); if (calm()) return time(to, true); const s = t => { if (D.play !== me) return; const k = Math.min(1, (t - t0) / 900), e = k * k * (3 - 2 * k); follow = true; time(a + (to - a) * e, k === 1); follow = false; if (k < 1) requestAnimationFrame(s); else D.play = 0; }; requestAnimationFrame(s); }
const stop = () => { D.play = 0; Q('#play').setAttribute('aria-pressed', 'false'); };
Q('#play').onclick = () => { if (Q('#play').getAttribute('aria-pressed') === 'true') { stop(); return time(D.h, true); } Q('#play').setAttribute('aria-pressed', 'true'); const me = D.play = Math.random(); let t0 = 0; const s = t => { if (D.play !== me) return; const dt = Math.min(60, t - (t0 || t)); t0 = t; let h = D.h + dt / 1000 * .9; if (h >= dayFrom() + 24) h -= 24; follow = true; time(h); follow = false; requestAnimationFrame(s); }; requestAnimationFrame(s); };
Q('#nowb').onclick = () => { stop(); D.moon = SKY.moon = 0; moonsEl.value = 0; if (D.n !== day0) { D.n = day0; Q('#o-day').value = 'now'; return fresh(); } let h = realTime()[1]; if (h < dayFrom()) h += 24; glide(h); };
/* ---------- what is looked at ---------- */
function view(v) {
  const from = D.view; D.view = v; $$('#views button', document).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); root.dataset.view = v; const sh = Q('#shade'); sh.classList.toggle('on', v === 'note'); sh.inert = v !== 'note';
  if (v === 'bubble') { if (from !== 'bubble') { ++run; was = ''; closeSheet(); openOther(); setTimeout(() => D.view === 'bubble' && bubble(true), calm() ? 60 : 420); } } else if (from === 'bubble') { ++run; isleOut(); hideSheet(card); other.classList.remove('ask'); sink(other); }
  shade();
}
Q('#views').onclick = e => { const b = e.target.closest('button'); if (b) view(b.dataset.v); };
Q('#sh-c').onclick = () => { D.tall = !D.tall; shade(); };
{ const a = isleAway; isleAway = () => { a(); setTimeout(() => D.view === 'bubble' && view('note'), 520); }; } // swiped away: it really is in the notifications then
{ const a = leave; leave = (m, t) => { if (D.view === 'bubble') { hideSheet(card); other.classList.remove('ask'); if (I.f) { was = ''; bubble(); isleTo('small'); } return new Promise(() => {}); } return a(m, t); }; } // an answer: the bubble gets small again
/* ---------- options ---------- */
const opt = Q('#opts'), more = Q('#more'); more.onclick = () => { const on = !root.classList.contains('open'); root.classList.toggle('open', on); more.setAttribute('aria-expanded', on); };
Q('#o-city').innerHTML = `<option value="">${Routine.CITY[named] ? named : 'From your time zone' + (named ? `, ${named}` : '')}</option>` + Object.keys(Routine.CITY).filter(c => c !== named).map(c => `<option>${c}</option>`).join('');
opt.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const [k, v] = b.dataset.o.split('='); D[k] = v === 'on' ? true : v === 'off' ? false : v; mark(); if (k === 'owl' || k === 'salah') return fresh(D.h); SKY.on = D.on; SKY.line = D.line; SKY.phone = D.phone; root.dataset.phone = D.phone; skyPaint(true); track(); time(D.h, true); if (D.view === 'bubble') isleTo(I.size || 'big'); };
const mark = () => $$('[data-o]', opt).forEach(b => { const [k, v] = b.dataset.o.split('='), w = v === 'on' ? true : v === 'off' ? false : v; b.setAttribute('aria-pressed', D[k] === w); });
Q('#o-city').onchange = e => { D.city = e.target.value; fresh(D.h); }; Q('#o-day').onchange = e => { const y = yOf(day0), m = { now: day0, short: dayNo(y, 11, 21), long: dayNo(y, 5, 21) }; D.n = m[e.target.value]; fresh(D.h); };
addEventListener('resize', () => requestAnimationFrame(() => { shade(); }));
globalThis.__demo = { D, time, view, fresh, set: (k, v) => { D[k] = v; mark(); fresh(D.h); }, bubble };
SKY.told = () => { D.on = SKY.on; D.line = SKY.line; mark(); }; mark(); fresh(); view('app'); setTimeout(stay, 60);
})();
