/* ---------- Month: a normal calendar. Every day shows its boxes, placed by the hour and in their tasks' colors, as in Week ---------- */
HELP['month.plan'] = ['Your month in boxes', ['Every day shows its boxes in order, as in Week. Solid is deep, an outline is shallow. Breaks are left out.', 'When a day holds more than fits, it says how many more there are.', 'Glide over the days to read them in full. Tap one to open it, or <b>double tap</b> to start planning it.', 'Pinch in for the whole year.', 'Goal threads are off unless you switch them on in the menu.'], 1];
HELP['month.plan.threads'] = ['Goal threads', ['Each goal has a colored <b>thread</b>. A knot is a day with deep work booked.', '<b>Tap a goal</b> to pick up its thread, then draw from one day to another. Each workday between them gets the first free 90 minutes. Slide back to take days off again. Rest days and days off are skipped, but you can tap one to add it.', 'Switch the threads off in the menu to see your boxes again.'], 1];
HELP['month.year'] = ['The year at a glance', ['Days that have passed are moons, by deep work alone. A <b>full moon</b> met the day’s goal, a partly filled one met part of it, and a pale one had no deep work.', 'Days ahead are dots: <b>orange-red</b> when something is planned, small and grey when the day is free.', 'Today has a ring, a yellow square is a day off, and a line under a day is your own event.', 'Glide to read any day. Tap a month, or spread two fingers on it, to go in.']];
const dayAim = () => FULL_.deep / 5; // a workday's share of the week's deep target
const doneOn = n => n < TODAY ? S.done[n] || {} : n === TODAY ? S.acts.reduce((o, a) => { const c = a.deep && task(a.t)?.c; if (c) o[c] = (o[c] || 0) + a.e - a.s; return o; }, {}) : {}, sum_ = o => Object.values(o).reduce((a, b) => a + b, 0);
const knotted = (n, j) => S.plan[n].some(b => kind(b) === 'deep' && task(b.t)?.c === GOALS[j].c);
function room90(n) { // the first free 90 minutes, from 9:00 on
  for (const s of [9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 7.5, 7]) if ((n !== TODAY || s >= S.now) && !S.plan[n].some(b => s < b.e - 1e-6 && s + 1.5 > b.s + 1e-6)) return s; return null;
}
const curve = P => { let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], t = 6; d += `C${(b[0] + (c[0] - a[0]) / t).toFixed(1)},${(b[1] + (c[1] - a[1]) / t).toFixed(1)} ${(c[0] - (e[0] - b[0]) / t).toFixed(1)},${(c[1] - (e[1] - b[1]) / t).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`; } return d; };
let hand = null, monthView = null; // the goal whose thread is in hand
/* words that fit: a cell is about 50 px wide, so a name is cut between words, never inside one if that can be helped */
const wide = (() => { let c; const m = new Map(); document.fonts?.ready?.then(() => { m.clear(); monthView?.(); }); return t => { let w = m.get(t); if (w === undefined) { c ??= document.createElement('canvas').getContext?.('2d') || {}; c.font = '600 12px Figtree,Inter,system-ui,sans-serif'; w = (c.measureText ? c.measureText(t.replace(/\u00AD/g, '')).width : t.length * 6.3) - t.length * .24; m.set(t, w); } return w; }; })();
const firstWords = (t, w) => { if (wide(t) <= w) return t; const l = t.split(/\s+/), last = l.at(-1), num = /^\d+$/.test(last) && `${l[0]} ${last}`; if (num && wide(num) <= w) return num; let k = l.length; while (k > 1 && wide(l.slice(0, k).join(' ')) > w) k--; while (k > 1 && /^(an?|the|to|of|and|or|in|on|at|for|with|my)$/i.test(l[k - 1])) k--; return l.slice(0, k).join(' '); }; // "Deep session 1" becomes "Deep 1"
const longest = t => Math.max(...t.split(/\s+/).flatMap(q => q.split('\u00AD').map((p, i, l) => wide(p + (i < l.length - 1 ? '-' : '')))));
const worksOn = n => S.plan[n].filter(b => ['deep', 'shallow', 'none'].includes(kind(b))).sort((a, b) => a.s - b.s);
const about = n => { const t = sum_(doneOn(n)), e = evNames(n), d = dayDeep(n), s = dayShallow(n); return [e, n < TODAY ? t ? `${dur(t)} deep done${t >= dayAim() - 1e-6 ? ', goal met' : ''}` : e ? '' : n < S.since ? 'Before your first day' : wd(n) > 4 ? 'A rest day' : 'No deep work' : [d ? dur(d) + ' deep' : '', s ? dur(s) + ' shallow' : ''].filter(Boolean).join(', ') || (e ? '' : 'Nothing planned')].filter(Boolean).join(', '); };
const tells = (n, names = true) => { // the reading line: the day and its hours, then the full names that a cell has no room for
  const past = n < TODAY, t = sum_(doneOn(n)), d = dayDeep(n), s = dayShallow(n), h = past ? t && dur(t) + ' deep' : d ? dur(d) + ' deep' : s && dur(s) + ' shallow', e = evNames(n), l = names || !past ? [...new Set(worksOn(n).map(nameOf))].join(', ') : '';
  const say = [e, past ? t >= dayAim() - 1e-6 ? 'Goal met' : t ? l ? '' : 'Part of the goal' : e || wd(n) > 4 || n < S.since ? '' : 'No deep work' : '', l].filter(Boolean).join('. ') || (past ? n < S.since ? 'Before your first day' : 'A rest day' : 'Nothing planned'); return `${DN[wd(n)]} ${dname(n)}${h ? ', ' + h : ''}<small class="two">${esc(say)}</small>`; };
