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
  if (!b) return; const parts = []; for (let m = b.s; m < b.e - 1e-6; m += .5) parts.push({ s: r5(m), e: r5(m + .5), k: 0 }); const K = ['As planned', 'Something else', 'Break'], c = `--c:${hueB(b)}`, own = kind(b), at = b.e; let line = '', after = 'done';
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
  S.notes.forEach(n => Q.push({ h: `“${esc(n)}”`, p: 'You caught this thought today. Where does it go?', b: () => opts([['p', 'A project'], ['s', 'My to-dos'], ['d', 'A date'], ['x2', 'Delete it']]), on: (x, q) => { S.notes = S.notes.filter(m => m !== n); if (q === 's') S.todos.push(td(n, 1, 10)); } }));
  Q.push({ h: 'Invoices: two are left', p: 'Give the rest a place, so you can stop thinking about it.', b: () => opts([['a', 'Tomorrow'], ['b', 'Another day'], ['c', 'Holding list'], ['d', 'Drop it']]) },
    { h: 'Your daily habits', b: () => ['Read 20 pages', 'Walk for 30 minutes', 'Phone out of the bedroom'].map(t => `<button class="mile" data-q="h" aria-pressed="false"><span class="tick">${TICK}</span>${t}</button>`).join('') + nextB(), on: (x, q) => { if (q === 'h') { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); return false; } } },
    { h: 'Tomorrow', p: `Friday has ${dur(dayDeep(8))} of deep work planned.`, b: () => opts([['f', 'Fill my day'], ['l', 'Plan it in the morning']]) },
    { h: 'And this evening?', p: 'Pick one or two. They have no times.', b: () => `<div class="row w">${['Walk', 'Read a novel', 'Cook', 'Call family', 'Football'].map(t => `<button class="pill" data-q="e" aria-pressed="false">${t}</button>`).join('')}</div>` + nextB('Shutdown complete'), on: (x, q) => { if (q !== 'e') return; const o = x.getAttribute('aria-pressed') !== 'true'; if (o && eve.length > 1) return false; o ? eve.push(x.textContent) : eve.splice(eve.indexOf(x.textContent), 1); x.setAttribute('aria-pressed', o); return false; } });
  questions(Q, () => fold(eve));
}
async function fold(eve) { // the day's boxes gather into one line: once a day, about a second
  const f = $('#fold'), B = S.boxes.filter(b => b.k !== 'pray'), a0 = S.who ? Math.min(...B.map(b => b.s)) : 9, H = app.clientHeight || 640, k = (H * .7) / (S.who ? Math.max(8.5, ...B.map(b => b.e - a0)) : 8.5), d = deepDone(), p = total(b => kind(b) === 'deep'), m = match(), label = d >= p ? m >= 70 ? 'A great day.' : 'A good day.' : d >= p / 2 && m >= 70 ? 'A fair day.' : '';
  f.innerHTML = B.map(b => `<i class="bx ${kind(b)}" style="--c:${hueB(b)};height:${(b.e - b.s) * k - 3}px"></i>`).join('') + `<div style="position:relative"><h2 style="font-size:28px">Shutdown complete</h2><p class="big num" style="margin-top:22px">${dur(d)}</p><small>deep, of ${dur(p)} planned</small><p style="margin-top:12px">${m}% plan match. ${label}</p><p class="s" style="margin-top:12px">${eve.length ? 'Tonight: ' + esc(eve.join(' and ').toLowerCase()) + '. ' : ''}No questions until ${clock(quietTill())}.</p><button class="btn" style="margin-top:24px" data-x>See the week</button></div>`;
  f.classList.add('on'); f.inert = false; const bars = $$('i', f), msg = f.lastElementChild; msg.style.opacity = 0; ask.classList.remove('on'); ask.inert = true;
  if (!calm() && f.animate) await Promise.all(bars.map((n, i) => { const b = B[i], y = H * .1 + (b.s - a0) * k, h = (b.e - b.s) * k; return n.animate([{ transform: `translateY(${y}px)`, opacity: 1 }, { transform: `translateY(${H / 2 - h / 2}px) scaleY(${3 / h})`, opacity: 1, offset: .8 }, { transform: `translateY(${H / 2 - h / 2}px) scale(0,${3 / h})`, opacity: 0 }], { duration: 1200, delay: 250, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }).finished.catch(() => {}); }));
  bars.forEach(n => n.remove()); msg.style.opacity = ''; appear([...msg.children], 60); f.onclick = e => { if (e.target.closest('[data-x]')) { go('stats', 'compare', true); f.inert = true; mv(f, [{ opacity: 1 }, { opacity: 0 }], 260, null).then(() => f.classList.remove('on')); } };
}
