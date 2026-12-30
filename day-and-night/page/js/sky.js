/* ---------- day and night on the screen ----------
   One idea everywhere: a line with the sun on it. The left end is sunrise and the right end sunset. The part ahead of the sun is lit, so it is the
   daylight that is left. After sunset the moon takes the same way until sunrise. The line is the bubble's own upper edge, the top of the app, and the
   right edge of the day's page. Around it, the whole app takes the light of the hour.
   Everything here is worked out from the time once a minute. Between two minutes nothing moves */
const SKY = globalThis.SKY = { on: true, face: 'dark', city: null, n: null, st: null, li: null, turn: null };
const skyZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } };
const skyPlace = () => Sun.place(SKY.city || (S.who?.salah ? S.who.city : null), SKY.zone || skyZone(), zone(TODAY));
const svgEl = h => { const t = document.createElement('div'); t.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${h}</svg>`; return [...t.firstChild.childNodes]; };

/* the sun and the moon. Both sit in a small dark setting, so they are seen over a white app and over a black one */
const BEAD = '<g class="bead-m"><circle r="7.4" class="b-set"/><path class="b-moon" d="M-0.24 -5.29A5.3 5.3 0 1 0 4.71 2.44A4.6 4.6 0 0 1 -0.24 -5.29Z"/></g><g class="bead-s"><circle r="7.4" class="b-set"/><circle r="5.2" class="b-sun"/></g>';
class DayLine { // the line and what rides on it, in any shape. path: its outline as SVG, point: where a part of the way lies
  constructor(host, cls = '') { this.n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.n.setAttribute('class', 'dline ' + cls); this.n.setAttribute('aria-hidden', 'true'); this.n.innerHTML = `<g class="d-ln"><path class="d-past" pathLength="1000"/><path class="d-left" pathLength="1000"/></g>${BEAD}`; host.append(this.n); [this.g, this.m, this.s] = this.n.children; [this.p, this.l] = this.g.children; }
  draw(st, path, point, k = 1) {
    if (this._d !== path) { this._d = path; this.p.setAttribute('d', path); this.l.setAttribute('d', path); } const f = Math.min(1, Math.max(0, st.f)), q = f * 1000;
    this.l.style.strokeDasharray = `0 ${q.toFixed(1)} ${(1000 - q).toFixed(1)} 1001`; const put = (g, x, o) => { const [a, b] = point(x); g.setAttribute('transform', `translate(${a.toFixed(2)},${b.toFixed(2)}) scale(${k})`); g.style.opacity = o.toFixed(2); };
    put(this.s, st.sun ? f : 1, st.oSun); put(this.m, st.sun ? 0 + (st.oMoon ? 1 : 0) : f, st.oMoon); // the sun leaves at the right end, and the moon comes in at the left
  }
}
const topEdge = (w, r) => `M1 ${r}A${r - 1} ${r - 1} 0 0 1 ${r} 1H${w - r}A${r - 1} ${r - 1} 0 0 1 ${w - 1} ${r}`; // just inside the shape, so it is seen on any app

/* ---------- the colors ---------- */
const skyVars = l => { const o = { '--sky': l.c.sky, '--sky2': l.c.sky2, '--bg': l.c.bg, '--raise': l.c.raise, '--soft': l.c.soft, '--soft2': l.c.soft, '--line': l.c.line, '--ink': l.c.ink, '--mute': l.c.mute, '--k1': l.c.k1, '--k2': l.c.k2, '--edge': l.c.edge }; for (const k in o) o[k] = Sun.hex(o[k]); o['--stars'] = l.stars.toFixed(2); return o; };
function skyPut() {
  const { li, st } = SKY, r = root; r.classList.toggle('sky', SKY.on); r.classList.toggle('skylight', SKY.on && SKY.face === 'light'); r.classList.toggle('sundown', !st.sun);
  if (!SKY.on) { for (const k of Object.keys(skyVars(li))) r.style.removeProperty(k); const v = SKY.phone || store('dw-look') || ''; v ? r.dataset.look = v : delete r.dataset.look; return; }
  for (const [k, v] of Object.entries(skyVars(li))) r.style.setProperty(k, v); r.dataset.look = li.dark ? 'dark' : 'light'; r.dataset.light = li.look;
}
/* the turn between light and dark words: one slow breath over the whole screen, never color by color, because half way nothing could be read */
let skyDark = null;
function skyPaint(quick = SKY.quick) {
  const P = skyPlace(), z = zone(TODAY); SKY.P = P; SKY.st = Sun.at(TODAY, S.now, P, z); SKY.li = Sun.light(TODAY, S.now, P, z); const d = SKY.on ? SKY.li.dark : 'off', turns = skyDark !== null && skyDark !== d; skyDark = d;
  if (turns && document.startViewTransition && !document.hidden && !calm() && !SKY.busy) { root.style.setProperty('--turn', quick ? '.5s' : '3s'); SKY.busy = true; const t = document.startViewTransition(() => { skyPut(); skyDraw(); }); t.finished.catch(() => {}).then(() => { SKY.busy = false; skyPut(); skyDraw(); }); t.ready.catch(() => {}); } else if (!SKY.busy) { skyPut(); skyDraw(); }
}

/* ---------- where it shows ---------- */
const dome = el('<div id="dome" aria-hidden="true"></div>'), stars = document.createElement('i'); stars.id = 'stars'; $('#app').prepend(dome); dome.append(stars);
const topLine = new DayLine($('.head'), 'd-top'), rim = new DayLine(other, 'd-rim'), wash = el('<div class="wash"></div>'); isle.prepend(wash); let nightDay = null;
stars.style.background = [[4, 20], [13, 78], [22, 8], [34, 62], [42, 4], [57, 70], [66, 10], [76, 82], [86, 14], [96, 58]].map(([x, y], i) => `radial-gradient(circle at ${x}% ${y}%,rgb(255 255 255/${.35 + i % 4 * .15}) 0 ${.6 + i % 3 * .25}px,transparent ${1.1 + i % 3 * .3}px)`).join();
const arc = 9;
function skyDraw() {
  const st = SKY.st; if (!st) return; const w = $('.head').clientWidth - 36 || 324, y = f => 16 - 4 * arc * f * (1 - f);
  if (SKY.on) { topLine.draw(st, `M0 16Q${w / 2} ${16 - 2 * arc} ${w} 16`, f => [f * w, y(f)], .92); dome.style.setProperty('--gx', (18 + (st.sun ? st.f : st.f) * w).toFixed(1) + 'px'); dome.style.setProperty('--go', (st.sun ? st.oSun : st.oMoon * .55).toFixed(2)); }
  skyIsle(); if (page) $('#day') ? skyPage($('#day'), SKY.at, dayFrom()) : skyWeek();
}
/* the bubble: its own edge is the line, and its dark ground takes a quiet shade of the sky. At Salah the sky fills the bubble, and only the sun or the moon stays on the edge */
const skyIsle = globalThis.skyIsle = () => {
  const n = rim.n, on = SKY.on && I.f && isle.style.visibility !== 'hidden' && SKY.st; n.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const w = I.w.x, h = I.h.x, r = Math.min(I.r.x, h / 2), st = SKY.st, p = f => Sun.way(f, w, r);
  n.style.transform = isle.style.transform; n.style.width = w.toFixed(1) + 'px'; n.style.height = h.toFixed(1) + 'px'; n.classList.toggle('d-pray', I.f.k === 'pray'); n.style.opacity = Math.max(0, Math.min(1, (w - 60) / 60)).toFixed(2);
  n.style.setProperty('--r', r.toFixed(1) + 'px'); rim.draw(st, topEdge(w, r), p, Math.min(1, .82 + (h - 44) / 400)); const [x, y] = p(st.f); wash.style.setProperty('--x', x.toFixed(1) + 'px'); wash.style.setProperty('--y', y.toFixed(1) + 'px'); wash.style.setProperty('--o', (st.sun ? st.oSun : st.oMoon * .5).toFixed(2));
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
globalThis.skyRow = () => { const P = SKY.P, D = Sun.day(TODAY, P, zone(TODAY)); return pillRow(`Day and night<small style="display:block">${SKY.on ? `${D.up ? 'The sun picks light or dark' : `Sunset ${clock(D.set)}`}${P.n ? ', ' + P.n : ''}` : 'The app follows the sun'}</small>`, swBtn('sky', SKY.on)); };
globalThis.skyActs = { sky: x => { SKY.on = !SKY.on; swSet(x, SKY.on); skyPaint(true); SKY.told?.(SKY.on); } };
{ const a = go; go = (...x) => { a(...x); if (SKY.li) skyDraw(); }; const b = showTime; showTime = () => { b(); skyPaint(); }; }
new ResizeObserver(() => SKY.li && requestAnimationFrame(skyDraw)).observe(app);
skyPaint(true);
