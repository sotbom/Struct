/* ---------- day and night on the screen ----------
   The whole app takes the light of the hour, and sunlight glows in from the right in the color the sun has at that minute: pale gold at noon, orange when it is
   low, rose just after it has set. At night the moon lies behind the countdown with tonight's real face. Whoever wants to follow the sun as well switches on
   its line: the left end is sunrise, the right end sunset, and the part ahead of the sun is the daylight that is left. The moon takes the same way at night.
   Everything here is worked out from the time once a minute. Between two minutes nothing moves */
const SKY = globalThis.SKY = { on: true, line: false, moon: null, city: null, told: false, st: null, li: null, ...(() => { try { return JSON.parse(store('dw-sky')) || {}; } catch { return {}; } })() };
const skyKeep = () => store('dw-sky', JSON.stringify({ on: SKY.on, line: SKY.line, city: SKY.city, told: SKY.told }));
const skyZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } };
const skyPlace = () => Sun.place((S.who?.salah && S.who.city) || SKY.city, SKY.zone || skyZone(), zone(TODAY));
const svgEl = h => { const t = document.createElement('div'); t.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${h}</svg>`; return [...t.firstChild.childNodes]; };

/* the sun and the moon on a line, each in a small dark setting, so they are seen over a white app and over a black one. The moon's setting is its dark side */
const BEAD = '<g class="bead-m"><circle r="10" class="b-set"/><circle r="8.5" class="b-off"/><path class="b-moon"/><g class="b-sea"><ellipse cx="-2.5" cy="-3" rx="2.7" ry="2.2"/><ellipse cx="2.5" cy="-1.7" rx="2.2" ry="1.7"/><ellipse cx="-3.9" cy="1.6" rx="2" ry="2.6"/><circle cx="4.7" cy="-.8" r="1.2"/></g></g><g class="bead-s"><circle r="7.4" class="b-set"/><circle r="5.2" class="b-sun"/></g>';
/* the moon behind the timer: large and soft, with tonight's face. Its lit part is only as bright as the numbers on it allow */
class MoonDisc {
  static ids = 0;
  constructor() {
    const id = 'mn' + MoonDisc.ids++; this.n = el(`<div class="mn" aria-hidden="true"><svg viewBox="-50 -50 100 100"><defs><clipPath id="${id}c"><circle r="50"/></clipPath><mask id="${id}m" maskUnits="userSpaceOnUse" x="-50" y="-50" width="100" height="100"><path class="m-cut" fill="#fff" filter="url(#${id}f)"/></mask><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" x2="0"><stop class="s1"/><stop class="s0"/><stop class="s0"/><stop class="s1" offset="1"/></linearGradient><filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".75"/></filter></defs><circle r="49.5" class="m-off"/><g clip-path="url(#${id}c)"><g mask="url(#${id}m)"><rect x="-50" y="-50" width="100" height="100" fill="url(#${id}g)"/><g class="m-sea"><ellipse cx="-14" cy="-20" rx="15" ry="12"/><ellipse cx="13" cy="-14" rx="11" ry="9"/><ellipse cx="21" cy="1" rx="10" ry="8"/><ellipse cx="-27" cy="4" rx="10" ry="17"/><ellipse cx="-12" cy="21" rx="9" ry="7"/><circle cx="36" cy="-12" r="5.500"/></g></g></g></svg></div>`);
    this.band = this.n.querySelector('linearGradient');
    this.cut = this.n.querySelector('.m-cut'); this.sea = this.n.querySelector('.m-sea');
  }
  put(x, y, r, o, num = 0, tall = .33, flat = false) { // the middle, the radius, how much of it is seen, and the numbers on it: how far off the middle and how tall, both in radii.
    // Behind the numbers the lit part is dim enough to read them. Toward the rim, where no words are, it's as bright as a moon. flat: words lie there too, so it stays dim
    const m = SKY.face, s = this.n.style; s.opacity = o.toFixed(3); if (!o || !m) return; s.transform = `translate(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px)`; s.width = s.height = (2 * r).toFixed(1) + 'px';
    const w = tall + .46, a = (num - w) * 50, b = (num + w) * 50; if (this._a !== a || this._b !== b) { this._a = a; this._b = b; this.band.setAttribute('y1', a.toFixed(1)); this.band.setAttribute('y2', b.toFixed(1)); const c = this.band.children, q = .23 / w; c[1].setAttribute('offset', q.toFixed(3)); c[2].setAttribute('offset', (1 - q).toFixed(3)); } this.n.classList.toggle('flat', flat);
    if (this.m === m) return; this.m = m; const d = Sun.lit(m, 50, 4), t = `rotate(${m.turn.toFixed(1)})`; this.cut.setAttribute('d', d); this.cut.setAttribute('transform', t); this.sea.setAttribute('transform', `rotate(${m.lean.toFixed(1)})`); this.n.classList.toggle('new', m.dark);
  }
}
class DayLine { // the line and what rides on it, in any shape. path: its outline as SVG, point: where a part of the way lies
  constructor(host, cls = '', plain = false) { // plain: the place in the night is a small bead without a face, because the face is behind the timer
    this.plain = plain; this.n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.n.setAttribute('class', 'dline ' + cls); this.n.setAttribute('aria-hidden', 'true'); this.n.innerHTML = `<g class="d-ln"><path class="d-past" pathLength="1000"/><path class="d-left" pathLength="1000"/></g>${BEAD}`; host.append(this.n); [this.g, this.m, this.s] = this.n.children; if (plain) this.m.innerHTML = '<circle r="6.4" class="b-set"/><circle r="4.4" class="b-moon"/>'; [this.p, this.l] = this.g.children; }
  draw(st, path, point, rest, k = 1) { // rest: where the moon stands when the line is off
    if (this._d !== path) { this._d = path; this.p.setAttribute('d', path); this.l.setAttribute('d', path); } const f = Math.min(1, Math.max(0, st.f)), q = f * 1000, m = SKY.face, on = SKY.line;
    if (m && this._m !== m && !this.plain) { this._m = m; const [, off, lit, sea] = this.m.children; lit.setAttribute('d', Sun.lit(m, 8.5)); lit.setAttribute('transform', `rotate(${m.turn.toFixed(1)})`); sea.setAttribute('transform', `rotate(${m.lean.toFixed(1)})`); this.m.classList.toggle('new', m.dark); }
    this.g.style.display = on ? '' : 'none'; this.l.style.strokeDasharray = `0 ${q.toFixed(1)} ${(1000 - q).toFixed(1)} 1001`; const put = (g, [a, b], o, z = 1) => { g.setAttribute('transform', `translate(${a.toFixed(2)},${b.toFixed(2)}) scale(${(k * z).toFixed(3)})`); g.style.opacity = o.toFixed(2); };
    put(this.s, point(st.sun ? f : 1), on ? st.oSun : 0); put(this.m, on ? point(st.sun ? (st.oMoon ? 1 : 0) : f) : rest, this.plain && !on ? 0 : st.oMoon, on && !this.plain ? .78 : 1); // on the line, the sun leaves at the right end and the moon comes in at the left
  }
}
const topEdge = (w, r) => `M1 ${r}A${r - 1} ${r - 1} 0 0 1 ${r} 1H${w - r}A${r - 1} ${r - 1} 0 0 1 ${w - 1} ${r}`; // just inside the shape, so it is seen on any app

