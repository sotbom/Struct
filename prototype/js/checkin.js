/* ---------- the bubble, over a simulated app ----------
   The bubble opens when a task begins, with its name, the time it has and a countdown. A few seconds later it gets small. A swipe sends it into the
   notifications, and a tap on either one opens the three answers. Nothing asks by itself. The installed app draws the same bubble over real apps */
const other = $('#other'), isle = $('#isle'), note = $('#note'); let run = 0;
$('#lines').innerHTML = [92, 100, 84, 97, 60, 0, 95, 88, 100, 71, 0, 98, 90, 94, 40, 0, 86, 100].map(w => `<i class="l" style="width:${w}%"></i>`).join('');
const rise = n => { const on = n.classList.contains('on'); n.classList.add('on'); n.inert = false; return slide(n, {}, on ? {} : { from: calm() ? { y: 0, k: 1, o: 0, v: {} } : { y: app.clientHeight || 740, k: 1, o: 1, v: {} } }); }, // a whole screen that comes from below, and goes back down. Either one can be turned round half way
  sink = n => { n.inert = true; return slide(n, calm() ? { o: 0 } : { y: (app.clientHeight || 740) * 1.02 }).then(ok => { if (ok) n.classList.remove('on'); return ok; }); }, openOther = () => rise(other);
