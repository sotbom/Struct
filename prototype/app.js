{
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, app = $('#app');
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = h => Math.floor(h + 1e-6) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
const dur = h => { const m = Math.round(h * 60), a = Math.floor(m / 60), b = m % 60; return a ? a + ' h' + (b ? ' ' + b : '') : b + ' min'; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const osCalm = matchMedia('(prefers-reduced-motion: reduce)'); let calmSet = null;
const calm = () => calmSet ?? osCalm.matches;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();
function mv(node, frames, ms = 470, ease = '--settle', delay = 0) { // every scripted movement passes here, so reduced motion has one switch
  if (!node?.animate) return Promise.resolve();
  if (calm()) { if (!frames.some(f => 'opacity' in f)) return Promise.resolve(); frames = frames.map(f => ({ opacity: f.opacity ?? 1 })); ms = 120; delay = 0; ease = null; }
  return node.animate(frames, { duration: ms, delay, easing: ease ? css(ease) || 'ease-out' : 'ease-out', fill: 'backwards' }).finished.then(() => {}, () => {});
}
const appear = (n, step = 0) => n.forEach((x, i) => mv(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 380, '--settle', i * step));
const TICK = '<svg width="14" height="14" viewBox="0 0 14 14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
let toastT;
function toast(t, undo) {
  const d = el(`<div>${esc(t)}${undo ? '<button>Undo</button>' : ''}</div>`); $('#toast').replaceChildren(d); if (undo) $('button', d).onclick = () => { undo(); d.remove(); };
  mv(d, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }]); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 3600);
}
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

/* ---------- sample data ---------- */
const HUES = { blue: '#1f65a8', plum: '#9a4795', teal: '#0b7270', ochre: '#8a5a00', indigo: '#5f59c2', pink: '#b0346b', green: '#3d6e2c', slate: '#566a7a' };
const TASKS = [
  { id: 'prop', n: 'Client proposal', c: 'blue', deep: 1 }, { id: 'web', n: 'Website plan', c: 'plum', deep: 1 }, { id: 'form', n: 'Order form test', c: 'teal', deep: 0 },
  { id: 'calls', n: 'Client calls', c: 'ochre', deep: 0 }, { id: 'small', n: 'Small tasks', c: 'green', deep: 0 }, { id: 'inv', n: 'Invoices', c: 'pink', deep: 0 },
  { id: 'lunch', n: 'Lunch', rest: 1 }, { id: 'break', n: 'Break', rest: 1 }];
const task = id => TASKS.find(t => t.id === id), hue = t => t?.c ? HUES[t.c] : 'transparent';
const kind = b => { const t = task(b.t); return !t ? 'none' : t.rest ? 'rest' : b.deep ? 'deep' : 'shallow'; };
let uid = 0;
const box = (s, e, t, deep) => ({ id: 'b' + ++uid, s, e, t, deep: deep ?? task(t)?.deep ?? 0 });
const sample = () => [box(9, 11, 'prop'), box(11, 11.5, 'break'), box(11.5, 12, 'small'), box(12, 13, 'web'), box(13, 14, 'lunch'), box(14, 15, 'calls'), box(15, 16.5, 'form'), box(16.5, 17, 'inv')];
const FIN = 17.5, WORK = [9, 18];
const HIST = [[9, 11, 'prop'], [11, 11.5, 'break'], [11.5, 12, null, 'Urgent request'], [12, 13, 'web'], [13, 14, 'lunch'], [14, 15, 'calls'], [15, 16, 'form'], [16, 16.5, null, ''], [16.5, 17, 'inv']];
const LINES = { 9: 'Pricing table still needs the shipping cost.', 11.5: 'A client needed a quote today.', 12: 'Page list is settled. The home page text comes next.', 15: 'Works on the phone. Check it on the PC.' };
const S = { tab: 'today', sub: { today: 'plan', week: 'hours', month: 'goals', goals: 'season' }, now: 14.5, boxes: sample(), acts: [], lines: { ...LINES }, notes: ['Ask about the hosting bill', 'Try a one-page price table'], tour: -1, share: [3, 2, 1], ahead: [[0, 1, 2, 4], [0, 2, 3], [1, 3], []] };
const history = upto => HIST.filter(h => h[0] < upto).map(([s, e, t, n]) => ({ s, e: Math.min(e, upto), t, n, deep: task(t)?.deep || 0 }));
const cur = () => S.boxes.find(b => S.now >= b.s && S.now < b.e), sortB = () => S.boxes.sort((a, b) => a.s - b.s);
const free = (s, e, not) => s >= 0 && e <= 24 && e - s >= .5 && !S.boxes.some(b => b !== not && s < b.e && e > b.s);
const total = f => S.boxes.filter(f).reduce((a, b) => a + b.e - b.s, 0);
const nameOf = b => task(b.t)?.n || 'No job yet';

/* ---------- screens: four tabs, and at most three small tabs inside each ---------- */
const NAV = { today: ['Today', { plan: 'Plan', now: 'Now', journal: 'Journal' }], week: ['Week', { hours: 'Hours', review: 'Review', next: 'Next week' }], month: ['Month', { goals: 'Goals', ahead: 'Four weeks' }], goals: ['Goals', { season: 'Season', projects: 'Projects' }] };
const WHEN = { today: 'Thursday 7 January', week: '4 to 10 January', month: 'January', goals: 'January to March' };
const HELP = {
  'today.plan': ['The page is your day', ['Each line is an hour. Glide down the page to make a box, then give it a task.', 'Glide fast for whole hours. Keep still and the line grows, so you can pick a half.', 'Solid boxes are deep work. Outlined ones are shallow.', 'Tap a box to change it. Drag it to move it.']],
  'today.now': ['One thing at a time', ['This shows the box you’re in, and what comes next.', 'If it takes longer, tap Running over. The boxes after it move, and nothing counts against you.']],
  'today.journal': ['What really happened', ['Each line is what you did, with the note you wrote when you switched.', 'Where it differs from the plan, the line says what was planned.', 'Plan match is the share of planned time that went as planned.']],
  'week.hours': ['Your deep hours', ['Each column is a day, built from its deep boxes in their own colors.', 'The dashed outline is what you had planned. A short day resets nothing.']],
  'week.review': ['Ten quiet minutes a week', ['Look at the numbers, then write what helped and what got in the way.']],
  'week.next': ['Goals get time first', ['Share out next week’s deep hours between your goals. The app books them before anything else.']],
  'month.goals': ['Are the big goals moving?', ['Each goal shows the steps you’ve ticked and its deep hours this month.']],
  'month.ahead': ['Book deep work early', ['Pick the mornings for deep work up to four weeks ahead, before other things fill them.']],
  'goals.season': ['Two or three goals', ['These lead everything else. Tick a step when it’s done.']],
  'goals.projects': ['Three at a time', ['Only three projects can be active. The rest wait, so nothing is forgotten and nothing piles up.']]
};
const pane = $('#pane'), V = {}; let offPage = null;
function go(tab, sub, still) {
  S.tab = tab; if (sub) S.sub[tab] = sub; const s = S.sub[tab], [t, subs] = NAV[tab];
  $('#h').textContent = t; $('#hs').textContent = WHEN[tab];
  $('#subs').innerHTML = Object.entries(subs).map(([k, n]) => `<button role="tab" data-u="${k}" aria-selected="${k === s}">${n}</button>`).join('');
  $$('#tabs button').forEach(b => b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  offPage?.(); offPage = null; pane.className = ''; pane.scrollTop = 0; pane.onclick = null; V[tab + '.' + s]();
  if (!still) mv(pane, [{ opacity: 0 }, { opacity: 1 }], 200, null);
}
const again = () => go(S.tab, null, true);
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { closeSheet(); go(b.dataset.t); } };
$('#subs').onclick = e => { const b = e.target.closest('button'); if (b) go(S.tab, b.dataset.u); };

