/* ---------- to-dos: urgent against important decides where one may show up ---------- */
HELP['today.todo'] = ['Small things, out of your head', ['Type a to-do and tap <b>Add</b>. Mark it urgent, important, both or neither.', '<b>Keep still</b> on a to-do, then carry it to one of the four groups. Drop it at the bottom to remove it.', 'The group decides when it may show up. All of them show in breaks and free time. <b>Do first</b> may also show during shallow work, and <b>Change</b> lets you choose. Deep work is never interrupted.', 'Tap a to-do to make it part of a task. It then shows as a step when you work on that task.', '<b>Four groups</b> shows them on one sheet, and <b>By task</b> sorts them by what they belong to.']];
const QD = [['Do first', 'Urgent and important'], ['Do next', 'Important, not urgent'], ['Fit in', 'Urgent, less important'], ['If there’s time', 'Neither']];
const qOf = t => (t.imp ? 0 : 2) + (t.urg ? 0 : 1), setQ = (t, q) => { t.imp = q < 2 ? 1 : 0; t.urg = q % 2 ? 0 : 1; return t; };
const td = (n, q, m, t = null, done = null) => setQ({ id: 'd' + ++uid, n, m, t, done }, q);
const someTodos = () => [td('Reply about the delivery date', 0, 5), td('Send the signed quote', 0, 10, 'prop'), td('Check the shipping cost', 1, 15, 'prop'), td('Book the dentist', 1, 10), td('Test the form on the PC', 1, 10, 'form'), td('Ask for the new price list', 2, 5, 'calls'), td('Order printer paper', 2, 5), td('Tidy the downloads folder', 3, 15), td('Renew the library card', 1, 5, null, 11.25)];
const todo = id => S.todos.find(t => t.id === id), openT = () => S.todos.filter(t => t.done == null), byQ = l => l.sort((a, b) => qOf(a) - qOf(b));
/* what may show now: all of them in breaks and free time, only the allowed groups in shallow work, none in deep work */
const offer = (where, mins, not) => where === 'deep' ? [] : byQ(openT().filter(t => t.m <= mins + .01 && (where !== 'shallow' || S.show[qOf(t)]) && (!not || t.t !== not)));
const whereTxt = q => S.show[q] ? 'Shows in breaks and shallow work' : 'Shows in breaks and free time';
const hum = ms => { try { navigator.vibrate?.(ms); } catch {} };
const trow = (t, sub) => { const k = task(t.t); return `<div class="td${t.done != null ? ' did' : ''}" data-e="${t.id}" data-td="${t.id}"><button class="tk" data-k="${t.id}" aria-pressed="${t.done != null}" aria-label="Done: ${esc(t.n)}"><span class="tick">${TICK}</span></button><button class="tn" data-ed="${t.id}"><span><b class="tx">${esc(t.n)}</b></span><small class="num">${sub ?? (k ? `<i class="sw3" style="--c:${hue(k)}"></i>${esc(k.n)}, ` : '')}${t.m} min</small></button></div>`; };
let lift = null; const tickT = {};
function tick(id) { // the circle fills, a line runs through the words, and a moment later the row slides to its new place
  const t = todo(id); if (!t) return; const on = t.done == null; t.done = on ? S.now : null; hum(on ? 14 : 6);
  $$(`[data-td="${id}"]`).forEach(n => { n.classList.toggle('did', on); const b = $('.tk', n); b.setAttribute('aria-pressed', on); mv($('.tick', b), [{ transform: 'scale(.7)' }, { transform: 'none' }], 420, '--pop'); });
  clearTimeout(tickT[id]); tickT[id] = setTimeout(() => { delete tickT[id]; if (S.tab === 'today' && ['now', 'todo'].includes(S.sub.today) && !lift && !drag_) again(); }, on ? 900 : 350);
}
const rowClick = e => { const k = e.target.closest('[data-k]'), o = e.target.closest('[data-ed]'); if (k) tick(k.dataset.k); else if (o) editTodo(todo(o.dataset.ed)); return k || o; };
const pillOn = (a, v, l, on) => `<button class="pill" type="button" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
function editTodo(t, fresh) {
  const d = { ...t }, say = () => { const q = qOf(d), n = $('#tq'); if (n.firstChild.textContent !== QD[q][0]) { n.innerHTML = `<b>${QD[q][0]}</b><br>${whereTxt(q)}`; roll(n); } };
  openSheet(top_(fresh ? 'New to-do' : 'To-do', '', 'Close') + `<input class="in" id="tn" value="${esc(d.n)}" placeholder="What needs doing?" aria-label="To-do" autocomplete="off"><div class="row" style="margin-top:12px">${['urg', 'imp'].map(k => `<button class="pill f" style="text-align:center" data-a="flag" data-v="${k}" aria-pressed="${!!d[k]}">${k === 'urg' ? 'Urgent' : 'Important'}</button>`).join('')}</div><p class="s" id="tq" style="margin:10px 2px 0"><b>${QD[qOf(d)][0]}</b><br>${whereTxt(qOf(d))}</p>
    <p class="s" style="margin:14px 2px 8px">About how long?</p><div class="row">${[5, 10, 15, 30].map(m => `<button class="pill f" style="text-align:center;padding:0" data-a="m" data-v="${m}" aria-pressed="${m === d.m}">${m} min</button>`).join('')}</div>
    <p class="s" style="margin:14px 2px 8px">Part of a task?</p><div class="row rowx">${pillOn('t', '', 'No, general', !d.t)}${TASKS.filter(k => !k.rest).map(k => pillOn('t', k.id, `<i class="sw3" style="--c:${hue(k)}"></i>${esc(k.n)}`, d.t === k.id)).join('')}</div>
    <div class="row" style="margin-top:18px">${fresh ? '' : '<button class="btn f" data-a="rm">Remove</button>'}<button class="btn go f" data-a="ok">${fresh ? 'Add' : 'Save'}</button></div>`, {
    flag: x => { d[x.dataset.v] = d[x.dataset.v] ? 0 : 1; x.setAttribute('aria-pressed', !!d[x.dataset.v]); say(); },
    m: x => { d.m = +x.dataset.v; $$('[data-a=m]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); }, t: x => { d.t = x.dataset.v || null; $$('[data-a=t]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); },
    rm: () => { closeSheet(); dropTodo(t); }, ok: () => { d.n = $('#tn').value.trim(); if (!d.n) return $('#tn').focus(); fresh ? S.todos.push(d) : Object.assign(t, d); closeSheet(); again(); }
  }); if (fresh) $('#tn').focus();
}
function dropTodo(t) { const i = S.todos.indexOf(t); S.todos.splice(i, 1); again(); toast('To-do removed.', () => { S.todos.splice(i, 0, t); again(); }); }
function whenSheet() {
  openSheet(top_('When may they show up?') + `<p style="margin-bottom:6px">All of them show in breaks and free time. Choose which may also show during shallow work.</p>${QD.map((q, i) => `<div class="row sp item" style="padding:10px 0"><span><b>${q[0]}</b><br><small>${q[1]}</small></span><button class="pill" role="switch" data-a="sw" data-v="${i}" aria-checked="${!!S.show[i]}" aria-pressed="${!!S.show[i]}" aria-label="${q[0]} during shallow work">${S.show[i] ? 'Shallow too' : 'Breaks only'}</button></div>`).join('')}<p class="s" style="padding:14px 0;border-top:1px solid var(--line)">Deep work is never interrupted.</p>`, {
    sw: x => { const i = +x.dataset.v; S.show[i] = S.show[i] ? 0 : 1; x.setAttribute('aria-pressed', !!S.show[i]); x.setAttribute('aria-checked', !!S.show[i]); x.textContent = S.show[i] ? 'Shallow too' : 'Breaks only'; roll(x); }, x: () => { closeSheet(); again(); }
  });
}
const showsTxt = () => { const y = QD.filter((_, i) => S.show[i]).map(q => `<b>${q[0]}</b>`); return (y.length === 4 ? 'All of them may show during shallow work.' : y.length ? `${y.length > 1 ? y.slice(0, -1).join(', ') + ' and ' + y.at(-1) : y[0]} may show during shallow work. The rest wait for breaks.` : 'All of them wait for breaks.'); };
V['today.todo'] = () => {
  const d = S.draft, o = openT(), v = S.tby, done = S.todos.filter(t => t.done != null), focus = document.activeElement?.id === 'tnew';
  const groups = v === 'task' ? [[null, 'General'], ...TASKS.filter(t => !t.rest).map(t => [t.id, t.n])].map(([id, n]) => [n, o.filter(t => (t.t || null) === id), id ? `<i class="sw3" style="--c:${hue(task(id))}"></i>` : '', '']) : v === 'q' ? QD.map((x, i) => [x[0], o.filter(t => qOf(t) === i), '', x[1], i]) : [];
  pane.innerHTML = `<form data-e="add" id="tadd"><div class="row"><input class="in f" id="tnew" value="${esc(d.n)}" placeholder="Add a to-do" aria-label="Add a to-do" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></div><div class="tmore${d.n ? ' on' : ''}"><div><div class="row">${['urg', 'imp'].map(k => `<button type="button" class="pill f" style="text-align:center;padding:0" data-dr="${k}" aria-pressed="${!!d[k]}">${k === 'urg' ? 'Urgent' : 'Important'}</button>`).join('')}<button type="button" class="pill f" style="text-align:center;padding:0" data-dr="more">More</button></div></div></div></form>
    <div class="row" data-e="by" style="margin-top:12px">${[['q', 'List'], ['grid', 'Four groups'], ['task', 'By task']].map(([k, l]) => `<button class="pill f" style="text-align:center;padding:0" data-by="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`
    + (v === 'grid' ? `<div class="q4" data-e="q4">${QD.map((x, i) => { const l = o.filter(t => qOf(t) === i); return `<button data-q="${i}" aria-label="${x[0]}, ${x[1]}, ${l.length} to-dos"><b>${x[0]}</b><small>${x[1]}</small>${l.slice(0, 4).map(t => `<span>${esc(t.n)}</span>`).join('')}${l.length > 4 ? `<small>${l.length - 4} more</small>` : l.length ? '' : '<small>Empty</small>'}</button>`; }).join('')}</div>` : '')
    + groups.filter(g => g[1].length).map(g => `<h3 class="gh" data-e="g${esc(g[0])}"${g[4] != null ? ` id="g${g[4]}"` : ''}>${g[2]}${esc(g[0])}${g[3] ? `<small>${g[3]}</small>` : ''}</h3>` + byQ(g[1]).map(t => trow(t, v === 'task' ? QD[qOf(t)][0] + ', ' : undefined)).join('')).join('')
    + (!o.length ? '<p class="s" data-e="none" style="padding:22px 2px">Nothing left to do. Add something when it comes to mind.</p>' : '')
    + `<p class="s" data-e="where" style="margin:14px 2px 0">${v === 'grid' ? 'Tap a group to open it. ' : 'Keep still on a to-do to move it to another group. '}${showsTxt()} <button class="link" data-when style="min-height:44px;padding:0 2px;color:var(--ink);text-decoration:underline;text-underline-offset:3px">Change</button></p>`
    + (done.length ? `<button class="link gh" data-e="dn" data-dn aria-expanded="${!!S.tdone}" style="padding:0;margin-top:4px">${S.tdone ? 'Hide' : 'Show'} ${done.length} done today</button>${S.tdone ? done.map(t => trow(t)).join('') : ''}` : '');
  const inp = $('#tnew', pane); if (focus) { inp.focus(); inp.setSelectionRange?.(99, 99); } inp.oninput = () => { d.n = inp.value; $('.tmore', pane).classList.toggle('on', !!d.n.trim()); };
  $('#tadd', pane).onsubmit = e => { e.preventDefault(); const n = d.n.trim(); if (!n) return inp.focus(); const t = td(n, qOf(d), 10); S.todos.push(t); S.draft = { n: '', imp: 0, urg: 0 }; again(); toast(`Added to ${QD[qOf(t)][0]}.`); };
  pane.onclick = e => {
    if (lift || skipClick || rowClick(e)) return; const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.dr === 'more') { const n = d.n.trim(); const f = td(n, qOf(d), 10); S.draft = { n: '', imp: 0, urg: 0 }; again(); return editTodo(f, true); } if (s.dr) { d[s.dr] = d[s.dr] ? 0 : 1; b.setAttribute('aria-pressed', !!d[s.dr]); return; }
    if (s.q) { S.tby = 'q'; again(); const g = $('#g' + s.q, pane); if (g) pane.scrollTo?.({ top: Math.max(0, g.offsetTop - pane.offsetTop - 70), behavior: calm() ? 'auto' : 'smooth' }); } if (s.by) { S.tby = s.by; again(); } if ('when' in s) whenSheet(); if ('dn' in s) { S.tdone = !S.tdone; again(); }
  };
  carryTodos();
};
/* keep still on a to-do: it lifts, and the four groups open up over the screen to catch it */
let skipClick = false, drag_ = false;
pane.addEventListener('touchmove', e => { if (lift && e.cancelable) e.preventDefault(); }, { passive: false });
function carryTodos() {
  let p = null, T; const stop_ = () => { clearTimeout(T); p = null; };
  pane.onpointerdown = e => { const n = e.target.closest('.td'); if (!n || lift || (e.button ?? 0) > 0 || todo(n.dataset.td)?.done != null) return; p = { id: e.pointerId, x: e.clientX, y: e.clientY, n }; skipClick = false; clearTimeout(T); T = setTimeout(() => { if (p) { lift = liftUp(todo(p.n.dataset.td), p.n, p.x, p.y); try { pane.setPointerCapture(p.id); } catch {} } }, 330); };
  pane.onpointermove = e => { if (lift) return lift.move(e.clientX, e.clientY); if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stop_(); else if (p) { p.x = e.clientX; p.y = e.clientY; } };
  pane.onpointerup = e => { stop_(); if (!lift) return; const l = lift; skipClick = true; setTimeout(() => { skipClick = false; }, 60); l.drop(e.clientX, e.clientY); lift = null; };
  pane.onpointercancel = () => { stop_(); if (lift) { lift.drop(); lift = null; } }; pane.oncontextmenu = e => { if (lift || p) e.preventDefault(); };
  offPage = () => { stop_(); if (lift) { lift.drop(); lift = null; } pane.onpointerdown = pane.onpointermove = pane.onpointerup = pane.onpointercancel = pane.oncontextmenu = null; };
}
function liftUp(t, n, X, Y) {
  const a = app.getBoundingClientRect(), rel = q => ({ x: q.left - a.left, y: q.top - a.top, w: q.width, h: q.height }), P = { x: pane.offsetLeft, y: pane.offsetTop, w: pane.offsetWidth || 340, h: pane.offsetHeight || 560 }, c = QD.map((_, i) => { const b = $('#g' + i, pane); return b ? rel(b.getBoundingClientRect()) : null; }), from = rel(n.getBoundingClientRect());
  const Z = el(`<div id="zones">${QD.map((q, i) => `<div data-z="${i}" class="${qOf(t) === i ? 'own' : ''}"><b>${q[0]}</b><small>${q[1]}</small><small>${S.show[i] ? 'Breaks and shallow work' : 'Breaks only'}</small></div>`).join('')}</div>`), fly = el(`<div class="td fly"><span class="tick"></span><b class="tx">${esc(t.n)}</b></div>`); app.append(Z, fly); n.classList.add('up');
  const g = 8, w = (P.w - g * 3) / 2, h = (P.h - g * 3) / 2, full = i => [P.x + g + (i % 2) * (w + g), P.y + g + (i > 1 ? h + g : 0), w, h], zs = [...Z.children].map((z, i) => { const s = new Shape(SP.move), q = c[i]?.w > 4 ? c[i] : { x: P.x + g + (i % 2) * (w + g), y: P.y, w, h: 60 }; s.put(q.x, q.y, q.w, q.h, 'cell'); s.o.set(0).go(1); return { z, s, i, q }; });
  const W = Math.min(270, P.w * .78), f = { x: new Spring(from.x, SP.snap), y: new Spring(from.y, SP.snap), w: new Spring(from.w || W, SP.snap), o: new Spring(1, SP.fade, .01) }; let hot = -1, off = false, over_ = false, gone = false;
  const aim_ = (x, y) => { f.x.go(Math.max(6, Math.min((app.clientWidth || 360) - W - 6, x - a.left - W / 2))); f.y.go(y - a.top - 74); f.w.go(W); };
  const at = (x, y) => { x -= a.left; y -= a.top; return y < P.y - 30 ? -1 : (y > P.y + P.h / 2 ? 2 : 0) + (x > P.x + P.w / 2 ? 1 : 0); };
  const paint = dt => { let m = false; for (const { z, s, i, q } of zs) { gone ? s.at('cell', q.x, q.y, q.w, q.h) : s.at('full', ...full(i)); m = s.step(dt) || m; z.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; z.style.width = s.w.toFixed(1) + 'px'; z.style.height = s.h.toFixed(1) + 'px'; z.style.opacity = s.o.x.toFixed(2); }
    for (const k of ['x', 'y', 'w', 'o']) m = f[k].step(dt) || m; fly.style.transform = `translate(${f.x.x.toFixed(1)}px,${f.y.x.toFixed(1)}px)`; fly.style.width = f.w.x.toFixed(0) + 'px'; fly.style.opacity = f.o.x.toFixed(2); if (gone && !m) { over_ = true; Z.remove(); fly.remove(); return false; } return !over_; };
  const mark = i => { if (i === hot) return; hot = i; zs.forEach(q => q.z.classList.toggle('hot', q.i === i)); if (i >= 0) hum(8); }; hum(18); aim_(X, Y); mark(at(X, Y)); bin.on('Let go here to remove'); flow(paint);
  return { move(x, y) { aim_(x, y); const o = bin.over(y); if (o !== off) { off = o; bin.set(o); hum(14); } mark(o ? -1 : at(x, y)); },
    drop(x, y) { const i = x === undefined ? -1 : off ? -2 : at(x, y), was = qOf(t); gone = true; bin.off(); zs.forEach(q => q.s.o.go(0)); const q = i >= 0 ? full(i) : null; if (q) { f.x.go(q[0] + 8); f.y.go(q[1] + q[3] / 2 - 26); f.w.go(q[2] - 16); } f.o.go(0); n.classList.remove('up'); lift = null;
      if (i === -2) return dropTodo(t); if (i >= 0 && i !== was) { setQ(t, i); again(); fire('sorted', t); toast(`Moved to ${QD[i][0]}.`, () => { setQ(t, was); again(); }); } } };
}