const lastEnd = () => afterPrayer(S.acts.at(-1)?.e ?? cur()?.s ?? S.now), sinceWhen = () => Math.min(S.now, Math.max(lastEnd(), cur()?.s ?? 0)); // an answer reaches back to the last one, but never past the start of this box
function log(t, n, hrs, deep) {
  const b = cur(), last = lastEnd(), s = sinceWhen(), from = Math.max(s, r5(S.now - hrs)); if (last < s - 1e-6) S.acts.push({ s: last, e: s, t: null, n: '', deep: 0 }); // what nobody answered stays open, never guessed
  if (from > s + 1e-6 && b) S.acts.push({ s, e: from, t: b.t, n: b.n || null, deep: b.deep }); if (S.now > from + 1e-6) S.acts.push({ s: from, e: S.now, t, n, deep });
}
const onIt = () => { const b = cur(); if (b) log(b.t, b.n || null, 9, b.deep); }, onBreak = () => log('break', null, .5, 0);
async function leave(msg, to = 'journal') { other.inert = true; other.classList.remove('ask'); await Promise.race([Promise.all([hideSheet(card), isleOut()]), wait(260)]); if (S.tour < 0) go('today', to, true); const ok = await sink(other); fire('answered'); if (ok && S.tour < 0) toast(msg || 'Noted in your journal.'); }
const hit = (x, then) => { $$('.opt', card).forEach(n => n.classList.toggle('hit', n === x)); hum(12); mv(x, [{ transform: 'scale(.97)' }, { transform: 'none' }], 300, '--pop'); card.inert = true; setTimeout(then, 240); }; // the answer you pressed lights up, then the card goes
/* something else: the rest of today's plan first, then your other tasks, then a new one. `back` is where Back goes */
function pick(back = isleBack) {
  const b = cur(), plan = sortB().filter(x => x.e > S.now).map(x => x.t), at = t => { const i = plan.indexOf(t.id); return i < 0 ? 99 : i; }, l = TASKS.filter(t => !t.rest && t.id !== b?.t).sort((p, q) => at(p) - at(q)), again_ = () => pick(back); other.classList.add('ask');
  onCard = { x: back, t: x => { const t = task(x.dataset.id); howLong(t.n, t.id, t.deep, again_); }, new: () => { onCard = { x: again_, k: x => { const n = $('#cn').value.trim(); n ? howLong(n, null, +x.dataset.d, again_) : $('#cn').focus(); } }; swap(card, top_('Add new', '', 'Back') + '<input class="in" id="cn" placeholder="Name of the task" aria-label="Name of the task" autocomplete="off" enterkeyhint="done"><p class="s" style="margin:14px 2px 8px">What kind of work is it?</p><div class="row"><button class="btn f" data-a="k" data-d="0">Shallow</button><button class="btn f" data-a="k" data-d="1">Deep</button></div>'); $('#cn').focus(); } };
  swap(card, top_('What instead?', '', 'Back') + `<div class="tasks">${l.map(t => taskBtn(t)).join('')}</div><div class="newt"><button class="btn wide" data-a="new">Add new</button></div>`);
  const y = $('.body', card), n = $('.newt', card), more = () => n.classList.toggle('more', y.scrollHeight - y.scrollTop - y.clientHeight > 8); more(); y.onscroll = () => n.isConnected && more();
}
function howLong(n, id, deep, back) { // a new name joins your tasks, with a color of its own, once it is saved
  const s = sinceWhen(), all = Math.round((S.now - s) * 60), c = task(id)?.c; let m = 9; onCard = { x: back, m: x => { m = +x.dataset.v; $$('.pill', card).forEach(p => p.setAttribute('aria-pressed', p === x)); }, ok: () => { if (!id) id = addTask(n, null, deep).id; log(id, null, m, deep); leave(); } };
  swap(card, top_(`${c ? `<i class="sw" style="--c:${HUES[c]};display:inline-block;margin-right:10px"></i>` : ''}${esc(n)}`, `Since ${clock(s)}, how much of it?`, 'Back') + `<div class="row">${[[9, 'All of it'], [1 / 3, '20 min'], [1 / 6, '10 min'], [1 / 12, 'Just now']].filter(([v]) => v > 1 || v < .1 || v * 60 < all - .5).map(([v, l], i) => `<button class="pill f" style="text-align:center;padding:0" data-a="m" data-v="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div><button class="btn go wide" style="margin-top:16px" data-a="ok">Save</button>`);
}
/* one shape all the way: from a dot to a cylinder, small, open for the answers, and up into the notifications. Its size is on springs, and the color, the
   name and the countdown are the same three things in every size */
const I = { w: new Spring(26), h: new Spring(26), r: new Spring(13), x: new Spring(0), y: new Spring(0), f: null, size: '', t: 0, run: false };
isle.innerHTML = '<div class="pass"></div><i class="mk"></i><b class="nm"></b><b class="ck num"></b><div class="wd"><small class="ov"></small><p class="ab"></p><small class="isn"></small></div><div class="an"></div>';
const mmss = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
const nextOf = (b, s = b?.e ?? S.now) => { const n = sortB().find(x => x !== b && x.s >= s - 1e-6); return n ? `Next: ${nameOf(n)}${n.s - s > 1 / 60 || n.k === 'pray' ? ` at ${clock(n.s)}` : ''}` : 'Nothing after this today'; };
const taskFace = b => { const was = sortB().filter(x => x.e <= b.s + 1e-6 && b.s - x.e < 1 / 6).at(-1); return { b, k: kind(b), name: nameOf(b), over: was ? was.k === 'pray' ? `After ${was.n}` : `${nameOf(was)} has ended` : '', about: `${dur(b.e - b.s)}, until ${clock(b.e)}`, then: nextOf(b), from: b.s, until: b.e }; };
/* At the adhaan it tells you to stop and get ready. From when you have to leave, it carries the prayer's name and the phone is silent */
const leaveAt = p => { const l = p.at - (S.who?.walk ?? 0) / 60; return l > p.s + 1e-6 ? l : p.at; }, isleSalah = p => S.now < leaveAt(p) - 1e-6 ? { b: p, k: 'pray', name: p.n, over: running(p) ? `${nameOf(running(p))} pauses here` : `Adhaan, ${clock(p.s)}`, about: 'Close your laptop and make wudu.', then: `Congregation at ${clock(p.at)}`, from: p.s, until: p.at }
  : { b: p, k: 'pray', name: p.n, over: `Congregation at ${clock(p.at)}`, about: `Your phone is silent until ${clock(p.e)}.`, then: nextOf(p), from: leaveAt(p), until: p.e };
const isleLeft = () => (I.f.until - S.now) * 3600 - (performance.now() - I.t) / 1000;
function paintIsle() {
  isle.style.width = I.w.x.toFixed(1) + 'px'; isle.style.height = I.h.x.toFixed(1) + 'px'; isle.style.borderRadius = Math.min(I.r.x, I.h.x / 2).toFixed(1) + 'px'; isle.style.transform = `translate(calc(-50% + ${I.x.x.toFixed(1)}px),${I.y.x.toFixed(1)}px)`; globalThis.skyIsle?.();
}
const isleRun = () => { if (I.run) return; I.run = true; flow(dt => { let m = false; for (const k of 'whrxy') m = I[k].step(dt) || m; paintIsle(); if (!m) { I.run = false; if (I.size === '') isle.style.visibility = 'hidden'; } return m; }); };
function isleTick() { clearTimeout(I.c); if (!I.f) return; const t = mmss(isleLeft()), f = I.f; for (const n of [$('.ck', isle), $('.ck', note)]) if (n) n.textContent = t; $('.pass', isle).style.width = Math.max(0, Math.min(100, 100 - isleLeft() / 36 / (f.until - f.from))).toFixed(2) + '%'; if (I.size || !note.hidden) I.c = setTimeout(isleTick, 1000); }
function isleTo(size) { if (!I.f) return; // every size: where the name and the countdown stand, and what else is seen
  clearTimeout(I.z); const f = I.f, W = Math.min((other.clientWidth || 360) - 16, 440); I.size = size; isle.className = size + ' ' + f.k; const nm = $('.nm', isle), ck = $('.ck', isle), P = f.k === 'pray', x0 = P ? 0 : 22; let w = W, h = 44;
  if (size === 'small') { const n = Math.min(nm.scrollWidth || 80, 188) * .8, c = (ck.scrollWidth || 60) * .54; w = 18 + x0 * .9 + n + 12 + c + 18; isle.style.setProperty('--nx', 18 + x0 * .9 + 'px'); isle.style.setProperty('--cx', w - 18 - c + 'px'); nm.style.maxWidth = '188px'; }
  else { const wd = $('.wd', isle); isle.style.setProperty('--fw', W + 'px'); isle.style.setProperty('--ot', f.over ? '22px' : '0px'); isle.style.setProperty('--nx', 22 + x0 + 'px'); const kc = ck.textContent.length > 5 ? .8 : 1, cw = (ck.scrollWidth || 60) * kc; isle.style.setProperty('--kc', kc); isle.style.setProperty('--cx', W - 22 - cw + 'px'); nm.style.maxWidth = (W - 44 - x0 - cw - 12) / (P ? 1.35 : 1) + 'px'; h = 16 + (wd.offsetHeight || 90) + 16 + (size === 'ask' ? ($('.an', isle).offsetHeight || 108) + 14 - 4 : 0); }
  isleTick(); I.w.go(w); I.h.go(h); I.r.go(size === 'small' ? 22 : 34); $('.an', isle).inert = size !== 'ask'; isle.setAttribute('aria-expanded', size === 'ask'); isleRun(); if (size === 'big') I.z = setTimeout(() => I.size === 'big' && isleTo('small'), 8000);
}
function isleSay(f, roll_) {
  I.f = f; I.t = performance.now(); isle.style.setProperty('--c', f.k === 'pray' || !f.b ? 'var(--mute)' : tone(f.b)); isle.dataset.q = f.k === 'pray' ? f.b.key : ''; isle.toggleAttribute('data-tint', f.k === 'rest' && !!f.b && hueB(f.b) !== 'transparent'); for (const [q, t] of [['.nm', f.name], ['.ov', f.over], ['.ab', f.about], ['.isn', f.then]]) { const n = $(q, isle); if (n.textContent !== t) { n.textContent = t; if (roll_) roll(n); } }
  isle.setAttribute('aria-label', `${f.name}. ${f.about} ${f.then}`); $('.an', isle).innerHTML = f.k === 'pray' ? '<button data-f="back">I’m back</button>' : '<button data-f="on">On it</button><button data-f="else">Something else</button><button data-f="brk">On a break</button>'; isleTick();
}
function isleIn(f, size = 'big') { // out of a dot, or from one task to the next without closing
  const up = I.size !== ''; note.hidden = true; isleSay(f, up); if (!up) { for (const k of 'whr') I[k].set(k === 'r' ? 13 : 26); I.x.set(0); I.y.set(0); isle.className = 'dot'; paintIsle(); isle.style.visibility = 'visible'; mv(isle, [{ opacity: 0 }, { opacity: 1 }], 240, null); } const me = run; if (up || calm()) return isleTo(size); I.size = 'dot'; setTimeout(() => me === run && I.size === 'dot' && isleTo(size), 260);
}
const isleTop = () => -(Math.max(I.h.x, I.h.to) + 40); // out of sight, also when it is still growing
async function isleOut() { clearTimeout(I.z); note.hidden = true; if (!I.size) return; I.size = ''; I.y.go(isleTop()); isleRun(); }
async function isleBack() { other.classList.remove('ask'); await hideSheet(card); if (I.f) isleIn(I.f, 'small'); }
function isleAway() { // swiped: up it goes, and there it is in the notifications
  const f = I.f; I.size = ''; clearTimeout(I.z); I.y.go(isleTop()); I.x.go(0); isleRun(); note.innerHTML = `<small>In your notifications</small><button><i class="mk" style="--c:${f.k === 'pray' ? 'var(--mute)' : tone(f.b)}"></i><span><b>${esc(f.name)}</b><small>${esc(f.about)}</small></span><b class="ck num"></b></button>`; note.className = f.k; note.hidden = false; mv(note, [{ opacity: 0, transform: 'translateY(-30px)' }, { opacity: 1, transform: 'none' }], 470, '--settle', calm() ? 0 : 200); isleTick(); fire('swiped');
}
note.onclick = () => isleIn(I.f, 'ask');
{ let d = null; isle.onpointerdown = e => { if (e.target.closest('[data-f]')) return; d = { x: e.clientX, y: e.clientY, t: performance.now() }; try { isle.setPointerCapture(e.pointerId); } catch {} };
  isle.onpointermove = e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.on && Math.hypot(x, y) < 8) return; d.on = true; clearTimeout(I.z); I.x.set(x); I.y.set(y < 0 ? y : y / 5); if (!I.run) paintIsle(); };
  isle.onpointerup = isle.onpointercancel = e => { const q = d; d = null; if (!q) return; const x = e.clientX - q.x, y = e.clientY - q.y, v = Math.max(8, performance.now() - q.t); if (!q.on) return isleTo(I.size === 'ask' ? 'small' : 'ask'); if (e.type === 'pointerup' && (y < -22 || Math.abs(x) > 70 || -y / v > .5)) return isleAway(); I.x.go(0); I.y.go(0); isleRun(); I.z = setTimeout(() => I.size === 'big' && isleTo('small'), 4000); }; }