/* ---------- Plan: the notebook page ---------- */
const M = 44, L = 56; // the margin line, and where boxes begin
V['today.plan'] = () => {
  pane.className = 'page';
  pane.innerHTML = '<div id="sum"><span class="s num" id="sums"></span><button class="pill" data-m="add">Add by hand</button></div><div id="page"></div>'; pageView($('#page'));
};
let page = null;
function pageView(P) {
  let H = P.clientHeight || 520, g, lines, amp = 0, fy = 0, reach = 40, raf = 0, last = 0, se = [0, 0], hold = null, moving = null, dead = false;
  const nodes = new Map();
  const rest = () => new Glide({ P: H, work: WORK, boxes: S.boxes });
  P.innerHTML = Array.from({ length: 25 }, () => '<i class="ln"></i>').join('') + Array.from({ length: 24 }, (_, i) => `<b class="lb num" aria-hidden="true" style="font-weight:500"><span>${i}:00</span></b>`).join('')
    + '<svg aria-hidden="true"><polyline/></svg><div id="empty"><span>Press on an hour and glide down</span></div><div id="nowl"></div><div id="sel"></div><div id="half"></div><div id="say" class="num" aria-live="off"></div><div id="ghost"></div>';
  const ln = $$('.ln', P), lb = $$('.lb', P), poly = $('polyline', P), sel = $('#sel', P), half = $('#half', P), say = $('#say', P), nowl = $('#nowl', P), empty = $('#empty', P);
  const at = v => { const i = Math.min(23, Math.max(0, Math.floor(v))); return lines[i] + (lines[i + 1] - lines[i]) * (v - i); };
  const bell = y => amp < .004 ? 0 : amp * reach * Math.exp(-(((y - fy) / 46) ** 2));
  g = rest(); lines = [...g.b];

  function sync() { // one button for each box
    const keep = new Set(S.boxes.map(b => b.id));
    for (const [id, n] of nodes) if (!keep.has(id)) { nodes.delete(id); mv(n, [{ opacity: 1 }, { opacity: 0 }], 160, null).then(() => n.remove()); }
    for (const b of sortB()) {
      let n = nodes.get(b.id); if (!n) { n = el('<button></button>'); n.dataset.b = b.id; nodes.set(b.id, n); }
      const k = kind(b), nm = nameOf(b); n._k = 'bx ' + k; n.style.setProperty('--c', hue(task(b.t)));
      n.innerHTML = `<span>${esc(nm)}</span><small>${k === 'deep' ? 'Deep' : k === 'none' ? 'Tap to choose' : ''}</small>`;
      n.setAttribute('aria-label', `${nm}, ${clock(b.s)} to ${clock(b.e)}${k === 'deep' || k === 'shallow' ? ', ' + k : ''}. Arrow keys move it.`); P.append(n);
    }
    const d = total(b => kind(b) === 'deep'), s = total(b => kind(b) === 'shallow'); $('#sums').textContent = S.boxes.length ? `Deep ${dur(d)}, shallow ${dur(s)}` : 'Nothing planned yet';
    empty.hidden = !!S.boxes.length || S.tour >= 0; nowl.hidden = S.tour >= 0 || S.now >= 24; draw();
  }
  function draw() {
    for (let i = 0; i < 25; i++) ln[i].style.transform = `translate(${bell(lines[i]).toFixed(1)}px,${lines[i].toFixed(1)}px)`;
    for (let i = 0; i < 24; i++) {
      const h = lines[i + 1] - lines[i], y = (lines[i] + lines[i + 1]) / 2, o = bell(y), k = reach ? o / reach : 0, n = lb[i];
      n.style.transform = `translate(${o.toFixed(1)}px,${(y - 9).toFixed(1)}px) scale(${(1 + .4 * k).toFixed(3)})`;
      n.style.opacity = h < 8 ? 0 : h < 14 && i % 2 && k < .5 ? 0 : 1; n.classList.toggle('near', k > .55);
    }
    let p = ''; for (let y = 0; y <= H + 1; y += H / 48) p += (M + bell(y)).toFixed(1) + ',' + y.toFixed(1) + ' '; poly.setAttribute('points', p);
    for (const b of S.boxes) { const n = nodes.get(b.id); if (!n) continue; const y = at(b.s) + 1, h = Math.max(3, at(b.e) - at(b.s) - 2); n.style.transform = `translateY(${y.toFixed(1)}px)`; n.style.height = h.toFixed(1) + 'px'; const c = n._k + (h < 13 ? ' xs' : h < 24 ? ' sm' : '') + (moving?.b === b && moving.on ? ' held' : ''); if (n._c !== c) n.className = n._c = c; }
    nowl.style.transform = `translateY(${at(S.now).toFixed(1)}px)`; empty.style.transform = `translateY(${at(12).toFixed(1)}px)`;
    if (g.on) {
      sel.style.transform = `translateY(${se[0].toFixed(1)}px)`; sel.style.height = Math.max(4, se[1] - se[0]).toFixed(1) + 'px';
      if (g.open !== null) half.style.transform = `translateY(${((lines[g.open] + lines[g.open + 1]) / 2 - 1).toFixed(1)}px)`;
    }
    if (say.style.visibility === 'visible') { const y = fy - 84 < 0 ? fy + 56 : fy - 84; say.style.transform = `translate(-50%,${Math.min(H - 44, y).toFixed(1)}px)`; }
  }
  function frame(ts) {
    raf = 0; if (dead) return; const dt = Math.min(50, ts - (last || ts - 16)); last = ts;
    if (g.on) g.tick(performance.now());
    const goal = g.lines(), k = calm() ? 1 : 1 - Math.exp(-dt / 48), k2 = calm() ? 1 : 1 - Math.exp(-dt / 38); let still = true;
    for (let i = 0; i < 25; i++) { const d = goal[i] - lines[i]; lines[i] += d * k; if (Math.abs(d) > .2) still = false; else lines[i] = goal[i]; }
    const want = (g.on || moving?.on) && !calm() ? 1 : 0; amp += (want - amp) * (1 - Math.exp(-dt / 70)); if (Math.abs(want - amp) > .004) still = false; else amp = want;
    if (g.on) { fy = g.y; const [a, b] = g.sel(), y = [at(a) + 1, at(b) - 1]; se = se.map((v, i) => v + (y[i] - v) * k2); read(a, b); }
    draw(); if (g.on || moving?.on || !still) raf = requestAnimationFrame(frame); else last = 0;
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
  let said = '';
  function read(a, b) { const t = `${clock(a)} to ${clock(b)}, ${dur(b - a)}`; if (t !== said) { said = say.textContent = t; try { if (hold) navigator.vibrate?.(4); } catch {} } half.style.opacity = g.open !== null ? 1 : 0; }

  /* one finger: on paper it draws, on a box it moves the box */
  const press = (y, x) => {
    g = rest(); const v = g.inv(y); if (!g.down(y, performance.now())) return false;
    fy = y; reach = Math.max(18, Math.min(52, (x ?? 190) - M - 30)); const [a, b] = g.sel(); se = [at(a) + 1, at(b) - 1]; sel.style.visibility = say.style.visibility = 'visible'; P.classList.add('touch'); read(a, b); run(); return true;
  };
  const lift = keep => {
    const [a, b] = g.up() || [0, 0]; sel.style.visibility = say.style.visibility = 'hidden'; half.style.opacity = 0; P.classList.remove('touch'); hold = null; run();
    if (!keep || !free(a, b)) return; const n = box(a, b, null, 0); S.boxes.push(n); sync(); fire('made', n); chooseTask(n, true);
  };
  const Yof = e => e.clientY - P.getBoundingClientRect().top;
  P.onpointerdown = e => {
    if (hold || moving || e.button > 0) return; const y = Yof(e), hit = e.target.closest?.('.bx');
    if (hit) { const b = S.boxes.find(q => q.id === hit.dataset.b); moving = { b, id: e.pointerId, y0: y, on: false, off: rest().inv(y) - b.s, was: [b.s, b.e] }; }
    else if (press(y, e.clientX - P.getBoundingClientRect().left)) hold = { id: e.pointerId };
    try { P.setPointerCapture(e.pointerId); } catch {}
  };
  P.onpointermove = e => {
    const y = Yof(e);
    if (hold?.id === e.pointerId) { g.move(y, performance.now()); run(); }
    if (moving?.id === e.pointerId) {
      if (!moving.on) { if (Math.abs(y - moving.y0) < 7) return; moving.on = true; P.classList.add('touch'); say.style.visibility = 'visible'; reach = 40; }
      const b = moving.b, len = b.e - b.s, s = Math.round((g.inv(y) - moving.off) * 2) / 2; if (free(s, s + len, b)) { b.s = s; b.e = s + len; }
      fy = Math.max(0, Math.min(H, y)); say.textContent = `${clock(b.s)} to ${clock(b.e)}`; run();
    }
  };
  P.onpointerup = e => {
    if (hold?.id === e.pointerId) return lift(true);
    if (moving?.id !== e.pointerId) return; const m = moving; moving = null; say.style.visibility = 'hidden'; P.classList.remove('touch'); run();
    if (!m.on) editBox(m.b); else { sync(); if (m.was[0] !== m.b.s) { fire('moved'); if (S.tour < 0) toast('Moved to ' + clock(m.b.s), () => { [m.b.s, m.b.e] = m.was; sync(); }); } }
  };
  P.onpointercancel = e => { if (hold?.id === e.pointerId) lift(false); if (moving?.id === e.pointerId) { [moving.b.s, moving.b.e] = moving.was; moving = null; say.style.visibility = 'hidden'; P.classList.remove('touch'); run(); } };
  P.oncontextmenu = e => e.preventDefault();
  P.onclick = e => { const n = e.target.closest('.bx'); if (n && e.detail === 0) editBox(S.boxes.find(b => b.id === n.dataset.b)); }; // a keyboard press
  P.onkeydown = e => {
    const b = S.boxes.find(q => q.id === e.target.dataset?.b), d = { ArrowUp: -.5, ArrowDown: .5 }[e.key]; if (!b) return;
    if (d) { e.preventDefault(); const s = e.shiftKey ? b.s : b.s + d, t = b.e + d; if (free(s, t, b)) { b.s = s; b.e = t; sync(); nodes.get(b.id).focus(); fire('moved'); } }
    if (e.key === 'Delete') removeBox(b);
  };
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const h = P.clientHeight; if (h && h !== H && !g.on) { H = h; g = rest(); lines = [...g.b]; draw(); } }) : null; ro?.observe(P);
  page = {
    sync, async show(from, to, holdMs) { // the guide's own finger uses the very same rules
      if (g.on || moving) return; const G = $('#ghost', P), W = P.clientWidth || 320, x = W * .55, r = rest(); let y = r.pos(from); const put = () => G.style.transform = `translate(${x}px,${y}px)`;
      put(); G.style.visibility = 'visible'; await mv(G, [{ opacity: 0 }, { opacity: 1 }], 300, null); if (dead || !press(y, x)) { G.style.visibility = 'hidden'; return; }
      const end = r.pos(to), t0 = performance.now(), T = holdMs ? 0 : 750; await wait(holdMs ? holdMs : 120);
      if (T) await new Promise(res => { const y0 = y, f = () => { const q = Math.min(1, (performance.now() - t0 - 120) / T); y = y0 + (end - y0) * q; put(); g.move(y, performance.now()); q < 1 && !dead ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
      await wait(150); G.style.visibility = 'hidden'; if (!dead) lift(true);
    }, busy: () => g.on, geometry: () => ({ H, lines, amp, fy })
  };
  offPage = () => { dead = true; ro?.disconnect(); page = null; };
  sync();
}
function removeBox(b) { const keep = b; S.boxes = S.boxes.filter(x => x !== b); closeSheet(); page?.sync(); toast('Removed.', () => { if (free(keep.s, keep.e)) { S.boxes.push(keep); page?.sync(); } }); }

/* ---------- sheets ---------- */
const sheet = $('#sheet'), card = $('#card'), scrim = $('#scrim'); let onSheet = {}, onCard = {};
function swap(sh, html) {
  const body = $('.body', sh), was = sh.classList.contains('on') ? sh.offsetHeight : 0; sh.style.setProperty('--vh', app.clientHeight + 'px');
  body.innerHTML = html; body.scrollTop = 0; sh.classList.add('on'); sh.inert = false;
  mv(sh, [{ transform: was ? `translateY(${sh.offsetHeight - was}px)` : 'translateY(105%)' }, { transform: 'none' }], 470, '--settle');
}
function hideSheet(sh) { if (!sh.classList.contains('on')) return Promise.resolve(); sh.inert = true; return mv(sh, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(105%)', opacity: calm() ? 0 : 1 }], 300).then(() => { if (sh.inert) sh.classList.remove('on'); }); }
let opened = 0;
const sheetOpen = () => sheet.classList.contains('on') && !sheet.inert;
function openSheet(html, acts) { opened = performance.now(); onSheet = { x: closeSheet, ...acts }; scrim.classList.add('on'); swap(sheet, html); }
function closeSheet() { scrim.classList.remove('on'); return hideSheet(sheet); }
scrim.onclick = () => { if (S.tour < 0 && performance.now() - opened > 350) closeSheet(); };
sheet.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onSheet[b.dataset.a]?.(b); };
card.onclick = e => { const b = e.target.closest('[data-a]'); if (b) onCard[b.dataset.a]?.(b); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.tour < 0) closeSheet(); });
const top_ = (h, s = '', x = 'Close') => `<div class="top"><div><h2>${h}</h2>${s ? `<p class="s num">${s}</p>` : ''}</div>${x ? `<button class="link" data-a="x">${x}</button>` : ''}</div>`;
const taskBtn = (t, extra = '') => `<button class="opt" data-a="t" data-id="${t.id}" style="--c:${hue(t)}"><i class="sw" ${t.c ? '' : 'style="background:none;border:2px dotted var(--mute)"'}></i>${esc(t.n)}${extra}</button>`;
const span = b => `${clock(b.s)} to ${clock(b.e)}, ${dur(b.e - b.s)}`;

function chooseTask(b, fresh) {
  openSheet(top_('What is this time for?', span(b), S.tour < 0 ? 'Later' : '') + `<div class="tasks">${TASKS.map(t => taskBtn(t)).join('')}</div><button class="opt" style="margin-top:8px;justify-content:center" data-a="new">New task</button>`, {
    t: x => { const t = task(x.dataset.id); b.t = t.id; b.deep = t.deep || 0; page?.sync(); fire('task', t); t.rest ? done(b) : depth(b, fresh); },
    new: () => newTask(t => { b.t = t.id; page?.sync(); fire('task', t); depth(b, fresh); }, () => chooseTask(b, fresh))
  });
}
function newTask(then, back) {
  const used = TASKS.map(t => t.c); let c = Object.keys(HUES).find(k => !used.includes(k)) || 'slate';
  openSheet(top_('New task', '', 'Back') + `<input class="in" id="nt" placeholder="Name" aria-label="Name of the task" autocomplete="off"><p class="s" style="margin:14px 0 8px">Its color</p><div class="row w">${Object.entries(HUES).map(([k, v]) => `<button class="ic" data-a="c" data-c="${k}" aria-label="${k}" aria-pressed="${k === c}" style="background:${v};color:#fff">${k === c ? '✓' : ''}</button>`).join('')}</div><button class="btn go wide" style="margin-top:18px" data-a="ok">Add task</button>`, {
    c: x => { c = x.dataset.c; $$('[data-c]', sheet).forEach(y => { y.textContent = y === x ? '✓' : ''; y.setAttribute('aria-pressed', y === x); }); },
    ok: () => { const n = $('#nt').value.trim(); if (!n) return $('#nt').focus(); const t = { id: 't' + ++uid, n, c, deep: 0 }; TASKS.splice(-2, 0, t); then(t); }, x: back
  }); $('#nt').focus();
}
/* deep or shallow: pull the task down to go deep, or tap a half */
const padHtml = b => `<div class="pad" id="pad"><button data-a="d" data-d="0" aria-pressed="${!b.deep}"><b>Shallow</b><small>Easy to pause</small></button><button data-a="d" data-d="1" aria-pressed="${!!b.deep}"><b>Deep</b><small>Needs your full focus</small></button><div class="puck bx" id="puck" aria-hidden="true" style="--c:${hue(task(b.t))}">${esc(nameOf(b))}</div></div>`;
function padOn(b) {
  const p = $('#puck'), H = 79.5; let d = null;
  const set = (v, y) => { b.deep = v; p.classList.toggle('deep', !!v); p.classList.toggle('shallow', !v); p.style.transform = `translateY(${y ?? v * H}px)`; $$('#pad button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.d === v)); page?.sync(); };
  set(b.deep);
  p.onpointerdown = e => { d = { y: e.clientY, o: b.deep * H }; p.classList.add('drag'); try { p.setPointerCapture(e.pointerId); } catch {} };
  p.onpointermove = e => { if (!d) return; const y = Math.max(0, Math.min(H, d.o + e.clientY - d.y)), v = y > H / 2 ? 1 : 0; if (v !== b.deep) set(v, y); else p.style.transform = `translateY(${y}px)`; };
  p.onpointerup = p.onpointercancel = () => { if (!d) return; d = null; p.classList.remove('drag'); set(b.deep); };
  return x => set(+x.dataset.d);
}
function depth(b, fresh) {
  openSheet(top_('Deep or shallow?', `${esc(nameOf(b))}, ${clock(b.s)} to ${clock(b.e)}`, '') + padHtml(b) + '<button class="btn go wide" data-a="ok">Done</button>', { d: x => set(x), ok: () => { fire('depth', b); done(b); } }); const set = padOn(b);
}
function done(b) { closeSheet(); page?.sync(); if (S.tab !== 'today') again(); fire('saved', b); }
function editBox(b) {
  if (!b) return; fire('tapped'); const t = task(b.t); if (!t && S.tour < 0) return chooseTask(b);
  const st = (k, l, v) => `<div class="row sp"><span>${l}</span><div class="step"><button data-a="${k}" data-v="-.5" aria-label="${l} earlier">−</button><b class="num" id="${k}">${clock(v)}</b><button data-a="${k}" data-v=".5" aria-label="${l} later">+</button></div></div>`;
  const time = k => x => { const v = +x.dataset.v, s = b.s + (k === 's' ? v : 0), e = b.e + (k === 'e' ? v : 0); if (!free(s, e, b)) return mv($('#' + k), [{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200); b.s = s; b.e = e; $('#s').textContent = clock(s); $('#e').textContent = clock(e); $('.top p', sheet).textContent = span(b); page?.sync(); };
  openSheet(top_(esc(nameOf(b)), span(b), '') + (t && !t.rest ? padHtml(b) : '') + `<div class="stack">${st('s', 'Starts', b.s)}${st('e', 'Ends', b.e)}</div><div class="row" style="margin-top:14px"><button class="btn f" data-a="rm">Remove</button><button class="btn f" data-a="ch">Change task</button></div><button class="btn go wide" style="margin-top:8px" data-a="ok">Done</button>`,
    { d: x => set?.(x), s: time('s'), e: time('e'), rm: () => { removeBox(b); fire('closed'); }, ch: () => chooseTask(b), ok: () => { done(b); fire('closed'); } });
  const set = t && !t.rest ? padOn(b) : null;
}
function addByHand() {
  let s = 9; while (s < 23.5 && !free(s, s + .5)) s += .5; let e = free(s, s + 1) ? s + 1 : s + .5;
  const st = (k, l, v) => `<div class="row sp"><span>${l}</span><div class="step"><button data-a="${k}" data-v="-.5" aria-label="${l} earlier">−</button><b class="num" id="${k}">${clock(v)}</b><button data-a="${k}" data-v=".5" aria-label="${l} later">+</button></div></div>`;
  const ch = k => x => { const v = +x.dataset.v; if (k === 's') { s = Math.max(0, Math.min(23.5, s + v)); e = Math.max(e, s + .5); } else e = Math.max(s + .5, Math.min(24, e + v)); $('#s').textContent = clock(s); $('#e').textContent = clock(e); const ok = free(s, e); $('#okb').disabled = !ok; $('#clash').textContent = ok ? '' : 'Another box is already there.'; };
  openSheet(top_('Add a box', 'The same as a glide, by hand') + `<div class="stack">${st('s', 'Starts', s)}${st('e', 'Ends', e)}</div><p class="s" id="clash" style="min-height:22px;margin-top:8px"></p><button class="btn go wide" id="okb" data-a="ok">Choose the task</button><button class="btn wide" style="margin-top:8px" data-a="fill">Fill my day for me</button>`,
    { s: ch('s'), e: ch('e'), ok: () => { const b = box(s, e, null, 0); S.boxes.push(b); page?.sync(); chooseTask(b, true); }, fill: () => { const was = S.boxes; S.boxes = was.concat(sample().filter(n => !was.some(b => n.s < b.e && n.e > b.s))); closeSheet(); page?.sync(); toast('Deep work first, then the rest.', () => { S.boxes = was; page?.sync(); }); } });
}

/* ---------- Now ---------- */
V['today.now'] = () => {
  const b = cur(), nx = sortB().find(x => x.s >= (b ? b.e : S.now)), k = b && kind(b);
  pane.innerHTML = (b ? `<div class="bx ${k}" style="--c:${hue(task(b.t))};border-radius:22px;padding:22px 20px"><p style="font-size:15px">${k === 'deep' ? 'Deep work' : k === 'shallow' ? 'Shallow work' : 'Rest'}</p><h2 style="font-size:28px">${esc(nameOf(b))}</h2><p class="big num" style="margin-top:20px">${Math.round((b.e - S.now) * 60)}</p><p style="font-size:15px">minutes left, until ${clock(b.e)}</p></div>
    <p class="s" style="margin:14px 2px">${k === 'deep' ? 'The phone stays quiet until then. Only a small dot appears.' : 'The next check-in comes at ' + clock(S.now + .5) + '.'}</p><div class="row"><button class="btn f" data-o="over">Running over</button><button class="btn f" data-o="end">Finished</button></div>`
    : '<h2>Nothing planned right now</h2><p class="s" style="margin:6px 0 16px">Make a box on the Plan page when you’re ready.</p>')
    + (nx ? `<div class="item row sp" style="margin-top:20px"><span><small>Next, at ${clock(nx.s)}</small><h3>${esc(nameOf(nx))}</h3></span><i class="sw" style="--c:${hue(task(nx.t))};width:22px;height:22px;border-radius:7px"></i></div>` : '')
    + '<div class="item"><button class="btn wide" data-o="shut">Close the day</button></div>';
  pane.onclick = e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'over') over(b); if (o === 'end') boxEnd(b); if (o === 'shut') shutdown(); };
};
/* running over: later boxes slide just far enough, and free time soaks it up */
function pushed(list, id, add) {
  const p = list.map(b => ({ ...b })).sort((a, b) => a.s - b.s), i = p.findIndex(b => b.id === id), fixed = p.filter((b, j) => j > i && b.t === 'lunch'); p[i].e += add; let moved = 0, t = p[i].e;
  const wall = fixed.find(f => p[i].s < f.e && t > f.s);
  for (const b of p.slice(i + 1)) { if (fixed.includes(b)) continue; const n = b.e - b.s; let x = Math.max(b.s, t); for (const f of fixed) if (x < f.e && x + n > f.s) x = f.e; if (x !== b.s) { b.s = x; b.e = x + n; moved++; } t = b.e; }
  p.sort((a, b) => a.s - b.s); return { p, moved, wall, late: Math.max(0, p.at(-1).e - FIN) };
}
function over(b, title = 'How much longer?') {
  const show = add => {
    const r = pushed(S.boxes, b.id, add), last = r.p.at(-1);
    const no = r.wall || last.e > 24, txt = r.wall ? `Lunch is fixed at ${clock(r.wall.s)}, so this doesn’t fit.` : last.e > 24 ? 'That runs past midnight.' : r.late ? `${nameOf(last)} would end at ${clock(last.e)}, after your finish time of ${clock(FIN)}.` : r.moved ? `${r.moved === 1 ? 'One box moves' : r.moved + ' boxes move'} later. You still finish by ${clock(FIN)}.` : 'Nothing else has to move.';
    const use = drop => { S.boxes = drop ? pushed(S.boxes.filter(x => x.id !== last.id), b.id, add).p : r.p; closeSheet(); if (S.tour < 0) go('today', 'plan'); toast('Plan updated. Changing it never lowers your score.'); };
    openSheet(top_(title, esc(nameOf(b))) + `<div class="row">${[.5, 1, 1.5].map(v => `<button class="pill f" style="text-align:center" data-a="m" data-v="${v}" aria-pressed="${v === add}">+${dur(v)}</button>`).join('')}</div><p style="margin:16px 0">${txt}</p>`
      + (r.late && !no && last.id !== b.id ? `<div class="stack"><button class="btn go" data-a="tom">Move ${esc(nameOf(last))} to tomorrow</button><button class="btn" data-a="use">Work later today</button></div>` : `<button class="btn go wide" data-a="use" ${no ? 'disabled' : ''}>Use this plan</button>`), { m: x => show(+x.dataset.v), use: () => use(false), tom: () => use(true) });
  }; show(.5);
}

/* ---------- Journal ---------- */
function match() { let p = 0, h = 0; const last = S.acts.at(-1)?.e ?? 0; for (const b of S.boxes) for (let m = b.s; m < Math.min(b.e, last) - 1e-6; m += .5) { p++; if (S.acts.some(a => a.t === b.t && a.s <= m && a.e > m)) h++; } return p ? Math.round(h / p * 100) : 0; }
const deepDone = () => S.acts.reduce((t, a) => t + (a.deep ? a.e - a.s : 0), 0);
V['today.journal'] = () => {
  pane.innerHTML = `<div class="row" style="gap:28px;margin-bottom:16px"><div><p class="big num" style="font-size:40px">${dur(deepDone())}</p><small>deep, of ${dur(total(b => kind(b) === 'deep'))} planned</small></div><div><p class="big num" style="font-size:40px">${match()}%</p><small>plan match</small></div></div>`
    + S.acts.map((a, i) => { const t = task(a.t), pl = S.boxes.find(b => b.s <= a.s && b.e > a.s), n = t?.n || a.n || 'No record', off = pl && pl.t !== a.t; return `<div class="item row" style="align-items:flex-start;gap:12px"><span class="s num" style="width:42px;flex:none;padding-top:1px">${clock(a.s)}</span><i class="bx ${t ? t.rest ? 'rest' : a.deep ? 'deep' : 'shallow' : 'none'}" style="--c:${hue(t)};width:12px;align-self:stretch;border-radius:4px;flex:none;min-height:24px"></i><div class="f"><h3>${esc(n)}</h3>${S.lines[a.s] ? `<p>${esc(S.lines[a.s])}</p>` : ''}${off ? `<p class="s">Planned: ${esc(nameOf(pl))}</p>` : ''}${!t && !a.n ? `<button class="link" style="padding:0" data-g="${i}">Same as the plan</button>` : ''}</div></div>`; }).join('')
    + '<button class="btn wide" style="margin-top:8px" data-w>Write a line</button>';
  pane.onclick = e => {
    const g = e.target.closest('[data-g]'); if (g) { const a = S.acts[g.dataset.g], pl = S.boxes.find(b => b.s <= a.s && b.e > a.s); if (pl) { a.t = pl.t; a.deep = pl.deep; again(); } }
    if (e.target.closest('[data-w]')) { openSheet(top_('Write a line', clock(S.now)) + '<input class="in" id="wl" placeholder="One line about right now" aria-label="Journal line" autocomplete="off"><button class="btn go wide" style="margin-top:12px" data-a="ok">Add</button>', { ok: () => { const v = $('#wl').value.trim(); if (!v) return $('#wl').focus(); const a = S.acts.at(-1); if (a) S.lines[a.s] = (S.lines[a.s] ? S.lines[a.s] + ' ' : '') + v; closeSheet(); again(); } }); $('#wl').focus(); }
  };
};

/* ---------- the check-in and the dot, over a simulated app ---------- */
const other = $('#other'), dot = $('#dot'), fan = $('#fan'); let run = 0;
$('#lines').innerHTML = [92, 100, 84, 97, 60, 0, 95, 88, 100, 71, 0, 98, 90, 94, 40, 0, 86, 100].map(w => `<i class="l" style="width:${w}%"></i>`).join('');
const openOther = () => { other.classList.add('on'); other.inert = false; return mv(other, [{ transform: 'translateY(100%)' }, { transform: 'none' }]); };
const lastEnd = () => S.acts.at(-1)?.e ?? cur()?.s ?? S.now;
function log(t, n, hrs, deep) { const last = lastEnd(), from = Math.max(last, S.now - hrs), b = cur(); if (from > last && b) S.acts.push({ s: last, e: from, t: b.t, deep: b.deep }); if (S.now > from) S.acts.push({ s: from, e: S.now, t, n, deep }); }
async function leave(msg) { other.inert = true; other.classList.remove('ask'); await hideSheet(card); dot.style.visibility = fan.style.visibility = 'hidden'; if (S.tour < 0) go('today', 'journal', true); await mv(other, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 380); other.classList.remove('on'); fire('answered'); if (S.tour < 0) toast(msg || 'Noted in your journal.'); }
function askCard() {
  const b = cur(); other.classList.add('ask');
  const act = { on: x => { x.classList.add('hit'); log(b.t, null, 9, b.deep); setTimeout(leave, 260); }, else: pick, brk: () => { log('break', null, .5, 0); leave('Break noted.'); }, no: () => leave('That time waits in your journal.') }; onCard = act;
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:26px;margin:2px 0 14px">What are you doing?</h2><div class="stack"><button class="opt" data-a="on">On it<small>${esc(nameOf(b))}</small></button><button class="opt" data-a="else">Something else</button><button class="opt" data-a="brk">On a break</button></div><button class="link wide" style="text-align:center;margin-top:6px" data-a="no">Not now</button>`);
}
function pick() {
  other.classList.add('ask'); onCard = { t: x => { const t = task(x.dataset.id); howLong(t.n, t.id, t.deep); }, new: () => { onCard = { k: x => { const n = $('#cn').value.trim(); n ? howLong(n, null, +x.dataset.d) : $('#cn').focus(); } }; swap(card, '<h2 style="margin-bottom:12px">Add new</h2><input class="in" id="cn" placeholder="Name of the task" aria-label="Name of the task" autocomplete="off"><div class="row" style="margin-top:12px"><button class="btn f" data-a="k" data-d="0">Shallow</button><button class="btn go f" data-a="k" data-d="1">Deep</button></div>'); $('#cn').focus(); } };
  swap(card, `<h2 style="margin-bottom:12px">What instead?</h2><div class="stack">${TASKS.filter(t => !t.rest && t.id !== cur()?.t).slice(0, 4).map(t => taskBtn(t)).join('')}<button class="opt" data-a="new" style="justify-content:center">Add new</button></div>`);
}
function howLong(n, id, deep) {
  let m = .5; onCard = { m: x => { m = +x.dataset.v; $$('.pill', card).forEach(p => p.setAttribute('aria-pressed', p === x)); }, ok: () => { log(id, n, m, deep); leave(); } };
  swap(card, `<h2>${esc(n)}</h2><p class="s" style="margin:2px 0 14px">For how long?</p><div class="row w">${[[.5, 'All of it'], [1 / 3, '20 min'], [1 / 6, '10 min'], [0, 'Just now']].map(([v, l], i) => `<button class="pill" data-a="m" data-v="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div><button class="btn go wide" style="margin-top:16px" data-a="ok">Save</button>`);
}
const D = { x: 0, y: 200 }, putDot = () => dot.style.transform = `translate(${D.x}px,${D.y}px)`; let dd = null;
function dotIn() { D.x = 0; D.y = Math.min(230, (other.clientHeight || 600) * .36); putDot(); dot.style.visibility = 'visible'; mv(dot, [{ opacity: 0 }, { opacity: 1 }], 1400, null); }
dot.onpointerdown = e => { dd = { x: e.clientX, y: e.clientY, ox: D.x, oy: D.y }; try { dot.setPointerCapture(e.pointerId); } catch {} };
dot.onpointermove = e => { if (!dd) return; const x = e.clientX - dd.x, y = e.clientY - dd.y; if (!dd.go && Math.hypot(x, y) < 8) return; dd.go = true; fan.style.visibility = 'hidden'; D.x = Math.min(0, dd.ox + x); D.y = Math.max(0, Math.min(other.clientHeight - 60, dd.oy + y)); putDot(); };
dot.onpointerup = () => { if (dd?.go) { const f = dot.style.transform, W = other.clientWidth - 56; D.x = D.x < -W / 2 ? -W : 0; putDot(); mv(dot, [{ transform: f }, { transform: dot.style.transform }], 470); dot._d = true; setTimeout(() => dot._d = false, 60); } dd = null; };
dot.onclick = () => {
  if (dot._d) return; if (fan.style.visibility === 'visible') { fan.style.visibility = 'hidden'; return; }
  const l = D.x < 0; Object.assign(fan.style, { visibility: 'visible', right: l ? 'auto' : '62px', left: l ? '62px' : 'auto', justifyItems: l ? 'start' : 'end', transform: `translateY(${Math.max(8, Math.min((other.clientHeight || 600) - 190, D.y - 58))}px)` });
  fan.innerHTML = '<button data-f="on">On it</button><button data-f="else">Something else</button><button data-f="brk">On a break</button>'; $$('button', fan).forEach((b, i) => mv(b, [{ opacity: 0, transform: `translateX(${l ? -20 : 20}px)` }, { opacity: 1, transform: 'none' }], 380, '--settle', i * 40));
};
fan.onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f, b = cur(); if (!f) return; dot.style.visibility = fan.style.visibility = 'hidden'; if (f === 'on') { log(b.t, null, 9, b.deep); leave(); } if (f === 'else') pick(); if (f === 'brk') { log('break', null, .5, 0); leave('Break noted.'); } };
async function moment(kindOf) { const me = ++run; openOther(); await wait(calm() ? 200 : 800); if (me === run) kindOf === 'dot' ? dotIn() : askCard(); }

/* ---------- one question at a time ---------- */
const ask = $('#ask');
function questions(list, end) {
  let i = 0; ask.innerHTML = '<div class="bar"><div class="meter"><i></i></div><button class="link" data-q="x">Later</button></div><div class="q"></div>'; ask.classList.add('on'); ask.inert = false; mv(ask, [{ transform: 'translateY(100%)' }, { transform: 'none' }]);
  const draw = () => { const q = list[i]; $('.meter i', ask).style.setProperty('--v', (i + 1) / list.length); $('.q', ask).innerHTML = `<div><h2 style="font-size:26px">${q.h}</h2>${q.p ? `<p class="s" style="font-size:16px;margin-top:6px">${q.p}</p>` : ''}<div style="margin-top:20px">${q.b()}</div></div>`; $('.q', ask).scrollTop = 0; mv($('.q>div', ask), [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], 380); };
  const next = async () => { if (++i < list.length) return draw(); await end?.(); };
  ask.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; if (b.dataset.q === 'x') return closeAsk().then(() => fire('ended')); if (list[i].on?.(b, b.dataset.q) !== false) next(); }; draw();
}
const closeAsk = () => { ask.inert = true; return mv(ask, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 340).then(() => ask.classList.remove('on')); };
const opts = a => `<div class="stack">${a.map(([v, l, s]) => `<button class="opt" data-q="${v}">${l}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`, nextB = (l = 'Next') => `<button class="btn go wide" style="margin-top:18px" data-q="n">${l}</button>`;

function boxEnd(b) {
  if (!b) return; const parts = []; for (let m = b.s; m < b.e; m += .5) parts.push({ s: m, e: m + .5, k: 0 }); const K = ['As planned', 'Something else', 'Break'], c = `--c:${hue(task(b.t))}`, own = kind(b), at = b.e; let line = '', after = 'done';
  const nx = sortB().find(x => x.s >= b.e && task(x.t) && !task(x.t).rest);
  questions([
    { h: `${esc(nameOf(b))} has ended`, p: 'Did it go as planned? Tap a piece if it didn’t.', b: () => `<div class="pieces">${parts.map((q, j) => `<button class="bx ${own} num" style="${c}" data-q="p" data-j="${j}">${clock(q.s)}<br><span>${K[0]}</span></button>`).join('')}</div>` + nextB(), on: (x, q) => { if (q !== 'p') return; const p = parts[x.dataset.j]; p.k = (p.k + 1) % 3; x.className = 'bx num ' + [own, 'none', 'rest'][p.k]; $('span', x).textContent = K[p.k]; return false; } },
    { h: 'One line for later', p: 'You’ll see it when you come back to this task.', b: () => `<div class="stack"><label for="q1">Where did you stop?</label><input class="in" id="q1" placeholder="Pricing table needs the shipping cost" autocomplete="off"><label for="q2" style="margin-top:8px">First small step of what’s next?</label><input class="in" id="q2" placeholder="${nx ? esc(nameOf(nx)) : 'Next task'}: open the inbox" autocomplete="off"></div>` + nextB(), on: () => { line = [$('#q1').value.trim(), $('#q2').value.trim() && 'Next: ' + $('#q2').value.trim()].filter(Boolean).join(' '); } },
    { h: 'What now?', b: () => opts([['done', 'It’s done'], ['more', 'More to do', 'stays on your list'], ['still', 'Still going', 'add time']]), on: (x, q) => { after = q; } }
  ], async () => {
    S.now = at; S.acts = S.acts.filter(a => a.s < b.s); for (const p of parts) { const l = S.acts.at(-1), t = p.k ? p.k === 2 ? 'break' : null : b.t; if (l && l._p === p.k && l.e === p.s) l.e = p.e; else S.acts.push({ s: p.s, e: p.e, t, n: p.k === 1 ? 'Something else' : null, deep: p.k ? 0 : b.deep, _p: p.k }); }
    if (line) S.lines[b.s] = line; else delete S.lines[b.s]; if (S.tour < 0) go('today', after === 'still' ? 'now' : 'journal', true); await closeAsk(); fire('ended'); if (S.tour >= 0) return; after === 'still' ? over(b, 'How much longer?') : toast(after === 'done' ? 'Done, and in your journal.' : 'It stays on your list, with your line.');
  });
}
function shutdown() {
  const gap = S.acts.find(a => !a.t && !a.n), Q = [], eve = [];
  if (gap) Q.push({ h: `${clock(gap.s)} to ${clock(gap.e)} has no record`, p: 'Guessing isn’t needed. Empty is fine.', b: () => opts([['same', 'Same as the plan'], ['no', 'Leave it empty']]), on: (x, q) => { if (q === 'same') { const b = S.boxes.find(z => z.s <= gap.s && z.e > gap.s); if (b) { gap.t = b.t; gap.deep = b.deep; } } } });
  S.notes.forEach(n => Q.push({ h: `“${esc(n)}”`, p: 'You caught this thought today. Where does it go?', b: () => opts([['p', 'A project'], ['s', 'Tomorrow’s small tasks'], ['d', 'A date'], ['x2', 'Delete it']]) }));
  Q.push({ h: 'Invoices: two are left', p: 'Give the rest a place, so you can stop thinking about it.', b: () => opts([['a', 'Tomorrow'], ['b', 'Another day'], ['c', 'Holding list'], ['d', 'Drop it']]) },
    { h: 'Your daily habits', b: () => ['Read 20 pages', 'Walk for 30 minutes', 'Phone out of the bedroom'].map(t => `<button class="mile" data-q="h" aria-pressed="false"><span class="tick">${TICK}</span>${t}</button>`).join('') + nextB(), on: (x, q) => { if (q === 'h') { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); return false; } } },
    { h: 'Tomorrow', p: 'Friday has 2 h of deep work booked.', b: () => opts([['f', 'Fill my day'], ['l', 'Plan it in the morning']]) },
    { h: 'And this evening?', p: 'Pick one or two. They have no times.', b: () => `<div class="row w">${['Walk', 'Read a novel', 'Cook', 'Call family', 'Football'].map(t => `<button class="pill" data-q="e" aria-pressed="false">${t}</button>`).join('')}</div>` + nextB('Shutdown complete'), on: (x, q) => { if (q !== 'e') return; const o = x.getAttribute('aria-pressed') !== 'true'; if (o && eve.length > 1) return false; o ? eve.push(x.textContent) : eve.splice(eve.indexOf(x.textContent), 1); x.setAttribute('aria-pressed', o); return false; } });
  questions(Q, () => fold(eve));
}
async function fold(eve) { // the day's boxes gather into one line: once a day, about a second
  const f = $('#fold'), H = app.clientHeight || 640, k = (H * .7) / 8.5, d = deepDone(), p = total(b => kind(b) === 'deep'), m = match(), label = d >= p ? m >= 70 ? 'A great day.' : 'A good day.' : d >= p / 2 && m >= 70 ? 'A fair day.' : '';
  f.innerHTML = S.boxes.map(b => `<i class="bx ${kind(b)}" style="--c:${hue(task(b.t))};height:${(b.e - b.s) * k - 3}px"></i>`).join('') + `<div style="position:relative"><h2 style="font-size:28px">Shutdown complete</h2><p class="big num" style="margin-top:22px">${dur(d)}</p><small>deep, of ${dur(p)} planned</small><p style="margin-top:12px">${m}% plan match. ${label}</p><p class="s" style="margin-top:12px">${eve.length ? 'Tonight: ' + esc(eve.join(' and ').toLowerCase()) + '. ' : ''}No questions until 9:00.</p><button class="btn" style="margin-top:24px" data-x>See the week</button></div>`;
  f.classList.add('on'); f.inert = false; const bars = $$('i', f), msg = f.lastElementChild; msg.style.opacity = 0; ask.classList.remove('on'); ask.inert = true;
  if (!calm() && f.animate) await Promise.all(bars.map((n, i) => { const b = S.boxes[i], y = H * .1 + (b.s - 9) * k, h = (b.e - b.s) * k; return n.animate([{ transform: `translateY(${y}px)`, opacity: 1 }, { transform: `translateY(${H / 2 - h / 2}px) scaleY(${3 / h})`, opacity: 1, offset: .8 }, { transform: `translateY(${H / 2 - h / 2}px) scale(0,${3 / h})`, opacity: 0 }], { duration: 1200, delay: 250, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }).finished.catch(() => {}); }));
  bars.forEach(n => n.remove()); msg.style.opacity = ''; appear([...msg.children], 60); f.onclick = e => { if (e.target.closest('[data-x]')) { go('week', 'hours', true); f.inert = true; mv(f, [{ opacity: 1 }, { opacity: 0 }], 260, null).then(() => f.classList.remove('on')); } };
}

/* ---------- Week, Month, Goals ---------- */
const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const GOALS = [{ n: 'Two steady clients', c: 'blue', why: 'Income I don’t have to chase every month', ms: ['Write the proposal', 'Send it to three firms', 'Hold two calls', 'Agree on terms', 'Sign one client'], done: 2, h: 14, last: 'today' },
  { n: 'New website live', c: 'plum', why: 'People can find me and see the work', ms: ['Plan the pages', 'Write the text', 'Build it', 'Put it online'], done: 1, h: 8, last: 'today' },
  { n: 'Read six hard books', c: 'indigo', why: 'My focus gets stronger', ms: ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5', 'Book 6'], done: 1, h: 2, last: '16 days ago' }];
V['week.hours'] = () => {
  const t = { blue: 0, plum: 0 }; S.acts.forEach(a => { if (a.deep) { const c = task(a.t)?.c || 'slate'; t[c] = (t[c] || 0) + a.e - a.s; } });
  const days = [{ blue: 1.5, plum: 1 }, { blue: 1.5 }, { blue: 2, plum: 1 }, t, {}, {}, {}], plan = [2.5, 2.5, 2.5, 3, 2.5, 0, 0], sum = o => Object.values(o).reduce((a, b) => a + b, 0), all = days.reduce((a, d) => a + sum(d), 0), K = 175 / 4;
  pane.innerHTML = `<p class="big num">${dur(all)}</p><small>of deep work, against a target of 12 h</small><div id="bars" role="img" aria-label="${days.map((d, i) => DN[i] + ' ' + dur(sum(d))).join(', ')}">${days.map((d, i) => `<div>${plan[i] ? `<span class="goalp" style="height:${plan[i] * K + 4}px"></span>` : ''}${Object.entries(d).filter(x => x[1]).map(([c, h]) => `<i style="--c:${HUES[c]};height:${h * K - 2}px"></i>`).join('')}</div>`).join('')}</div><div class="dn">${DN.map((d, i) => `<span>${i === 3 ? `<b>${d}</b>` : d}<br><span class="num">${sum(days[i]) ? sum(days[i]).toFixed(1).replace('.0', '') + ' h' : ''}</span></span>`).join('')}</div>`
    + [['Client proposal', 'blue'], ['Website plan', 'plum']].map(([n, c]) => { const h = days.reduce((a, d) => a + (d[c] || 0), 0); return `<div class="item row"><i class="sw" style="--c:${HUES[c]}"></i><span class="f">${n}</span><b class="num">${dur(h)}</b></div>`; }).join('') + '<p class="s" style="margin-top:8px">Dashed lines show what you had planned.</p>';
  $$('#bars i').forEach((n, i) => mv(n, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 480, '--move', i * 45));
};
V['week.review'] = () => {
  pane.innerHTML = '<h2>How did the week go?</h2><p style="margin:8px 0 20px">You followed 84% of your plan. Most time slipped between 11:00 and 12:00.</p><div class="stack"><label for="r1">What helped?</label><input class="in" id="r1" placeholder="Starting before opening messages" autocomplete="off"><label for="r2" style="margin-top:10px">What got in the way?</label><input class="in" id="r2" placeholder="Tuesday’s site visit" autocomplete="off"></div><button class="btn go wide" style="margin-top:22px" data-k>Save, then plan next week</button>';
  pane.onclick = e => { if (e.target.closest('[data-k]')) go('week', 'next'); };
};
V['week.next'] = () => {
  const sum = S.share.reduce((a, b) => a + b, 0);
  pane.innerHTML = `<h2>Who gets your deep hours?</h2><p style="margin:8px 0 8px">Next week has 22 free hours. <b class="num" id="nf">${dur(sum * 1.5)}</b> go to your goals.</p>` + GOALS.map((g, j) => `<div class="item row sp"><span class="row f"><i class="sw" style="--c:${HUES[g.c]}"></i><b style="font-weight:600">${g.n}</b></span><div class="step"><button data-j="${j}" data-d="-1" aria-label="Less for ${g.n}">−</button><b class="num">${dur(S.share[j] * 1.5)}</b><button data-j="${j}" data-d="1" aria-label="More for ${g.n}">+</button></div></div>`).join('') + '<button class="btn go wide" style="margin-top:18px" data-k>Book these hours</button>';
  pane.onclick = e => { const b = e.target.closest('[data-j]'); if (b) { const j = +b.dataset.j, n = S.share[j] + +b.dataset.d; if (n < 0 || sum + +b.dataset.d > 10) return; S.share[j] = n; const y = pane.scrollTop; again(); pane.scrollTop = y; $(`[data-j="${j}"][data-d="${b.dataset.d}"]`).focus({ preventScroll: true }); } if (e.target.closest('[data-k]')) toast('Booked at 9:00, on the days with the most room.'); };
};
const dots = (g, on = g.done) => `<div class="ms" style="--c:${HUES[g.c]}" role="img" aria-label="${on} of ${g.ms.length} steps">${g.ms.map((_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>`;
V['month.goals'] = () => { pane.innerHTML = GOALS.map(g => `<div class="item"><div class="row sp"><h3>${g.n}</h3><b class="num">${g.h} h</b></div>${dots(g)}<small style="display:block;margin-top:8px">${g.last === 'today' ? 'Last worked on today' : `Quiet for ${g.last.replace(' ago', '')}. Want to book it some time?`}</small></div>`).join('') + '<p class="s">Hours are deep work this month.</p>'; };
V['month.ahead'] = () => {
  pane.innerHTML = '<h2>Which mornings are for deep work?</h2><p class="s" style="margin:4px 0 8px">Each one books 90 minutes.</p>' + ['11 January', '18 January', '25 January', '1 February'].map((w, i) => `<div class="item"><div class="row sp" style="margin-bottom:8px"><h3>Week of ${w}</h3><small class="num">${dur(S.ahead[i].length * 1.5)}</small></div><div class="days">${DN.slice(0, 5).map((d, j) => `<button data-i="${i}" data-j="${j}" aria-pressed="${S.ahead[i].includes(j)}">${d}</button>`).join('')}</div></div>`).join('');
  pane.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const a = S.ahead[b.dataset.i], j = +b.dataset.j, on = !a.includes(j); on ? a.push(j) : a.splice(a.indexOf(j), 1); b.setAttribute('aria-pressed', on); $('small', b.closest('.item')).textContent = dur(a.length * 1.5); if (!on) toast('Booking removed.', () => { a.push(j); again(); }); };
};
let openG = 0;
V['goals.season'] = () => {
  pane.innerHTML = GOALS.map((g, i) => `<div class="item"><button class="wide" data-g="${i}" aria-expanded="${openG === i}"><h2 style="font-size:19px">${g.n}</h2><p class="s">${g.why}</p>${dots(g)}</button>${openG === i ? `<div style="margin-top:8px">${g.ms.map((m, j) => `<button class="mile" data-s="${j}" aria-pressed="${j < g.done}"><span class="tick">${TICK}</span>${m}</button>`).join('')}</div>` : ''}</div>`).join('');
  pane.onclick = e => { const g = e.target.closest('[data-g]'), s = e.target.closest('[data-s]'), y = pane.scrollTop; if (g) openG = openG === +g.dataset.g ? -1 : +g.dataset.g; if (s) { const j = +s.dataset.s; GOALS[openG].done = j < GOALS[openG].done ? j : j + 1; } if (g || s) { again(); pane.scrollTop = y; } };
};
let ACT = [['Client proposal', 'blue'], ['Website plan', 'plum'], ['Order form', 'teal']], HOLD = [['Price list as a PDF', 'ochre'], ['Reading notes', 'indigo'], ['Portfolio photos', 'pink']];
V['goals.projects'] = () => {
  const r = ([n, c], a) => `<div class="item row"><i class="sw" style="--c:${HUES[c]}"></i><span class="f" style="font-weight:600">${n}</span>${a}</div>`;
  pane.innerHTML = `<h2>Active, ${ACT.length} of 3</h2>` + ACT.map((p, i) => r(p, `<button class="pill" data-p="${i}">Pause</button>`)).join('') + '<h2 style="margin-top:20px">Waiting</h2>' + HOLD.map((p, i) => r(p, `<button class="pill" data-s="${i}">Start</button>`)).join('');
  pane.onclick = e => {
    const p = e.target.closest('[data-p]'), s = e.target.closest('[data-s]'); if (p) { HOLD.unshift(ACT.splice(+p.dataset.p, 1)[0]); again(); } if (!s) return; const w = HOLD[s.dataset.s], start = () => { HOLD.splice(HOLD.indexOf(w), 1); ACT.push(w); again(); };
    if (ACT.length < 3) return start(); openSheet(top_('Three is the limit', `Which one makes room for ${w[0]}?`) + `<div class="stack">${ACT.map((a, i) => `<div class="row"><b class="f" style="font-weight:600">${a[0]}</b><button class="pill" data-a="pz" data-i="${i}">Pause</button><button class="pill" data-a="fn" data-i="${i}">Finish</button></div>`).join('')}</div>`, { pz: x => { HOLD.unshift(ACT.splice(+x.dataset.i, 1)[0]); closeSheet(); start(); }, fn: x => { ACT.splice(+x.dataset.i, 1); closeSheet(); start(); } });
  };
};

/* ---------- the guide: nine small steps, each one done by hand ---------- */
const coach = $('#coach'), welcome = $('#welcome'); let halfAt = 11;
const nextFree = () => { let h = Math.max(9, Math.ceil(Math.max(9, ...S.boxes.map(b => b.e)))); while (h < 23 && !free(h, h + 1)) h++; return h; };
const tourBox = () => { let b = sortB().find(x => task(x.t) && !task(x.t).rest); if (!b) { b = free(9, 10) ? box(9, 10, 'prop') : box(nextFree(), nextFree() + 1, 'prop'); S.boxes.push(b); } return b; };
const click = s => () => $(s)?.click();
const STEPS = [
  { on: 'made', t: 'Make a box', p: () => 'Press on <b>9:00</b>, glide down over <b>10:00</b>, then lift. A quick glide takes whole lines, so that’s two hours.', show: () => page?.show(9.5, 10.5) },
  { on: 'task', skip: () => !(sheetOpen() && $('#sheet .tasks')), t: 'Give it a job', p: () => 'Pick what this time is for. A task keeps its color everywhere in the app.', show: click('#sheet [data-id=prop]') },
  { on: 'saved', skip: () => !(sheetOpen() && $('#pad')), t: 'Deep or shallow?', p: () => 'Pull the task <b>down for deep</b>: hard work that needs all of you. Leave it <b>up for shallow</b>: work you can pause. Deep is solid, shallow is an outline.', show: () => { $('#pad [data-d="1"]')?.click(); setTimeout(() => $('#sheet [data-a=ok]')?.click(), calm() ? 0 : 900); } },
  { on: 'saved', enter: () => { halfAt = nextFree(); }, t: 'Now half an hour', p: () => `Press on <b>${clock(halfAt)}</b> and keep still. The line grows. Slide to a half, lift, and give it a job.`, show: async () => { if (sheet.classList.contains('on')) return ($('#sheet [data-id=small]') || $('#sheet [data-a=ok]'))?.click(); await page?.show(halfAt + .25, halfAt + .25, 1100); } },
  { on: 'changed', t: 'Change your mind', p: () => 'Drag a box to move it, or tap it to change it. Plans break, and fixing one is part of the method.', show: () => { const b = S.boxes[0]; if (b) editBox(b); }, next: 1 },
  { on: 'answered', enter: () => { const b = tourBox(); S.now = (b.s + b.e) / 2; S.acts = []; closeSheet(); moment('dot'); }, t: 'The quiet dot', p: () => 'Now you’re working, in another app. Every 30 minutes this dot appears without a sound. Tap it, then <b>On it</b>. You can also ignore it.', show: async () => { if (fan.style.visibility !== 'visible') { dot.click(); await wait(700); } $('#fan [data-f=on]')?.click(); } },
  { on: 'ended', enter: () => { boxEnd(tourBox()); }, t: 'When the box ends', p: () => 'Say how it went and leave yourself one line. Next time you’ll know exactly where to start.', show: async () => { $('#q1') && ($('#q1').value = 'Stopped at the price table.'); ($('#ask [data-q=n]') || $('#ask [data-q=done]'))?.click(); } },
  { enter: () => go('today', 'journal', true), t: 'Plan, and what happened', p: () => 'The Journal keeps what you really did, next to what you planned. That gap teaches you how long things take.', next: 1 },
  { t: 'Where things live', p: () => '<b>Today:</b> plan, now and journal.<br><b>Week:</b> deep hours, a short review, next week.<br><b>Month:</b> goals and early bookings.<br><b>Goals:</b> what all of it is for.<br>Tap <b>?</b> on any screen for help.', next: 1, last: 1 }];
function fire(ev, d) {
  if (S.tour < 0) return; const s = STEPS[S.tour];
  if (S.tour === 4 && (ev === 'moved' || ev === 'closed')) return later(() => step(5));
  if (S.tour === 3 && ev === 'saved' && d && !(d.s % 1 || d.e % 1)) { halfAt = nextFree(); coachText('That took the whole hour. Press on <b>' + clock(halfAt) + '</b>, keep still until the line grows, then slide to a half.'); return; }
  if (s.on === ev) later(() => step(S.tour + 1));
}
const later = fn => { const t = S.tour; setTimeout(() => S.tour === t && fn(), calm() ? 30 : 420); };
const coachText = h => { $('#coach p').innerHTML = h; mv($('#coach p'), [{ opacity: 0 }, { opacity: 1 }], 240, null); size(); };
const size = () => app.style.setProperty('--ch', coach.offsetHeight + 'px');
function step(i) {
  if (i >= STEPS.length) return endTour(); const s = STEPS[i]; S.tour = i; if (s.skip?.()) return step(i + 1); s.enter?.();
  coach.innerHTML = `<span class="s num">Step ${i + 1} of ${STEPS.length}</span><h2>${s.t}</h2><p>${s.p()}</p><div class="row sp"><button class="link" data-c="skip" style="padding:0">${s.last ? '' : 'Skip the guide'}</button><span class="row">${s.show ? '<button class="btn" data-c="show">Show me</button>' : ''}${s.next ? `<button class="btn" data-c="next">${s.last ? 'Start planning' : 'Next'}</button>` : ''}</span></div>`;
  coach.hidden = false; size(); mv(coach, [{ opacity: 0 }, { opacity: 1 }], 240, null);
}
coach.onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c === 'skip') endTour(); if (c === 'next') { closeSheet(); step(S.tour + 1); } if (c === 'show') STEPS[S.tour].show(); };
function quiet() { run++; closeSheet(); [other, ask, $('#fold'), welcome].forEach(x => { x.classList.remove('on', 'ask'); }); card.classList.remove('on'); dot.style.visibility = fan.style.visibility = 'hidden'; $('#toast').replaceChildren(); }
function startTour() { quiet(); S.boxes = []; S.acts = []; S.now = 8.5; S.tour = 0; app.classList.add('touring'); step(0); go('today', 'plan', true); }
function endTour() { S.tour = -1; quiet(); coach.hidden = true; app.classList.remove('touring'); store('dw-tour', '1'); reset(14.5); toast('This is a sample day. Glide on any empty line.'); }
function hello() {
  welcome.innerHTML = `<div><svg viewBox="0 0 300 170" role="img" aria-label="A lined page with an hour on each line, one solid box and one outlined box">${[0, 1, 2, 3, 4, 5].map(i => { const y = 15 + i * 28, o = 26 * Math.exp(-(((y + 14 - 85) / 34) ** 2)); return `<path d="M${46 + o} ${y}H300" stroke="var(--line)"/>` + (i < 5 ? `<text x="${38 + o}" y="${y + 19}" text-anchor="end" font-size="13" fill="var(--mute)">${9 + i}:00</text>` : ''); }).join('')}<path d="M46 0${Array.from({ length: 35 }, (_, k) => `L${(46 + 26 * Math.exp(-(((k * 5 - 85) / 34) ** 2))).toFixed(1)} ${k * 5}`).join('')}" fill="none" stroke="var(--now)" stroke-width="2.5"/><rect x="92" y="17" width="206" height="52" rx="8" fill="${HUES.blue}"/><text x="108" y="48" fill="#fff" font-size="15" font-weight="700">Deep work is solid</text><rect x="93" y="102" width="204" height="24" rx="7" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="108" y="119" fill="var(--ink)" font-size="14">Shallow is an outline</text></svg>
    <h1 style="font-size:29px">Give every hour a job, then see how the day really went</h1><ul><li><b>Plan</b><span>Glide a finger down a lined page.</span></li><li><b>Work</b><span>The phone stays quiet while you focus.</span></li><li><b>Look back</b><span>One line at each switch shows the truth.</span></li></ul>
    <div class="stack"><button class="btn go" data-w="tour">Show me how</button><button class="btn" data-w="skip">Look around first</button></div><p class="s" style="margin-top:14px;text-align:center">A design prototype with sample data</p></div>`;
  welcome.classList.add('on'); welcome.inert = false; welcome.onclick = e => { const w = e.target.closest('[data-w]')?.dataset.w; if (w === 'tour') startTour(); if (w === 'skip') endTour(); };
}

/* ---------- menu, help, settings ---------- */
function reset(now) { S.now = now; S.boxes = sample(); S.acts = history(now); S.lines = { ...LINES }; go('today', 'plan', true); }
const TRY = [['A check-in arrives', () => { reset(14.5); S.acts = history(14); moment('card'); }], ['The dot in deep work', () => { reset(9.5); S.acts = []; S.lines = {}; moment('dot'); }], ['A box ends', () => { reset(10.9); S.acts = history(10.5); boxEnd(S.boxes[0]); }], ['Running over', () => { reset(14.5); go('today', 'now'); over(cur()); }], ['Close the day', () => { reset(17); shutdown(); }]];
function menu() {
  const lk = root.dataset.look || '';
  openSheet(top_('Menu') + `<button class="opt" data-a="tour">Start the guide again</button><p class="s" style="margin:16px 0 8px">Try a moment</p><div class="stack">${TRY.map((t, i) => `<button class="opt" style="min-height:50px" data-a="try" data-i="${i}">${t[0]}</button>`).join('')}</div>
    <div class="row sp" style="margin-top:18px"><span>Theme</span><div class="row">${[['', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button class="pill" data-a="look" data-v="${v}" aria-pressed="${v === lk}">${l}</button>`).join('')}</div></div>
    <div class="row sp" style="margin-top:8px"><span>Reduced motion</span><button class="pill" data-a="calm" aria-pressed="${calm()}">${calm() ? 'On' : 'Off'}</button></div>
    <div class="row sp" style="margin-top:8px"><span>Today’s page</span><button class="pill" data-a="clear">Empty it</button></div>
    <p class="s" style="margin-top:16px">This is a design prototype with sample data. A web page can’t float over other apps, so those parts appear over a simulated one.</p>`, {
    tour: startTour, try: x => { closeSheet(); quiet(); TRY[x.dataset.i][1](); }, clear: () => { const was = S.boxes; S.boxes = []; closeSheet(); go('today', 'plan'); toast('The page is empty.', () => { S.boxes = was; page?.sync(); }); },
    look: x => { look(x.dataset.v); store('dw-look', x.dataset.v); $$('[data-a=look]', sheet).forEach(b => b.setAttribute('aria-pressed', b === x)); }, calm: x => { calmSet = !calm(); store('dw-calm', calmSet ? '1' : '0'); setCalm(); x.setAttribute('aria-pressed', calm()); x.textContent = calm() ? 'On' : 'Off'; } });
}
const look = v => v ? root.dataset.look = v : delete root.dataset.look, setCalm = () => root.classList.toggle('calm', calm());
app.addEventListener('click', e => {
  const m = e.target.closest('[data-m]')?.dataset.m; if (m === 'add') addByHand(); if (m === 'menu') menu();
  if (m === 'help') { const [h, l] = HELP[S.tab + '.' + S.sub[S.tab]]; openSheet(top_(h) + `<ul>${l.map(t => `<li class="item" style="padding:12px 0">${t}</li>`).join('')}</ul><button class="btn wide" style="margin-top:8px" data-a="tour">Start the guide</button>`, { tour: startTour }); }
});
look(store('dw-look') || ''); { const c = store('dw-calm'); if (c) calmSet = c === '1'; } setCalm(); osCalm.addEventListener?.('change', setCalm);
[sheet, card, other, ask, $('#fold'), welcome].forEach(x => x.inert = true);
reset(14.5); if (!store('dw-tour')) hello();
globalThis.__dw = { S, page: () => page };
}
