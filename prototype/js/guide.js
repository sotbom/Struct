/* ---------- the guide: short lessons to pick, and a hint when you first meet something. The words stand in the sky, and the light shows the movement ---------- */
const coach = $('#coach'), welcome = $('#welcome'), hintBox = $('#hint');
let own = false, stash = null; // own: the person's own days are on the screen, not the sample. stash: those days, kept while the sample is shown
const KEPT = ['day', 'week', 'mon', 'events', 'done', 'plan', 'now', 'acts', 'lines', 'notes', 'todos', 'hold', 'nk', 'who', 'mine', 'since', 'rw', 'rm', 'cmp', 'tab', 'show', 'draft', 'pray', 'hol', 'log', 'habits', 'tint', 'tby', 'tdone', 'threads'];
const keepAll = () => { const o = { TODAY, own, live, work: [TASKS, GOALS, ACT, HOLD, S.share], sub: { ...S.sub }, whole: S.whole }; KEPT.forEach(k => { o[k] = S[k]; }); return o; }, bringBack = o => { TODAY = o.TODAY; own = o.own; live = o.live; [TASKS, GOALS, ACT, HOLD, S.share] = o.work; KEPT.forEach(k => { S[k] = o[k]; }); S.sub = { ...o.sub }; S.whole = o.whole; };
const openPage = (whole, at) => { offPage?.(); offPage = null; S.whole = !!whole; S.at = at ?? null; go('today', 'plan', true); }; // the page that is left writes down how it was looked at, so it goes first
const aside = () => { if (own) stash = keepAll(); own = false; }, comeHome = () => { if (!stash) return; quiet(); bringBack(stash); stash = null; S.day = TODAY; openPage(false); minute(); };
let LIST = [], before = null, made = null, startAt = 11, held = false, slot = [7, 9], lesson = null;
const nextFree = () => { let h = Math.max(9, Math.ceil(Math.max(9, ...S.boxes.map(b => b.e)))); while (h < 23 && !free(h, h + 1)) h++; return h; };
const openHours = () => { // two free hours for the first box: this evening, later today, or the next day off
  const ok = (n, h) => !(S.plan[n] || []).some(b => b.s < h + 2 - 1e-6 && b.e > h + 1e-6), hrs = (n, l) => { const h = l.find(h => ok(n, h)); return h ? [n, h] : null; }; const left = l => l.filter(h => h > S.now); if (!S.plan[TODAY].length && S.now < 9) return [TODAY, 9];
  let r = hrs(TODAY, left([17, 18, 19, 20])) || hrs(TODAY, left([10, 11, 12, 13, 14, 15, 16])); for (let n = TODAY + 1; !r && n < TODAY + 8; n++) if (wd(n) > 4 || !S.plan[n].length) r = hrs(n, [9, 10, 11, 12, 13, 14, 15, 16, 17]); return r || [TODAY + 1, 20];
};
const workBox = () => { // the box the bubble and the last step are about
  if (made && S.boxes.includes(made) && kind(made) !== 'rest' && kind(made) !== 'none') return made; if (own) S.day = TODAY; let b = sortB().find(x => kind(x) === 'deep') || sortB().find(x => kind(x) === 'shallow'); if (!b) { const h = free(9, 10) ? 9 : nextFree(); b = Object.assign(box(h, h + 1, 'read'), { shown: 1 }); S.boxes.push(b); } return b;
};
const click = s => () => $(s)?.click(), inTour = id => S.tour >= 0 && LIST[S.tour].id === id, dayWord = n => FULL[wd(n)];
async function demoTodo() { const t = openT().find(q => qOf(q) !== 0), n = t && $(`[data-td="${t.id}"]`, pane); if (!n || lift) return; n.scrollIntoView?.({ block: 'center' }); const q = n.getBoundingClientRect(), a = pane.getBoundingClientRect(), A = app.getBoundingClientRect(), x0 = q.left + 90, y0 = q.top + 20, G = el('<i class="g-finger" data-down></i>'); app.append(G); G.style.transform = `translate(${x0 - A.left}px,${y0 - A.top}px)`; await Light.to(x0 - A.left, y0 - A.top); if (!inTour('todo') || lift || !n.isConnected) return G.remove(); const l = lift = liftUp(t, n, x0, y0); Light.ride(G); await wait(calm() ? 50 : 700); const x1 = a.left + a.width * .25, y1 = a.top + a.height * .25; for (let i = 1; i <= 20 && lift === l; i++) { const X = x0 + (x1 - x0) * i / 20, Y = y0 + (y1 - y0) * i / 20; l.move(X, Y); G.style.transform = `translate(${X - A.left}px,${Y - A.top}px)`; await wait(calm() ? 1 : 28); } await wait(calm() ? 50 : 500); if (lift === l) { l.drop(x1, y1); lift = null; } G.remove(); }
async function press_(n, dx, dy, ms = 900, up = true) { // the guide's own finger on a handle or a chart, so a lesson shows the real thing moving
  if (!n) return; n.scrollIntoView?.({ block: 'nearest' }); await wait(60); const q = n.getBoundingClientRect(), a = app.getBoundingClientRect(), x = q.left + (dx ? 50 : q.width / 2), y = q.top + q.height / 2, G = el('<i class="g-finger" data-down aria-hidden="true"></i>'), E_ = globalThis.PointerEvent || MouseEvent, me = S.tour; app.append(G);
  const send = (type, k) => { const px = x + dx * k, py = y + dy * k; G.style.transform = `translate(${px - a.left}px,${py - a.top}px)`; const e = new E_(type, { bubbles: true, clientX: px, clientY: py, button: 0, pointerId: 77 }); if (n.isConnected) n.dispatchEvent(e); }; G.style.transform = `translate(${x - a.left}px,${y - a.top}px)`; await Light.to(x - a.left, y - a.top); if (S.tour !== me) return G.remove(); Light.ride(G); send('pointerdown', 0); await wait(calm() ? 0 : 220); const t1 = performance.now();
  await new Promise(res => { const T = calm() ? 1 : ms, s = () => { const u = Math.min(1, (performance.now() - t1) / T), v = Math.max(0, u); send('pointermove', v * v * (3 - 2 * v)); u < 1 && n.isConnected && S.tour === me ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); }); await wait(calm() ? 20 : 350); send(up ? 'pointerup' : 'pointercancel', 1); G.remove();
}
const saveJob = () => ($('#sheet [data-id=small]') || $('#sheet [data-a=ok]'))?.click();
/* the light presses something, and then it really is pressed */
const mid_ = n => { const r = n.getBoundingClientRect(), a = app.getBoundingClientRect(); return [r.left - a.left + r.width / 2, r.top - a.top + r.height / 2]; };
async function poke(n) { if (!n) return; if (!calm()) { const me = S.tour; Light.still(); await Light.tap(...mid_(n), 1); if (S.tour !== me || !n.isConnected) return; } n.click(); }
/* where a finger would find an hour of the page */
const onHour = h => { const w = $('#page', pane), g = page?.geometry?.(); if (!w || !g?.at) return null; const r = w.getBoundingClientRect(), a = app.getBoundingClientRect(); return [r.left - a.left + r.width * .56, r.top - a.top + g.at(h) - w.scrollTop, r.left - a.left + 56, r.width - 70]; };
const twice = h => async () => { const q = onHour(h); if (q && !page.armed()) await Light.tap(q[0], q[1], 2); };
/* each step: the words, `show` does it for you, `demo` is what the light shows by itself: a thing to press, or a movement of its own */
const STEP = {
  make: { on: 'made', t: () => slot[0] !== TODAY ? `${dayWord(slot[0])} is still open` : S.boxes.length ? 'Your evening is still open' : 'Make your first box', p: () => 'Let’s give two hours a job. <b>Double tap</b> the page, and it changes from scrolling to planning.', show: () => page?.show(slot[1] + .5, slot[1] + 1.5),
    demo: async () => { const h = slot[1], q = onHour(h + .4), z = onHour(h + 1.85); if (!q) return; page.armed() ? await Light.glide(q[0], q[1], z[1], 1000, { x: q[2], w: q[3] }) : await Light.tap(q[0], q[1], 2); } },
  job: { on: 'task', skip: () => !(sheetOpen() && $('#sheet .tasks')), t: 'What is it for?', p: () => 'Pick a task, or tap <b>New task</b> and name your own. It keeps its color on every screen.', show: () => poke($('#sheet [data-id=read]') || $('#sheet [data-a=t]')) },
  depth: { on: 'saved', skip: () => !(sheetOpen() && $('#pad')), t: 'Deep or shallow?', p: () => 'Does it need all of you? Pull it down to <b>Deep</b>. Could you pause it at any moment? Leave it up. Then tap Done.', show: () => { $('#pad [data-d="1"]')?.click(); setTimeout(() => poke($('#sheet [data-a=ok]')), calm() ? 0 : 700); } },
  bubble: { on: 'answered', enter: () => { const b = workBox(); S.now = b.s; S.acts = []; closeSheet(); moment('task'); }, t: 'Your task comes with you', p: () => 'You’re in another app and a task begins. <b>Tap the bubble</b>, then <b>On it</b>. Or swipe it up, and it waits in your notifications.', demo: () => I.f && $(I.size === 'ask' ? '#isle [data-f=on]' : '#isle'), show: async () => { for (let i = 0; i < 30 && !I.f; i++) await wait(60); if (I.f && I.size !== 'ask') { if (!calm()) await Light.tap(...mid_(isle), 1); note.hidden ? isleTo('ask') : isleIn(I.f, 'ask'); await wait(calm() ? 60 : 700); } await poke($('#isle [data-f=on]')); } },
  line: { on: 'ended', enter: () => { boxEnd(workBox()); }, t: 'One line, and it’s over', p: () => 'Say how it went and where you stopped. Next time, that line tells you where to begin.', show: async () => { const me = S.tour; for (let i = 0; i < 3 && S.tour === me; i++) { if ($('#q1') && !$('#q1').value) { $('#q1').value = 'Stopped at chapter two.'; await wait(calm() ? 60 : 700); } await poke($('#ask [data-q=n]') || $('#ask [data-q=done]')); await wait(calm() ? 60 : 380); } } },
  exact: { on: 'start', enter: () => { startAt = nextFree(); held = false; }, t: 'Start at any minute', p: () => `<b>Double tap</b>, then <b>keep still</b> on ${clock(startAt)}. The hour opens into quarters. Stay on one, and it opens into 5 minutes. Lift when it’s right.`, demo: () => twice(startAt + .5)(), show: () => sheetOpen() ? saveJob() : page?.showStart(startAt) },
  longer: { on: 'saved', skip: () => !page?.pending() && !sheetOpen(), t: 'Now make it longer', p: () => 'It has 30 minutes so far. Press on it and <b>glide down</b>, and every step adds 30 more. Lift, and pick a task.', show: async () => { if (!sheetOpen()) await page?.showLonger(); for (let i = 0; i < 2 && inTour('longer'); i++) { await wait(calm() ? 60 : 900); if (inTour('longer') && sheetOpen()) saveJob(); } } },
  change: { on: 'changed', t: 'Changed your mind?', p: () => '<b>Tap a box</b> to change it. <b>Keep still</b> on it to pick it up, and drag it to another time. Drop it at the very bottom, and it’s gone.', demo: () => $(`[data-b="${sortB()[0]?.id}"]`, pane), show: () => { const b = sortB()[0], n = b && $(`[data-b="${b.id}"]`, pane); if (!b) return; if (calm() || !n) return editBox(b); Light.still(); Light.tap(...mid_(n), 1).then(() => inTour('change') && editBox(b)); }, next: 1 },
  far: { on: 'closer', enter: () => { app.classList.add('tz'); }, t: 'See the whole day', p: () => 'Tap <b>Whole day</b>, or pinch, and all your hours fit on one sheet. Tap an hour to go back in.', demo: () => !page?.geometry?.().whole && $('#zoom'), show: async () => { if (!calm() && $('#zoom')) { Light.still(); await Light.tap(...mid_($('#zoom')), 1); } if (inTour('far')) page?.look(); }, next: 1 },
  over: { enter: () => go('today', 'now', true), t: 'Need more time?', p: () => 'The box you’re in is at the top. <b>Pull its lower edge down.</b> The boxes after it move along, and nothing counts against you.', demo: () => $('#grip', pane), show: () => press_($('#grip', pane), 0, (S.nk?.k || 100) * .55), next: 1 },
  journal: { enter: () => go('today', 'journal', true), t: 'What you planned, what you did', p: () => 'The plan is on the left, the real day on the right. Stopped earlier? <b>Drag the small handle</b> to that time.', demo: () => $$('.je', pane)[0], show: () => press_($$('.je', pane)[0], 0, 26), next: 1 },
  todo: { on: 'sorted', enter: () => go('today', 'todo', true), t: 'Small things wait here', p: () => '<b>Keep still</b> on one, then carry it to one of four groups. Only <b>Do first</b> may show up during shallow work. The rest wait for your breaks.', demo: () => $$('[data-td]', pane)[0], show: () => demoTodo(), next: 1 },
  week: { on: 'carried', enter: () => go('week', 'plan', true), t: 'Which day is too full?', p: () => 'The more work a day has, the lower it hangs. <b>Keep still</b> on a box and carry it to a day that hangs higher.', show: () => page?.demo?.(), next: 1 },
  month: { on: 'looked', enter: () => { S.threads = false; go('month', 'plan', true); }, t: 'Your month at a glance', p: () => '<b>Glide</b> over the days to read them. Tap one to open it, or double tap to plan it.', show: () => page?.demo?.(), next: 1 },
  stats: { enter: () => go('stats', 'compare', true), t: 'More than last time?', p: () => 'Dark is now, grey is the time before. <b>Glide</b> over the columns to read them. Below, pick the day, the week or the month.', demo: () => $('#ac', pane), show: () => press_($('#ac', pane), Math.max(120, ($('#ac', pane)?.clientWidth || 300) - 90), 0, 1500, false), next: 1 }
};
for (const k in STEP) STEP[k].id = k;
const GUIDE = ['make', 'job', 'depth', 'bubble', 'line'], LESSONS = [['On the day page', [['Make a box', ['make', 'job', 'depth'], 1], ['Start at an exact time', ['exact', 'longer']], ['Change, move or remove', ['change']], ['See the whole day', ['far']]]], ['While you work', [['The bubble at a new task', ['bubble']], ['One line between tasks', ['line']], ['When work takes longer', ['over']], ['Small things and to-dos', ['todo']]]], ['Looking ahead and back', [['The journal', ['journal']], ['Your week and its full days', ['week']], ['Your month in boxes', ['month']], ['Compare your deep hours', ['stats']]]]];
const LFLAT = LESSONS.flatMap(g => g[1]);
function fire(ev, d) {
  if (ev === 'made') made = d; if (S.tour < 0) return; const s = LIST[S.tour], id = s.id;
  if (ev === 'start') held = true;
  if (id === 'make') {
    if (ev === 'start') return coachText('You kept still, so the hour opened into exact times. That’s for later. Tap <b>Cancel</b>, then glide without waiting.');
    if (ev === 'awake') return coachText(`Now put a finger on ${slot[1]}:00, <b>glide down</b> past ${slot[1] + 1}:00, and lift. Changed your mind? Slide down to <b>Let go here to cancel</b>.`);
    if (ev === 'cancel') return coachText(page?.armed() ? `Nothing was added, and you’re still planning. Put a finger on ${slot[1]}:00 and glide down.` : s.p());
  }
  if (id === 'exact') {
    if (ev === 'awake') return coachText(`Now <b>keep still</b> on ${clock(startAt)} until the hour opens. Stay on a quarter, and it opens into 5 minutes. Move right a little to pick one, then lift.`);
    if (ev === 'saved') { if (held) return later(() => step(LIST.length)); startAt = nextFree(); return coachText(`That was a glide, and a glide takes whole hours. <b>Double tap</b> once more, then keep still on ${clock(startAt)} until the hour opens.`); }
  }
  if (ev === 'removed') return later(() => step(0)); if (id === 'longer' && ev === 'cancel') return step(0);
  if (id === 'far' && ev === 'whole') return coachText('All 24 hours on one sheet. The week and the month have one too. <b>Tap an hour</b> to go back in.');
  if (id === 'change' && (ev === 'moved' || ev === 'closed') || s.on === ev) later(() => step(S.tour + 1));
}
const later = fn => { const t = S.tour; setTimeout(() => S.tour === t && fn(), calm() ? 30 : 420); };
const size = () => app.style.setProperty('--ch', coach.offsetHeight + 'px');
const coachText = h => { const p = $('p', coach); p.innerHTML = h; roll(p); glideMain(size); };
/* the guide's card pushes the app down and lets it rise again. Nothing under it jumps */
const paneTop = () => ($('#pagew', pane) || pane).getBoundingClientRect().top;
function glideMain(change, from) { const m = $('#main'), y = from ?? paneTop(); change(); const d = y - paneTop(); if (Math.abs(d) > 1) mv(m, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], 460, '--settle'); }
function step(i) {
  if (i >= LIST.length) return lesson ? lessonEnd() : endTour(true); const s = LIST[i]; S.tour = i; if (s.skip?.()) return step(i + 1); const n = LIST.length, t = typeof s.t === 'function' ? s.t() : s.t, had = !coach.hidden; if (S.tour !== i) return;
  glideMain(() => { coach.innerHTML = `<span class="s num">${lesson ? lesson[0] : `Step ${i + 1} of ${n}`}</span><h2>${t}</h2><p></p><div class="g-r"><button class="link" data-c="skip">${lesson ? 'Close' : 'Skip the guide'}</button>${s.show ? '<button class="g-do" data-c="show">Do it for me</button>' : ''}${s.next ? '<button class="btn go" data-c="next">Got it</button>' : ''}</div>`; coach.hidden = false; $('p', coach).innerHTML = s.p(); size(); }, topWas); topWas = null;
  if (had) [...coach.children].slice(0, 3).forEach((n, i) => mv(n, [{ opacity: .1, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], 260, '--settle', i * 25)); else mv(coach, [{ transform: 'translateY(-100%)' }, { transform: 'none' }], 460, '--settle'); s.enter?.(); if (s.id === 'exact') $('p', coach).innerHTML = s.p(); lead(700);
}
/* the light stands beside the words. After a moment it shows what they say, and again when nothing happens for a while. A finger on the page sends it back */
const parked = () => { const r = coach.getBoundingClientRect(), a = app.getBoundingClientRect(); return [r.left - a.left + 32, r.top - a.top + 26]; }; let leadT = 0, touching = false; const telling = () => Story.on; // the first day speaks for itself
function lead(ms) { clearTimeout(leadT); Light.still(); if (telling() || coach.hidden || S.tour < 0) return; Light.hour(S.now); Light.to(...parked()); const me = S.tour, s = LIST[me]; if (!s?.demo || calm()) return; leadT = setTimeout(() => { if (S.tour !== me || touching || Light.busy) return; Light.loop(async ok => { const n = await s.demo(ok); if (!ok() || S.tour !== me) return; if (n?.getBoundingClientRect) { const r = n.getBoundingClientRect(); if (r.width && r.bottom > coach.getBoundingClientRect().bottom) await Light.tap(...mid_(n), 1); } if (ok()) Light.to(...parked()); }, 4200); }, ms); }
app.addEventListener('pointerdown', e => { if (S.tour < 0 || coach.hidden || telling() || !e.isTrusted) return; touching = true; clearTimeout(leadT); if (!coach.contains(e.target)) { Light.still(); Light.to(...parked()); } }, true);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (!touching) return; touching = false; if (S.tour >= 0 && !telling()) lead(6000); }, true);
coach.onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c === 'skip') endTour(); if (c === 'next') { closeSheet(); step(S.tour + 1); } if (c === 'show') { clearTimeout(leadT); Light.still(); LIST[S.tour]?.show(); } if (c === 'more') { endTour(); lessons(); } };
function quiet() { run++; Setup.off(); closeSheet(); [other, ask, $('#fold'), welcome].forEach(x => { x.classList.remove('on', 'ask'); }); card.classList.remove('on'); clearTimeout(I.z); I.size = ''; I.f = null; isle.style.visibility = 'hidden'; note.hidden = true; $('#toast').replaceChildren(); unhint(); }
/* the header stays where it was until the guide's card has slid over it */
let topWas = null;
function tuck() { if (!app.classList.contains('touring')) { topWas = paneTop(); if (!calm()) { const g = el('<div class="g-under" aria-hidden="true"></div>'); g.inert = true; for (const n of [$('.head'), $('#subs'), $('#sum')]) if (n) g.append(n.cloneNode(true)); app.append(g); setTimeout(() => g.remove(), 480); } } app.classList.add('touring'); }
/* the guide runs on the person's own day. A lesson, and the guide for someone who is only looking around, run on a sample that goes away again */
function startTour() {
  quiet(); before = keepAll(); lesson = null; made = null; LIST = GUIDE.map(k => STEP[k]); if (own) { S.lines = { ...S.lines }; S.acts = [...S.acts]; } else { reset(8.5); S.boxes = []; } S.day = TODAY; slot = openHours(); const near = own && slot[0] === TODAY && page && S.tab === 'today' && S.sub.today === 'plan' && page.geometry().whole; tuck(); S.tour = 0;
  if (near) { step(0); setTimeout(() => { if (inTour('make')) page?.look(slot[1] + 1); }, calm() ? 0 : 120); } else { S.day = slot[0]; openPage(false, slot[1] + .2); step(0); }
}
function startLesson(l) { quiet(); before = keepAll(); reset(l[2] || l[1][0] === 'exact' ? 8.5 : 14.5); own = false; lesson = l; made = null; LIST = l[1].map(k => STEP[k]); if (l[2]) S.boxes = []; slot = [7, 9]; tuck(); S.tour = 0; if (l[2] || ['exact', 'change', 'far'].includes(l[1][0])) openPage(false, l[2] ? null : l[1][0] === 'exact' ? nextFree() : 9); step(0); }
function lessonEnd() { S.tour = LIST.length - 1; LIST = [...LIST]; LIST[S.tour] = { id: 'end' }; closeSheet(); glideMain(() => { coach.innerHTML = `<span class="s">${lesson[0]}</span><h2>That’s it, you’ve got it</h2><p>${before.own ? 'You practised on a sample day. Your own plan is just as you left it.' : 'You practised on a fresh sample. Nothing you made has changed.'}</p><div class="g-r"><button class="g-do" data-c="more">Another lesson</button><button class="btn go" data-c="skip">Back to the app</button></div>`; size(); }); [...coach.children].slice(0, 3).forEach((n, i) => mv(n, [{ opacity: .1, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], 260, '--settle', i * 25)); lead(0); }
function endTour(done) {
  if (S.tour < 0) return; const l = lesson, b = before, plan = S.plan; S.tour = -1; quiet(); const old = coach.cloneNode(true); old.id = ''; old.className = 'g-old'; if (!calm() && !coach.hidden) { app.append(old); mv(old, [{ transform: 'none' }, { transform: 'translateY(-101%)' }], 360, '--settle').then(() => old.remove()); }
  offPage?.(); offPage = null; bringBack(b); if (own && !l) { S.plan = plan; for (const n of daysFrom(TODAY)) if (S.plan[n].some(x => x.shown)) S.plan[n] = S.plan[n].filter(x => !x.shown); /* a box the guide made for itself goes with it */ S.day = TODAY; S.whole = false; S.tab = 'today'; S.sub.today = 'plan'; const d = nextDeep(); S.at = d ? d.s : S.now; } lesson = before = null; app.style.setProperty('--ch', '0px');
  glideMain(() => { coach.hidden = true; app.classList.remove('touring', 'tz'); go(S.tab, S.sub[S.tab], true); }); minute(); clearTimeout(leadT); Light.home($('.head [data-m=help]')); if (!own || l) return; firstDay(done);
}
/* what to do next, once the guide is over or skipped */
const nextDeep = () => sortB().find(x => kind(x) === 'deep' && !task(x.t) && x.e > S.now + .25); // the first one that is still ahead
function firstDay(done) { const d = nextDeep(); if (page?.geometry().whole) page.look(d ? d.s : S.now); hint(d ? `<b>${done ? 'That’s all you need today.' : 'Your day is ready.'}</b> Tap <b>${esc(nameOf(d))}</b> and choose what you’ll work on.` : S.who && S.boxes.length ? `<b>${done ? 'That’s all you need today.' : 'Your days are ready.'}</b> Today’s deep sessions have passed. The arrow at the top opens tomorrow.` : `<b>${done ? 'That’s all you need today.' : 'The page is yours.'}</b> Give your next hours a job, hardest work first.`); }
const ready = use => hint(use ? '<b>This is your day.</b> See how you change it, and what happens while you work.' : '<b>An empty page.</b> See how you fill it, and what happens while you work.', ['Show me', startTour], 'Not now', () => firstDay());

/* ---------- hints: each once, when you first meet something, and never two in a row ---------- */
let hinting = false, hinted = [], lastHint = false, wantsExact = false;
const HINTS = {
  'week.plan': ['<b>These are your seven days.</b> The more work a day has, the lower it hangs. Too full? Keep still on a box and carry it to another day.', 'week'],
  'month.plan': ['<b>This is your month, box by box.</b> Glide over the days to read them, and tap one to open it.', 'month'],
  'today.todo': ['<b>Small things wait here,</b> so they can’t interrupt you. They come up in your breaks, and never in deep work.', 'todo'],
  'today.journal': ['<b>This is what really happened,</b> next to what you planned. It fills by itself when you answer the bubble and end a box.', 'journal'],
  'stats.compare': ['<b>Your deep hours are counted here,</b> and only on this phone. From your second day on, you can compare.', 'stats'],
  exact: ['<b>There’s a quicker way to an exact time.</b> While you’re planning, keep still on an hour. It opens into quarters, then into 5 minutes.', 'exact']
};
const firstTime = on => { hinting = on; if (on) store('dw-hints', '1'); }, lessonOf = k => LFLAT.find(l => l[1][0] === k);
function hint(html, go_, no = 'Got it', onNo) {
  const had = !hintBox.hidden; hintBox.innerHTML = `<p>${html}</p><div class="row"><button class="btn" data-n="no">${no}</button>${go_ ? `<button class="btn go" data-n="go">${go_[0]}</button>` : ''}</div>`; hintBox.hidden = false; hintBox.inert = false; app.style.setProperty('--hh', hintBox.offsetHeight + 10 + 'px'); lastHint = true;
  hintBox.onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (!n) return; if (n === 'no' && onNo) return onNo(); unhint(); if (n === 'go') go_[1](); }; hintBox.getAnimations?.().forEach(a => a.cancel()); had ? roll(hintBox.firstChild) : mv(hintBox, [{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], 460, '--move'); Light.still(); Light.hour(S.now); Light.to(...corner());
}
const corner = () => [hintBox.offsetLeft + 26, hintBox.offsetTop + 1]; // the light comes along and stands on the card's corner
function unhint() { if (hintBox.hidden || hintBox.inert) return; hintBox.inert = true; if (S.tour < 0 && !telling()) Light.home($('.head [data-m=help]')); app.style.setProperty('--hh', '0px'); mv(hintBox, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.97)' }], 190, null).then(() => { if (hintBox.inert) hintBox.hidden = true; }); }
function meet(k) { // true when a hint came
  if (!hinting || S.tour >= 0 || welcome.classList.contains('on')) return false; if (lastHint) { lastHint = false; return false; } if (hinted.includes(k) || !HINTS[k]) return false; hinted.push(k); store('dw-seen', hinted.join()); const [t, l] = HINTS[k]; hint(t, ['Show me', () => startLesson(lessonOf(l))]); return true;
}
app.addEventListener('click', e => { // caught on the way down, because a small tab is drawn anew once it's pressed
  if (e.target.closest('#tabs button,#subs button')) { unhint(); setTimeout(() => {
    const k = S.tab + '.' + S.sub[S.tab]; if (stash && S.tour < 0) { if (!stash.told) { stash.told = true; hint('<b>This is sample data.</b> Your own day is kept as you left it.', ['Back to my day', comeHome], 'Stay here'); } return; }
    later_(() => { if (S.tab + '.' + S.sub[S.tab] === k) meet(k); }); }); }
  if (e.target.closest('#sheet [data-a=s]')) wantsExact = true; if (wantsExact && e.target.closest('#sheet [data-a=ok],#scrim')) { wantsExact = false; later_(() => { if (!sheetOpen() && S.tab === 'today') meet('exact'); }); }
}, true);
const later_ = fn => setTimeout(fn, calm() ? 30 : 620);
pane.addEventListener('pointerdown', () => { hintBox.classList.add('away'); if (!hintBox.hidden) Light.dim(true); }); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { hintBox.classList.remove('away'); Light.dim(false); }); // it never covers what the finger is doing
/* every lesson, to pick from */
function lessons() { openSheet(top_('Lessons', 'Short ones. You practise on a sample day') + LESSONS.map(([h, l]) => `<h3 class="g-h">${h}</h3><div class="stack g-l">${l.map(q => `<button class="opt" data-a="le" data-i="${LFLAT.indexOf(q)}">${q[0]}</button>`).join('')}</div>`).join(''), { le: x => { const l = LFLAT[x.dataset.i]; closeSheet(); startLesson(l); } }); }
const hello = () => FirstDay.hello();
function lookAround() { store('dw-tour', '1'); store('dw-start', '1'); firstTime(true); own = false; reset(); toast('This is sample data. Double tap any empty line to start a box.'); }
