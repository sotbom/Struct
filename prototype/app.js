{
/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clone = x => JSON.parse(JSON.stringify(x));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
const dur = m => { const h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + r : '') : r + ' min'; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const osCalm = matchMedia('(prefers-reduced-motion: reduce)');
let calmSet = null;
const calm = () => calmSet ?? osCalm.matches;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();
const EASE = { settle: [470, '--settle'], move: [535, '--move'], pop: [545, '--pop'], quick: [160, null] };

/* every scripted movement goes through mv(), so reduced motion has one switch: only the fade is left */
function mv(node, frames, kind = 'settle', delay = 0, ms) {
  if (!node || !node.animate) return Promise.resolve();
  let [d, e] = EASE[kind]; d = ms || d;
  if (calm()) {
    const has = frames.some(f => 'opacity' in f);
    if (!has) return Promise.resolve();
    frames = frames.map(f => ({ opacity: f.opacity ?? 1 })); d = 120; e = null; delay = 0;
  }
  const a = node.animate(frames, { duration: d, delay, easing: e ? css(e) || 'ease-out' : 'ease-out', fill: 'backwards' });
  return a.finished.then(() => {}, () => {});
}
const rise = (nodes, step = 35) => nodes.forEach((n, i) => mv(n, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 'settle', i * step));

/* numbers roll, one digit at a time */
function roll(node, text) {
  const old = node.dataset.v ?? ''; if (old === text) return; node.dataset.v = text;
  node.setAttribute('aria-label', text);
  node.innerHTML = '<span class="rl" aria-hidden="true">' + [...text].map(c => `<span>${esc(c)}</span>`).join('') + '</span>';
  if (!old) return;
  const o = old.padStart(text.length), up = parseFloat(text) >= parseFloat(old) ? 1 : -1;
  $$('.rl span', node).forEach((s, i) => { if (o[i] !== text[i]) mv(s, [{ transform: `translateY(${up * 100}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 'settle', i * 30); });
}
const TICK = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
let toastT;
function toast(t) {
  const d = el(`<div>${esc(t)}</div>`); $('#toast').replaceChildren(d);
  mv(d, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], 'move');
  clearTimeout(toastT); toastT = setTimeout(() => mv(d, [{ opacity: 1 }, { opacity: 0 }], 'quick').then(() => d.remove()), 2600);
}

/* ---------- sample data ---------- */
const B = (id, n, k, d, x) => ({ id, n, k, d, ...x });
const BASE = [B('prop', 'Client proposal', 'deep', 90), B('buf1', 'Buffer', 'buffer', 30), B('br1', 'Break', 'break', 10),
  B('small', 'Small tasks', 'shallow', 60), B('web', 'Website plan', 'deep', 60), B('lunch', 'Lunch', 'personal', 50, { fixed: 1 }),
  B('calls', 'Client calls', 'shallow', 60), B('br2', 'Break', 'break', 10), B('form', 'Order form test', 'shallow', 60),
  B('inv', 'Invoices', 'shallow', 35), B('buf2', 'Buffer', 'buffer', 30), B('shut', 'Shutdown', 'shut', 15, { fixed: 1 })];
const HIST = [['prop', 540, 660], ['br1', 660, 670], ['small', 670, 700], ['x1', 700, 710, 'Urgent request', 'off'], ['small', 710, 730],
  ['web', 730, 790], ['lunch', 790, 840], ['calls', 840, 900], ['br2', 900, 910], ['form', 910, 970], ['inv', 970, 975], ['none', 975, 1005, 'No record', 'none'], ['inv', 1005, 1035]];
const JOUR = [{ t: 660, n: 'Client proposal, 2 h', x: 'Pricing table still needs the shipping cost.' }, { t: 730, n: 'Small tasks, 50 min', x: 'Two quotes sent, one reply left.' },
  { t: 790, n: 'Website plan, 1 h', x: 'Page list is settled. The home page text comes next.' }, { t: 970, n: 'Order form test, 1 h', x: 'Works on the phone. Check it on the PC.' }];
const TASKS = ['prop', 'web', 'small', 'calls', 'form', 'inv'];
const ALL = ['Reply to new enquiries', 'Backup the project files', 'Update the price list'];
const GOALS = [
  { n: 'Two steady clients', why: 'Income I don’t have to chase every month', ms: ['Write the proposal', 'Send it to three firms', 'Hold two calls', 'Agree on terms', 'Sign one client'], done: 2, h: 14, last: 'today' },
  { n: 'New website live', why: 'People can find me and see the work', ms: ['Plan the pages', 'Write the text', 'Build it', 'Put it online'], done: 1, h: 8, last: 'today' },
  { n: 'Read six hard books', why: 'My focus gets stronger', ms: ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5', 'Book 6'], done: 1, h: 2, last: '16 days ago', flag: 1 }];
let ACTIVE = [{ n: 'Client proposal', g: 0 }, { n: 'Website plan', g: 1 }, { n: 'Order form', g: 1 }];
let HOLD = [{ n: 'Price list as a PDF', g: 0 }, { n: 'Reading notes', g: 2 }, { n: 'Portfolio photos', g: 1 }];
const WEEK0 = { real: [150, 90, 180], plan: [150, 150, 150, 150, 150], target: 720 };

const S = { tab: 'today', now: 872, fin: 1050, blocks: [], acts: [], jour: [], notes: ['Ask about the hosting bill', 'Try a one-page price table'], plan: false, share: [3, 2, 1], book: { 1: [0, 1, 2, 4], 2: [0, 2, 3], 3: [1, 3], 4: [] } };
const PX = 1.6, Y = m => (m - 540) * PX;
const info = id => BASE.find(b => b.id === id);
const flow = (list, s = 540) => { for (const b of list) { b.s = s; s += b.d; } return list; };
const cur = () => S.blocks.find(b => S.now >= b.s && S.now < b.s + b.d) || S.blocks.at(-1);
function history(upto) {
  return HIST.filter(h => h[1] < upto).map(([id, s, e, n, k], i) => ({ key: 'h' + i, id, s, e: Math.min(e, upto), n: n || info(id).n, k: k || info(id).k }));
}

/* ---------- Today: plan on the left, what happened on the right ---------- */
const tl = $('#tl'), N = new Map(), A = new Map();
const nowl = el('<div id="nowl"><b class="num"></b></div>');
const hours = el('<div aria-hidden="true"></div>'); tl.append(hours, nowl);

function drawBlocks({ stagger = 0, still } = {}) {
  const keep = new Set(); let i = 0;
  for (const b of S.blocks) {
    keep.add(b.id);
    let n = N.get(b.id), fresh = !n;
    if (fresh) { n = el('<button class="b"></button>'); n.dataset.id = b.id; N.set(b.id, n); tl.append(n); }
    const y = Y(b.s), h = Math.max(0, b.d * PX - 2), past = b.s + b.d <= S.now && !S.plan;
    const moved = n._y !== y || n._h !== h;
    n.className = `b ${b.k} ${past ? 'past' : ''} ${b.d < 25 ? 't1' : b.d < 32 ? 't2' : ''} ${b.d ? '' : 'gone'} ${n.classList.contains('lift') ? 'lift' : ''}`;
    const label = b.k === 'free' ? 'No job yet' : b.n;
    n.innerHTML = `${esc(label)}<span class="num">${dur(b.d)}</span>`;
    n.setAttribute('aria-label', `${label}, ${clock(b.s)}, ${dur(b.d)}`);
    n.tabIndex = b.d ? 0 : -1;
    if (fresh || still) n.style.transition = 'none';
    n.style.transitionDelay = moved && stagger && !calm() ? (i++ * stagger) + 'ms' : '0ms';
    n.style.transform = `translateY(${y}px)`; n.style.height = h + 'px'; n._y = y; n._h = h;
    if (fresh || still) { n.offsetWidth; n.style.transition = ''; }
  }
  for (const [id, n] of N) if (!keep.has(id)) {
    N.delete(id);
    if (still) n.remove(); else mv(n, [{ opacity: 1, transform: n.style.transform }, { opacity: 0, transform: n.style.transform + ' translateX(60px)' }], 'settle').then(() => n.remove());
  }
  const end = Math.max(S.fin, S.blocks.at(-1).s + S.blocks.at(-1).d);
  tl.style.height = Y(end) + 14 + 'px';
  hours.innerHTML = Array.from({ length: Math.floor((end - 540) / 60) + 1 }, (_, h) => `<span class="hr num" style="transform:translateY(${Y(540 + h * 60)}px)">${9 + h}:00</span>`).join('');
}
function drawActs(still) {
  const keep = new Set();
  for (const a of S.acts) {
    keep.add(a.key);
    let n = A.get(a.key), fresh = !n, d = a.e - a.s;
    if (fresh) { n = el('<button class="a"></button>'); A.set(a.key, n); tl.append(n); n.onclick = () => { const x = S.acts.find(q => q.key === a.key); if (x?.k === 'none') fillGap(x); }; }
    n.className = `a ${a.k} ${d < 25 ? 't1' : ''}`; n.textContent = a.n;
    n.setAttribute('aria-label', `${a.n}, ${clock(a.s)} to ${clock(a.e)}`);
    n.style.transform = `translateY(${Y(a.s)}px)`; n.style.height = d * PX - 2 + 'px';
    if (fresh && !still) mv(n, [{ opacity: .4, transform: `translateY(${Y(a.s)}px) scaleY(0)` }, { opacity: 1, transform: `translateY(${Y(a.s)}px)` }], 'move');
  }
  for (const [k, n] of A) if (!keep.has(k)) { A.delete(k); n.remove(); }
}
function sums() {
  const deep = S.acts.reduce((t, a) => t + (a.k === 'deep' || a.dp ? a.e - a.s : 0), 0);
  let plan = 0, hit = 0; const last = S.acts.at(-1)?.e ?? 540;
  for (const b of S.blocks) if (b.k !== 'buffer' && b.k !== 'free') for (let m = b.s; m < Math.min(b.s + b.d, last); m += 5) {
    plan += 5; if (S.acts.some(a => a.s <= m && a.e > m && a.id === b.id)) hit += 5;
  }
  const sum = k => S.blocks.filter(b => b.k === k).reduce((t, b) => t + b.d, 0);
  return { deep, match: plan ? Math.round(hit / plan * 100) : 0, pdeep: sum('deep'), pshal: sum('shallow') + sum('shut'), free: sum('free') };
}
function drawStats() {
  const s = sums();
  $('#dayh').textContent = S.plan ? 'Plan the day' : 'Today';
  if (S.plan) {
    roll($('#sdeep'), dur(s.pdeep)); $('#sbook').textContent = s.pdeep > 240 ? 'deep, above 4 h' : 'deep';
    roll($('#smatch'), dur(s.free)); $('#smatch').nextElementSibling.textContent = 'without a job';
    $('#mdeep').style.setProperty('--v', Math.min(1, s.pdeep / 240)); $('#mmatch').style.setProperty('--v', 1 - s.free / 445);
  } else {
    roll($('#sdeep'), dur(s.deep)); $('#sbook').textContent = 'deep of ' + dur(150);
    roll($('#smatch'), s.match + '%'); $('#smatch').nextElementSibling.textContent = 'plan match';
    $('#mdeep').style.setProperty('--v', Math.min(1, s.deep / 150)); $('#mmatch').style.setProperty('--v', s.match / 100);
  }
}
function drawJournal() {
  $('#jl').innerHTML = S.jour.map(j => `<li><span class="num">${clock(j.t)}</span><div><h3>${esc(j.n)}</h3><p>${esc(j.x)}</p></div></li>`).join('') || '<li><span></span><p class="s">The day’s first line goes here.</p></li>';
  $('#jr').hidden = S.plan;
}
function drawDock() {
  const d = $('#dock'), c = cur();
  if (S.plan) {
    const left = TASKS.filter(id => !S.blocks.some(b => b.id === id));
    d.innerHTML = `<div id="tray">${left.map(id => { const t = info(id); return `<button class="task ${t.k}" data-task="${id}">${t.n}<span class="num">${dur(t.d)}</span></button>`; }).join('') || '<p class="s" style="padding:18px 0">Every task has a place.</p>'}</div>
      <div class="row"><button class="btn f" data-do="fill">Fill my day</button><button class="btn go f" data-do="startday" ${left.length ? 'disabled' : ''}>Start the day</button></div>`;
    $$('.task', d).forEach(dragTask);
  } else if (S.now < 540) {
    d.innerHTML = '<button class="btn go wide" data-do="startday">Start</button>';
  } else {
    d.innerHTML = `<button class="row wide" data-do="open" style="justify-content:space-between"><h3>${esc(c.n)}</h3><small class="num">${c.s + c.d - S.now} min left</small></button>
      <div class="row">${c.k === 'shut' ? '<button class="btn go f" data-do="shutdown">Begin shutdown</button>' : '<button class="pill f" data-do="over" style="text-align:center">Running over</button><button class="pill f" data-do="early" style="text-align:center">Finished early</button>'}</div>`;
  }
}
function setNow(m, still) {
  S.now = m; if (still) nowl.style.transition = 'none';
  nowl.style.transform = `translateY(${Y(m)}px)`; nowl.hidden = S.plan || m < 540; $('b', nowl).textContent = clock(m);
  if (still) { nowl.offsetWidth; nowl.style.transition = ''; }
}
function drawToday(o = {}) { drawBlocks(o); drawActs(o.still); setNow(S.now, o.still); drawStats(); drawJournal(); drawDock(); }
function lookAt(m, smooth) { const top = Math.max(0, Y(m) - 60); const s = $('#ds'); s.scrollTo ? s.scrollTo({ top, behavior: smooth && !calm() ? 'smooth' : 'auto' }) : s.scrollTop = top; }

/* ---------- planning: tap, drag, or let the rules fill it ---------- */
const emptyDay = () => flow([B('f1', '', 'free', 250), clone(info('lunch')), B('f2', '', 'free', 195), clone(info('shut'))]);
function place(id, from, gapId) {
  const t = clone(info(id));
  const fits = b => b.k === 'free' && b.d >= t.d;
  const i = Math.max(-1, S.blocks.findIndex(b => b.id === gapId && fits(b))) >= 0 ? S.blocks.findIndex(b => b.id === gapId) : S.blocks.findIndex(fits);
  if (i < 0) return toast('That doesn’t fit today, so it stays on the list.');
  S.blocks[i].d -= t.d; S.blocks.splice(i, 0, t); flow(S.blocks);
  drawToday(); lookAt(t.s, true); land(N.get(id), from);
}
function land(n, from, delay = 0) {
  if (!n || !from) return;
  const r = n.getBoundingClientRect(), y = n._y;
  mv(n, [{ transform: `translate(${from.left - r.left}px,${y + from.top - r.top}px) scale(${from.width / (r.width || 1)},${from.height / (r.height || 1)})`, transformOrigin: '0 0', zIndex: 9 }, { transform: `translateY(${y}px)`, transformOrigin: '0 0', zIndex: 9 }], 'move', delay);
}
function fill() {
  const rects = Object.fromEntries($$('#tray .task').map(t => [t.dataset.task, t.getBoundingClientRect()]));
  const before = new Set(S.blocks.map(b => b.id));
  S.blocks = flow(clone(BASE)); drawToday({ stagger: 25 }); lookAt(540, true);
  S.blocks.filter(b => !before.has(b.id)).forEach((b, i) => {
    const n = N.get(b.id);
    if (rects[b.id]) land(n, rects[b.id], i * 55);
    else mv(n, [{ opacity: 0, transform: `translateY(${n._y}px) scale(.9)` }, { opacity: 1, transform: `translateY(${n._y}px)` }], 'pop', i * 55);
  });
  toast('Deep work first, small tasks together, spare time kept.');
}
function dragTask(t) {
  let g = null, sx, sy;
  t.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  t.addEventListener('pointermove', e => {
    if (!e.buttons && e.pointerType === 'mouse') return;
    if (!g && sy - e.clientY > 10) {
      const r = t.getBoundingClientRect(), a = $('#app').getBoundingClientRect();
      g = t.cloneNode(true); g.classList.add('fly'); Object.assign(g.style, { left: r.left - a.left + 'px', top: r.top - a.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      $('#app').append(g); t.style.opacity = .3; try { t.setPointerCapture(e.pointerId); } catch {}
    }
    if (g) g.style.transform = `translate(${e.clientX - sx}px,${e.clientY - sy}px) scale(1.05)`;
  });
  const end = e => {
    if (!g) return; const r = g.getBoundingClientRect(); g.remove(); g = null; t.style.opacity = ''; t._dragged = true; setTimeout(() => t._dragged = false, 50);
    const box = $('#ds').getBoundingClientRect(), mid = r.top + r.height / 2;
    if (e.type === 'pointerup' && mid < box.bottom) {
      const m = 540 + (mid - tl.getBoundingClientRect().top) / PX, gap = S.blocks.find(b => b.k === 'free' && m >= b.s && m < b.s + b.d);
      place(t.dataset.task, r, gap?.id);
    }
  };
  t.addEventListener('pointerup', end); t.addEventListener('pointercancel', end);
}

/* hold a block, then drag: the others make room */
let drag = null;
tl.addEventListener('pointerdown', e => {
  const n = e.target.closest('.b'); if (!n) return;
  const b = S.blocks.find(x => x.id === n.dataset.id);
  if (!b || b.fixed || b.k === 'free' || (!S.plan && b.s <= S.now)) return;
  drag = { n, b, y0: e.clientY, py: n._y, id: e.pointerId, on: false };
  drag.t = setTimeout(() => { if (!drag) return; drag.on = true; n.classList.add('lift'); n.style.transition = 'box-shadow .16s'; n.style.transform = `translateY(${n._y}px) scale(1.04)`; try { n.setPointerCapture(e.pointerId); navigator.vibrate?.(8); } catch {} }, 230);
});
tl.addEventListener('pointermove', e => {
  if (!drag) return; const dy = e.clientY - drag.y0;
  if (!drag.on) { if (Math.abs(dy) > 8) { clearTimeout(drag.t); drag = null; } return; }
  const y = drag.py + dy, mid = y + drag.n._h / 2; drag.n.style.transform = `translateY(${y}px) scale(1.04)`;
  const i = S.blocks.indexOf(drag.b), can = b => b && !b.fixed && (S.plan || b.s > S.now);
  let j = i; const up = S.blocks[i - 1], dn = S.blocks[i + 1];
  if (can(up) && mid < Y(up.s) + up.d * PX / 2) j = i - 1; else if (can(dn) && mid > Y(dn.s) + dn.d * PX / 2) j = i + 1;
  if (j !== i) {
    S.blocks.splice(i, 1); S.blocks.splice(j, 0, drag.b); flow(S.blocks);
    const keep = drag.n; drawBlocks(); keep.style.transition = 'box-shadow .16s'; keep.style.transform = `translateY(${y}px) scale(1.04)`;
  }
});
const drop = () => { if (!drag) return; clearTimeout(drag.t); const { n, on } = drag; drag = null; if (on) { n.style.transition = ''; n.classList.remove('lift'); n._dragged = true; setTimeout(() => n._dragged = false, 60); drawBlocks(); } };
tl.addEventListener('pointerup', drop); tl.addEventListener('pointercancel', drop);
tl.addEventListener('contextmenu', e => e.preventDefault());
tl.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, { passive: false });
tl.addEventListener('click', e => { const n = e.target.closest('.b'); if (n && !n._dragged) blockSheet(S.blocks.find(b => b.id === n.dataset.id)); });

/* ---------- sheets grow and shrink from the bottom, by moving, never by resizing ---------- */
function swap(sh, html) {
  const body = $('.body', sh), was = sh.classList.contains('on') ? sh.offsetHeight : 0;
  sh.style.setProperty('--vh', $('#app').clientHeight + 'px');
  body.innerHTML = html; body.scrollTop = 0; sh.classList.add('on'); sh.inert = false;
  const diff = was ? sh.offsetHeight - was : 0;
  mv(sh, was ? [{ transform: `translateY(${diff}px)` }, { transform: 'none' }] : [{ transform: 'translateY(105%)' }, { transform: 'none' }], was ? 'settle' : 'move');
  rise([...body.children].slice(0, 9), 28);
}
function shutSheet(sh, quiet) {
  if (!sh.classList.contains('on')) return Promise.resolve();
  sh.inert = true;
  if (quiet) { sh.classList.remove('on'); return Promise.resolve(); }
  return mv(sh, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(105%)', opacity: calm() ? 0 : 1 }], 'settle', 0, 380).then(() => sh.classList.remove('on'));
}
const sheet = $('#sheet'), card = $('#card'), scrim = $('#scrim');
let onSheet = {}, onCard = {}, sheetClose = null;
function openSheet(html, acts, { dim = true, close } = {}) { onSheet = acts || {}; sheetClose = close || null; scrim.classList.toggle('on', dim); swap(sheet, html); }
function closeSheet() { scrim.classList.remove('on'); $('#ds').style.paddingBottom = ''; const c = sheetClose; sheetClose = null; c?.(); return shutSheet(sheet); }
scrim.onclick = closeSheet;
sheet.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) onSheet[b.dataset.a]?.(b, e); });
card.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b._busy) onCard[b.dataset.a]?.(b, e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheet.classList.contains('on')) closeSheet(); else if ($('#guide').classList.contains('on')) guide(false); } });
const head = (h, s) => `<div class="top"><div><h2>${h}</h2>${s ? `<p class="s num">${s}</p>` : ''}</div><button class="link" data-a="x">Close</button></div>`;

/* the pressed answer fills with ink from where you touched it */
function press(b, e) {
  const r = b.getBoundingClientRect(), x = (e?.clientX || r.left + r.width / 2) - r.left, y = (e?.clientY || r.top + r.height / 2) - r.top;
  const i = el('<i class="ink"></i>'); i.style.left = x - 10 + 'px'; i.style.top = y - 10 + 'px'; b.append(i); b.classList.add('hit'); b._busy = true;
  const k = Math.max(4, r.width / 8);
  if (calm()) i.style.transform = `scale(${k})`;
  return mv(i, [{ transform: 'scale(0)' }, { transform: `scale(${k})` }], 'settle', 0, 420).then(() => { i.style.transform = `scale(${k})`; }).then(() => wait(calm() ? 120 : 0));
}

function blockSheet(b) {
  if (!b || !b.d) return;
  if (b === cur() && !S.plan && S.now >= 540) return openNow();
  if (b.k === 'shut') return openSheet(head('Shutdown', `${clock(b.s)} to ${clock(b.s + b.d)}`) + '<button class="btn go wide" data-a="go">Begin shutdown</button>', { x: closeSheet, go: () => { closeSheet(); shutdown(); } });
  if (b.k === 'free') return toast('Tap a task below to give this time a job.');
  const i = S.blocks.indexOf(b), can = j => S.blocks[j] && !S.blocks[j].fixed && !b.fixed && (S.plan || S.blocks[j].s > S.now);
  const past = b.s + b.d <= S.now && !S.plan;
  const move = j => { S.blocks.splice(i, 1); S.blocks.splice(j, 0, b); flow(S.blocks); drawToday({ stagger: 25 }); closeSheet(); };
  openSheet(head(esc(b.n), `${clock(b.s)} to ${clock(b.s + b.d)}, ${dur(b.d)}`) + (past ? '<p>This part of the plan has passed. What happened is on the right.</p>' : b.fixed ? '<p>This one is fixed, so the rest of the day moves around it.</p>' :
    `<div class="row"><button class="btn f" data-a="up" ${can(i - 1) ? '' : 'disabled'}>Earlier</button><button class="btn f" data-a="dn" ${can(i + 1) ? '' : 'disabled'}>Later</button></div><p class="s" style="margin-top:12px">Or hold the block and drag it.</p>`),
    { x: closeSheet, up: () => move(i - 1), dn: () => move(i + 1) });
}

/* ---------- Repair the day ---------- */
function repairPlan(list, id, add) {
  const p = clone(list), i = p.findIndex(b => b.id === id); let need = add;
  p[i].d += add;
  let j = i + 1; const seg = []; while (p[j] && !p[j].fixed) seg.push(p[j++]);
  for (const b of seg) if (b.k === 'buffer' && need) { const t = Math.min(b.d, need); b.d -= t; need -= t; }
  for (const b of seg) if (b.k === 'break' && b.d > 10 && need) { const t = Math.min(b.d - 10, need); b.d -= t; need -= t; }
  return { p: flow(p), need, seg, fixed: p[j] };
}
function repair(id, { add = 0, title = 'Running over', done } = {}) {
  const first = clone(S.blocks), b = first.find(x => x.id === id);
  const ghosts = first.filter(x => x.s > b.s && x.d).map(x => { const g = el('<div class="old"></div>'); g.style.transform = `translateY(${Y(x.s)}px)`; g.style.height = x.d * PX - 2 + 'px'; return g; });
  let saved = false;
  const clear = () => ghosts.forEach((g, i) => mv(g, [{ opacity: .5 }, { opacity: 0 }], 'quick', i * 20).then(() => g.remove()));
  const show = n => {
    add = n; const r = repairPlan(first, id, n); S.blocks = r.p; tl.prepend(...ghosts); drawBlocks({ stagger: 28 });
    let t, opts = '';
    if (!r.need) t = first.some(x => x.k === 'buffer' && x.s > b.s && x.d) ? 'The buffer covers it. You still finish at ' + clock(S.fin) + '.' : 'It fits.';
    else {
      t = `${dur(r.need)} no longer fits. What gives way?`;
      const O = (a, l, s) => `<button class="opt sm" data-a="${a}">${l}<small>${s}</small></button>`;
      const sh = r.seg.filter(x => x.k === 'shallow');
      const c = sh.find(x => x.d - 30 >= r.need); if (c) opts += O('cut:' + c.id, `Shorten ${c.n}`, `to ${dur(c.d - r.need)}`);
      const d = [...sh].reverse().find(x => x.d >= r.need); if (d) opts += O('drop:' + d.id, `Move ${d.n}`, 'to tomorrow');
      const p = r.seg.find(x => x.k === 'deep' && x.d >= r.need); if (p) opts += O('drop:' + p.id, `Move ${p.n}`, 'to another day');
      opts += r.fixed.id === 'shut' ? O('late', 'Work later today', `finish at ${clock(S.fin + r.need)}`) : O('stop', 'Finish the rest tomorrow', `${r.fixed.n} stays at ${clock(r.fixed.s - r.need)}`);
      if (r.fixed.id !== 'shut') S.blocks = first; if (r.fixed.id !== 'shut') drawBlocks();
    }
    const acts = { x: closeSheet, use: () => { saved = true; closeSheet(); } };
    [15, 30, 45, 60].forEach(m => acts['+' + m] = () => show(m));
    r.seg.forEach(x => {
      acts['cut:' + x.id] = () => { r.p.find(y => y.id === x.id).d -= r.need; end(r.p); };
      acts['drop:' + x.id] = () => { const k = r.p.findIndex(y => y.id === x.id), left = r.p[k].d - r.need; r.p.splice(k, 1); if (left) { const f = r.p.find(y => y.k === 'buffer' && !y.d && y.s > b.s); if (f) f.d = left; else r.p.splice(r.p.length - 1, 0, B('spare', 'Buffer', 'buffer', left)); } end(r.p); };
    });
    acts.late = () => { S.fin += r.need; end(r.p); };
    acts.stop = () => { S.blocks = first; saved = true; closeSheet(); toast('The rest is on tomorrow’s list.'); };
    openSheet(head(title, esc(b.n)) + `<div class="row" role="group" aria-label="How much longer">${[15, 30, 45, 60].map(m => `<button class="pill f" style="text-align:center;padding:0" data-a="+${m}" aria-pressed="${m === n}">+${m}</button>`).join('')}</div>
      <p style="margin:14px 0">${t}</p><div class="stack" style="gap:8px">${opts}</div>${r.need ? '' : '<button class="btn go wide" data-a="use">Use this plan</button>'}`, acts,
      { dim: false, close: () => { clear(); if (!saved) S.blocks = first; else toast('Plan updated. Changing it never lowers your score.'); drawToday({ stagger: 20 }); if (saved) done?.(); } });
    $('#ds').style.paddingBottom = '340px'; lookAt(b.s, true);
  };
  const end = p => { S.blocks = flow(p); saved = true; drawBlocks({ stagger: 28 }); closeSheet(); };
  show(add || 30);
}

/* ---------- the shared answer flow, used by the check-in and the dot ---------- */
const since = () => S.now - (S.acts.at(-1)?.e ?? 540);
function log(id, n, k, mins = since(), dp) {
  const from = S.now - mins, last = S.acts.at(-1)?.e ?? 540, c = cur();
  if (from > last) S.acts.push({ key: 'n' + last, id: c.id, s: last, e: from, n: c.n, k: c.k });
  if (mins > 0) S.acts.push({ key: 'n' + from + id, id, s: from, e: S.now, n, k, dp });
}
function askCard({ silent } = {}) {
  const c = cur(), min = since();
  const O = (a, l, s = '') => `<button class="opt" data-a="${a}">${l}<small>${s}</small></button>`;
  onCard = {
    no: () => leave('That time waits in Today.'),
    on: async (b, e) => { await press(b, e); log(c.id, c.n, c.k); leave(); },
    else: async (b, e) => { await press(b, e); pick(); },
    brk: async (b, e) => { await press(b, e); breakAgo(); }
  };
  other.classList.add('ask');
  swap(card, `<div class="top"><div><p class="s num">${clock(S.now)}, ${min} min since your last answer</p><h2 style="font-size:28px;margin-top:4px">What are you doing?</h2></div></div>
    <div class="stack" style="gap:10px">${O('on', 'On it', esc(c.n))}${O('else', 'Something else')}${O('brk', 'On a break')}</div><button class="link wide" style="text-align:center;margin-top:8px" data-a="no">Not now</button>`);
}
function pick() {
  const rest = S.blocks.filter(b => b.k === 'shallow' || b.k === 'deep').filter(b => b.s + b.d > S.now && b !== cur());
  const O = (n, k, id, s) => `<button class="opt sm" data-a="t" data-n="${esc(n)}" data-k="${k}" data-id="${id}">${esc(n)}<small>${s}</small></button>`;
  onCard = {
    t: async (b, e) => { await press(b, e); howLong({ n: b.dataset.n, dp: b.dataset.k === 'deep', id: b.dataset.id }); },
    new: () => {
      onCard = { k: b => { const n = $('#newt').value.trim(); if (!n) return $('#newt').focus(); howLong({ n, dp: b.classList.contains('deep'), id: 'new' }); } };
      swap(card, `<h2 style="margin-bottom:14px">Add new</h2><div class="stack"><input class="in" id="newt" placeholder="Name of the task" aria-label="Name of the task" autocomplete="off"><div class="row"><button class="btn f deep" data-a="k">Deep</button><button class="btn f shallow" data-a="k">Shallow</button></div></div>`);
      $('#newt').focus();
    }
  };
  swap(card, `<h2 style="margin-bottom:14px">Something else</h2><div class="stack" style="gap:8px">${rest.slice(0, 3).map(b => O(b.n, b.k, b.id, 'in today’s plan')).join('')}${ALL.slice(0, 2).map(n => O(n, 'shallow', 'all', '')).join('')}<button class="opt sm" data-a="new">Add new<small>+</small></button></div>`);
}
function howLong(t) {
  const min = since(); let m = min;
  const draw = () => swap(card, `<h2>${esc(t.n)}</h2><p class="s" style="margin:4px 0 14px">For how long?</p><div class="row w">${[[min, 'All of it'], [20, '20 min'], [10, '10 min'], [0, 'Just now']].map(([v, l]) => `<button class="pill" data-a="m" data-m="${v}" aria-pressed="${v === m}">${l}</button>`).join('')}</div>
    <div class="stack" style="margin-top:18px;gap:8px"><button class="btn go" data-a="back">Back to the plan</button><button class="btn" data-a="stay">Stay on this</button></div>`);
  const fin = () => log(t.id, t.n, 'off', Math.min(m, min), t.dp);
  onCard = {
    m: b => { m = +b.dataset.m; $$('.pill', card).forEach(p => p.setAttribute('aria-pressed', p === b)); },
    back: () => { fin(); leave(); },
    stay: () => { fin(); leave(null, () => { const c = cur(); repair(c.id, { add: 30, title: 'Make room for it' }); }); }
  };
  draw();
}
let tick;
function breakAgo() {
  onCard = { m: b => {
    log('brk', 'Break', 'break', Math.min(+b.dataset.m, since())); let s = 600 - b.dataset.m * 60;
    onCard = { end: () => { clearInterval(tick); leave(); } };
    swap(card, `<p class="s">Break</p><p class="num" id="bt" style="font-size:84px;font-weight:300;letter-spacing:-.04em;line-height:1.1"></p><p class="s" style="margin-bottom:18px">One short buzz marks the end.</p><button class="btn go wide" data-a="end">Back to the plan</button>`);
    const show = () => { const n = $('#bt'); if (!n) return clearInterval(tick); n.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); s = Math.max(0, s - 1); };
    show(); clearInterval(tick); tick = setInterval(show, 1000);
  } };
  swap(card, `<h2>On a break</h2><p class="s" style="margin:4px 0 14px">When did it begin?</p><div class="row w">${[[0, 'Just now'], [5, '5 min ago'], [10, '10 min ago']].map(([v, l]) => `<button class="pill" data-a="m" data-m="${v}">${l}</button>`).join('')}</div>`);
}

/* ---------- the other app, the card and the dot ---------- */
const other = $('#other'), dot = $('#dot'), fan = $('#fan');
$('#lines').innerHTML = [92, 100, 84, 97, 60, 0, 95, 88, 100, 71, 0, 98, 90, 94, 40, 0, 86, 100, 93].map(w => `<i class="l" style="width:${w}%;${w ? '' : 'height:8px'}"></i>`).join('');
function openOther() { other.classList.add('on'); other.inert = false; return mv(other, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 'settle'); }
async function leave(msg, then) {
  clearTimeout(idle); other.classList.remove('ask'); other.inert = true;
  await shutSheet(card); await wait(calm() ? 0 : 180);
  dot.style.visibility = 'hidden'; showTab('today', true); drawToday({ still: true, hold: 1 }); lookAt(Math.max(540, S.now - 90));
  const last = S.acts.at(-1), n = A.get(last?.key); if (n && !msg) n.style.visibility = 'hidden';
  await mv(other, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: 1 }], 'settle', 0, 420); other.classList.remove('on');
  if (n) n.style.visibility = ''; if (n && !msg) mv(n, [{ opacity: .3, transform: `translateY(${Y(last.s)}px) scaleY(0)` }, { opacity: 1, transform: `translateY(${Y(last.s)}px)` }], 'move');
  if (msg) toast(msg); then?.();
}
let idle;
async function checkin() { const me = run; openOther(); await wait(calm() ? 200 : 900); if (me !== run) return; askCard(); navigator.vibrate?.(30); idle = setTimeout(shrink, 60000); }
other.addEventListener('pointerdown', () => { clearTimeout(idle); });
async function shrink() { other.classList.remove('ask'); await shutSheet(card); dotIn(); }

const D = { x: 0, y: 240 };
const putDot = () => dot.style.transform = `translate(${D.x}px,${D.y}px)`;
function dotIn() {
  D.x = 0; D.y = Math.min(260, other.clientHeight * .4 || 240); putDot(); dot.classList.remove('open', 'ok'); dot.style.visibility = 'visible'; dot.style.opacity = '';
  mv(dot, [{ opacity: 0 }, { opacity: 1 }], 'quick', 0, 1800);
}
async function dotMoment() { const me = run; openOther(); await wait(calm() ? 200 : 800); if (me === run) dotIn(); }
let dd = null;
dot.addEventListener('pointerdown', e => { dd = { x: e.clientX, y: e.clientY, ox: D.x, oy: D.y, go: false }; try { dot.setPointerCapture(e.pointerId); } catch {} });
dot.addEventListener('pointermove', e => {
  if (!dd) return; const x = e.clientX - dd.x, y = e.clientY - dd.y;
  if (!dd.go && Math.hypot(x, y) < 8) return; if (!dd.go) fanOut(false); dd.go = true; D.x = Math.min(0, dd.ox + x); D.y = Math.max(0, Math.min(other.clientHeight - 60, dd.oy + y)); putDot();
});
dot.addEventListener('pointerup', () => {
  if (dd?.go) { const f = `translate(${D.x}px,${D.y}px)`, W = other.clientWidth - 52; D.x = D.x < -W / 2 ? -W : 0; putDot(); mv(dot, [{ transform: f }, { transform: `translate(${D.x}px,${D.y}px)` }], 'move'); dot._dragged = true; setTimeout(() => dot._dragged = false, 60); }
  dd = null;
});
function fanOut(on) {
  dot.classList.toggle('open', on);
  if (!on) { const b = $$('button', fan); b.forEach((x, i) => mv(x, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.4)' }], 'quick', i * 20)); return wait(calm() ? 60 : 190).then(() => { fan.style.visibility = 'hidden'; }); }
  const left = D.x < 0; Object.assign(fan.style, { visibility: 'visible', right: left ? 'auto' : '58px', left: left ? '58px' : 'auto', justifyItems: left ? 'start' : 'end', transform: `translateY(${Math.max(8, Math.min(other.clientHeight - 190, D.y - 60))}px)` });
  fan.innerHTML = '<button data-f="on">On it</button><button data-f="else">Something else</button><button data-f="brk">On a break</button>';
  $$('button', fan).forEach((b, i) => { b.style.transformOrigin = left ? 'left center' : 'right center'; mv(b, [{ opacity: 0, transform: `translateX(${left ? -30 : 30}px) scale(.3)` }, { opacity: 1, transform: 'none' }], 'pop', i * 40); });
}
dot.onclick = () => { if (!dot._dragged) fanOut(!dot.classList.contains('open')); };
fan.onclick = async e => {
  const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return; await fanOut(false);
  if (f === 'on') {
    dot.classList.add('ok'); mv(dot.firstElementChild, [{ transform: 'scale(.7)' }, { transform: 'none' }], 'pop'); const c = cur(); log(c.id, c.n, c.k);
    await wait(700); await mv(dot, [{ opacity: 1 }, { opacity: 0 }], 'quick', 0, 400); dot.style.visibility = 'hidden'; leave();
  } else { dot.style.visibility = 'hidden'; other.classList.add('ask'); f === 'else' ? pick() : breakAgo(); }
};

/* ---------- a deep block: the calm screen ---------- */
const deepv = $('#deepv');
let from = null;
function openNow() {
  const c = cur();
  if (c.k !== 'deep') return openSheet(head(esc(c.n), `${clock(c.s)} to ${clock(c.s + c.d)}, ${c.s + c.d - S.now} min left`) + `<div class="stack" style="gap:8px"><button class="btn" data-a="over">Running over</button><button class="btn" data-a="early">Finished early</button></div>`, { x: closeSheet, over: () => repair(c.id), early });
  deepScreen(false);
}
function deepScreen(start) {
  const c = cur(), left = c.s + c.d - S.now, n = N.get(c.id), a = $('#app').getBoundingClientRect(), r = n?.getBoundingClientRect();
  from = r && r.width ? `inset(${Math.max(0, r.top - a.top)}px ${Math.max(0, a.right - r.right)}px ${Math.max(0, a.bottom - r.bottom)}px ${Math.max(0, r.left - a.left)}px round 10px)` : 'inset(40% 20% 40% 20% round 10px)';
  const next = S.blocks[S.blocks.indexOf(c) + 1];
  deepv.innerHTML = `<div id="lvl" style="--v:${start ? 1 : left / c.d}"></div><div class="c"><div class="row" style="justify-content:space-between"><button class="link" style="color:#fff" data-a="x">Back to Today</button></div>
    <div style="margin:auto 0"><h2 style="font-size:28px">${esc(c.n)}</h2>${start ? `<p style="margin-top:18px;font-size:18px">Last time you stopped at: “Outline agreed, prices missing.”</p><p style="margin-top:12px;font-size:18px"><b>First step:</b> open the price sheet.</p>` : `<p class="big num" style="margin-top:6px">${left}</p><p class="s" style="font-size:16px">minutes left, silent until ${clock(c.s + c.d)}</p>`}</div>
    <div class="row">${start ? '<button class="btn go f" data-a="go">Start</button>' : `<button class="btn f" data-a="over">Running over</button><button class="btn f" data-a="end">Finish now</button>`}</div><p class="s" style="text-align:center;margin-top:12px">Then ${esc(next.d ? next.n.toLowerCase() : 'the next block')}</p></div>`;
  const was = deepv.classList.contains('on'); deepv.classList.add('on');
  if (!was) mv(deepv, [{ clipPath: from, opacity: 1 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }], 'settle', 0, 560);
  mv($('.c', deepv), [{ opacity: 0 }, { opacity: 1 }], 'quick', was ? 0 : 180, 260);
}
const closeDeep = () => mv(deepv, [{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }, { clipPath: from || 'inset(40%)', opacity: calm() ? 0 : 1 }], 'settle', 0, 420).then(() => deepv.classList.remove('on'));
deepv.onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; const c = cur();
  if (a === 'x') closeDeep();
  if (a === 'over') closeDeep().then(() => repair(c.id));
  if (a === 'end') { deepv.classList.remove('on'); S.now = c.s + c.d; blockEnd(c); }
  if (a === 'go') { S.now = 540; deepScreen(false); }
};
function early() {
  const c = cur(), left = c.s + c.d - S.now;
  openSheet(head('Finished early', `${left} min to use`) + `<div class="stack" style="gap:8px"><button class="opt sm" data-a="next">Start the next block now</button><button class="opt sm" data-a="brk">Take a break</button><button class="opt sm" data-a="small">Do a small task</button></div>`, {
    x: closeSheet, small: () => finish('Small task', 'shallow'), brk: () => finish('Break', 'break'), next: () => finish('Buffer', 'buffer')
  });
  function finish(n, k) {
    const i = S.blocks.indexOf(c); c.d -= left; const nb = B('early', n, k, left);
    if (k === 'buffer') { let j = i + 1; while (!S.blocks[j].fixed) j++; S.blocks.splice(j, 0, nb); } else S.blocks.splice(i + 1, 0, nb);
    log(c.id, c.n, c.k); flow(S.blocks); closeSheet(); drawToday({ stagger: 28 }); toast(k === 'buffer' ? 'Everything moved up. The spare time waits before the next fixed item.' : `${dur(left)}: ${n.toLowerCase()}.`);
  }
}

/* ---------- block end: what happened, two journal lines, where to go ---------- */
const end = $('#end');
function blockEnd(c) {
  S.block = c; const parts = []; for (let m = c.s; m < c.s + c.d; m += 30) parts.push({ s: m, e: Math.min(m + 30, c.s + c.d), k: c.k, n: 'As planned' });
  const nx = S.blocks.slice(S.blocks.indexOf(c) + 1).find(b => b.k !== 'buffer' && b.k !== 'break' && b.d);
  $('.scroll', end).innerHTML = `<p class="s num">${clock(S.now)}</p><h1 style="margin:4px 0 22px">${esc(c.n)} is up</h1>
    <h3>What happened</h3><p class="s" style="margin:2px 0 10px">Tap a piece if it went differently.</p>
    <div class="bar30">${parts.map((p, i) => `<button class="${c.k} num" data-p="${i}">${clock(p.s)}<br><span>As planned</span></button>`).join('')}</div>
    <div class="stack" style="margin:26px 0"><div><h3 style="margin-bottom:8px"><label for="j1">Where did you stop?</label></h3><input class="in" id="j1" placeholder="Pricing table needs the shipping cost" autocomplete="off"></div>
    <div><h3 style="margin-bottom:8px"><label for="j2">First small step of what’s next?</label></h3><input class="in" id="j2" placeholder="${nx ? esc(nx.n) + ': ' : ''}open the inbox" autocomplete="off"></div></div>
    <div class="stack" style="gap:8px"><button class="btn go" data-e="done">Done</button><div class="row"><button class="btn f" data-e="more">More to do</button><button class="btn f" data-e="still">Still going</button></div></div>`;
  const KIND = [[c.k, 'As planned'], ['off', 'Something else'], ['break', 'Break']];
  end.classList.add('on'); end.inert = false; $('.scroll', end).scrollTop = 0;
  mv(end, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 'settle'); rise([...$('.scroll', end).children], 45);
  mvBars($$('.bar30 button', end));
  end.onclick = async e => {
    const p = e.target.closest('[data-p]'), a = e.target.closest('[data-e]')?.dataset.e;
    if (p) { const q = parts[p.dataset.p], i = (KIND.findIndex(k => k[0] === q.k) + 1) % 3;[q.k, q.n] = KIND[i]; p.className = q.k + ' num'; $('span', p).textContent = q.n; mv(p, [{ transform: 'scale(.86)' }, { transform: 'none' }], 'pop'); return; }
    if (!a) return;
    if (a === 'still') { hide(); showTab('today', true); S.now -= 1; drawToday({ still: true }); return repair(c.id, { add: 30, title: 'Still going' }); }
    S.acts = S.acts.filter(x => x.s < c.s).concat(join(parts, c)); const t = $('#j1').value.trim() || 'No line this time.', st = $('#j2').value.trim();
    S.jour.push({ t: S.now, n: `${c.n}, ${dur(c.d)}`, x: t + (st ? ' Next: ' + st : '') });
    hide(); showTab('today', true); const keep = S.acts; S.acts = keep.filter(x => x.s < c.s); drawToday({ still: true }); lookAt(c.s, false);
    await wait(calm() ? 0 : 260); S.acts = keep; drawToday(); toast(a === 'done' ? 'Ticked off, and written in the journal.' : 'It stays on your list, with your note.');
  };
  function hide() { end.inert = true; mv(end, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 'settle', 0, 420).then(() => end.classList.remove('on')); }
}
const mvBars = b => b.forEach((x, i) => mv(x, [{ transform: 'scaleY(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 'move', 160 + i * 60));
const join = (parts, c) => parts.reduce((o, p) => { const l = o.at(-1), id = p.k === c.k ? c.id : p.k; if (l && l.id === id) l.e = p.e; else o.push({ key: 'e' + p.s + id, id, s: p.s, e: p.e, k: p.k, n: p.k === c.k ? c.n : p.n }); return o; }, []);
function fillGap(a) {
  const plan = S.blocks.find(b => a.s < b.s + b.d && a.e > b.s && b.k !== 'buffer') || cur();
  openSheet(head('No record', `${clock(a.s)} to ${clock(a.e)}`) + '<div class="stack" style="gap:8px"><button class="btn go" data-a="same">Same as the plan</button><button class="btn" data-a="x">Leave it open</button></div>',
    { x: closeSheet, same: () => { a.k = plan.k; a.n = plan.n; a.id = plan.id; closeSheet(); drawToday(); } });
}

/* ---------- shutdown: each step folds into one line when it is settled ---------- */
const shut = $('#shut');
function shutdown() {
  const gap = S.acts.find(a => a.k === 'none'); let at = 0; const notes = S.notes.map(n => ({ n, h: null })), eve = [];
  const T = ['Time with no record', 'Captured notes', 'Unfinished tasks', 'Daily habits', 'Tomorrow', 'This evening'];
  const inner = [
    () => gap ? `<p>${clock(gap.s)} to ${clock(gap.e)}</p><div class="row w" style="margin-top:10px"><button class="pill" data-s="gap">Same as the plan</button><button class="pill" data-s="skip" data-t="Left as no record">Leave it</button></div>` : '',
    () => notes.map((x, i) => `<div class="note"><p style="font-weight:600">${esc(x.n)}</p><div class="row w" style="margin-top:8px;gap:6px">${['Project', 'Small task', 'Date', 'Delete'].map(h => `<button class="pill" data-s="note" data-i="${i}" data-h="${h}">${h}</button>`).join('')}</div></div>`).join('') + '<button class="link" data-s="sort">Sort tomorrow</button>',
    () => `<p style="font-weight:600">Invoices, two left</p><div class="row w" style="margin-top:10px">${['Tomorrow', 'Another day', 'Holding list', 'Drop'].map(t => `<button class="pill" data-s="skip" data-t="Invoices: ${t.toLowerCase()}">${t}</button>`).join('')}</div>`,
    () => ['Read 20 pages', 'Walk for 30 minutes', 'Phone out of the bedroom'].map(t => `<button class="mile" data-s="habit" aria-pressed="false"><span class="tick">${TICK}</span>${t}</button>`).join('') + '<button class="btn" style="margin-top:6px" data-s="habits">Next</button>',
    () => `<p>Friday has 2 h 30 of deep work booked.</p><div class="row w" style="margin-top:10px"><button class="pill" data-s="skip" data-t="Friday is planned">Fill my day</button><button class="pill" data-s="skip" data-t="Friday waits for the morning">Leave it for the morning</button></div>`,
    () => `<p>Pick one or two. They have no times.</p><div class="row w" style="margin-top:10px">${['Walk', 'Read a novel', 'Cook', 'Call family', 'Football'].map(t => `<button class="pill" data-s="eve" aria-pressed="false">${t}</button>`).join('')}</div><button class="btn" style="margin-top:12px" data-s="eves">Next</button>`];
  const sc = $('.scroll', shut);
  sc.innerHTML = `<div class="row" style="justify-content:space-between"><h1>Shutdown</h1><button class="link" data-s="x">Later</button></div><p class="s" style="margin:6px 0 16px">Close every open loop, then stop.</p>${T.map((t, i) => `<div class="step wait" data-n="${i}"><div class="t"><span class="tick">${TICK}</span><div><h3>${t}</h3><small></small></div></div><div class="in-s" hidden></div></div>`).join('')}<button class="btn go wide" style="margin-top:16px;min-height:60px;font-size:18px" data-s="close" disabled>Shutdown complete</button>`;
  const steps = $$('.step', sc);
  const shift = fn => { const m = new Map([...sc.children].map(n => [n, n.getBoundingClientRect().top])); fn(); [...sc.children].forEach(n => { const d = m.get(n) - n.getBoundingClientRect().top; if (d) mv(n, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], 'settle'); }); };
  const open = i => { const s = steps[i]; if (!s) return; s.classList.remove('wait'); const b = $('.in-s', s); b.innerHTML = inner[i](); b.hidden = false; rise([...b.children]); };
  const done = t => shift(() => { const s = steps[at]; s.classList.add('done'); $('small', s).textContent = t; $('.in-s', s).hidden = true; at++; if (at === 1 && !notes.length) at++; open(at); if (at === steps.length) { const c = $('[data-s=close]', sc); c.disabled = false; mv(c, [{ transform: 'scale(.94)' }, { transform: 'none' }], 'pop', 200); c.scrollIntoView?.({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } });
  shut.classList.add('on'); shut.inert = false; sc.scrollTop = 0; mv(shut, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 'settle'); rise([...sc.children], 30);
  if (gap) open(0); else { steps[0].classList.add('done'); steps[0].classList.remove('wait'); $('small', steps[0]).textContent = 'Nothing missing'; at = 1; open(1); }
  shut.onclick = async e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const a = b.dataset.s;
    if (a === 'x') return hide();
    if (a === 'gap') { gap.k = 'shallow'; gap.n = 'Invoices'; gap.id = 'inv'; done('Filled from the plan'); }
    if (a === 'skip') done(b.dataset.t);
    if (a === 'note') { const c = b.closest('.note'); if (c._b) return; c._b = 1; notes[b.dataset.i].h = b.dataset.h; await mv(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(70%)' }], 'settle', 0, 300); if (notes.every(n => n.h)) { S.notes = []; done('Both have a home'); } else shift(() => c.remove()); }
    if (a === 'sort') { S.notes = []; done('In tomorrow’s small tasks'); }
    if (a === 'habit' || a === 'eve') { const on = b.getAttribute('aria-pressed') !== 'true'; if (a === 'eve') { if (on && eve.length > 1) return; on ? eve.push(b.textContent) : eve.splice(eve.indexOf(b.textContent), 1); } b.setAttribute('aria-pressed', on); if (on) mv($('.tick', b) || b, [{ transform: 'scale(.85)' }, { transform: 'none' }], 'pop'); }
    if (a === 'habits') done($$('.mile[aria-pressed=true]', sc).length + ' of 3 marked');
    if (a === 'eves') done(eve.join(' and ') || 'Left free');
    if (a === 'close') foldDay(eve);
  };
  function hide() { shut.inert = true; return mv(shut, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 'settle', 0, 420).then(() => shut.classList.remove('on')); }
}
/* the day folds into one line. It is the longest movement in the app, and it plays once a day */
async function foldDay(eve) {
  const f = $('#fold'), H = $('#app').clientHeight || 640, k = (H - 60) / 510, mid = H / 2; if (S.acts.at(-1).id !== 'shut') S.acts.push({ key: 'shut', id: 'shut', s: 1035, e: 1050, n: 'Shutdown', k: 'shut' });
  const s = sums(), label = s.deep >= 150 ? (s.match >= 70 ? 'A great day.' : 'A good day.') : s.deep >= 75 && s.match >= 70 ? 'A fair day.' : '';
  const col = { deep: '#2a93a4', off: '#8c7fae' };
  f.innerHTML = S.acts.map(a => `<i style="height:${(a.e - a.s) * k - 3}px;background:${col[a.k] || '#6fa3a8'}"></i>`).join('') + `<div class="msg"><h2 style="font-size:30px">Shutdown complete</h2><p class="big num" style="margin-top:26px">${dur(s.deep)}</p><small>deep, with ${dur(150)} booked</small><p style="margin-top:14px;font-size:18px">${s.match}% plan match. ${label}</p><p style="margin-top:14px"><small>${eve.length ? 'Tonight: ' + eve.join(' and ').toLowerCase() + '. ' : ''}No questions until 9:00.</small></p><button class="btn" data-x>See the week</button></div>`;
  f.classList.add('on'); f.inert = false; const msg = $('.msg', f), bars = $$('i', f);
  mv(f, [{ opacity: 0 }, { opacity: 1 }], 'quick', 0, 300); msg.style.opacity = 0;
  if (!calm() && f.animate) {
    await Promise.all(bars.map((b, i) => { const a = S.acts[i], y = 30 + (a.s - 540) * k, h = (a.e - a.s) * k; const an = b.animate([{ transform: `translateY(${y}px)`, opacity: 0, offset: 0 }, { transform: `translateY(${y}px)`, opacity: 1, offset: .25 }, { transform: `translateY(${mid - h / 2}px) scaleY(${3 / h})`, opacity: 1 }], { duration: 1000, delay: i * 32, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }); return an.finished.catch(() => {}); }));
    await Promise.all(bars.map((b, i) => { const h = (S.acts[i].e - S.acts[i].s) * k, t = `translateY(${mid - h / 2}px)`; return b.animate([{ transform: `${t} scale(1,${3 / h})`, opacity: 1 }, { transform: `${t} scale(0,${3 / h})`, opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.5,0,.1,1)', fill: 'both' }).finished.catch(() => {}); }));
  }
  bars.forEach(b => b.remove()); msg.style.opacity = ''; rise([...msg.children], 70); shut.classList.remove('on'); shut.inert = true; S.now = 1050; S.closed = true;
  f.onclick = e => { if (e.target.closest('[data-x]')) { showTab('week', true); f.inert = true; mv(f, [{ opacity: 1 }, { opacity: 0 }], 'quick', 0, 300).then(() => f.classList.remove('on')); } };
}

/* ---------- Week ---------- */
const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function weekBars() {
  const t = sums().deep; const real = [...WEEK0.real, t];
  return DN.map((d, i) => ({ d, real: real[i] ?? 0, plan: WEEK0.plan[i] ?? 0, past: i < 4 }));
}
const CH = 180, PK = CH / 210;
function drawWeek() {
  const t = weekBars(), total = t.reduce((a, d) => a + d.real, 0);
  $('#wsub').textContent = '4 to 10 January';
  $('#ws').innerHTML = `<div class="row" style="align-items:baseline;gap:8px"><b class="num" id="wsum" style="font-size:52px;font-weight:300;letter-spacing:-.04em;line-height:1"></b><span class="s">deep of ${dur(WEEK0.target)}</span></div>
    <div id="chart" class="pile" role="img" aria-label="Deep hours by day: ${t.map(d => d.d + ' ' + dur(d.real)).join(', ')}">${t.map((d, i) => `<div class="col ${i === 3 ? 'today' : ''}"><div class="well">${d.plan ? `<div class="goalp" style="height:${d.plan * PK}px"></div>` : ''}</div>${d.d}<br><span class="num">${d.real ? dur(d.real).replace(' min', ' m') : ''}</span></div>`).join('')}</div>
    <p class="s" style="margin:4px 0 16px">Outlines show what you booked. A short day resets nothing.</p>
    <div id="wbody">${GOALS.map((g, i) => { const v = [330, 270, 0][i]; return `<div class="g"><div class="row"><h3>${g.n}</h3><small class="num">${v ? dur(v) : 'no time yet'}</small></div><div class="meter"><i style="--v:${v / 420}"></i></div></div>`; }).join('')}
    <button class="btn go wide" style="margin-top:12px" data-w="0">Review and plan the week</button></div>`;
  roll($('#wsum'), dur(total));
  $$('.well', $('#ws')).forEach((w, i) => { const d = t[i]; if (!d.real) return; stackDeep(w, d.real, i); });
}
/* deep blocks start where they sat in the day, then fall and pile up: the pile is the scoreboard */
function stackDeep(w, mins, i, later) {
  const parts = mins > 90 ? [mins - 60, 60] : [mins]; let y = CH;
  parts.reverse().forEach((m, j) => { const h = m * PK; y -= h; const n = el(`<i class="m deep ${later ? 'later' : ''}" style="height:${h - 2}px"></i>`); w.append(n); n.style.transform = `translateY(${y}px)`; n._fall = [CH * (parts.length - 1 - j) * .37, y]; });
}
const fall = () => $$('.m', $('#ws')).forEach(n => n._fall && mv(n, [{ transform: `translateY(${n._fall[0]}px)`, opacity: .5 }, { transform: `translateY(${n._fall[1]}px)`, opacity: 1 }], 'move', 60 + 34 * [...n.closest('#chart').children].indexOf(n.closest('.col'))));

function weekStep(i) {
  const free = 22, used = S.share.reduce((a, b) => a + b * 1.5, 0), dots = `<div class="dots">${[0, 1, 2, 3, 4, 5].map(j => `<i class="${i === j ? 'on' : ''}"></i>`).join('')}</div>`;
  const nx = (l = 'Next') => `<button class="btn go wide" style="margin-top:16px" data-w="${i + 1}">${l}</button>`;
  const P = [
    () => `<h2>Look</h2><p style="margin:8px 0">You worked ${dur(weekBars().reduce((a, d) => a + d.real, 0))} deep, and followed 84% of the plan. Most time leaked between 11:00 and 12:00.</p>`,
    () => `<h2>Why</h2><div class="stack" style="margin-top:12px"><label for="w1">What helped?</label><input class="in" id="w1" placeholder="Starting before opening messages"><label for="w2">What got in the way?</label><input class="in" id="w2" placeholder="Tuesday’s site visit"></div>`,
    () => `<h2>Clear</h2>${['Invoices, two left', 'Portfolio photos', 'Backup the files'].map(t => `<div class="note" style="margin-top:10px"><p style="font-weight:600;margin-bottom:8px">${t}</p><div class="row" style="gap:6px">${['Keep', 'Move', 'Drop'].map(x => `<button class="pill" data-c aria-pressed="false">${x}</button>`).join('')}</div></div>`).join('')}`,
    () => `<h2>Share out</h2><p class="s num" id="free" style="margin:4px 0 6px">${free - used} h of ${free} h still free</p>${GOALS.map((g, j) => `<div class="row" style="justify-content:space-between;margin-top:10px"><span style="font-weight:600">${g.n}</span><div class="stepper"><button data-h="${j}" data-d="-1" aria-label="Less for ${g.n}">−</button><b class="num" id="h${j}"></b><button data-h="${j}" data-d="1" aria-label="More for ${g.n}">+</button></div></div>`).join('')}`,
    () => `<h2>Place</h2><p style="margin:8px 0">Each block is at your usual deep time, on the days with the most room.</p>`,
    () => `<h2>Look ahead</h2><p style="margin:8px 0 12px">1 February has just come into view. Which mornings are for deep work?</p><div class="days" id="ahead">${DN.slice(0, 5).map((d, j) => `<button data-b="${j}" class="${S.book[4].includes(j) ? 'deep' : ''}">${d}</button>`).join('')}</div>`];
  const b = $('#wbody'), nxt = i >= 4;
  $('#wsub').textContent = nxt ? 'Next, 11 to 17 January' : '4 to 10 January';
  b.innerHTML = dots + P[i]() + nx(i === 5 ? 'Week is planned' : 'Next'); rise([...b.children].slice(1), 40);
  $$('#ws .goalp').forEach(g => g.style.display = nxt ? 'none' : ''); $('#ws>.s').hidden = true;
  $('#ws').scrollTo?.({ top: 0, behavior: 'auto' });
  if (i === 3) S.share.forEach((h, j) => roll($('#h' + j), dur(h * 90)));
  if (i === 4) {
    roll($('#wsum'), dur(S.share.reduce((a, c) => a + c, 0) * 90));
    $$('#ws .m').forEach((n, j) => mv(n, [{ opacity: 1 }, { opacity: 0 }], 'quick', j * 15).then(() => n.remove()));
    const n = S.share.reduce((a, c) => a + c, 0), cnt = [0, 0, 0, 0, 0]; $$('#ws .col .num').forEach(x => x.textContent = '');
    for (let q = 0; q < Math.min(n, 10); q++) { const c = q % 5, y = CH - (++cnt[c]) * 90 * PK, m = el(`<i class="m deep" style="height:${90 * PK - 2}px;transform:translateY(${y}px)"></i>`); $$('#ws .well')[c].append(m); mv(m, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: `translateY(${y}px)`, opacity: 1 }], 'move', 200 + q * 70); }
  }
}
$('#ws').addEventListener('click', e => {
  const t = e.target, w = t.closest('[data-w]'), h = t.closest('[data-h]'), c = t.closest('[data-c]'), b = t.closest('[data-b]');
  if (w) { const i = +w.dataset.w; if (i > 5) { showTab('month'); toast('Next week has its deep blocks.'); return drawWeek(); } weekStep(i); }
  if (h) { const j = +h.dataset.h, n = S.share[j] + +h.dataset.d, sum = S.share.reduce((a, x) => a + x, 0) + +h.dataset.d; if (n < 0 || sum > 10) return; S.share[j] = n; roll($('#h' + j), dur(n * 90)); $('#free').textContent = `${22 - sum * 1.5} h of 22 h still free`; }
  if (c) { $$('[data-c]', c.parentNode).forEach(x => x.setAttribute('aria-pressed', x === c)); }
  if (b) { const j = +b.dataset.b, a = S.book[4], on = !a.includes(j); on ? a.push(j) : a.splice(a.indexOf(j), 1); b.classList.toggle('deep', on); mv(b, [{ transform: 'scale(.88)' }, { transform: 'none' }], 'pop'); }
});

/* ---------- Month ---------- */
const WKS = ['11 Jan', '18 Jan', '25 Jan', '1 Feb'];
let openWk = 0;
function drawMonth(first) {
  $('#mo').innerHTML = GOALS.map(g => `<div class="g"><div class="row" style="margin-bottom:6px"><h3>${g.n}</h3><span class="num" style="font-weight:600">${g.h} h</span></div><div class="row" style="margin:0"><div class="ms" role="img" aria-label="${g.done} of ${g.ms.length} milestones">${g.ms.map((_, i) => `<i class="${i < g.done ? 'on' : ''}"></i>`).join('')}</div>${g.flag ? `<span class="flag">Last worked on ${g.last}</span>` : `<small>Last worked on ${g.last}</small>`}</div></div>`).join('')
    + `<h2 style="margin:20px 0 4px">Next four weeks</h2><p class="s" style="margin-bottom:10px">Deep blocks booked, against 12 h a week</p>` + WKS.map((w, i) => { const n = S.book[i + 1]; return `<div class="wk" data-k="${i + 1}"><button aria-expanded="${openWk === i + 1}"><span style="font-weight:600">${w}</span><span class="seg">${Array.from({ length: 8 }, (_, j) => `<i class="${j < n.length ? 'on' : ''}"></i>`).join('')}</span><span class="num">${dur(n.length * 90)}</span></button>${openWk === i + 1 ? `<div class="days">${DN.slice(0, 5).map((d, j) => `<button data-b="${j}" class="${n.includes(j) ? 'deep' : ''}" aria-pressed="${n.includes(j)}">${d}</button>`).join('')}</div>` : ''}</div>`; }).join('');
}
const flip = (box, fn) => { const k = n => n.dataset.k, m = new Map($$('[data-k]', box).map(n => [k(n), n.getBoundingClientRect().top])); fn(); $$('[data-k]', box).forEach(n => { const o = m.get(k(n)), d = o === undefined ? 0 : o - n.getBoundingClientRect().top; if (d) mv(n, [{ transform: `translateY(${d}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }], 'move'); else if (o === undefined) mv(n, [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], 'pop'); }); };
$('#mo').addEventListener('click', e => {
  const w = e.target.closest('.wk'); if (!w) return; const k = +w.dataset.k, b = e.target.closest('[data-b]');
  if (b) {
    const j = +b.dataset.b, a = S.book[k], on = !a.includes(j);
    if (!on) return openSheet(head('Move this block', `${DN[j]}, week of ${WKS[k - 1]}`) + `<p style="margin-bottom:12px">Pick its new place first.</p><div class="days">${DN.slice(0, 5).map((d, q) => `<button data-a="to" data-q="${q}" ${a.includes(q) ? 'disabled style="opacity:.35"' : ''}>${d}</button>`).join('')}</div><button class="link" data-a="del">Drop it instead</button>`, { x: closeSheet, to: t => { a.splice(a.indexOf(j), 1, +t.dataset.q); closeSheet(); drawMonth(); }, del: t => { if (t.dataset.sure) { a.splice(a.indexOf(j), 1); closeSheet(); drawMonth(); } else { t.dataset.sure = 1; t.textContent = 'Tap again to drop it'; } } });
    a.push(j); drawMonth(); const row = $(`.wk[data-k="${k}"]`); mv($$('.seg i', row)[a.length - 1], [{ transform: 'translateY(-26px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 'pop'); mv($(`[data-b="${j}"]`, row), [{ transform: 'scale(.88)' }, { transform: 'none' }], 'pop');
  } else flip($('#mo'), () => { openWk = openWk === k ? 0 : k; drawMonth(); }), rise($$('.days button', $('#mo')), 25);
});

/* ---------- Goals ---------- */
let openG = -1;
function drawGoals() {
  $('#go').innerHTML = `<div class="season" role="img" aria-label="Week 1 of 13">${Array.from({ length: 13 }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`
    + GOALS.map((g, i) => `<div class="g" data-k="g${i}"><button class="wide" data-g="${i}" aria-expanded="${openG === i}"><h3 style="font-size:18px">${g.n}</h3><p class="s" style="margin:2px 0 8px">${g.why}</p><div class="ms">${g.ms.map((_, j) => `<i class="${j < g.done ? 'on' : ''}"></i>`).join('')}</div></button>${openG === i ? `<div class="miles" style="margin-top:10px">${g.ms.map((m, j) => `<button class="mile" data-m="${j}" aria-pressed="${j < g.done}"><span class="tick">${TICK}</span>${m}</button>`).join('')}</div>` : ''}</div>`).join('')
    + `<h2 data-k="ha" style="margin:18px 0 10px">Active, ${ACTIVE.length} of 3</h2>` + ACTIVE.map((p, i) => `<div class="pj act" data-k="${p.n}"><span>${p.n}<small>${GOALS[p.g].n}</small></span><button class="pill" data-p="${i}">Pause</button></div>`).join('')
    + '<h2 data-k="hh" style="margin:18px 0 10px">Holding list</h2>' + HOLD.map((p, i) => `<div class="pj hold" data-k="${p.n}"><span>${p.n}<small>${GOALS[p.g].n}</small></span><button class="pill" data-st="${i}">Start</button></div>`).join('');
}
$('#go').addEventListener('click', e => {
  const t = e.target, g = t.closest('[data-g]'), m = t.closest('[data-m]'), p = t.closest('[data-p]'), s = t.closest('[data-st]'), box = $('#go');
  if (g) { flip(box, () => { openG = openG === +g.dataset.g ? -1 : +g.dataset.g; drawGoals(); }); rise($$('.mile', box), 25); }
  if (m) { const G = GOALS[openG], j = +m.dataset.m; G.done = j < G.done ? j : j + 1; $$('.mile', box).forEach((x, i) => x.setAttribute('aria-pressed', i < G.done)); mv($('.tick', m), [{ transform: 'scale(.7)' }, { transform: 'none' }], 'pop'); const d = $$('.ms i', m.closest('.g')); d.forEach((x, i) => x.classList.toggle('on', i < G.done)); mv(d[j], [{ transform: 'scale(1,2.4)' }, { transform: 'none' }], 'pop'); }
  if (p) flip(box, () => { HOLD.unshift(ACTIVE.splice(+p.dataset.p, 1)[0]); drawGoals(); });
  if (s) {
    const i = +s.dataset.st, go = () => flip(box, () => { ACTIVE.push(HOLD.splice(HOLD.indexOf(want), 1)[0]); drawGoals(); }), want = HOLD[i];
    if (ACTIVE.length < 3) return go();
    $$('.pj.act', box).forEach((x, j) => mv(x, [{ transform: 'none' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 'settle', j * 40, 320));
    openSheet(head('Three is the limit', `To start ${esc(want.n)}, finish or pause one.`) + ACTIVE.map((a, j) => `<div class="note"><p style="font-weight:600;margin-bottom:8px">${a.n}</p><div class="row"><button class="pill" data-a="pz" data-j="${j}">Pause</button><button class="pill" data-a="fn" data-j="${j}">Finish</button></div></div>`).join(''), {
      x: closeSheet, pz: b => { closeSheet(); flip(box, () => { HOLD.unshift(ACTIVE.splice(+b.dataset.j, 1)[0]); ACTIVE.push(HOLD.splice(HOLD.indexOf(want), 1)[0]); drawGoals(); }); }, fn: b => { closeSheet(); const f = ACTIVE[b.dataset.j].n; flip(box, () => { ACTIVE.splice(+b.dataset.j, 1); ACTIVE.push(HOLD.splice(HOLD.indexOf(want), 1)[0]); drawGoals(); }); toast(f + ' is finished.'); }
    });
  }
});

/* ---------- moving between screens: Today shrinks into its own column of the week ---------- */
const ORDER = ['today', 'week', 'month', 'goals'];
function showTab(t, still) {
  const was = S.tab, a = $('#' + was), b = $('#' + t); S.tab = t;
  $$('#tabs [data-tab]').forEach(x => x.dataset.tab === t ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  $('#mark').style.transform = `translateX(${ORDER.indexOf(t) * 100}%)`;
  const stage = $('#ds').getBoundingClientRect();
  if (t === 'week' && was !== 'week') drawWeek(); if (t === 'month' && was !== 'month') { openWk = 0; drawMonth(); } if (t === 'goals' && was !== 'goals') drawGoals(); if (t === 'today' && was !== t) drawToday({ still: true });
  $$('.view').forEach(v => { v.classList.toggle('on', v === b); v.inert = v !== b; });
  if (still || was === t) { if (t === 'week') fall(); return; }
  const out = ORDER.indexOf(t) > ORDER.indexOf(was);
  a.style.visibility = 'visible';
  mv(a, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `scale(${out ? .92 : 1.06})` }], 'quick', 0, 200).then(() => a.style.visibility = '');
  if (t === 'week' && was === 'today' && !calm()) {
    const w = $('#ws .today .well'), r = w.getBoundingClientRect();
    rise([...$('#ws').children].filter(x => x.id !== 'chart'), 40);
    $$('#ws .col:not(.today)').forEach((c, i) => mv(c, [{ opacity: 0 }, { opacity: 1 }], 'quick', 200 + i * 25, 240));
    mv(w, [{ transformOrigin: '0 0', transform: `translate(${stage.left - r.left}px,${stage.top - r.top}px) scale(${stage.width / (r.width || 1)},${stage.height / (r.height || 1)})`, opacity: .6, zIndex: 3 }, { transformOrigin: '0 0', transform: 'none', opacity: 1, zIndex: 3 }], 'settle', 0, 520);
    fall();
  } else { mv(b, [{ opacity: 0, transform: `scale(${out ? 1.05 : .95})` }, { opacity: 1, transform: 'none' }], 'settle', 0, 420); if (t === 'week') fall(); }
}
$('#tabs').addEventListener('click', e => { const t = e.target.closest('[data-tab]')?.dataset.tab; if (t) { closeSheet(); if (t !== S.tab) showTab(t); else if (t === 'today') lookAt(S.now, true); } });
$('#add').onclick = () => {
  openSheet(head('Catch a thought') + '<div class="stack"><input class="in" id="th" placeholder="It waits for shutdown" aria-label="Your thought" autocomplete="off"><button class="btn go" data-a="ok">Keep it</button></div>', { x: closeSheet, ok: keep });
  const i = $('#th'); i.focus(); i.onkeydown = e => { if (e.key === 'Enter') keep(); };
  function keep() { const v = i.value.trim(); if (!v) return i.focus(); S.notes.push(v); closeSheet(); toast('Kept for shutdown.'); mv($('#add i'), [{ transform: 'scale(1.3)' }, { transform: 'none' }], 'pop'); }
};
$('#today').addEventListener('click', e => {
  const d = e.target.closest('[data-do]')?.dataset.do, t = e.target.closest('[data-task]');
  if (t && !t._dragged) return place(t.dataset.task, t.getBoundingClientRect());
  if (d === 'fill') fill(); if (d === 'over') repair(cur().id); if (d === 'early') early(); if (d === 'open') openNow(); if (d === 'shutdown') shutdown();
  if (d === 'startday') { S.plan = false; S.acts = []; S.now = 540; drawToday(); $('#ds').scrollTo?.(0, 0); if (cur().k === 'deep') later(() => deepScreen(true)); else toast('The day has started.'); }
  if (d === 'write') {
    openSheet(head('Write', clock(S.now)) + '<div class="stack"><input class="in" id="wr" placeholder="One line about right now" aria-label="Journal line" autocomplete="off"><button class="btn go" data-a="ok">Add to the journal</button></div>', { x: closeSheet, ok: () => { const v = $('#wr').value.trim(); if (!v) return $('#wr').focus(); S.jour.push({ t: S.now, n: cur().n, x: v }); closeSheet(); drawJournal(); const l = $('#jl').lastElementChild; l.scrollIntoView?.({ block: 'center' }); rise([l]); } });
    $('#wr').focus();
  }
});

/* ---------- moments ---------- */
let run = 0;
function later(fn) { const me = run; setTimeout(() => me === run && fn(), calm() ? 60 : 450); }
function reset(now, { upto = now, repaired = now >= 660, plan = false } = {}) {
  run++; clearTimeout(idle); clearInterval(tick); sheetClose = null; scrim.classList.remove('on'); $$('.old').forEach(g => g.remove()); $('#ds').style.paddingBottom = '';
  shutSheet(sheet, true); shutSheet(card, true); [other, deepv, end, shut, $('#fold')].forEach(x => { x.classList.remove('on', 'ask'); }); dot.style.visibility = fan.style.visibility = 'hidden'; $('#toast').replaceChildren();
  S.plan = plan; S.fin = 1050; S.now = now; S.closed = false;
  const b = clone(BASE); if (repaired) { b[0].d = 120; b[1].d = 0; } S.blocks = plan ? emptyDay() : flow(b);
  S.acts = plan ? [] : history(upto); S.jour = JOUR.filter(j => j.t <= upto); if (S.notes.length < 2) S.notes = ['Ask about the hosting bill', 'Try a one-page price table'];
  showTab('today', true); drawToday({ still: S.booted !== true }); S.booted = true; lookAt(plan ? 540 : now);
  const me = run; setTimeout(() => { if (me === run && !drag) S.blocks.forEach(b => N.get(b.id) && tl.append(N.get(b.id))); }, S.booted2 ? 1200 : 0); S.booted2 = true;
}
const MOM = [
  ['Plan the day', 'Tap or drag tasks onto the strip, or let the rules fill it.', () => reset(530, { plan: true })],
  ['Start a deep block', 'The block opens into a calm screen.', () => { reset(540, { upto: 540 }); later(() => deepScreen(true)); }],
  ['The silent dot', 'Thirty minutes into deep work. Tap it, drag it or ignore it.', () => { reset(570, { upto: 540 }); dotMoment(); }],
  ['A block ends', 'Say what happened and write two journal lines.', () => { reset(630, { upto: 570 }); later(() => blockEnd(S.blocks[0])); }],
  ['A 30-minute check-in', 'It floats over another app during shallow work.', () => { reset(870, { upto: 840 }); checkin(); }],
  ['Running over', 'Add time and watch the rest of the day make room.', () => { reset(890, { upto: 870 }); later(() => repair('calls')); }],
  ['Shut down', 'Close each loop, then the day folds away.', () => { reset(1035); later(shutdown); }],
  ['The week', 'Today shrinks into its column, and deep hours pile up.', () => { reset(1035); later(() => showTab('week')); }],
  ['The month', 'Tap a week to book deep blocks.', () => { reset(1035); showTab('month'); }],
  ['Goals and projects', 'Try to start a fourth project.', () => { reset(1035); showTab('goals'); }]];
$('#moments').innerHTML = MOM.map(([t, d], i) => `<li><button data-i="${i}"><b>${t}</b><small>${d}</small></button></li>`).join('');
$('#moments').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; $$('#moments li').forEach(l => l.classList.toggle('on', l === b.parentNode)); guide(false); MOM[b.dataset.i][2](); };
const guide = on => { const g = $('#guide'); g.classList.toggle('on', on); $('#gbtn').setAttribute('aria-expanded', on); $('#gbtn').textContent = on ? 'Close' : 'Moments'; };
$('#gbtn').onclick = () => guide(!$('#guide').classList.contains('on'));
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const look = v => { v ? root.dataset.look = v : delete root.dataset.look; $$('#look button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
$('#look').onclick = e => { const b = e.target.closest('button'); if (b) { look(b.dataset.v); store('dw-look', b.dataset.v); } };
const setCalm = () => { root.classList.toggle('calm', calm()); $('#calm').setAttribute('aria-pressed', calm()); $('#calm').textContent = calm() ? 'On' : 'Off'; };
$('#calm').onclick = () => { calmSet = !calm(); store('dw-calm', calmSet ? '1' : '0'); setCalm(); };
osCalm.addEventListener?.('change', setCalm);
look(store('dw-look') || ''); { const c = store('dw-calm'); if (c) calmSet = c === '1'; } setCalm();
[deepv, end, shut, other, card, sheet, $('#fold')].forEach(x => x.inert = !(x === deepv)); 
reset(872, { upto: 840 });
if (innerWidth < 680) toast('Tap Moments to try each part.');
}