/* what each day of a month carries, in rows: events first, joined across their days, then the boxes in the order of the day. What doesn't fit is counted */
const MTOP = 24;
function dress(m, rowsN, R, cw, bare) {
  const n0 = doy(m, 1), z0 = n0 + mLen(m) - 1, w0 = n0 - wd(n0), out = [];
  for (let q = 0; q < rowsN; q++) {
    const a = Math.max(n0, w0 + q * 7), z = Math.min(z0, w0 + q * 7 + 6); for (let n = a; n <= z; n++) out[n - n0] = { ev: [], used: [], hid: 0, work: bare ? [] : worksOn(n) };
    for (const e of shown(a, z).sort((x, y) => y.len - x.len || y.off - x.off || x.d - y.d)) {
      const s = Math.max(a, e.d), t = Math.min(z, e.d + e.len - 1), days = out.slice(s - n0, t - n0 + 1), len = days.length, plain = !e.off && e.set !== 'me', w = len * cw - (plain ? 2 : 5), size = k => wide(k) - (plain ? k.length * .24 : 0), name = [e.n, e.k].find(k => size(k) <= w), cap = R - (days.some(d => d.work.length) ? 1 : 0);
      let h = name || len > 1 || R < 2 || !/[\s\u00AD]/.test(e.k) ? 1 : 2, r = -1; for (; h && r < 0; h--) for (let i = 0; i + h <= cap; i++) if (days.every(d => !d.used[i] && (h < 2 || !d.used[i + 1]))) { r = i; h++; break; }
      if (r < 0) { days.forEach(d => d.hid++); continue; } days.forEach((d, i) => { for (let k = 0; k < h; k++) d.used[r + k] = 1; d.ev.push({ e, r, h, i, len, t: name || (h > 1 || bare ? e.k : firstWords(e.k, w)), cut: !name && (h > 1 ? longest(e.k) : size(bare ? e.k : firstWords(e.k, w))) > w, from: s + i === e.d, to: s + i === e.d + e.len - 1 }); });
    }
  }
  for (const d of out) { const room = R - d.used.length, all = d.work.length + d.hid; let l = d.work; d.at = d.used.length; if (all > room || d.hid) { const keep = Math.max(0, room - 1), by = [...l].sort((x, y) => (kind(y) === 'deep') - (kind(x) === 'deep') || x.s - y.s).slice(0, keep); l = l.filter(b => by.includes(b)); } d.show = l; d.more = bare || room < 1 ? 0 : all - l.length; }
  return out;
}
function fillDay(c, n, d, { cw, rh, old }) {
  const had = old && new Set([...c.querySelectorAll('[data-b]')].map(q => q.dataset.b)), top = r => MTOP + r * rh; c.className = 'mday' + (n === TODAY ? ' now' : n < TODAY ? ' past' : '') + (dayOff(n) ? ' hol' : '');
  c.innerHTML = `<b class="num">${dnum(n)}</b>` + d.ev.map(({ e, r, h, i, len, t, cut, from, to }) => `<em class="${e.off ? 'off' : e.set === 'me' ? 'me' : 'day'}${from ? ' a' : ''}${to ? ' z' : ''}${h > 1 ? ' two' : ''}${cut ? ' cut' : ''}" style="top:${top(r)}px;height:${h * rh - 2}px"><u style="left:${-i * cw}px;width:${len * cw}px;line-height:${h > 1 ? 14 : rh - 2}px">${esc(t)}</u></em>`).join('')
    + d.show.map((b, i) => { const t = firstWords(nameOf(b), cw - 5); return `<i class="bx ${kind(b)}${wide(t) > cw - 4 ? ' cut' : ''}" data-b="${b.id}" style="--c:${hueB(b)};top:${top(d.at + i)}px;height:${rh - 2}px;line-height:${rh - 2}px"><span>${esc(t)}</span></i>`; }).join('') + (d.more ? `<small class="num" style="top:${top(d.at + d.show.length)}px;line-height:${rh - 2}px">+${d.more} more</small>` : '');
  c.setAttribute('aria-label', `${FULL[wd(n)]} ${dname(n)}, ${about(n)}. Opens the day.`); if (had) c.querySelectorAll('[data-b]').forEach(q => { if (!had.has(q.dataset.b)) mv(q, [{ opacity: 0, transform: 'scaleY(.3)' }, { opacity: 1, transform: 'none' }], 380, '--pop'); });
}
/* a day opens out of its own place: the page starts as that cell and grows. The month stays behind it and fades */
function enterDay(n, c) {
  if (typeof Flier !== 'undefined') return openDay(n, null, 1); // the shared movement already grows a day out of its cell
  const a = pane.getBoundingClientRect(), q = c?.getBoundingClientRect(), old = q?.width && depart(); openDay(n); if (!old) return; Object.assign(pane.style, { transformOrigin: '0 0', zIndex: 1, background: 'var(--bg)', borderRadius: '18px' });
  mv(old, [{ opacity: 1 }, { opacity: 0 }], 280, null).then(() => old.remove()); mv(pane, [{ transform: `translate(${(q.left - a.left).toFixed(1)}px,${(q.top - a.top).toFixed(1)}px) scale(${(q.width / a.width).toFixed(4)},${(q.height / a.height).toFixed(4)})`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], 460, '--move').then(() => { Object.assign(pane.style, { transformOrigin: '', zIndex: '', background: '', borderRadius: '' }); });
}
V['month.plan'] = () => S.threads ? threadMonth() : blockMonth();
let monthTurn = null; // the arrows: while the month is on the screen only its days slide, as pages side by side. Pressing again catches them half way
function blockMonth() {
  pane.className = 'page'; pane.innerHTML = `<div class="tip" id="mtip"><span class="s"></span></div><div class="mdn">${DN.map(d => `<span>${d}</span>`).join('')}</div><div class="msheet" id="mview"><div class="peek num" id="msay"></div></div>`;
  const view = $('#mview'), tip = $('#mtip span'), names = $('.mdn', pane), pos = new Spring(S.mon, [520, 43], .001), leaves = new Map(); let me = null, W = 0, going = false;
  const slide = () => leaves.forEach((q, m) => { q.style.transform = m === pos.x ? '' : `translateX(${((m - pos.x) * (W + 8)).toFixed(1)}px)`; });
  function words() { const from = Math.max(TODAY, doy(S.mon, 1)), next = shown(from).sort((a, b) => a.d - b.d)[0], t = `Glide to look, tap to open, double tap to plan.${next ? `<br>Next: ${esc(next.n)}, ${dname(next.d)}` : ''}`, had = tip._t; if (had === t) return; tip._t = t; tip.innerHTML = t; if (had) roll(tip); }
  function leaf() { // one month: its days, and what a finger does on them
    const m = S.mon, n0 = doy(m, 1), N = mLen(m), first = wd(n0), rowsN = Math.ceil((first + N) / 7); leaves.get(m)?.remove();
    const B = el(`<div id="mo"><i class="mgap"></i><i class="mgap"></i>${Array.from({ length: N }, (_, i) => `<button class="mday" data-d="${n0 + i}"></button>`).join('')}<div id="ghost"></div></div>`), cells = $$('.mday', B); leaves.set(m, B); view.prepend(B); let H, cw, ch, x0, rh, R, pinch = null, up = null; const pt = new Map(), xy = i => [x0 + ((i + first) % 7) * cw, Math.floor((i + first) / 7) * ch];
    const size = () => { W = B.clientWidth || 352; H = B.clientHeight || 480; cw = Math.floor(W / 7); x0 = W - cw * 7 >> 1; ch = Math.floor(H / rowsN); R = Math.max(1, Math.floor((ch - MTOP) / 17)); rh = Math.min(20, Math.floor((ch - MTOP) / R)); names.style.cssText = `grid-template-columns:repeat(7,${cw}px);margin-left:${4 + x0}px`; cells.forEach((c, i) => { const [x, y] = xy(i); Object.assign(c.style, { left: x + 'px', top: y + 'px', width: cw + 'px', height: ch + 'px' }); }); [[x0, 0, first * cw], [x0 + (first + N - (rowsN - 1) * 7) * cw, (rowsN - 1) * ch, (rowsN * 7 - first - N) * cw]].forEach(([x, y, w], i) => { $$('.mgap', B)[i].style.cssText = `left:${x}px;top:${y}px;width:${w}px`; }); };
    const hit = f => { const c = Math.max(0, Math.min(6, Math.floor((f.x - x0) / cw))), r = Math.max(0, Math.min(rowsN - 1, Math.floor(f.y / ch))), n = n0 + r * 7 + c - first; return n >= n0 && n < n0 + N ? n : null; }, lift = n => { const c = n !== null ? cells[n - n0] : null; if (c === up) return; up?.classList.remove('up'); up = c; up?.classList.add('up'); }, quiet_ = on => tip.parentNode.classList.toggle('hush', on);
    size(); peek(B, { say: $('#msay', view), // the day under the finger grows and its neighbors give way
      paint(p, a) { cells.forEach((c, i) => { const [x, y] = xy(i), dx = x + cw / 2 - p.x, dy = y + ch / 2 - p.y, d = Math.hypot(dx / cw, dy / ch), k = a * G2(d, .7), push = a * 12 * d * G2(d, 1.5); c.style.transform = k > .003 || push > .1 ? `translate(${(dx / cw / (d || 1) * push).toFixed(1)}px,${(dy / ch / (d || 1) * push).toFixed(1)}px) scale(${(1 + .25 * k).toFixed(3)})` : ''; c.style.zIndex = k > .5 ? 3 : k > .15 ? 2 : 1; }); },
      read(f) { if (pinch) return ''; const n = hit(f); lift(n); quiet_(true); return n !== null ? tells(n) : mName(m); },
      open(f) { const n = hit(f); if (n !== null && !pinch) enterDay(n, cells[n - n0]); },
      twice(f) { const n = hit(f); if (n === null) return; if (n >= TODAY) S.arm = true; else toast('That day has passed.'); enterDay(n, cells[n - n0]); }, // a day this small is planned from the inside
      looked() { fire('looked'); } }); const kill = offPage;
    const XY = e => { const b = B.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
    B.addEventListener('pointerdown', e => { pt.set(e.pointerId, XY(e)); if (pt.size === 2) pinch = spread(); }); B.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, XY(e)); if (pinch && pt.size === 2 && spread() < pinch * .72) { pinch = null; pt.clear(); toYear(); } });
    for (const t of ['pointerup', 'pointercancel']) B.addEventListener(t, e => { pt.delete(e.pointerId); lift(null); quiet_(false); if (!pt.size) setTimeout(() => { pinch = null; }); });
    B.onclick = e => { const d = e.target.closest('[data-d]'); if (d && e.detail === 0) enterDay(+d.dataset.d, d); };
    const sync = old => { const l = dress(m, rowsN, R, cw); cells.forEach((c, i) => fillDay(c, n0 + i, l[i], { cw, rh, old })); words(); };
    async function demo() { // the guide's finger glides over a few days
      const G = $('#ghost', B), i0 = Math.max(0, cells.findIndex(c => +c.dataset.d >= Math.max(TODAY, n0))), y0 = xy(i0)[1] + ch / 2, e = (t, x, y) => { const q = new Event(t), r = B.getBoundingClientRect(); Object.assign(q, { pointerId: 'show', clientX: x + r.left, clientY: y + r.top, button: 0 }); B.dispatchEvent(q); }, at = u => [cw / 2 + (W - cw) * u, y0 + ch * u], put = u => { const [x, y] = at(u); G.style.transform = `translate(${x}px,${y}px)`; return [x, y]; };
      put(0); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (!B.isConnected) return; e('pointerdown', ...at(0)); const t0 = performance.now(); await new Promise(res => { const s = () => { const q = Math.min(1, (performance.now() - t0) / 1800); if (B.isConnected) e('pointermove', ...put(q * q * (3 - 2 * q))); q < 1 && B.isConnected ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(300); G.style.visibility = 'hidden'; if (B.isConnected) e('pointerup', ...at(1));
    }
    page = { sync: () => sync(true), demo, look() {}, drop() {}, pending: () => false, armed: () => false, busy: () => false, grid: () => gridOf(B, x0, cw * 7, ch * rowsN), geometry: () => ({ at: n => { const [x, y] = xy(n - n0); return [x + cw / 2, y]; }, cw, ch, H, n0, R }) }; monthView = page.sync; sync();
    me = { m, B, fit() { if (B.clientHeight && (B.clientHeight !== H || B.clientWidth !== W)) { size(); sync(); } }, off() { kill(); quiet_(false); $('#msay', view).style.visibility = 'hidden'; B.removeAttribute('id'); B.inert = true; B.classList.add('gone'); lift(null); } };
  }
  leaf(); const ro = globalThis.ResizeObserver ? new ResizeObserver(() => me.fit()) : null; ro?.observe(view);
  monthTurn = d => {
    me.off(); turn($('#h'), () => { $('#h').textContent = mName(S.mon); }, d); if ($('#hs').textContent !== WHEN.month()) turn($('#hs'), () => { $('#hs').textContent = WHEN.month(); }, d); const clear = () => leaves.forEach((q, m) => { if (m !== S.mon) { q.remove(); leaves.delete(m); } }); leaf(); offPage = leave; pos.go(S.mon); if (calm() || globalThis.__still) { pos.set(S.mon); clear(); return true; }
    slide(); if (!going) { going = true; flow(dt => { if (!view.isConnected) return going = false; const more = pos.step(dt); slide(); if (!more) { going = false; clear(); } return more; }); } return true;
  };
  const leave = () => { me.off(); ro?.disconnect(); page = monthView = monthTurn = null; }; offPage = leave;
}
/* the optional threads: each goal's booked days are joined by a line, and drawing it across days books deep work */
function threadMonth() {
  pane.className = 'page'; const m = S.mon, first = wd(doy(m, 1)), N = mLen(m), n0 = doy(m, 1), rowsN = Math.ceil((first + N) / 7), all = Array.from({ length: N }, (_, i) => n0 + i);
  pane.innerHTML = `<div id="spools">${GOALS.map((g, j) => `<button class="spool" data-g="${j}" style="--c:${HUES[g.c]}"><i></i><span>${esc(g.n)}</span></button>`).join('')}</div><div class="tip" id="mtip"><span class="s"></span><button class="pill" data-hand="off" hidden>Done</button></div><div class="mdn">${DN.map(d => `<span>${d}</span>`).join('')}</div><div class="msheet" id="mo"><i id="mcur"></i>${all.map(n => `<button class="mday" data-d="${n}"></button>`).join('')}<svg id="mth" aria-hidden="true">${GOALS.map((g, j) => `<path class="th" data-j="${j}" style="--c:${HUES[g.c]}"/>`).join('')}<path class="th live"/><g id="mkn"></g></svg><div class="peek num" id="msay"></div><div id="ghost"></div></div>`;
  const B = $('#mo'), cells = $$('.mday', B), svg = $('#mth', B), paths = $$('.th[data-j]', svg), live = $('.live', svg), kn = $('#mkn', svg), cur = $('#mcur', B), say = $('#msay', B), tip = $('#mtip span'), J = GOALS.length, lab = new Label(say), cx = new Spring(0, SP.snap), cy_ = new Spring(0, SP.snap), co = new Spring(0, SP.fade, .01), knots = new Map(), ex = new Spring(0, SP.move), ey = new Spring(0, SP.move), shape_ = GOALS.map(() => null); let live_ = null;
  let W, H, cw, ch, f = null, dead = false, raf = 0, last = 0, said = '', off = false, over = null, pinch = null, ks = [], tmp = []; const pt = new Map();
  const O = GOALS.map(() => ({})), Vv = GOALS.map(() => ({})), hand_ = () => hand !== null;
  const buzz = ms => { try { if (f) navigator.vibrate?.(ms); } catch {} }, run_ = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const at = n => { const i = n - n0 + first; return [(i % 7 + .5) * cw, Math.floor(i / 7) * ch]; }, lane = j => 42 + (j + .5) * (ch - 46) / J;
  const hit = (x, y) => { const c = Math.max(0, Math.min(6, Math.floor(x / cw))), q = Math.max(0, Math.min(rowsN - 1, Math.floor(y / ch))), n = n0 + q * 7 + c - first; return n >= n0 && n < n0 + N ? n : null; };
  function size() { W = B.clientWidth || 340; H = B.clientHeight || 430; cw = Math.floor(W / 7); ch = Math.floor(H / rowsN); $('.mdn', pane).style.gridTemplateColumns = `repeat(7,${cw}px)`; cells.forEach((c, i) => { const [x, y] = at(n0 + i); c.style.cssText = `left:${x - cw / 2}px;top:${y}px;width:${cw}px;height:${ch}px`; }); cur.style.width = cw - 4 + 'px'; cur.style.height = ch - 4 + 'px'; }
  /* knots are the days a goal has deep work booked. Between them the thread hangs, and the longer the wait since the last time, the lower */
  const last_ = j => { for (let n = TODAY; n > TODAY - 200; n--) if (doneOn(n)[GOALS[j].c]) return n; return TODAY - 200; };
  function goal(j, n) {
    const K = ks[j]; if (n <= TODAY) return n === TODAY ? 0 : null; let a = TODAY, b = null; for (const k of K) { if (k <= n) a = k; else { b = k; break; } } if (a === n) return 0;
    const top = (ch - 46) / J * .95; if (b === null) return n === a + 1 ? top * .8 : null; const gap = b - (a === TODAY ? Math.max(last_(j), TODAY - 20) : a), u = (n - a) / (b - a); return Math.min(top, 1.5 + Math.max(0, gap - 2) * 1.5) * 4 * u * (1 - u);
  }
  function sync() {
    if (dead) return; tmp = f?.path?.length ? f.path.filter(q => !q.why).map(q => q.n) : [];
    ks = GOALS.map((g, j) => { return [...new Set([...daysFrom(TODAY + 1), ...(hand === j ? tmp : [])])].filter(n => n > TODAY && (knotted(n, j) || hand === j && tmp.includes(n))).sort((a, b) => a - b); });
    const days_ = dress(m, rowsN, 1, cw, true); cells.forEach((c, i) => fillDay(c, n0 + i, days_[i], { cw, rh: 17 }));
    const used = new Set(), first__ = !knots.size && !shape_[0]; GOALS.forEach((g, j) => { // a knot pops in, and the same knot stays until it is untied
      for (const n of ks[j]) if (n >= n0 && n < n0 + N) { const k = j + '.' + n; used.add(k); let c = knots.get(k); if (!c) { c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.dataset.j = j; c.dataset.n = n; c.style.setProperty('--c', HUES[g.c]); kn.append(c); knots.set(k, c); if (!first__) mv(c, [{ scale: 0 }, { scale: 1 }], 380, '--pop'); } c.setAttribute('r', hand === j && tmp.includes(n) && !knotted(n, j) ? 7 : 5); c.setAttribute('class', 'kn' + (hand_() && hand !== j ? ' dim' : '')); }
      const now_ = ks[j].join(); if (shape_[j] !== null && shape_[j] !== now_ && !calm()) { const p = paths[j], o = p.cloneNode(); $$(`.was[data-w="${j}"]`, svg).forEach(q => q.remove()); o.removeAttribute('data-j'); o.dataset.w = j; o.classList.add('was'); p.before(o); mv(o, [{ opacity: 1 }, { opacity: 0 }], 260, null).then(() => o.remove()); mv(p, [{ opacity: .3 }, { opacity: 1 }], 200, null); } shape_[j] = now_; });
    for (const [k, c] of knots) if (!used.has(k)) { knots.delete(k); c.classList.add('bye'); mv(c, [{ scale: 1 }, { scale: 0 }], 170, null).then(() => c.remove()); }
    $$('.spool').forEach((b, j) => b.setAttribute('aria-pressed', hand === j)); B.classList.toggle('inhand', hand_()); if (hand_()) B.style.setProperty('--c', HUES[GOALS[hand].c]); paths.forEach((p, j) => p.classList.toggle('dim', hand_() && hand !== j));
    const next = shown().sort((a, b) => a.d - b.d)[0]; const pill = $('[data-hand]'); if (pill.hidden === hand_()) { pill.hidden = !hand_(); if (hand_()) mv(pill, [{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1 }], 360, '--pop'); } const tip_ = !GOALS.length ? 'A thread belongs to a goal. Add one on the Goals tab.' : hand_() ? '<b>Draw from one day to another.</b> Each workday gets 90 minutes.' : `Tap a goal to pick up its thread.${next ? `<br>Next: ${esc(next.n)}, ${dname(next.d)}` : ''}`; if (tip._t !== tip_) { const had = tip._t; tip._t = tip_; tip.innerHTML = tip_; if (had) roll(tip); } run_();
  }
  function draw() {
    const [tx, ty] = at(TODAY), inM = TODAY >= n0 && TODAY < n0 + N;
    paths.forEach((p, j) => { // one stretch for each week the thread runs through
      let d = ''; for (let q = 0; q < rowsN; q++) {
        const P = []; for (let c = 0; c < 7; c++) { const n = n0 + q * 7 + c - first; if (n < n0 || n >= n0 + N) continue; const g = goal(j, n); if (g === null) continue; const [x, y] = at(n); if (n === TODAY) { P.push([x, y + lane(j)]); continue; }
          const pn = goal(j, n - 1); if (!P.length && pn !== null) P.push([x - cw / 2, y + lane(j) + (g + pn) / 2]); P.push([x, y + lane(j) + (O[j][n] || 0)]); if ((c === 6 || n === n0 + N - 1) && goal(j, n + 1) !== null) P.push([x + cw / 2, y + lane(j) + (goal(j, n + 1) + g) / 2]); }
        if (P.length > 1) d += curve(P); } p.setAttribute('d', d); });
    $$('.kn', kn).forEach(c => { const n = +c.dataset.n, j = +c.dataset.j, [x, y] = at(n); c.setAttribute('cx', x); c.setAttribute('cy', (y + lane(j) + (O[j][n] || 0)).toFixed(1)); });
    if (f?.go && hand_() && !off) { const l = f.path.filter(q => !q.why).at(f.at < f.from ? 0 : -1); const [x, y] = l ? at(l.n) : inM ? [tx, ty] : [f.x, f.y]; const Y = l || inM ? y + lane(hand) : y; live_ = [x, Y]; ex.set(f.x); ey.set(f.y); live.setAttribute('d', `M${x},${Y}L${f.x.toFixed(1)},${f.y.toFixed(1)}`); live.style.setProperty('--c', HUES[GOALS[hand].c]); }
    else if (live_) { ex.go(live_[0]); ey.go(live_[1]); if (Math.hypot(ex.x - live_[0], ey.x - live_[1]) < 3) { live_ = null; live.setAttribute('d', ''); } else live.setAttribute('d', `M${live_[0]},${live_[1]}L${ex.x.toFixed(1)},${ey.x.toFixed(1)}`); } // let go: the loose end springs back
    cur.style.visibility = co.x > .02 ? 'visible' : 'hidden'; cur.style.opacity = co.x.toFixed(2); cur.style.transform = `translate(${cx.x.toFixed(1)}px,${cy_.x.toFixed(1)}px)`;
  }
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(.034, (ts - (last || ts - 16)) / 1000); last = ts; let still = true;
    for (let j = 0; j < J; j++) for (const n of all) { const g = goal(j, n); if (g === null) { O[j][n] = 0; Vv[j][n] = 0; continue; } const w = g; O[j][n] ??= 0; Vv[j][n] ??= 0; if (calm()) { O[j][n] = w; continue; } for (let k = 0; k < 2; k++) { Vv[j][n] += ((w - O[j][n]) * 260 - Vv[j][n] * 13) * dt / 2; O[j][n] += Vv[j][n] * dt / 2; } if (Math.abs(w - O[j][n]) > .1 || Math.abs(Vv[j][n]) > 2) still = false; else { O[j][n] = w; Vv[j][n] = 0; } }
    for (const q of [ex, ey, cx, cy_, co, lab]) if (q.step(dt)) still = false; draw(); if (f?.go || !still || live_) raf = requestAnimationFrame(frame); else last = 0;
  }
  const pluck = n => { if (calm() || n <= TODAY) return; for (let j = 0; j < J; j++) if (goal(j, n) !== null) { Vv[j][n] = (Vv[j][n] || 0) + 70; if (goal(j, n - 1) !== null) Vv[j][n - 1] = (Vv[j][n - 1] || 0) + 30; if (goal(j, n + 1) !== null) Vv[j][n + 1] = (Vv[j][n + 1] || 0) + 30; } };
  const words = (t, n = '') => { if (t + n === said) return; said = t + n; lab.set(t ? t + (n ? `<small>${esc(n)}</small>` : '') : ''); run_(); };
  const point = n => { if (over === n) return; over = n; co.go(n !== null ? 1 : 0); run_(); if (n !== null) { const [x, y] = at(n), X = x - cw / 2 + 2; if (co.x < .1) { cx.set(X); cy_.set(y + 2); } else { cx.go(X); cy_.go(y + 2); } } };
  /* drawing: the thread runs from the day you began to the day under your finger, over as many weeks as you like. It skips rest days and days off */
  const why = n => n < TODAY ? 'That day has passed' : knotted(n, hand) ? 'Already on this thread' : room90(n) === null ? 'No 90 minutes free' : '';
  function cross(n) {
    if (n === null || f.at === n) return; f.from ??= n; f.at = n; const a = Math.min(f.from, n), z = Math.max(f.from, n); f.path = []; for (let q = a; q <= z; q++) f.path.push({ n: q, why: why(q) || (dayOff(q) ? evNames(q) + ', skipped' : wd(q) > 4 && q !== f.from ? 'A rest day, skipped' : '') });
    const w = f.path.find(q => q.n === n).why; buzz(/No 90|passed/.test(w) ? 28 : 9); sync(); pluck(n);
  }
  function tie(l) { const g = GOALS[hand], made = l.map(n => { const s = room90(n); if (s === null) return null; const b = Object.assign(box(s, s + 1.5, g.t, 1), { ahead: 1 }); S.plan[n].push(b); return [n, b]; }).filter(Boolean); if (made.length) { toast(`Booked ${made.length === 1 ? dname(made[0][0]) + ' at ' + clock(made[0][1].s) : made.length + ' days'}.`, () => { made.forEach(([n, b]) => { S.plan[n] = S.plan[n].filter(q => q !== b); }); monthView?.(); }); fire('tied'); } }
  const lay = () => { hand = null; f = null; sync(); };
  function start(id, x, y) { f = { id, x, y, x0: x, y0: y, t: performance.now(), path: [] }; }
  function move(x, y, cy) {
    if (!f) return; const px = f.x, py = f.y; f.x = x; f.y = y; if (!f.go && Math.hypot(x - f.x0, y - f.y0) < 8) return; const first_ = !f.go; f.go = true;
    if (hand_()) { bin.on('Let go here to cancel'); const o = bin.over(cy); if (o !== off) { off = o; bin.set(o); buzz(14); } if (off) { words('Let go to cancel'); point(null); return run_(); } if (first_) cross(hit(f.x0, f.y0)); const k = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 12)); for (let i = 1; i <= k; i++) { const X = px + (x - px) * i / k, Y = py + (y - py) * i / k; if (Y >= 0 && Y <= H) cross(hit(X, Y)); }
      const l = f.path.filter(q => !q.why), w = f.path.find(q => q.n === f.at); point(f.at ?? null); words(l.length ? `${l.length} ${l.length === 1 ? 'day' : 'days'}, ${dur(l.length * 1.5)}` : w ? `${DN[wd(w.n)]} ${dname(w.n)}` : mName(m), w?.why || (w ? `${DN[wd(w.n)]} ${dname(w.n)}` : '')); return run_(); }
    const n = hit(x, y); if (n !== null && n !== over) { pluck(n); buzz(4); } point(n); words(n !== null ? `${DN[wd(n)]} ${dname(n)}` : mName(m), n !== null ? about(n) : ''); run_();
  }
  function end(keep) {
    const q = f, c = off; f = null; off = false; bin.off(); words(''); point(null); if (!q) return; const n = hit(q.x, q.y); sync(); if (!keep) return;
    if (q.go) { if (!hand_()) return; if (c) return toast('Cancelled. The thread is still in your hand.'); const l = q.path.filter(p => !p.why).map(p => p.n); if (l.length) tie(l); else if (q.path.length) toast(q.path.find(p => p.n === q.at).why + '.'); return sync(); }
    if (n === null) return; if (!hand_()) return openDay(n, null, 1);
    if (n > TODAY && knotted(n, hand)) { const was = S.plan[n], g = GOALS[hand]; S.plan[n] = was.filter(b => !(kind(b) === 'deep' && task(b.t)?.c === g.c)); toast(`Taken off ${dname(n)}.`, () => { S.plan[n] = was; monthView?.(); }); return sync(); }
    const w = why(n); w ? toast(w + '.') : tie([n]); sync(); pluck(n);
  }
  const XY = e => { const b = B.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  B.onpointerdown = e => { if (e.button > 0) return; const [x, y] = XY(e); pt.set(e.pointerId, [x, y]); try { B.setPointerCapture(e.pointerId); } catch {} if (pt.size === 2) { end(false); pinch = spread(); return; } if (!f && !pinch) start(e.pointerId, x, y); };
  B.onpointermove = e => { const [x, y] = XY(e); if (pt.has(e.pointerId)) pt.set(e.pointerId, [x, y]); if (pinch) { if (pt.size === 2 && spread() < pinch * .72) { pinch = null; pt.clear(); toYear(); } return; } if (f?.id === e.pointerId) move(x, y, e.clientY); };
  B.onpointerup = e => { pt.delete(e.pointerId); if (pinch) { if (!pt.size) pinch = null; return; } if (f?.id === e.pointerId) end(true); }; B.onpointercancel = e => { pt.delete(e.pointerId); if (!pt.size) pinch = null; if (f?.id === e.pointerId) end(false); };
  B.onclick = e => { const d = e.target.closest('[data-d]'); if (d && e.detail === 0) { f = null; start(0, ...at(+d.dataset.d).map((v, i) => v + (i ? 20 : 0))); end(true); } }; // a keyboard press
  pane.onclick = e => { const g = e.target.closest('[data-g]'); if (g) { const j = +g.dataset.g; hand = hand === j ? null : j; if (f) end(false); sync(); if (hand !== null) { for (const n of all) if (goal(j, n) !== null) Vv[j][n] = (Vv[j][n] || 0) - 60; run_(); fire('inhand'); } } if (e.target.closest('[data-hand]')) lay(); };
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { if (B.clientHeight && (B.clientHeight !== H || B.clientWidth !== W)) { size(); sync(); } }) : null; ro?.observe(B);
  async function demo() { // the guide's finger draws the reading goal across three days
    if (f) return; hand = 2; sync(); await wait(calm() ? 30 : 500); if (dead) return; const l = all.filter(n => n > TODAY && wd(n) < 5 && !dayOff(n) && !knotted(n, 2) && room90(n) !== null), a = l.find(n => [1, 2].every(k => l.includes(n + k) && wd(n + k) === wd(n) + k)); if (!a) return lay();
    const G = $('#ghost', B), [x0, y0] = at(a), x1 = at(a + 2)[0], y = y0 + ch * .6, put = x => G.style.transform = `translate(${x}px,${y}px)`; put(x0); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (dead || f) return; start('show', x0, y); const t0 = performance.now(); await new Promise(res => { const s = () => { const q = Math.min(1, (performance.now() - t0) / 1100), x = x0 + (x1 - x0) * q * q * (3 - 2 * q); put(x); if (!dead) move(x, y); q < 1 && !dead ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(300); G.style.visibility = 'hidden'; if (!dead) { end(true); lay(); }
  }
  page = { sync, demo: () => GOALS[2] && demo(), look() {}, drop: lay, pending: () => false, armed: hand_, busy: () => !!f, grid: () => gridOf(B, 0, cw * 7, ch * rowsN), geometry: () => ({ at, lane, cw, ch, H, ks, O, off, over, hand, path: f?.path, n0 }) }; monthView = sync;
  offPage = () => { dead = true; hand = null; bin.off(); ro?.disconnect(); page = monthView = null; }; size(); sync(); draw();
};
/* from far away: the year. A month shrinks into its own small month, and grows out of it again. Both sheets make the same movement, so every day stays on its day */
const gridOf = (n, x, w, h, y = 0) => { const a = pane.getBoundingClientRect(), q = n.getBoundingClientRect(); return { ox: q.left - a.left, oy: q.top - a.top, x: q.left - a.left + x, y: q.top - a.top + y, w, h }; };
function hop(m, to) { // between the month and the year, both ways: the month's days shrink into their small place, or grow out of it. Caught half way, they turn round from where they are
  const a = $('#mo,#yr', pane), P = page?.grid?.(m), at = where(a), left = P?.w ? depart() : null, out = left?.n; S.mon = m; { const put = () => go('month', to, true), d = to === 'year' ? -1 : 1; out ? turn($('#h'), () => turn($('#hs'), put, d), d) : put(); } if (!out) return calm() && mv(pane, [{ opacity: 0 }, { opacity: 1 }], 120, null);
  P.ox -= at.x; P.x -= at.x; P.oy -= at.y; P.y -= at.y; const Q = page.grid(m), b = $('#mo,#yr', pane), other = '.tip,.mdn,#spools', mid = q => q.y + q.h / 2, k = Q.w / P.w, k0 = at.k / k, v = at.v, vk = (v.k || 0) / k; a.style.transformOrigin = b.style.transformOrigin = '0 0';
  $$(other, out).forEach(n => slide(n, { o: 0 }, { fade: SP.gone })); $$(other, pane).forEach(n => slide(n, {}, { from: { o: 0 }, delay: 160 }));
  const on = (ox, x, oy, y) => ({ x: at.x + ox + at.k * (x - ox), y: at.y + oy + at.k * (y - oy) }), p = on(P.ox, P.x, P.oy, mid(P)); // where the days are on the screen now
  slide(a, { k, x: Q.x - P.ox - k * (P.x - P.ox), y: mid(Q) - P.oy - k * (mid(P) - P.oy), o: 0 }, { s: SP.fly, fade: to === 'year' ? SP.fade : SP.move }).then(ok => ok && out.remove());
  slide(b, {}, { from: { k: k0, x: p.x - Q.ox - k0 * (Q.x - Q.ox), y: p.y - Q.oy - k0 * (mid(Q) - Q.oy), o: 0, v: { k: vk, x: (v.x || 0) + (v.k || 0) * (P.x - P.ox) - vk * (Q.x - Q.ox), y: (v.y || 0) + (v.k || 0) * (mid(P) - P.oy) - vk * (mid(Q) - Q.oy) } }, s: SP.fly }).then(ok => { if (ok) b.style.transformOrigin = ''; });
}
const toYear = () => hop(S.mon, 'year'), toMonth = m => hop(m, 'plan'); HOPS['month.plan.year'] = toYear; HOPS['month.year.plan'] = () => toMonth(S.mon);
V['month.year'] = () => {
  pane.className = 'page'; const Y = Math.floor(S.mon / 12) * 12; // January of the year on the screen
  /* a day that has passed is a moon, filled by its deep work alone: full when the day's goal was met, pale when there was none.
     A day ahead is a dot: large and orange-red when something is planned, small and grey when nothing is */
  const cell = n => { const t = sum_(doneOn(n)), f = t / dayAim(), past_ = n < TODAY || n === TODAY && t, c = n < S.since && !t ? 'b' : past_ ? f >= 1 - 1e-6 ? 'm met' : f > 0 ? 'm part' : 'm' : S.plan[n].some(b => !['rest', 'pray'].includes(kind(b))) ? 'p' : 'u';
    return `<i class="${c}${dayOff(n) ? ' hol' : ''}${eventsOn(n).some(q => q.set === 'me') ? ' own' : ''}${n === TODAY ? ' now' : ''}"${c === 'm part' ? ` style="--f:${Math.round(100 - Math.max(.22, Math.min(.78, f)) * 100)}%"` : ''}></i>`; };
  pane.innerHTML = `<div class="tip key_"><span class="s ykey"><span><i class="m met"></i>goal met</span><span><i class="m part" style="--f:50%"></i>part of it</span><span><i class="m"></i>no deep work</span><span><i class="p"></i>planned</span><span><i class="u"></i>free</span><span><i class="hol"></i>day off</span><span><i class="own"></i>event</span></span></div><div class="msheet" id="yr">${MN.map((name, i) => [name, Y + i]).map(([name, m]) => `<button class="ym${m === mi(TODAY) ? ' now' : ''}" data-m_="${m}" aria-label="${name}${yearDeep(m) ? ', ' + dur(yearDeep(m)) + ' of deep work' : ''}"><b>${name.slice(0, 3)}</b><span>${'<i class="x"></i>'.repeat(wd(doy(m, 1)))}${Array.from({ length: mLen(m) }, (_, i) => cell(doy(m, i + 1))).join('')}</span></button>`).join('')}<div class="peek num" id="msay"></div></div>`;
  const B = $('#yr'), key = $('.key_', pane), ms = $$('.ym', B), W = B.clientWidth || 352, H = B.clientHeight || 500, mw = Math.floor(W / 3), mh = Math.floor(H / 4), c = Math.min(16, Math.floor((mw - 6) / 7), Math.floor((mh - 24) / 6)), lead = mw - c * 7 >> 1; B.style.setProperty('--d', c + 'px'); B.style.setProperty('--l', lead + 'px'); let up = null, pinch = null; const pt = new Map();
  ms.forEach((n, i) => Object.assign(n.style, { left: i % 3 * mw + 'px', top: Math.floor(i / 3) * mh + 'px', width: mw + 'px', height: mh + 'px' }));
  const hit = f => { const i = Math.max(0, Math.min(2, Math.floor(f.x / mw))) + 3 * Math.max(0, Math.min(3, Math.floor(f.y / mh))), m = Y + i, x = Math.floor((f.x - i % 3 * mw - lead) / c), y = Math.floor((f.y - Math.floor(i / 3) * mh - 22) / c), d = y * 7 + x - wd(doy(m, 1)) + 1; return { m, n: x >= 0 && x < 7 && d >= 1 && d <= mLen(m) ? doy(m, d) : null }; };
  const mark = n => { up?.classList.remove('up'); up = n !== null ? ms[dm(n)[1]].querySelectorAll('span>i:not(.x)')[dnum(n) - 1] : null; up?.classList.add('up'); };
  peek(B, { say: $('#msay'), paint(p, a) { ms.forEach((n, i) => { const x = (i % 3 + .5) * mw, y = (Math.floor(i / 3) + .5) * mh, k = a * G2(Math.hypot((x - p.x) / mw, (y - p.y) / mh), .62); n.style.transform = k > .01 ? `translate(${((W / 2 - x) / W * 26 * k).toFixed(1)}px,${((H / 2 - y) / H * 26 * k).toFixed(1)}px) scale(${(1 + .3 * k).toFixed(3)})` : ''; n.style.zIndex = k > .5 ? 3 : 1; }); if (!a) mark(null); },
    read(f) { if (pinch) return ''; key.classList.add('hush'); const { m, n } = hit(f); mark(n); if (n === null) { const h = yearDeep(m), o = Array.from({ length: mLen(m) }, (_, i) => doy(m, i + 1)).filter(dayOff).length; return `${mName(m)}<small>${[h ? dur(h) + ' of deep work' : '', o ? `${o} ${o === 1 ? 'day' : 'days'} off` : ''].filter(Boolean).join(', ') || 'No days off'}</small>`; } return tells(n, false); },
    open(f) { if (!pinch) toMonth(hit(f).m); } });
  const XY = e => { const b = B.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  B.addEventListener('pointerdown', e => { pt.set(e.pointerId, XY(e)); if (pt.size === 2) pinch = spread(); }); B.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, XY(e)); if (pinch && pt.size === 2 && spread() > pinch * 1.3) { const [a, b] = [...pt.values()]; pinch = null; toMonth(hit({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }).m); } });
  for (const t of ['pointerup', 'pointercancel']) B.addEventListener(t, e => { pt.delete(e.pointerId); key.classList.remove('hush'); if (!pt.size) setTimeout(() => { pinch = null; }); });
  B.onclick = e => { const b = e.target.closest('[data-m_]'); if (b && e.detail === 0) toMonth(+b.dataset.m_); };
  const kill = offPage; page = { sync() {}, look() {}, drop() {}, pending: () => false, armed: () => false, busy: () => false, grid: m => gridOf(B, (m - Y) % 3 * mw + lead, c * 7, c * Math.ceil((wd(doy(m, 1)) + mLen(m)) / 7), Math.floor((m - Y) / 3) * mh + 22), geometry: () => ({ mw, mh, c, lead }) }; offPage = () => { kill(); page = null; };
};
const yearDeep = m => { let t = 0; for (let n = doy(m, 1); n < doy(m, 1) + mLen(m); n++) t += n <= TODAY ? sum_(doneOn(n)) : 0; return t; };
