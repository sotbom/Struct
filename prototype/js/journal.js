/* ---------- Journal: the plan, and next to it what happened ---------- */
HELP['today.journal'] = ['What really happened', ['Your plan is on the left, and what you did is on the right. A tick means that box went as planned.', '<b>Drag a small handle</b> to when you really stopped.', '<b>Tap a box</b> to write a line, or to change what it was. A box with a long line is a little taller, so you can read it.', 'Between two tasks, write one line at the bottom: what you did, how it felt, or what comes next.', 'The percent on top is the share of planned time that went as planned.', 'The arrows go to earlier days.']];
const jSame = (a, b) => a.t ? a.t === b.t : !!a.n && a.n === b.n, jCounts = b => b.k !== 'pray'; // prayers are never recorded or counted
const jShared = (a, b) => Math.max(0, Math.min(a.e, b.e) - Math.max(a.s, b.s)), jHit = (b, A) => A.reduce((t, a) => t + (jSame(a, b) ? jShared(a, b) : 0), 0);
function match(A = S.acts, B = S.boxes, last = A.at(-1)?.e ?? 0) { let p = 0, h = 0; for (const b of B) if (jCounts(b) && b.s < last - 1e-6) { p += Math.min(b.e, last) - b.s; h += jHit(b, A); } return p ? Math.round(h / p * 100) : 0; }
const deepDone = (A = S.acts) => A.reduce((t, a) => t + (a.deep ? a.e - a.s : 0), 0), jGap = a => !a.t && !a.n, actName = a => task(a.t)?.n || a.n || 'Nothing noted';
/* The record of a day: A is what happened, L the lines, by the time a piece began. Days before today are made up here from the sample's
   deep hours, once, and keep whatever is changed in them */
const JPAST = { prop: ['The scope is clear now. Numbers next.', 'Slow start, then it went well.', 'Sent the first draft. Wait for their reply before the next part.'], web: ['Five pages in the menu. Write the texts next.', 'Harder than I thought. Split it in two tomorrow.'], read: ['Two chapters. Chapter three needs a second look.'], small: ['Seven small things are off my mind.', 'Mostly replies.'], calls: ['They want the new date in writing.', 'Short call. All fine.'], form: ['The phone part works. The PC is next.'], x: ['The site was down, so I fixed that first.', 'They needed an answer the same day.'] };
function jDay(n = S.day) {
  if (n === TODAY) return { A: S.acts, L: S.lines }; if (S.logOf !== S.plan) { S.log = {}; S.logOf = S.plan; } if (S.log[n]) return S.log[n];
  const A = [], L = {}, B = n < S.since ? [] : [...S.plan[n]].sort((a, b) => a.s - b.s), D = B.length ? S.done[n] || {} : {}, put = (s, e, t, x) => { s = r5(s); e = r5(e); if (e - s < 1 / 12 - 1e-6) return; const l = JPAST[t || 'x']; A.push({ s, e, t: t || null, n: x || null, deep: task(t)?.deep || 0 }); if (l && (n + A.length) % 3) L[s] = l[(n + A.length) % l.length]; };
  let t = 9 + (n % 4 === 1 ? 1 / 6 : 0); if (B.length) { for (const [c, id] of [['blue', 'prop'], ['plum', 'web'], ['indigo', 'read']]) if (D[c]) { put(t, t + D[c], id); t += D[c]; } if (!A.length) { put(t, 10.75, null, 'Urgent request'); t = 10.75; } if (t < 11.8) put(t, 12, 'small');
    for (const b of B) if (b.s > 12.9) { if (b.t === 'inv' && n % 2) continue; put(Math.max(b.s, A.at(-1).e), b.e + [0, 0, 1 / 3, -1 / 4][(n + Math.round(b.s)) % 4] * (b.t === 'lunch' ? 0 : 1), b.t); } }
  return S.log[n] = { A, L };
}
/* planned time with nothing written down, up to the hour `to`. Free time and prayers aren't gaps */
function jHoles(A, B, to) {
  const o = []; let last = null, nth = 0; for (const b of B.filter(jCounts)) { let s = b.s; const e = Math.min(b.e, to), add = (s, e) => { if (e - s < 1 / 12 - 1e-6) return; const i = A.filter(a => a.s < s + 1e-6).length; if (last && Math.abs(last.e - s) < 1e-6 && last.i === i) { last.e = e; return; } nth = last?.i === i ? nth + 1 : 0; o.push(last = { id: `h${i}.${nth}`, i, s, e, t: null, n: '', hole: 1 }); };
    for (const a of A) { if (a.e <= s + 1e-6) continue; if (a.s >= e - 1e-6) break; add(s, a.s); s = a.e; } add(s, e); } return o;
}
/* Every hour is JK tall, and a box whose words need more room stretches its own piece of the day. The plan, the hours and the
   boxes all stand on this one scale, so they stay side by side */