/* ---------- the colors ---------- */
const skyVars = l => { const o = { '--sky': l.c.sky, '--sky2': l.c.sky2, '--bg': l.c.bg, '--raise': l.c.raise, '--soft': l.c.soft, '--soft2': l.c.soft, '--line': l.c.line, '--ink': l.c.ink, '--mute': l.c.mute, '--k1': l.c.k1, '--k2': l.c.k2, '--edge': l.c.edge }; for (const k in o) o[k] = Sun.hex(o[k]); o['--stars'] = l.stars.toFixed(2);
  const g = SKY.ray, pale = k => g.c.map(v => Math.round(v + (255 - v) * k)).join(' '); o['--g'] = g.c.join(' '); o['--gc'] = pale(l.dark ? .1 : .5); o['--gw'] = pale(l.dark ? 0 : .6); o['--go'] = (g.o * (l.dark && g.y > .5 ? .34 : 1)).toFixed(3); o['--air'] = Sun.hex(g.air); o['--gy'] = (g.y * 100).toFixed(1) + '%'; o['--gb'] = SKY.high > -7 ? o['--go'] : '0'; o['--ml'] = Sun.hex(SKY.shine.c); o['--mx'] = Sun.hex(SKY.shine.x); o['--mh'] = SKY.shine.o.toFixed(3); return o; };
