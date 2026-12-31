/* ---------- to-dos: urgent against important decides where one may show up ---------- */
HELP['today.todo'] = ['Small things, out of your head', ['Type a to-do and tap <b>Add</b>. Mark it urgent, important, both or neither, and that picks its group.', '<b>Keep still</b> on a to-do, then carry it to one of the four groups. Let go at the bottom to remove it.', 'The group decides when it may show up. All of them show in breaks and free time. You choose which may also show during shallow work, under <b>When they show up</b>. Deep work is never interrupted.', 'Tap a to-do to change it, or to make it part of a task. It then shows as a step when you work on that task, and its circle has the color of the task.']];
const QD = [['Do first', 'Urgent and important'], ['Do next', 'Important, not urgent'], ['Fit in', 'Urgent, less important'], ['If there’s time', 'Neither']];
const qOf = t => (t.imp ? 0 : 2) + (t.urg ? 0 : 1), setQ = (t, q) => { t.imp = q < 2 ? 1 : 0; t.urg = q % 2 ? 0 : 1; return t; };
const td = (n, q, m, t = null, done = null) => setQ({ id: 'd' + ++uid, n, m, t, done }, q);
const someTodos = () => [td('Reply about the delivery date', 0, 5), td('Send the signed quote', 0, 10, 'prop'), td('Check the shipping cost', 1, 15, 'prop'), td('Book the dentist', 1, 10), td('Test the form on the PC', 1, 10, 'form'), td('Ask for the new price list', 2, 5, 'calls'), td('Order printer paper', 2, 5), td('Tidy the downloads folder', 3, 15), td('Renew the library card', 1, 5, null, 11.25)];
const todo = id => S.todos.find(t => t.id === id), openT = () => S.todos.filter(t => t.done == null), byQ = l => l.sort((a, b) => qOf(a) - qOf(b));
/* what may show now: all of them in breaks and free time, only the allowed groups in shallow work, none in deep work */
const offer = (where, mins, not) => where === 'deep' ? [] : byQ(openT().filter(t => t.m <= mins + .01 && (where !== 'shallow' || S.show[qOf(t)]) && (!not || t.t !== not)));
const whereTxt = q => S.show[q] ? 'Shows in breaks and shallow work' : 'Shows in breaks and free time';
const hum = ms => { try { navigator.vibrate?.(ms); } catch {} };
/* a row: the circle has the color of the task it belongs to, and the words may take three lines */
const trow = (t, sub) => { const k = task(t.t), on = t.done != null, s = sub ?? (k ? esc(k.n) : ''); return `<div class="td${on ? ' did' : ''}${k ? ' has' : ''}" data-e="${t.id}" data-td="${t.id}"${k ? ` style="--c:${toneT(k)}"` : ''}><button class="tk" data-k="${t.id}" aria-pressed="${on}" aria-label="Done: ${esc(t.n)}"><span class="tick">${TICK}</span></button><button class="tn${s ? ' two' : ''}" data-ed="${t.id}"><span data-mo="${t.id}"><b class="tx">${esc(t.n)}</b></span>${s ? `<small>${s}</small>` : ''}<small class="num">${on ? clock(t.done) : t.m + ' min'}</small></button></div>`; };
let lift = null, tickT = 0; const ticked = new Set(); // ticked just now, and still in its old place
function tick(id) { // the circle fills and a line runs through the words. The rows stay where they are until you pause, so nothing slides under your finger
  const t = todo(id); if (!t) return; const on = t.done == null; t.done = on ? S.now : null; t.on = on ? TODAY : undefined; hum(on ? 14 : 6); on ? ticked.add(id) : ticked.delete(id);
  $$(`[data-td="${id}"]`).forEach(n => { n.classList.toggle('did', on); const b = $('.tk', n); b.setAttribute('aria-pressed', on); mv($('.tick', b), [{ transform: 'scale(.8)' }, { transform: 'none' }], 420, '--pop'); });
  clearTimeout(tickT); tickT = setTimeout(settle, ticked.size ? 900 : 350);
}
function settle() {
  if (lift || drag_ || pressed) { tickT = setTimeout(settle, 300); return; } const l = [...ticked].map(todo).filter(Boolean); ticked.clear(); if (S.tab !== 'today' || !['now', 'todo'].includes(S.sub.today)) return; again();
  if (l.length && S.sub.today === 'todo') toast(l.length > 1 ? `${l.length} done.` : 'Done.', () => { l.forEach(t => { t.done = null; }); again(); });
}
const rowClick = e => { const k = e.target.closest('[data-k]'), o = e.target.closest('[data-ed]'); if (k) tick(k.dataset.k); else if (o) editTodo(todo(o.dataset.ed)); return k || o; };
const pillOn = (a, v, l, on) => `<button class="pill" type="button" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
function editTodo(t, fresh) {
  const d = { ...t }, say = () => { const q = qOf(d), n = $('#tq'); if (n.firstChild.textContent !== QD[q][0]) { n.innerHTML = `<b>${QD[q][0]}</b><br>${whereTxt(q)}`; roll(n); } };
  openSheet(top_(fresh ? 'New to-do' : 'To-do', '', 'Cancel') + `<input class="in" id="tn" value="${esc(d.n)}" placeholder="What needs doing?" aria-label="To-do" autocomplete="off" enterkeyhint="done"><div class="row" style="margin-top:12px">${['urg', 'imp'].map(k => `<button class="pill f" style="text-align:center" data-a="flag" data-v="${k}" aria-pressed="${!!d[k]}">${k === 'urg' ? 'Urgent' : 'Important'}</button>`).join('')}</div><p class="s" id="tq" style="margin:10px 2px 0"><b>${QD[qOf(d)][0]}</b><br>${whereTxt(qOf(d))}</p>
    <p class="s" style="margin:14px 2px 8px">About how long?</p><div class="row">${[5, 10, 15, 30].map(m => `<button class="pill f" style="text-align:center;padding:0" data-a="m" data-v="${m}" aria-pressed="${m === d.m}">${m} min</button>`).join('')}</div>
    <p class="s" style="margin:14px 2px 8px">Part of a task?</p><div class="row rowx">${pillOn('t', '', 'No, general', !d.t)}${TASKS.filter(k => !k.rest).map(k => pillOn('t', k.id, `<i class="sw3" style="--c:${toneT(k)}"></i>${esc(k.n)}`, d.t === k.id)).join('')}</div>
    <div class="row foot">${fresh ? '' : '<button class="btn f" data-a="rm">Remove</button>'}<button class="btn go f" data-a="ok">${fresh ? 'Add' : 'Save'}</button></div>`, {
    flag: x => { d[x.dataset.v] = d[x.dataset.v] ? 0 : 1; x.setAttribute('aria-pressed', !!d[x.dataset.v]); say(); },
    m: x => { d.m = +x.dataset.v; $$('[data-a=m]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); }, t: x => { d.t = x.dataset.v || null; $$('[data-a=t]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); },
    rm: () => { closeSheet(); dropTodo(t); }, ok: () => { d.n = $('#tn').value.trim(); if (!d.n) return $('#tn').focus(); fresh ? S.todos.push(d) : Object.assign(t, d); closeSheet(); again(); }
  }); $('#tn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); onSheet.ok(); } }; if (fresh) $('#tn').focus(); { const r = $('.rowx', sheet), o = $('[aria-pressed=true]', r); if (r && o) r.scrollLeft = o.offsetLeft - r.offsetLeft - 60; }
}
function dropTodo(t) { const i = S.todos.indexOf(t); S.todos.splice(i, 1); again(); toast('To-do removed.', () => { S.todos.splice(i, 0, t); again(); }); }
function whenSheet() {
  openSheet(top_('When they show up', '', 'Done') + `<p style="margin-bottom:10px">All of them show in breaks and free time. Switch on the ones that may also show during shallow work.</p>${QD.map((q, i) => `<button class="swr" role="switch" data-a="sw" data-v="${i}" aria-checked="${!!S.show[i]}"><span><b>${q[0]}</b><small>${q[1]}</small></span><i class="swt"></i></button>`).join('')}<p class="s" style="padding:14px 0 0">Deep work is never interrupted.</p>`, {
    sw: x => { const i = +x.dataset.v; S.show[i] = S.show[i] ? 0 : 1; x.setAttribute('aria-checked', !!S.show[i]); hum(6); }, x: () => { closeSheet(); if (S.tab === 'today' && S.sub.today === 'todo') again(); }
  });
}
const showsTxt = () => { const y = QD.filter((_, i) => S.show[i]).map(q => q[0]); return y.length === 4 ? 'In breaks, and all of them during shallow work.' : y.length ? `In breaks. ${y.length > 1 ? y.slice(0, -1).join(', ') + ' and ' + y.at(-1) : y[0]} may also show during shallow work.` : 'In breaks and free time only.'; };
const PLUS = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 3v12M3 9h12"/></svg>', CHEV = '<svg class="chev" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4l5 5-5 5"/></svg>';
/* The line you type in and the three views are made once and stay, so the keyboard stays up while you add several */
const addBar = el(`<form data-e="add" id="tadd"><div class="tbar">${PLUS}<input class="in" id="tnew" placeholder="Add a to-do" aria-label="Add a to-do" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></div><div class="tmore"><div><div class="row">${['urg', 'imp'].map(k => `<button type="button" class="pill f" data-dr="${k}">${k === 'urg' ? 'Urgent' : 'Important'}</button>`).join('')}<button type="button" class="link" data-dr="more">More</button></div><p class="s" id="tgo"></p></div></div></form>`);
const views = el(`<div data-e="by" id="tby" role="group" aria-label="Sort by">${[['q', 'List'], ['grid', 'Four groups'], ['task', 'By task']].map(([k, l]) => `<button data-by="${k}">${l}</button>`).join('')}</div>`);
function addSync() { // the open line says which group the to-do goes to, before you add it
  const d = S.draft, inp = $('#tnew', addBar), q = qOf(d), g = $('#tgo', addBar), h = `<b>${QD[q][0]}</b> ${S.show[q] ? 'Shows in breaks and shallow work' : 'Shows in breaks'}`; if (inp.value !== d.n) inp.value = d.n; addBar.classList.toggle('on', !!d.n.trim());
  ['urg', 'imp'].forEach(k => $(`[data-dr=${k}]`, addBar).setAttribute('aria-pressed', !!d[k])); if (g._h !== h) { const had = g._h; g._h = h; g.innerHTML = h; if (had) roll(g); }
}
$('#tnew', addBar).oninput = e => { S.draft.n = e.target.value; addSync(); };
addBar.onmousedown = e => { if (e.target.closest('button')) e.preventDefault(); }; // a press on Add or Urgent doesn't close the keyboard
addBar.onsubmit = e => {
  e.preventDefault(); const d = S.draft, n = d.n.trim(), inp = $('#tnew', addBar); if (!n) return inp.focus(); const t = td(n, qOf(d), 10), y0 = inp.getBoundingClientRect().top, shut = $('.tmore', addBar).offsetHeight; S.todos.push(t); S.draft = { n: '', imp: 0, urg: 0 }; again();
  const r = $(`[data-td="${t.id}"]`, pane), q = r?.getBoundingClientRect(); if (q && q.top - shut < pane.getBoundingClientRect().bottom - 50) mv(r, [{ transform: `translateY(${y0 - q.top}px)` }, { transform: 'none' }], 460, '--move'); else toast(`Added to ${QD[qOf(t)][0]}.`); // the words come down from the line you typed them in, or a note says where they went
};
/* what is on the screen now and stays the same keeps its own node. The rest is swapped */
function fill(list) {
  const old = new Map([...pane.children].filter(n => n._h || n === addBar || n === views).map(n => [n.dataset.e, n])), l = list.map(h => { if (typeof h !== 'string') return h; const n = el(h), o = old.get(n.dataset.e); if (o?._h === h) return o; n._h = h; return n; }), keep = new Set(l);
  [...pane.childNodes].forEach(n => { if (!keep.has(n)) n.remove(); }); l.forEach((n, i) => { if (pane.childNodes[i] !== n) pane.insertBefore(n, pane.childNodes[i] || null); });
}
V['today.todo'] = () => {
  const o = openT(), v = S.tby, done = S.todos.filter(t => t.done != null).sort((a, b) => (b.on ?? TODAY) - (a.on ?? TODAY) || b.done - a.done), L = [addBar]; addSync();
  if (o.length) { const i = ['q', 'grid', 'task'].indexOf(v); views.style.setProperty('--i', i); [...views.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); L.push(views); }
  if (o.length && v === 'grid') L.push(`<div class="q4" data-e="q4">${QD.map((x, i) => { const l = o.filter(t => qOf(t) === i); return `<button data-q="${i}" aria-label="${x[0]}, ${x[1]}, ${l.length} to-dos"><i class="tile"></i><b data-mo="g${i}">${x[0]}</b><small>${x[1]}</small>${l.slice(0, l.length > 4 ? 3 : 4).map(t => `<span><u data-mo="${t.id}">${esc(t.n)}</u></span>`).join('')}${l.length > 4 ? `<small class="mo">${l.length - 3} more</small>` : l.length ? '' : '<small class="mo">Nothing here</small>'}</button>`; }).join('')}</div>`);
  else for (const [n, l, k, sub, i] of v === 'task' ? [[null, 'General'], ...TASKS.filter(t => !t.rest).map(t => [t.id, t.n])].map(([id, n]) => [n, o.filter(t => (t.t || null) === id), id, '']) : QD.map((x, i) => [x[0], o.filter(t => qOf(t) === i), null, x[1], i])) if (l.length) {
    L.push(`<h3 class="gh" data-e="g${esc(n)}"${i != null ? ` id="g${i}"` : ''}>${k ? `<i class="sw3" style="--c:${toneT(task(k))}"></i>` : ''}<b${i != null ? ` data-mo="g${i}"` : ''}>${esc(n)}</b>${sub ? `<small>${sub}</small>` : ''}${k ? `<button class="ic" data-add="${k}" aria-label="Add a to-do to ${esc(n)}">${PLUS}</button>` : ''}</h3>`, ...byQ(l).map(t => trow(t, v === 'task' ? QD[qOf(t)][0] : undefined)));
  }
  if (!o.length) L.push(done.length ? `<div class="tnone" data-e="none"><i class="tick">${TICK}</i><h2>All done</h2><p class="s">Add something when it comes to mind.</p></div>` : '<div class="tnone" data-e="none"><h2>Nothing here yet</h2><p class="s">Write down the small things that cross your mind. They come back in your breaks, so you can forget them until then.</p></div>');
  if (o.length && !S.carried && v !== 'grid') L.push('<p class="s" data-e="hint" style="margin:16px 0 0">Keep still on a to-do to carry it to another group.</p>');
  if (done.length) L.push(`<button class="link tdn" data-e="dn" data-dn aria-expanded="${!!S.tdone}">${CHEV}<span>${done.length} done${done.some(t => (t.on ?? TODAY) !== TODAY) ? '' : ' today'}</span></button>`, ...(S.tdone ? done.map(t => trow(t)) : []));
  if (S.todos.length) L.push(`<button class="wh" data-e="where" data-when><span><b>When they show up</b><small>${showsTxt()}</small></span>${CHEV}</button>`);
  fill(L);
  pane.onclick = e => {
    if (lift || skipClick || rowClick(e)) return; const b = e.target.closest('button'); if (!b) return; const s = b.dataset, d = S.draft;
    if (s.dr === 'more') { const f = td(d.n.trim(), qOf(d), 10); S.draft = { n: '', imp: 0, urg: 0 }; again(); return editTodo(f, true); } if (s.dr) { d[s.dr] = d[s.dr] ? 0 : 1; return addSync(); }
    if (s.q) view(+s.q); if (s.by) view(null, s.by); if (s.add) editTodo({ ...td('', 1, 10, s.add) }, true); if ('when' in s) whenSheet(); if ('dn' in s) { S.tdone = !S.tdone; again(); }
  };
  carryTodos();
};
/* from the list to the four groups and back, the words themselves move to their new place. Only what belongs to one of the two views fades */
function view(q, v = 'q') {
  if (v === S.tby) return; if (v !== 'grid' && S.tby !== 'grid') { S.tby = v; return again(); }
  const box_ = pane.getBoundingClientRect(), see = r => r.bottom > box_.top && r.top < box_.bottom, spot = () => new Map($$('[data-mo]', pane).map(n => [n.dataset.mo, { n, r: n.getBoundingClientRect(), f: parseFloat(getComputedStyle(n).fontSize) }]).filter(x => see(x[1].r))), was = spot(), y = pane.scrollTop, gone = [...pane.children].filter(n => n !== addBar && n !== views).map(n => ({ n, y: n.offsetTop - y, x: n.offsetLeft, w: n.offsetWidth, r: n.getBoundingClientRect() })).filter(g => see(g.r));
  S.tby = v; go(S.tab, null, true); if (q != null) { const g = $('#g' + q, pane); pane.scrollTop = g ? g.offsetTop - pane.offsetTop - 8 : 0; } if (calm()) return;
  const now_ = spot(); for (const [k, a] of now_) { const b = was.get(k); if (b) mv(a.n, [{ transform: `translate(${(b.r.left - a.r.left).toFixed(1)}px,${(b.r.top - a.r.top).toFixed(1)}px) scale(${(b.f / a.f).toFixed(3)})` }, { transform: 'none' }], 440, '--move'); else mv(a.n, [{ opacity: 0 }, { opacity: 1 }], 260, null, 120); }
  const up = pane.scrollTop - y; if (up) [addBar, views].forEach(n => mv(n, [{ transform: `translateY(${up}px)` }, { transform: 'none' }], 440, '--move'));
  $$('.tile', pane).forEach(n => mv(n, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], 380, '--settle')); $$('.tk,.td small,.gh small,.q4 small,.wh,.tdn,[data-e=hint]', pane).forEach(n => mv(n, [{ opacity: 0 }, { opacity: 1 }], 280, null, 90));
  const under = el(`<div class="under" style="left:${pane.offsetLeft}px;top:${pane.offsetTop}px;width:${pane.offsetWidth}px;height:${pane.offsetHeight}px"></div>`); pane.before(under); // what goes away fades below what moves, and never over the tabs
  for (const g of gone) { if (g.n.isConnected) continue; $$('[data-mo]', g.n).forEach(n => { if (now_.has(n.dataset.mo)) n.style.visibility = 'hidden'; }); Object.assign(g.n.style, { position: 'absolute', margin: 0, left: g.x - pane.offsetLeft + 'px', top: g.y - pane.offsetTop + 'px', width: g.w + 'px' }); g.n.removeAttribute('id'); under.append(g.n); }
  mv(under, [{ opacity: 1 }, { opacity: 0 }], 170, null).then(() => under.remove());
}
/* keep still on a to-do: the row itself lifts, and the four groups open around the finger to catch it. Let go, and it becomes a row again, in its new place */
let skipClick = false, drag_ = false, pressed = false;
pane.addEventListener('touchmove', e => { if (lift && e.cancelable) e.preventDefault(); }, { passive: false });
function carryTodos() {
  let p = null, T; const stop_ = () => { clearTimeout(T); p = null; pressed = false; };
  pane.onpointerdown = e => { const n = e.target.closest('.td'); if (!n || lift || (e.button ?? 0) > 0 || todo(n.dataset.td)?.done != null) return; p = { id: e.pointerId, x: e.clientX, y: e.clientY, n }; pressed = true; skipClick = false; clearTimeout(T); T = setTimeout(() => { if (p) { lift = liftUp(todo(p.n.dataset.td), p.n, p.x, p.y); try { pane.setPointerCapture(p.id); } catch {} } }, 330); };
  pane.onpointermove = e => { if (lift) return lift.move(e.clientX, e.clientY); if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stop_(); else if (p) { p.x = e.clientX; p.y = e.clientY; } };
  pane.onpointerup = e => { stop_(); if (!lift) return; const l = lift; skipClick = true; setTimeout(() => { skipClick = false; }, 60); l.drop(e.clientX, e.clientY); };
  pane.onpointercancel = () => { stop_(); lift?.drop(); }; pane.oncontextmenu = e => { if (lift || p) e.preventDefault(); };
  offPage = () => { stop_(); lift?.drop(undefined, undefined, true); pane.onpointerdown = pane.onpointermove = pane.onpointerup = pane.onpointercancel = pane.oncontextmenu = null; };
}
function liftUp(t, n, X, Y) {
  const a = app.getBoundingClientRect(), P = { x: pane.offsetLeft, y: pane.offsetTop, w: pane.offsetWidth || 340, h: pane.offsetHeight || 560 }, rowAt = r => ({ x: r.offsetLeft, y: r.offsetTop - pane.scrollTop, w: r.offsetWidth || 320 }), from = rowAt(n), own = qOf(t), W = Math.min(272, P.w * .78);
  const Z = el(`<div id="zones" style="left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px"><i></i>${QD.map((q, i) => `<div data-z="${i}"><b>${q[0]}</b><small>${q[1]}</small><small>${S.show[i] ? 'Shows in breaks and shallow work' : 'Shows in breaks'}</small></div>`).join('')}</div>`), fly = el(trow(t, 'x')), say = $('small', fly), back = Z.firstChild, zs = [...Z.children].slice(1); fly.classList.add('fly'); fly.removeAttribute('data-td'); fly.ariaHidden = true; say.textContent = ''; app.append(Z, fly); n.style.visibility = 'hidden';
  const open = new Spring(0, SP.snap, .004), f = { x: new Spring(from.x, SP.snap), y: new Spring(from.y, SP.snap), w: new Spring(from.w, SP.snap), o: new Spring(1, SP.fade, .01), k: new Spring(1, SP.pop, .002) }, fx = X - a.left - P.x, fy = Y - a.top - P.y; let hot = null, off = false, home = null, gone = false, over_ = false;
  const aim_ = (x, y) => { f.x.go(Math.max(16, Math.min((app.clientWidth || 360) - W - 16, x - a.left - W / 2))); f.y.go(y - a.top - 82); f.w.go(W); };
  const at = (x, y) => { x -= a.left; y -= a.top; return y < P.y - 30 ? -1 : (y > P.y + P.h / 2 ? 2 : 0) + (x > P.x + P.w / 2 ? 1 : 0); };
  const end = () => { over_ = true; Z.remove(); fly.remove(); if (home) home.style.visibility = ''; };
  const paint = dt => {
    if (over_) return false; let m = open.step(dt); const p = open.x, w = (P.w - 24) / 2, h = (P.h - 24) / 2; for (const k in f) m = f[k].step(dt) || m;
    back.style.opacity = Math.max(0, Math.min(1, p * 3)).toFixed(3); zs.forEach((z, i) => { z.style.opacity = Math.max(0, Math.min(1, p * 1.5 - .4)).toFixed(3); const dx = fx - (8 + w / 2 + (i % 2) * (w + 8)), dy = fy - (8 + h / 2 + (i > 1 ? h + 8 : 0)); z.style.transform = `translate(${(dx * .14 * (1 - p)).toFixed(1)}px,${(dy * .14 * (1 - p)).toFixed(1)}px) scale(${(.88 + .12 * p).toFixed(3)})`; });
    fly.style.transform = `translate(${f.x.x.toFixed(1)}px,${f.y.x.toFixed(1)}px) scale(${f.k.x.toFixed(3)})`; fly.style.width = f.w.x.toFixed(1) + 'px'; fly.style.opacity = f.o.x.toFixed(2);
    if (gone && open.x < .02 && (f.o.x < .03 || Math.abs(f.x.x - f.x.to) + Math.abs(f.y.x - f.y.to) + Math.abs(f.w.x - f.w.to) < .8)) { end(); return false; } return true;
  };
  const mark = i => { if (i === hot) return; const first = hot === null; hot = i; zs.forEach((z, j) => z.classList.toggle('hot', j === i)); say.textContent = i === -2 ? 'Let go to remove' : i < 0 || i === own ? `Stays in ${QD[own][0]}` : `Moves to ${QD[i][0]}`; if (!first) { roll(say); hum(i === -2 ? 14 : 8); } };
  hum(18); open.go(1); f.k.v = 1.1; aim_(X, Y); mark(at(X, Y)); bin.on('Let go here to remove'); paint(0); flow(paint);
  return { move(x, y) { aim_(x, y); const o = bin.over(y); if (o !== off) { off = o; bin.set(o); } mark(o ? -2 : at(x, y)); },
    drop(x, y, left) {
      const i = x === undefined ? -1 : off ? -2 : at(x, y); lift = null; gone = true; bin.off(); open.go(0); if (i !== -2) n.style.visibility = ''; if (left) { f.o.go(0); return; }
      if (i === -2) { f.k.go(.5, SP.move); f.o.go(0); f.y.go(P.y + P.h - 20, SP.move); return dropTodo(t); }
      if (i >= 0 && i !== own) { setQ(t, i); S.carried = 1; again(); fire('sorted', t); toast(`Moved to ${QD[i][0]}.`, () => { setQ(t, own); again(); }); }
      home = $(`[data-td="${t.id}"]`, pane); if (!home) { f.o.go(0); return; } let r = rowAt(home); if (r.y < P.y || r.y > P.y + P.h - 70) { pane.scrollTop += r.y - P.y - P.h / 2 + 28; r = rowAt(home); } // the list is still covered, so it may turn to the new place
      home.style.visibility = 'hidden'; const sub = $('small:not(.num)', home)?.textContent || ''; say.textContent = sub; $('.tn', fly).classList.toggle('two', !!sub); if (($('.tn>span', home)?.offsetHeight || 0) > 32) fly.classList.add('wrap'); fly.classList.add('home'); mv($('.num', fly), [{ opacity: 0 }, { opacity: 1 }], 240, null, 80); f.x.go(r.x, SP.move); f.y.go(r.y, SP.move); f.w.go(r.w, SP.move);
    } };
}