const JK = 88;
class JScale {
  constructor(t0, t1, marks, need) { // need: [from, to, least height]
    const h = [...new Set([t0, t1, ...marks].map(v => Math.round(Math.max(t0, Math.min(t1, v)) * 1e4) / 1e4))].sort((a, b) => a - b); this.h = h; this.y = [10]; for (let i = 1; i < h.length; i++) { const m = (h[i] + h[i - 1]) / 2, q = need.find(q => q[0] < m && q[1] > m); this.y.push(this.y[i - 1] + (h[i] - h[i - 1]) * (q ? Math.max(JK, q[2] / (q[1] - q[0])) : JK)); }
  }
  go(a, b, v) { let i = 1; while (i < a.length - 1 && a[i] < v) i++; return b[i - 1] + (b[i] - b[i - 1]) * (v - a[i - 1]) / (a[i] - a[i - 1] || 1); }
  at(h) { return this.go(this.h, this.y, h); }
  inv(y) { return this.go(this.y, this.h, y); }
}
let jWas = null; const jDrafts = {}; // where everything stood a moment ago, and words that were typed but not saved
/* the piece a new line belongs to: what just ended, or the box you are in, up to now. at() is only called when there are words */
function jNow(A = S.acts) {
  const l = A.at(-1), b = S.boxes.find(b => b.s < S.now - 1 / 24 && b.e > S.now - 1 / 24), le = l?.e ?? 0, make = (s, x) => () => { const a = { s, e: S.now, t: null, n: null, deep: 0, ...x }; A.push(a); return a; }, mine = a => () => { if (jGap(a)) a.n = 'Something else'; return a; };
  if (l && S.now - le < 1 / 24) return { say: jGap(l) ? 'A line about right now' : `A line about ${actName(l)}`, at: mine(l) };
  if (b && jCounts(b) && S.now - Math.max(le, b.s) > 1 / 12 - 1e-6) return { say: kind(b) === 'none' ? 'A line about right now' : `A line about ${nameOf(b)}`, at: make(Math.max(le, b.s), kind(b) === 'none' ? { n: 'Something else' } : { t: b.t, n: b.n || null, deep: b.deep }) };
  return { say: 'A line about right now', at: S.now - le < 1 / 12 - 1e-6 ? mine(l) : make(r5(S.now - 1 / 12), { n: 'Note' }) };
}
V['today.journal'] = () => {
  const past_ = S.day < TODAY, { A, L } = jDay(), B = sortB(), to = past_ ? 24 : S.now, planned = total(b => kind(b) === 'deep'), did = past_ ? [] : S.todos.filter(t => t.done != null);
  A.sort((a, b) => a.s - b.s); A.forEach(a => { a.id ??= 'a' + ++uid; if (!a.t && a.n && !a.role) { const b = B.find(b => b.n === a.n); a.role = b?.role || 'x'; a.k = b?.k; a.c = b?.c || 'slate'; } }); // something without a task wears its box's color, or slate
  const pl = B.filter(b => b.s < to - 1e-6), some = A.length || pl.some(jCounts), t0 = some ? Math.floor(Math.min(A[0]?.s ?? 24, pl[0]?.s ?? 24) + 1e-6) : 0, t1 = past_ ? Math.max(A.at(-1)?.e ?? 0, pl.at(-1)?.e ?? 0) : Math.max(S.now, t0 + 1 / 12), hrs = some ? Array.from({ length: Math.floor(t1 + 1e-6) - t0 + 1 }, (_, i) => t0 + i) : [];
  const old = jWas && jWas.day === S.day && performance.now() - jWas.t < 80 && !calm() ? jWas : null; jWas = null; pane.className = 'jn';
  const last_ = () => past_ ? 24 : A.at(-1)?.e ?? 0, pct = () => match(A, B, last_()), fig = (id, n, t) => `<div><p class="num" id="${id}">${n}</p><small>${t}</small></div>`, about = past_ ? '' : esc(jNow(A).say);
  const boxA = a => `<button class="bx ja ${jGap(a) ? 'gap' : kind(a)}" data-b="${a.id}" data-q="${a.id}" style="--c:${hueB(a)}"><span>${jGap(a) ? past_ || a.e < S.now - 1e-6 ? 'Nothing noted' : 'Not noted yet' : esc(actName(a))}</span><small>${!a.hole && L[a.s] ? esc(L[a.s]) : jGap(a) ? 'Tap to fill it in' : ''}</small></button>`;
  pane.innerHTML = `<div class="jtop" data-e="nums"><div class="jfig">${A.length ? fig('jd', dur(deepDone(A)), planned ? `deep, of ${dur(planned)} planned` : 'of deep work') + (pl.some(jCounts) ? fig('jm', pct() + '%', 'went as planned') : '') : planned ? fig('jd', dur(planned), 'of deep work planned') : ''}</div>${some ? '<div class="jh"><span>Planned</span><span>What happened</span></div>' : ''}</div>`
    + (some ? `<div id="jr" data-e="jr">${hrs.map(h => `<i class="jl" data-q="l${h}" data-at="${h}"></i>`).join('')}${hrs.map(h => `<b class="nt" data-q="n${h}" data-h="${h}">${h}:00</b>`).join('')}${past_ ? '' : `<b class="nt me" data-q="now" data-h="${S.now}">Now</b>`}
      ${pl.map(b => `<div class="bx jp ${kind(b)}${b.e > to + 1e-6 ? ' on' : ''}" data-q="p${b.id}" style="--c:${hueB(b)}"><span>${esc(nameOf(b))}</span>${jCounts(b) ? `<i class="ok">${TICK}</i>` : ''}</div>`).join('')}
      ${A.map(boxA).join('')}${A.map(a => `<button class="je" data-q="e${a.id}" aria-label="When ${esc(actName(a))} ended. Use the up and down arrows"><i></i></button>`).join('')}<b class="nt me" id="jt" hidden></b></div>`
      + (A.length && !store('dw-jd') ? '<p class="s jhint" data-e="jt">Drag a small handle to when you really stopped. Tap a box to write a line.</p>' : '')
      : `<p class="s" data-e="none" style="padding:14px 0">${past_ ? 'Nothing was planned, and nothing was noted. That’s fine.' : 'Nothing yet. What you do shows up here, next to your plan.'}</p>`)
    + (did.length ? `<h3 class="gh" data-e="gd">To-dos done today</h3>${did.map(t => trow(t)).join('')}` : '')
    + (past_ ? '' : `<form id="jadd" data-e="jadd" class="row"><input class="in f" id="wl" placeholder="${about}" aria-label="${about}" autocomplete="off" enterkeyhint="done"><button class="btn go">Add</button></form>`);
  const jr = $('#jr', pane), Q = k => $(`[data-q="${k}"]`, jr), st = new Strip(), E = A.map(a => Q('e' + a.id)), jt = $('#jt', pane), need = new Map(); let g = null, sc = null, H = [], jh = 0;
  /* how tall a box must be to show its words: the name, and up to four rows of the line */
  const words = () => { for (const a of A) need.set(a.id, L[a.s] ? 34 + 18 * Math.min(4, Math.max(1, Math.round($('small', Q(a.id)).scrollHeight / 18))) : 32); };
  const shape = () => { H = jHoles(A, B, to); sc = new JScale(t0, t1, [...hrs, ...[...A, ...H, ...pl].flatMap(a => [a.s, a.e])], [...A.map(a => [a.s, a.e, need.get(a.id) + 3]), ...H.map(a => [a.s, a.e, 35])]); };
  const fit = (n, a) => { const y = sc.at(a.s), h = sc.at(a.e) - y - 3; st.to(n, y, h); n.classList.toggle('slim', h < 34); n.classList.toggle('tall', h >= 50); n.style.setProperty('--l', Math.max(1, Math.floor((h - 33) / 18))); };
  const lay = () => { // everything to its place on the scale. While a finger drags, the scale stays as it is, so the edge follows the finger
    if (g) H = jHoles(A, B, to); $$('.jl', jr).forEach(n => st.to(n, sc.at(+n.dataset.at))); $$('[data-h]', jr).forEach(n => st.to(n, sc.at(+n.dataset.h) - 9)); near();
    for (const b of pl) { const n = Q('p' + b.id), y = sc.at(b.s); st.to(n, y, sc.at(Math.min(b.e, t1)) - y - 3); n.classList.toggle('ticked', b.e <= last_() + 1e-6 && jHit(b, A) >= (b.e - b.s) * .8 - 1e-6); }
    A.forEach((a, i) => { fit(Q(a.id), a); st.to(E[i], sc.at(a.e) - 23); });
    for (const a of H) { let n = Q(a.id); if (!n) { n = el(boxA(a)); jr.insertBefore(n, E[0] || jt); if (old?.m[a.id]) st.to(n, ...old.m[a.id]); else if (old || g) mv(n, [{ opacity: 0 }, { opacity: 1 }], 220, null); } fit(n, a); }
    $$('.gap[data-q^=h]', jr).forEach(n => { if (!H.some(a => a.id === n.dataset.q)) { st.m.delete(n); n.remove(); } });
    if (!g) { jh = sc.at(t1); jr.style.height = jh + 14 + 'px'; }
  };
  const near = () => { const l = $$('[data-h]', jr), y = l.map(n => sc.at(+n.dataset.h)), t = g ? sc.at(A[g.i].e) : -99; l.forEach((n, i) => { n.style.opacity = Math.abs(y[i] - t) < 20 || !past_ && i < l.length - 1 && y.at(-1) - y[i] < 18 ? 0 : ''; }); }; // an hour steps aside for a time close to it
  const nums = () => { for (const [q, t] of [['#jd', dur(deepDone(A))], ['#jm', pct() + '%']]) { const n = $(q, pane); if (n && n.textContent !== t) n.textContent = t; } };
  const toEnd = () => { const f = $('#jadd', pane), t = !old && $('.jhint', pane); if (jr && f) pane.scrollTop = Math.max(0, (t ? t.offsetTop + t.offsetHeight + 6 : jr.offsetTop + jh + 18) - pane.offsetTop - (pane.clientHeight - f.offsetHeight)); };
  if (jr) {
    if (old) { $$('[data-q]', jr).forEach(n => { const v = old.m[n.dataset.q]; if (v) st.to(n, ...v); }); jr.style.height = old.h + 'px'; } else jr.style.transition = 'none';
    words(); shape(); lay(); if (!old) { if (!past_) toEnd(); jr.offsetHeight; jr.style.transition = ''; }
    if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (jr.isConnected && !g) { words(); shape(); lay(); } });
  }
  const typing = () => { if (document.activeElement?.id === 'wl') toEnd(); }; addEventListener('resize', typing); // the keyboard opened
  offPage = () => { removeEventListener('resize', typing); if (jr) jWas = { t: performance.now(), day: S.day, h: jh + 14, m: Object.fromEntries([...st.m].filter(([n]) => n.dataset.q).map(([n, q]) => [n.dataset.q, [q.y.x, q.h?.x]])) }; };
  if (!past_) $('#jadd', pane).onsubmit = e => {
    e.preventDefault(); const i = $('#wl', pane), v = i.value.trim(); if (!v) return i.focus(); const from = i.getBoundingClientRect(), end = jr && pane.scrollTop + pane.clientHeight - $('#jadd', pane).offsetHeight >= jr.offsetTop - pane.offsetTop + jh - 40, a = jNow(A).at(); L[a.s] = (L[a.s] ? L[a.s] + '\n' : '') + v; i.blur(); again();
    const n = $(`[data-b="${a.id}"]`, pane), w = $('small', n); let t = 0; if (end || !jr) flow(dt => { const r = $('#jr', pane), f = $('#jadd', pane); if (!r || !f || drag_) return false; pane.scrollTop = r.offsetTop - pane.offsetTop + r.offsetHeight + 4 - (pane.clientHeight - f.offsetHeight); return (t += dt) < .5; }); hum(8); if (calm() || !w) return;
    const p = app.getBoundingClientRect(), f = el(`<p class="jfly">${esc(v)}</p>`); f.style.cssText = `left:${from.left - p.left + 15}px;top:${from.top - p.top + 16}px;width:${w.offsetWidth || 160}px`; app.append(f); w.style.opacity = 0; // the words go from the field into their box
    wait(60).then(() => { const q = w.getBoundingClientRect(), y = q.bottom - f.offsetHeight - p.top; return mv(f, [{ transform: 'none', opacity: 1 }, { transform: `translate(${q.left - p.left - parseFloat(f.style.left)}px,${y - parseFloat(f.style.top)}px)`, opacity: 1 }], 380, '--move'); }).then(() => { w.style.opacity = ''; mv(w, [{ opacity: 0 }, { opacity: 1 }], 140, null); mv(f, [{ opacity: 1 }, { opacity: 0 }], 140, null).then(() => f.remove()); });
  };
  const move = (i, e) => { const a = A[i], b = A[i + 1], join = b && Math.abs(b.s - a.e) < 1e-6; e = Math.max(a.s + 1 / 12, Math.min(join ? b.e - 1 / 12 : b ? b.s : past_ ? t1 : S.now, r5(e))); e = r5(e); if (Math.abs(e - a.e) < 1e-6) return false; a.e = e; if (join) { const l = L[b.s]; if (l != null) { delete L[b.s]; L[e] = l; } b.s = e; } return true; };
  const told = () => { const e = A[g.i].e; if (jt.hidden) st.m.delete(jt); jt.hidden = false; jt.textContent = clock(e); st.to(jt, sc.at(e) - 9); };
  const settle = () => { g = null; jt.hidden = true; shape(); lay(); past_ && jKept(A); };
  E.forEach((n, i) => { // where two handles are close, the nearer one is taken
    n.onpointerdown = e => { if (g) return; const q = n.getBoundingClientRect(), y = sc.at(A[i].e) + (q.height ? e.clientY - q.top - 23 : 0), k = q.height ? A.reduce((m, a, j) => Math.abs(sc.at(a.e) - y) < Math.abs(sc.at(A[m].e) - y) ? j : m, i) : i; g = { i: k, n, y: e.clientY, e: A[k].e }; drag_ = true; E[k].classList.add('on'); hum(12); told(); near(); try { n.setPointerCapture(e.pointerId); } catch {} };
    n.onpointermove = e => { if (g?.n !== n) return; if (move(g.i, sc.inv(sc.at(g.e) + e.clientY - g.y))) { g.moved = true; hum(5); told(); lay(); nums(); } };
    n.onpointerup = n.onpointercancel = () => { if (g?.n !== n) return; E[g.i].classList.remove('on'); if (g.moved) store('dw-jd', '1'); drag_ = false; settle(); skipClick = true; setTimeout(() => { skipClick = false; }, 60); };
    n.onkeydown = e => { const s = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!s) return; e.preventDefault(); if (move(i, A[i].e + s / 12)) { settle(); nums(); } };
  });
  pane.onclick = e => { if (skipClick || rowClick(e)) return; const n = e.target.closest('.ja'); if (n) actSheet(A.find(a => a.id === n.dataset.b) || H.find(a => a.id === n.dataset.b)); };
};
const jKept = (A, d = S.day) => { const o = S.done[d] = {}; for (const a of A) if (a.deep) { const c = task(a.t)?.c || 'slate'; o[c] = (o[c] || 0) + a.e - a.s; } }; // an earlier day's deep hours follow its journal
/* one piece of the day: write a line, or say what it was. A gap becomes a piece only when it's filled in */
function actSheet(a) {
  if (!a) return; const { A, L } = jDay(), gap = jGap(a), P = S.boxes.filter(b => jCounts(b) && kind(b) !== 'none' && jShared(a, b) > 1e-6).sort((x, y) => x.s - y.s), pl = P.find(b => b.s <= a.s + 1e-6) || P[0], same = gap ? P.length : pl && !jSame(a, pl); let t = a.t; const key = a.hole ? S.day + ' ' + a.s : a.id;
  const as = b => ({ t: b.t || null, n: b.n || null, deep: b.deep || 0, c: b.c, k: b.k, role: b.role }), end = () => { delete jDrafts[key]; A.sort((x, y) => x.s - y.s); if (S.day < TODAY) jKept(A); closeSheet(); again(); };
  openSheet(top_(gap ? 'Nothing noted' : esc(actName(a)), `${clock(a.s)} to ${clock(a.e)}, ${dur(a.e - a.s)}`) + (same ? `<button class="btn wide jsame" data-a="same">${gap && P.length > 1 ? 'It went as planned' : `Same as the plan: ${esc(nameOf(pl))}`}</button>` : '') + `<textarea class="in" id="al" rows="1" placeholder="${gap ? 'One line, if you remember' : 'What you did, how it felt, what’s next'}" aria-label="Journal line" enterkeyhint="done">${esc(jDrafts[key] ?? L[a.s] ?? '')}</textarea><p class="s" style="margin:14px 2px 8px">What it was</p><div class="row w">${!a.t && a.n ? pillOn('t', '', esc(a.n), true) : ''}${TASKS.map(k => pillOn('t', k.id, `${k.rest ? '' : `<i class="sw3" style="--c:${hue(k)}"></i>`}${esc(k.n)}`, k.id === t)).join('')}</div><button class="btn go wide" style="margin-top:18px" data-a="ok">Save</button>`, {
    t: x => { t = x.dataset.v || null; $$('[data-a=t]', sheet).forEach(p => p.setAttribute('aria-pressed', p === x)); },
    same: () => { const l = $('#al').value.trim(), was = A.map(x => ({ ...x })), wl = { ...L }, d = S.day; if (!gap) Object.assign(a, as(pl)); else { if (!a.hole) A.splice(A.indexOf(a), 1); for (const b of P) A.push({ s: Math.max(a.s, b.s), e: Math.min(a.e, b.e), ...as(b) }); } if (l) L[Math.max(a.s, gap ? P[0].s : 0)] = l; end(); if (gap) toast('Filled in from your plan.', () => { const o = jDay(d); o.A.splice(0, o.A.length, ...was); for (const k in o.L) delete o.L[k]; Object.assign(o.L, wl); if (d < TODAY) jKept(o.A, d); again(); }); },
    ok: () => { const v = $('#al').value.trim(); if (gap && !v && !t) { delete jDrafts[key]; return closeSheet(); } if (v) L[a.s] = v; else delete L[a.s]; let o = a; if (a.hole) A.push(o = { s: a.s, e: a.e, t: null, n: null, deep: 0 }); if (t && t !== a.t) Object.assign(o, { t, n: null, c: undefined, k: undefined, role: undefined, deep: pl?.t === t ? pl.deep : task(t).deep || 0 }); else if (jGap(o)) o.n = 'Something else'; end(); }
  }, a);
  const w = $('#al'), grow = () => { w.style.height = '52px'; w.style.height = Math.min(124, Math.max(52, w.scrollHeight + 3)) + 'px'; }; grow(); w.oninput = () => { jDrafts[key] = w.value; grow(); }; w.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); onSheet.ok(); } };
}
