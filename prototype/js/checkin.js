/* ---------- the check-in and the dot, over a simulated app ---------- */
const other = $('#other'), dot = $('#dot'), fan = $('#fan'); let run = 0;
$('#lines').innerHTML = [92, 100, 84, 97, 60, 0, 95, 88, 100, 71, 0, 98, 90, 94, 40, 0, 86, 100].map(w => `<i class="l" style="width:${w}%"></i>`).join('');
const rise = n => { const on = n.classList.contains('on'); n.classList.add('on'); n.inert = false; return slide(n, {}, on ? {} : { from: calm() ? { y: 0, k: 1, o: 0, v: {} } : { y: app.clientHeight || 740, k: 1, o: 1, v: {} } }); }, // a whole screen that comes from below, and goes back down. Either one can be turned round half way
  sink = n => { n.inert = true; return slide(n, calm() ? { o: 0 } : { y: (app.clientHeight || 740) * 1.02 }).then(ok => { if (ok) n.classList.remove('on'); return ok; }); }, openOther = () => rise(other);
const lastEnd = () => afterPrayer(S.acts.at(-1)?.e ?? cur()?.s ?? S.now), sinceWhen = () => Math.min(S.now, Math.max(lastEnd(), cur()?.s ?? 0)); // an answer reaches back to the last one, but never past the start of this box
function log(t, n, hrs, deep) {
  const b = cur(), last = lastEnd(), s = sinceWhen(), from = Math.max(s, r5(S.now - hrs)); if (last < s - 1e-6) S.acts.push({ s: last, e: s, t: null, n: '', deep: 0 }); // what nobody answered stays open, never guessed
  if (from > s + 1e-6 && b) S.acts.push({ s, e: from, t: b.t, n: b.n || null, deep: b.deep }); if (S.now > from + 1e-6) S.acts.push({ s: from, e: S.now, t, n, deep });
}
const onIt = () => { const b = cur(); if (b) log(b.t, b.n || null, 9, b.deep); }, onBreak = () => log('break', null, .5, 0);
async function leave(msg, to = 'journal') { other.inert = true; other.classList.remove('ask'); fanTo(false); await Promise.race([Promise.all([hideSheet(card), dotOut()]), wait(260)]); if (S.tour < 0) go('today', to, true); const ok = await sink(other); fire('answered'); if (ok && S.tour < 0) toast(msg || 'Noted in your journal.'); }
const hit = (x, then) => { $$('.opt', card).forEach(n => n.classList.toggle('hit', n === x)); hum(12); mv(x, [{ transform: 'scale(.97)' }, { transform: 'none' }], 300, '--pop'); card.inert = true; setTimeout(then, 240); }; // the answer you pressed lights up, then the card goes
function askCard() {
  const b = cur(), k = b && kind(b), w = S.tour < 0 ? offer(!b || k === 'rest' ? 'rest' : k, 15, b?.t)[0] : null; other.classList.add('ask');
  onCard = { on: x => { onIt(); hit(x, leave); }, else: () => pick(askCard), brk: x => { onBreak(); hit(x, () => leave('Break noted.')); }, no: () => leave('That time waits in your journal.'), k: x => tick(x.dataset.k) };
  swap(card, `<p class="s num">Since ${clock(sinceWhen())}</p><h2 style="font-size:26px;margin:2px 0 14px">What are you doing?</h2><div class="stack">${b ? `<button class="opt first" data-a="on"><span>On it</span><i class="sw" style="--c:${hueB(b)}"></i><small>${esc(nameOf(b))}</small></button>` : ''}<button class="opt" data-a="else">Something else</button><button class="opt" data-a="brk">On a break</button></div>${w ? `<div class="wtd"><small>Also waiting</small>${trow(w).replace('data-k=', 'data-a="k" data-k=')}</div>` : ''}<button class="link wide" style="text-align:center;margin-top:6px" data-a="no">Not now</button>`);
}
/* something else: the rest of today's plan first, then your other tasks, then a new one. `back` is where Back goes */
function pick(back = askCard) {
  const b = cur(), plan = sortB().filter(x => x.e > S.now).map(x => x.t), at = t => { const i = plan.indexOf(t.id); return i < 0 ? 99 : i; }, l = TASKS.filter(t => !t.rest && t.id !== b?.t).sort((p, q) => at(p) - at(q)), again_ = () => pick(back); other.classList.add('ask');
  onCard = { x: back, t: x => { const t = task(x.dataset.id); howLong(t.n, t.id, t.deep, again_); }, new: () => { onCard = { x: again_, k: x => { const n = $('#cn').value.trim(); n ? howLong(n, null, +x.dataset.d, again_) : $('#cn').focus(); } }; swap(card, top_('Add new', '', 'Back') + '<input class="in" id="cn" placeholder="Name of the task" aria-label="Name of the task" autocomplete="off" enterkeyhint="done"><p class="s" style="margin:14px 2px 8px">What kind of work is it?</p><div class="row"><button class="btn f" data-a="k" data-d="0">Shallow</button><button class="btn f" data-a="k" data-d="1">Deep</button></div>'); $('#cn').focus(); } };
  swap(card, top_('What instead?', '', 'Back') + `<div class="tasks">${l.map(t => taskBtn(t)).join('')}</div><div class="newt"><button class="btn wide" data-a="new">Add new</button></div>`);
  const y = $('.body', card), n = $('.newt', card), more = () => n.classList.toggle('more', y.scrollHeight - y.scrollTop - y.clientHeight > 8); more(); y.onscroll = () => n.isConnected && more();
}
function howLong(n, id, deep, back) { // a new name joins your tasks, with a color of its own, once it is saved
  const s = sinceWhen(), all = Math.round((S.now - s) * 60), c = task(id)?.c; let m = 9; onCard = { x: back, m: x => { m = +x.dataset.v; $$('.pill', card).forEach(p => p.setAttribute('aria-pressed', p === x)); }, ok: () => { if (!id) { const used = TASKS.map(t => t.c); id = 't' + ++uid; TASKS.splice(-2, 0, { id, n, c: Object.keys(HUES).find(k => !used.includes(k)) || 'slate', deep }); } log(id, null, m, deep); leave(); } };
  swap(card, top_(`${c ? `<i class="sw" style="--c:${HUES[c]};display:inline-block;margin-right:10px"></i>` : ''}${esc(n)}`, `Since ${clock(s)}, how much of it?`, 'Back') + `<div class="row">${[[9, 'All of it'], [1 / 3, '20 min'], [1 / 6, '10 min'], [1 / 12, 'Just now']].filter(([v]) => v > 1 || v < .1 || v * 60 < all - .5).map(([v, l], i) => `<button class="pill f" style="text-align:center;padding:0" data-a="m" data-v="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div><button class="btn go wide" style="margin-top:16px" data-a="ok">Save</button>`);
}
/* the dot and its three answers. Every part is on a spring, so it can be caught, thrown to an edge, or closed half way */
const D = { x: new Spring(0, SP.move, .3), y: new Spring(200, SP.move, .3), home: null }, fanP = [0, 1, 2].map(() => new Spring(0, SP.snap, .004)), dotY = y => Math.max(0, Math.min((other.clientHeight || 600) - 56, y)), dotW = () => (other.clientWidth || 360) - 56; let dd = null, fanOn = false, dotRuns = false, fanTop = 0;
function paintDot() {
  dot.style.transform = `translate(${D.x.x.toFixed(1)}px,${D.y.x.toFixed(1)}px)`; const side = fan._l ? -1 : 1;
  $$('button', fan).forEach((n, i) => { const p = fanP[i].x, q = 1 - p, dy = D.y.x + 28 - (fanTop + 26 + i * 60); n.style.transform = p === 1 ? '' : `translate(${(side * 34 * q).toFixed(1)}px,${(dy * q).toFixed(1)}px) scale(${Math.max(.05, .2 + .8 * p).toFixed(3)})`; n.style.opacity = Math.max(0, Math.min(1, p * 1.5 - .15)).toFixed(2); });
}
const dotRun = () => { if (dotRuns) return; dotRuns = true; flow(dt => { let m = D.x.step(dt); m = D.y.step(dt) || m; for (const p of fanP) m = p.step(dt) || m; paintDot(); if (!m) { dotRuns = false; if (!fanOn) fan.style.visibility = 'hidden'; } return m; }); };
function fanTo(on) { // the answers grow out of the dot, nearest first, and go back into it
  if (on === fanOn) return; fanOn = on; dot.setAttribute('aria-expanded', on); fan.inert = !on; other.classList.toggle('fanned', on);
  if (on) { const h = other.clientHeight || 600, l = fan._l = D.x.to < -dotW() / 2; if (fan.style.visibility !== 'visible') fanP.forEach(p => p.set(0)); fanTop = Math.max(8, Math.min(h - 184, D.y.to - 58)); Object.assign(fan.style, { visibility: 'visible', right: l ? 'auto' : '62px', left: l ? '62px' : 'auto', justifyItems: l ? 'start' : 'end', transform: `translateY(${fanTop}px)` }); $$('button', fan).forEach(n => { n.style.transformOrigin = l ? '0 50%' : '100% 50%'; }); }
  const mid = Math.max(0, Math.min(2, Math.round((D.y.to + 2 - fanTop) / 60))); fanP.forEach((p, i) => p.go(on ? 1 : 0, on ? [[760, 46], [560, 40], [420, 36]][Math.abs(i - mid)] : SP.snap)); dotRun();
}
fan.innerHTML = '<button data-f="on">On it</button><button data-f="else">Something else</button><button data-f="brk">On a break</button>'; fan.inert = true;
function dotIn() { fanOn = false; fan.inert = true; fanP.forEach(p => p.set(0)); const h = S.tour < 0 && D.home; D.x.set(h ? h.l ? -dotW() : 0 : 0); D.y.set(dotY(h ? h.y : (other.clientHeight || 600) * .5 - 28)); paintDot(); slide(dot.firstChild, {}, { from: { k: 1, o: 1, v: {} } }); dot.style.visibility = 'visible'; mv(dot, [{ opacity: 0 }, { opacity: 1 }], 1400, null); }
async function dotOut() { if (dot.style.visibility !== 'visible') return; if (await slide(dot.firstChild, { k: .3, o: 0 }, { s: SP.snap })) dot.style.visibility = 'hidden'; }
async function dotBack() { other.classList.remove('ask'); await hideSheet(card); dot.style.visibility = 'visible'; slide(dot.firstChild, {}, { s: SP.pop }); }
dot.onpointerdown = e => { dd = { x: e.clientX, y: e.clientY, ox: D.x.x, oy: D.y.x, t: performance.now(), px: e.clientX, py: e.clientY, vx: 0, vy: 0, go: D.x.x !== D.x.to }; if (dd.go) { D.x.set(D.x.x); D.y.set(D.y.x); } try { dot.setPointerCapture(e.pointerId); } catch {} };
dot.onpointermove = e => { if (!dd) return; const x = e.clientX - dd.x, y = e.clientY - dd.y, t = performance.now(), dt = Math.max(4, t - dd.t) / 1000; if (!dd.go && Math.hypot(x, y) < 8) return; dd.go = true; fanTo(false); dd.vx += ((e.clientX - dd.px) / dt - dd.vx) * .5; dd.vy += ((e.clientY - dd.py) / dt - dd.vy) * .5; Object.assign(dd, { t, px: e.clientX, py: e.clientY }); D.x.set(Math.max(-dotW(), Math.min(0, dd.ox + x))); D.y.set(dotY(dd.oy + y)); dotRun(); };
dot.onpointerup = dot.onpointercancel = () => { const q = dd; dd = null; if (!q?.go) return; const still = performance.now() - q.t > 90, vx = still ? 0 : q.vx, vy = still ? 0 : q.vy, l = D.x.x + vx * .12 < -dotW() / 2, y = dotY(D.y.x + vy * .12); D.home = { l, y }; D.x.go(l ? -dotW() : 0).v = vx; D.y.go(y).v = vy; dotRun(); dot._d = true; setTimeout(() => dot._d = false, 60); };
dot.onclick = () => { if (!dot._d) fanTo(!fanOn); };
fan.onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return; hum(12); fanTo(false); if (f === 'else') { dotOut(); return pick(dotBack); } if (f === 'on') { onIt(); leave(); } else { onBreak(); leave('Break noted.'); } };
other.addEventListener('pointerdown', e => { if (fanOn && !e.target.closest('#dot,#fan')) fanTo(false); });
function freeCard() { // once, when a break begins
  const b = cur(); if (!b) return leave('Nothing is planned right now.', 'now'); const l = offer('rest', (b.e - S.now) * 60).slice(0, 3); other.classList.add('ask'); onCard = { k: x => { tick(x.dataset.k); const n = $('#fc').firstChild; if (n.textContent !== 'Done') { n.textContent = 'Done'; roll(n); } }, no: () => leave(l.some(t => t.done != null) ? 'Ticked off. Enjoy the rest of your break.' : 'Enjoy your break.', 'now') };
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:26px;margin:2px 0 4px">${esc(nameOf(b))} until ${clock(b.e)}</h2><p class="s" style="margin-bottom:8px">${l.length ? 'These fit, if you feel like it.' : 'Nothing small is waiting. Just rest.'}</p>${l.map(t => trow(t).replace('data-k=', 'data-a="k" data-k=')).join('')}<button class="btn go wide" style="margin-top:14px" data-a="no" id="fc"><span style="display:block">Just rest</span></button>`);
}
/* The card for anything fixed that comes from outside the box. It works in the middle of a box, at its end, in a break and with nothing planned.
   stopCard(until, { name, h, p, yes, more, box, said }), and all of it can be left out:
     name  what begins, and the name of its box ('Appointment')      h     the headline ('Time to stop')
     p     the sentence under it, or a function of { b, left, at }: the running box, the hours left of it, when the rest starts again
     yes   the words on the button that stops ('I’ve stopped')       more  the words on the 5-minute button, or null for no such button
     box   laid over the new box, like { k: 'pray' }                 said  the toast afterwards                                                    */