function skyPut() {
  const { li, st } = SKY, r = root; store('dw-sky-last', SKY.on ? JSON.stringify([Date.now(), li.dark ? 'dark' : 'light', { '--bg': Sun.hex(li.c.bg), '--soft': Sun.hex(li.c.soft), '--ink': Sun.hex(li.c.ink), '--sky': Sun.hex(li.c.sky) }]) : ''); r.classList.toggle('sky', SKY.on); r.classList.toggle('sundown', !st.sun);
  if (!SKY.on) { for (const k of Object.keys(skyVars(li))) r.style.removeProperty(k); const v = SKY.phone || store('dw-look') || ''; v ? r.dataset.look = v : delete r.dataset.look; return; }
  for (const [k, v] of Object.entries(skyVars(li))) r.style.setProperty(k, v); r.dataset.look = li.dark ? 'dark' : 'light'; r.dataset.light = li.look;
}
/* the turn between light and dark words: one slow breath over the whole screen, never color by color, because half way nothing could be read */
let skyDark = null; const skyKey = () => [TODAY, S.now, SKY.on, S.who?.salah && S.who.city, SKY.city].join();
function skyPaint(quick = SKY.quick) {
  SKY.key = skyKey();  const P = skyPlace(), z = zone(TODAY); SKY.P = P; SKY.st = Sun.at(TODAY, S.now, P, z); SKY.li = Sun.light(TODAY, S.now, P, z); SKY.face = Sun.moon(Sun.nightOf(TODAY, S.now, P, z) + (SKY.moon || 0), P, z); SKY.high = Sun.high(TODAY, S.now, P, z); SKY.shine = Sun.shine(Sun.moonUp(TODAY + (SKY.moon || 0), S.now, P, z), SKY.face.k); SKY.seen = Sun.seen(SKY.high); SKY.ray = Sun.glow(Sun.high(TODAY, S.now, P, z), Sun.moonlight(TODAY + (SKY.moon || 0), S.now, P, z)); const d = SKY.on ? SKY.li.dark : 'off', turns = skyDark !== null && skyDark !== d; skyDark = d;
  const soft = turns && !!document.startViewTransition && !document.hidden && !calm() && !SKY.busy; SKY.turn = soft ? quick ? 500 : 3000 : 0;
  if (soft) { root.style.setProperty('--turn', quick ? '.5s' : '3s'); SKY.busy = true; const t = document.startViewTransition(() => { skyPut(); skyDraw(); }); t.finished.catch(() => {}).then(() => { SKY.busy = false; skyPut(); skyDraw(); }); t.ready.catch(() => {}); globalThis.shellLight?.(); } else if (!SKY.busy) { skyPut(); skyDraw(); }
}

/* ---------- where it shows ---------- */
const dome = el('<div id="dome" aria-hidden="true"></div>'), stars = document.createElement('i'); stars.id = 'stars'; $('#app').prepend(dome); dome.append(stars);
const topLine = new DayLine($('.head'), 'd-top'), rim = new DayLine(other, 'd-rim', true), disc = new MoonDisc(), wash = el('<div class="wash"></div>'), ray = el('<div class="ray"></div>'); isle.prepend(wash); $('.pass', isle).after(ray, disc.n); let nightDay = null;
stars.style.background = [[4, 20], [13, 78], [22, 8], [34, 62], [42, 4], [57, 70], [66, 10], [76, 82], [86, 14], [96, 58]].map(([x, y], i) => `radial-gradient(circle at ${x}% ${y}%,rgb(255 255 255/${.35 + i % 4 * .15}) 0 ${.6 + i % 3 * .25}px,transparent ${1.1 + i % 3 * .3}px)`).join();
const arc = 9;
function skyDraw() {
  const st = SKY.st; if (!st) return; const w = $('.head').clientWidth - 36 || 324, y = f => 16 - 4 * arc * f * (1 - f);
  if (SKY.on) topLine.draw(st, `M0 16Q${w / 2} ${16 - 2 * arc} ${w} 16`, f => [f * w, y(f)], [w - 8, 10], 1);
  skyIsle(); globalThis.shellLight?.(); if (page) $('#day') ? skyPage($('#day'), SKY.at, dayFrom()) : skyWeek();
}
/* the bubble: pale by day and dark by night, with the light of the hour coming in from the right, under the words. The line, when it's on, is its own upper
   edge. At Salah it keeps the colors of that prayer, and only the moon, or the sun of the line, stays with it */