isle.onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return; hum(12); if (f === 'back') { leave('', 'now').then(() => prayerOn() && backNow()); return; } if (f === 'else') { isleOut(); return pick(); } if (f === 'on') { onIt(); leave(); } else { onBreak(); leave('Break noted.'); } };
other.addEventListener('pointerdown', e => { if (I.size === 'ask' && !e.target.closest('#isle')) isleTo('small'); });
/* what you said on the installed app's bubble, laid into the journal. "On it" counts from the start of the box, the other two from when you said them, until
   the box ends or you say something else. What nobody said stays open, never guessed */
function noteSaid(list) {
  const [d, m, y] = dm(TODAY), t0 = +new Date(y, m, d), h = t => { const q = new Date(t); return Math.round((Date.UTC(q.getFullYear(), q.getMonth(), q.getDate()) - Date.UTC(y, m, d)) / 36e5) + q.getHours() + q.getMinutes() / 60 + q.getSeconds() / 3600; }, iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (!t0) return;
  const old = JSON.stringify(S.acts), rest = S.acts.filter(a => !a.said), out = [], L = list.filter(a => a.day === iso).sort((p, q) => p.at - q.at);
  L.forEach((a, i) => {
    const s0 = h(a.s), n = L[i + 1], first = !L.slice(0, i).some(q => q.key === a.key), s = a.what === 'on' && first ? s0 : h(a.at), e = Math.min(h(a.e), n && n.key === a.key ? h(n.at) : 99, S.now); if (e - s < 1 / 120) return; if (rest.some(q => q.s < e - 1e-6 && q.e > s + 1e-6)) return;
    const b = S.boxes.find(q => nameOf(q) === a.box && q.s < e && q.e > s), t = a.what === 'else' && (task(a.id) || TASKS.find(q => q.n === a.n) || addTask(a.n, null, a.d)); out.push({ s, e, said: 1, ...(a.what === 'on' ? { t: b?.t ?? null, n: b ? b.n || null : a.box, deep: b?.deep || 0, ...(b?.role ? { role: b.role, k: b.k, c: b.c } : {}) } : a.what === 'break' ? { t: 'break', n: null, deep: 0 } : { t: t.id, n: null, deep: t.deep }) });
  });
  const all = rest.concat(out).sort((p, q) => p.s - q.s); if (JSON.stringify(all) === old) return; const shut = S.acts.shut; S.acts = all; if (shut) S.acts.shut = shut; if (!inHand() && S.tab === 'today' && S.sub.today === 'journal') again();
}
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
  const b = cur(), s = S.now, len = until - s, left = b ? r5(b.e - s) : 0, name = o.name || 'Appointment', cut = at != null, W = cut ? b.e - b.s + len : 1, bar = (k, h, t) => `<div class="bx ${k}" style="--c:${tone(b)};flex:${(h / W).toFixed(3)} 1 0">${h / W > .17 ? t : ''}</div>`; other.classList.add('ask'); hum([20, 60, 20]);
  const p = typeof o.p === 'function' ? o.p({ b, left, at }) : o.p ?? (cut ? `${nameOf(b)} pauses here. The other ${dur(left)} starts again at ${clock(at)}.` : `Everything else waits until ${clock(until)}.`);
  const goNow = () => { const q = stopOutside(name, until, o.box); leave(o.said || (q.first ? `The rest starts again at ${clock(q.first.s)}.${workEnd() > finish() + 1e-6 ? ` Your ${S.who ? 'work' : 'day'} now ends at ${clock(workEnd())}.` : ''}` : `${name} until ${clock(until)}.`), 'now'); };
  onCard = { ok: goNow, five: () => { S.now = r5(S.now + 1 / 12); goNow(); } };
  swap(card, `<p class="s num">${esc(name)}, ${clock(s)} to ${clock(until)}</p><h2 style="font-size:26px;margin:2px 0 4px">${esc(o.h || 'Time to stop')}</h2><p>${esc(p)}</p>${cut ? `<div class="cutbar num" aria-hidden="true">${bar(kind(b), s - b.s, dur(s - b.s))}${bar('rest', len, dur(len))}${bar(kind(b), left, dur(left))}</div>` : '<div style="height:16px"></div>'}<div class="stack"><button class="btn go" data-a="ok">${esc(o.yes || 'I’ve stopped')}</button>${o.more === null ? '' : `<button class="btn" data-a="five">${esc(o.more || '5 more minutes')}</button>`}</div>`);
}
async function moment(kindOf, x, o) { // everything that comes up over another app comes through here, except the adhaan. The app itself starts none of these: a task begins, or you ask for an example
  const p = prayerOn(); if (p) return hush(p); const me = ++run; openOther(); await wait(calm() ? 200 : 800); if (me === run) kindOf === 'free' ? freeCard() : kindOf === 'stop' ? stopCard(x, o) : cur() && isleIn(taskFace(cur())); }