function stopCard(until, o = {}) {
  const was = [same_(S.boxes), same_(S.acts)], at = stopOutside('', until).first?.s; [S.boxes, S.acts] = was; // a try, to know where the rest would go
  const b = cur(), s = S.now, len = until - s, left = b ? r5(b.e - s) : 0, name = o.name || 'Appointment', cut = at != null, W = cut ? b.e - b.s + len : 1, bar = (k, h, t) => `<div class="bx ${k}" style="--c:${hueB(b)};flex:${(h / W).toFixed(3)} 1 0">${h / W > .17 ? t : ''}</div>`; other.classList.add('ask'); hum([20, 60, 20]);
  const p = typeof o.p === 'function' ? o.p({ b, left, at }) : o.p ?? (cut ? `${nameOf(b)} pauses here. The other ${dur(left)} starts again at ${clock(at)}.` : `Everything else waits until ${clock(until)}.`);
  const goNow = () => { const q = stopOutside(name, until, o.box); leave(o.said || (q.first ? `The rest starts again at ${clock(q.first.s)}.${workEnd() > finish() + 1e-6 ? ` Your ${S.who ? 'work' : 'day'} now ends at ${clock(workEnd())}.` : ''}` : `${name} until ${clock(until)}.`), 'now'); };
  onCard = { ok: goNow, five: () => { S.now = r5(S.now + 1 / 12); goNow(); } };
  swap(card, `<p class="s num">${esc(name)}, ${clock(s)} to ${clock(until)}</p><h2 style="font-size:26px;margin:2px 0 4px">${esc(o.h || 'Time to stop')}</h2><p>${esc(p)}</p>${cut ? `<div class="cutbar num" aria-hidden="true">${bar(kind(b), s - b.s, dur(s - b.s))}${bar('rest', len, dur(len))}${bar(kind(b), left, dur(left))}</div>` : '<div style="height:16px"></div>'}<div class="stack"><button class="btn go" data-a="ok">${esc(o.yes || 'I’ve stopped')}</button>${o.more === null ? '' : `<button class="btn" data-a="five">${esc(o.more || '5 more minutes')}</button>`}</div>`);
}
async function moment(kindOf, x, o) { // everything that comes up by itself comes through here, except the adhaan
  const p = prayerOn(); if (p) return hush(p); const me = ++run; openOther(); await wait(calm() ? 200 : 800); if (me === run) kindOf === 'dot' ? dotIn() : kindOf === 'free' ? freeCard() : kindOf === 'stop' ? stopCard(x, o) : askCard(); }