const wides = new Map(), ckWide = () => { const n = $('.ck', isle), k = n.textContent.length; if (!wides.has(k)) { const w = n.scrollWidth; if (!w || document.fonts?.status !== 'loaded') return w || 90; wides.set(k, w); } return wides.get(k); };
/* where the moon stands in the bubble: right behind the timer, 19.5 in radius when it's small and 48 when it's open. In between it grows with the bubble */
function moonSpot(w, h, c) { const p = Math.min(1, Math.max(0, (h - 44) / 70)), at = (a, b) => a + (b - a) * p, k = c > 100 ? .8 : 1, y = Math.max(53, 29 + (I.f?.over ? 22 : 0)); return [w - (I.k?.x ?? at(18, 22)) - at(c * .27, c * k / 2), at(22, y), at(19.5, 48), at(0, (29 + (I.f?.over ? 22 : 0) - y) / 48), at(.33, .27), p > .2 && longWords() > w - 22 - c * k / 2 - 48]; }
/* where the longest line under the name ends. Only a long one reaches the moon */
let long_ = ['', 0]; function longWords() { const l = ['.ab', '.isn'].map(q => $(q, isle)), t = l.map(n => n.textContent).join('|'); if (long_[0] !== t) { const g = document.createRange(); long_ = [t, 26 + Math.max(...l.map(n => { g.selectNodeContents(n); return g.getBoundingClientRect?.().width || 0; }))]; } return long_[1]; }
const skyIsle = globalThis.skyIsle = () => {
  const n = rim.n, on = SKY.on && I.f && isle.style.visibility !== 'hidden' && SKY.st; n.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const w = I.w.x, h = I.h.x, r = Math.min(I.r.x, h / 2), st = SKY.st, p = f => Sun.way(f, w, r);
  n.style.transform = isle.style.transform; n.style.width = w.toFixed(1) + 'px'; n.style.height = h.toFixed(1) + 'px'; n.classList.toggle('d-pray', I.f.k === 'pray'); n.style.opacity = Math.max(0, Math.min(1, (w - 60) / 60)).toFixed(2);
  n.style.setProperty('--r', r.toFixed(1) + 'px'); rim.draw(st, topEdge(w, r), p, [0, 0], Math.min(1, .86 + (h - 44) / 500)); { const [x, y, R, ...more] = moonSpot(w, h, ckWide()); disc.put(x, y, R, SKY.seen, ...more); }
};
/* the day's page: hours with daylight are lit, the others lie in shade, and the line runs down the right edge from sunrise to sunset */
const skyPage = globalThis.skyPage = (day, at, O) => {
  SKY.at = at; let n = $('#lit', day); if (!SKY.on || !at) return n?.remove(); const P = SKY.P || skyPlace(), D = Sun.day(S.day, P, zone(S.day)), up = v => v < O ? v + 24 : v; if (!n) { n = el('<div id="lit" aria-hidden="true"><i class="l-shade"></i><i class="l-line"></i><b class="l-r num"></b><b class="l-s num"></b></div>'); day.prepend(n); }
  if (D.up) { n.className = D.up > 0 ? 'day' : 'night'; return; } n.className = ''; const [r, s] = [up(D.rise), up(D.set)], [a, b, c, e] = [up(D.light), r + (r - up(D.light)), s - (up(D.dark) - s), up(D.dark)].map(v => at(v).toFixed(1)), yr = at(r), ys = at(s), k = [yr, ys, a, e].join();
  if (n._k === k) return; n._k = k; for (const [q, v] of [['--a', a], ['--b', b], ['--c1', c], ['--e', e], ['--r', yr.toFixed(1)], ['--s', ys.toFixed(1)]]) n.style.setProperty(q, v + 'px');
  const [, , R, Z] = n.children; R.textContent = `Sunrise ${clock(D.rise)}`; Z.textContent = `Sunset ${clock(D.set)}`; const free_ = v => !S.boxes.some(x => { const p = at(x.s), q = at(x.e); return p < v + 11 && q > v - 11; }); R.hidden = !free_(yr) || !free_(yr + 1); Z.hidden = !free_(ys);
};
function skyWeek() { // the week lies further away: only a quiet shade above sunrise and below sunset
  const g = $('#wgrid'), q = page?.geometry?.(); let n = $('#wlit'); if (!g || !q?.ln || !SKY.on) return n?.remove(); if (!n) { n = el('<i id="wlit" aria-hidden="true"></i>'); g.prepend(n); } const D = Sun.day(S.week + 3, SKY.P, zone(S.week + 3)); if (D.up) return;
  for (const [k, v] of [['--a', D.light], ['--b', D.rise + .3], ['--c1', D.set - .3], ['--e', D.dark]]) n.style.setProperty(k, q.ln.pos(Math.max(q.ln.o, v)).toFixed(1) + 'px');
}
/* the one switch, in the menu. While it's on, the sun picks light or dark, and Theme waits */
globalThis.skyRow = () => { const P = SKY.P, D = Sun.day(TODAY, P, zone(TODAY)); return pillRow(`Day and night<small style="display:block">${SKY.on ? `${D.up ? 'The sun picks light or dark' : `Sunset ${clock(D.set)}`}${P.n ? ', ' + P.n : ''}` : 'The app follows the sun'}</small>`, swBtn('sky', SKY.on)) + (SKY.on && !S.who?.salah ? pillRow(`City<small style="display:block">${P.n || 'Not known'}${SKY.city ? '' : ', from your time zone'}</small>`, '<button class="pill" data-a="skycity">Change</button>') : '') + (SKY.on ? pillRow('Sun on the line<small style="display:block">A small sun rides the upper edge from sunrise to sunset</small>', swBtn('skyline', SKY.line)) : ''); };
globalThis.skyActs = { sky: x => { SKY.on = !SKY.on; swSet(x, SKY.on); skyKeep(); skyPaint(true); for (const a of ['skyline', 'skycity']) { const o = x.closest('#sheet')?.querySelector(`[data-a=${a}]`)?.parentElement; if (o) o.style.display = SKY.on ? '' : 'none'; } }, skyline: x => { SKY.line = !SKY.line; swSet(x, SKY.line); skyKeep(); skyPaint(true); }, skycity: () => skyCity(menu) };
/* where the sun is worked out for, for whoever has no Salah times. Never asked from the phone */
function skyCity(back) {
  const near = Sun.place('', SKY.zone || skyZone(), zone(TODAY)).n, l = [['', near ? `From your time zone, ${near}` : 'From your time zone'], ...Object.keys(Routine.CITY).map(c => [c, c])];
  openSheet(top_('Sun and moon', 'The nearest city is close enough', 'Back') + `<div class="stack">${l.map(([v, t]) => `<button class="opt" data-a="c" data-v="${v}" aria-pressed="${v === (SKY.city || '')}">${t}</button>`).join('')}</div>`, { x: back, c: x => { SKY.city = x.dataset.v || null; skyKeep(); skyPaint(true); back(); } }, null);
}
/* said once, on a quiet moment of your own day. The switch stays in the menu */
function skyTell() {
  if (SKY.told || !SKY.on || !own || !follows() || inHand() || S.tab !== 'today' || !$('#hint').hidden || !$('#coach').hidden || document.hidden) return; SKY.told = true; SKY.toldAt = performance.now(); skyKeep(); const P = SKY.P, D = Sun.day(TODAY, P, zone(TODAY));
  openSheet(top_('Day and night', '', '') + `<p>Struct now has the light that’s outside: bright by day, dark after sunset${D.up ? '' : `, today at ${clock(D.set)}`}. The bubble glows in the sun’s own color, and at night it has the moon’s real face.</p><p class="s" style="margin:12px 0 18px">${P.n ? `Worked out for ${P.n}. ` : ''}Struct never asks where you are. You can change this in Settings, under Display.</p><div class="row"><button class="btn f" data-a="no">Switch off</button><button class="btn go f" data-a="ok">Keep it</button></div>`, { ok: () => closeSheet(), no: () => { SKY.on = false; skyKeep(); skyPaint(true); closeSheet(); toast('Day and night is off.', () => { SKY.on = true; skyKeep(); skyPaint(true); }); } });
}
{ const a = go; go = (...x) => { a(...x); if (SKY.li) SKY.key === skyKey() ? skyDraw() : skyPaint(true); }; const b = showTime; showTime = () => { b(); skyPaint(); skyTell(); }; }
if (globalThis.ResizeObserver) new ResizeObserver(() => SKY.li && requestAnimationFrame(skyDraw)).observe(app);
skyPaint(true);
setTimeout(skyTell, 2500);
