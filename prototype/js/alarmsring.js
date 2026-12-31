/* ---------- alarms: how they call ----------
   A wake-up fills the screen. Everything else comes in the one bubble, with its own answers. In the installed app Kotlin does both, by the same rules */
const AR = { on: null, wait: [], T: 0, stop: null, sound: true, vol: 1 };

/* ---------- the sound: files made of dry wood ---------- */
const AS = { ctx: null, buf: {}, src: null };
const asCtx = () => { AS.ctx ??= new (globalThis.AudioContext || webkitAudioContext)(); if (AS.ctx.state === 'suspended') AS.ctx.resume?.(); return AS.ctx; };
async function asLoad(k) { if (AS.buf[k]) return AS.buf[k]; const b = await (await fetch(`sound/${k}.mp3`)).arrayBuffer(); return AS.buf[k] = await asCtx().decodeAudioData(b); }
function asPlay(k, loop) { asStop(); if (!AR.sound) return; const me = AS.me = {}; asLoad(k).then(b => { if (AS.me !== me) return; const c = asCtx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = !!loop; s.connect(g).connect(c.destination); s.start(); AS.src = [s, g]; }).catch(() => {}); }
function asStop(slow = .25) { AS.me = null; const q = AS.src; AS.src = null; if (!q) return; const c = AS.ctx, [s, g] = q; try { g.gain.setValueAtTime(1, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + slow); s.stop(c.currentTime + slow + .02); } catch {} }
app.addEventListener('pointerdown', () => { try { asCtx(); } catch {} }, true);

/* ---------- waking up ----------
   The sky of that very minute, tonight's real moon while it's dark, and the light of dawn that comes up slowly from below. The time, what it is for, and how long
   there is. Up is a press that you hold, so a sleeping thumb can't do it */
const riseEl = el('<section class="full" id="rise" aria-label="Alarm"></section>'); $('#welcome').before(riseEl); riseEl.inert = true;
const wakeSub = (q, now) => { const a = q.a, T = AC.salah && AC.times(q.n), left = q.end - now, o = q.n * AD; if (a.at[q.i].a === 'third') return `Fajr begins at ${alClock(T ? o + Math.ceil(T.F) : q.end)}. You have ${alLen(left)}.`; if (T && now < o + T.S && now >= o + T.F - 1) return `The sun rises at ${alClock(o + Math.ceil(T.S))}. You have ${alLen(o + T.S - now)} for Fajr.`; if (T && now < o + T.F) return `Fajr begins at ${alClock(o + Math.ceil(T.F))}, in ${alLen(o + Math.ceil(T.F) - now)}.`; const b = AC.boxes(q.n).find(b => b.s >= now && b.k !== 'pray'); return b ? `${b.n} begins at ${alClock(b.s)}.` : ''; };
function moonSvg(n) { const m = Sun.moon(n, alPlace(), zone(n)); return `<svg class="amoon" viewBox="-54 -54 108 108" aria-hidden="true"><defs><filter id="mof" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".8"/></filter><clipPath id="moc"><path d="${Sun.lit(m, 50, 4)}" transform="rotate(${m.turn.toFixed(1)})"/></clipPath></defs><circle r="50" fill="#131a3b" stroke="#8f9ac4" stroke-opacity=".4"/>${m.dark ? '' : `<path d="${Sun.lit(m, 50, 4)}" transform="rotate(${m.turn.toFixed(1)})" fill="#dfe4f4" filter="url(#mof)"/><g clip-path="url(#moc)" fill="#1b2145" opacity=".17"><g transform="rotate(${m.lean.toFixed(1)})"><ellipse cx="-14" cy="-20" rx="15" ry="12"/><ellipse cx="13" cy="-14" rx="11" ry="9"/><ellipse cx="21" cy="1" rx="10" ry="8"/><ellipse cx="-22" cy="8" rx="11" ry="14"/><circle cx="27" cy="-6" r="6"/></g></g>`}</svg>`; }
function ringWake(q, o = {}) {
  const now = q.t, n = alDay(now), P = alPlace(), z = zone(n), h = (now - n * AD) / 60, high = Sun.high(n, h, P, z), night = high < -.8, L = Sun.light(n, h, P, z), c = k => Sun.hex(L.c[k]), done = o.done || (() => {}), me = AR.on = { q };
  const l = Alarms.later(q.a, now, q.end), dawn = night && high > -20 && h < 12; riseEl.style.cssText = `--a:${night ? c('sky') : c('sky')};--b:${night ? '#0b1020' : c('sky2')};--in:${night ? '#fff' : c('ink')};--mu:${night ? '#ced6ec' : c('mute')};--ds:${night ? '#fff' : c('ink')};--di:${night ? '#111733' : c('sky2')}`; riseEl.className = `full on${night ? ' night' : ''}${dawn ? ' dawn' : ''}`; riseEl.inert = false;
  riseEl.innerHTML = `<i class="hz"></i><i class="veil"></i>${night && (q.a.at[q.i].a === 'third' || !dawn || Sun.moonUp(n, h, P, z) > .3) ? moonSvg(h < 12 ? n - 1 : n) : ''}<div class="awt"><small>${FULL[wd(n)]}</small><b class="num">${alClock(now)}</b><h2>${esc(q.a.n)}</h2><p>${esc(wakeSub(q, now))}</p></div>
    <div class="awb">${l.length ? `<div class="row">${l.map(m => `<button class="lt" data-w="${m}">${m} more min</button>`).join('')}</div><p class="s">The last one is at ${alClock(q.end - 5)}.</p>` : `<p class="s">There’s no time left for later.</p>`}<button class="upb" data-own aria-label="Hold to say that you’re up"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55"/><circle class="prg" cx="60" cy="60" r="55" pathLength="100"/></svg><span>Hold<br>I’m up</span></button></div>`;
  slide(riseEl, {}, { from: { o: 0 } }); mv($('.awt', riseEl), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 700, '--settle', 120); asPlay('wake', true); hum([20, 400, 20]);
  const close = r => { if (AR.on !== me) return; AR.on = null; asStop(.5); riseEl.inert = true; done(r); };
  const gone = () => slide(riseEl, { o: 0 }).then(ok => { if (ok && riseEl.inert) riseEl.classList.remove('on'); });
  $$('.lt', riseEl).forEach(b => b.onclick = () => { hum(12); const m = +b.dataset.w, t = now + m; $('.awt b', riseEl).textContent = alClock(t); roll($('.awt b', riseEl)); $('.awt p', riseEl).textContent = `It knocks again at ${alClock(t)}.`; roll($('.awt p', riseEl)); mv($('.awb', riseEl), [{ opacity: 1 }, { opacity: 0 }], 200, null); $('.awb', riseEl).style.opacity = 0; close({ how: 'later', m }); setTimeout(gone, 1500); });
  const up = $('.upb', riseEl), pr = $('.prg', up); let an = null, t0 = 0; const HOLD = calm() ? 900 : 1100;
  const start = e => { if (an || riseEl.inert) return; e?.preventDefault?.(); up.classList.add('held'); try { up.setPointerCapture(e.pointerId); } catch {} hum(10); t0 = performance.now(); an = pr.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: HOLD, fill: 'both' }); an.onfinish = () => { an = null; up.classList.remove('held'); hum([20, 40, 30]); morning(); }; };
  const end = () => { if (!an) return; const p = Math.min(1, (performance.now() - t0) / HOLD); an.cancel(); an = null; up.classList.remove('held'); mv(pr, [{ strokeDashoffset: 100 - p * 100 }, { strokeDashoffset: 100 }], 300, '--settle'); const s = $('span', up); s.innerHTML = 'Keep<br>holding'; roll(s); setTimeout(() => { if (s.isConnected && !an) { s.innerHTML = 'Hold<br>I’m up'; roll(s); } }, 1400); };
  up.onpointerdown = start; up.onpointerup = up.onpointercancel = end; up.oncontextmenu = e => e.preventDefault(); up.onkeydown = e => { if (['Enter', ' '].includes(e.key) && !e.repeat) start(e); }; up.onkeyup = end;
  function morning() { // up: the light is there, and what comes first
    const l = AC.boxes(n).filter(b => b.e > now + 5).slice(0, 3); riseEl.classList.add('morn'); close({ how: 'done' }); const w = $('.awt', riseEl), b = $('.awb', riseEl);
    turn(w, () => { w.innerHTML = `<small>${FULL[wd(n)]}</small><b class="num">${alClock(now)}</b><h2>${q.a.at[q.i].a === 'third' ? 'The night is yours' : 'Good morning'}</h2><ul>${l.map(b => `<li><b class="num">${alClock(Math.max(b.s, now))}</b>${esc(b.n)}</li>`).join('')}</ul>`; }); mv(b, [{ opacity: 1 }, { opacity: 0 }], 200, null).then(() => { b.innerHTML = '<button class="lt go">Done</button>'; $('button', b).onclick = () => { riseEl.inert = true; gone(); }; mv(b, [{ opacity: 0 }, { opacity: 1 }], 300, null); riseEl.inert = false; });
  }
  return me;
}

/* ---------- in the bubble ---------- */
const ring_ = on => `<i class="ar${on ? ' on' : ''}">${TICK}</i>`, B_ = (f, t, c = '', v = '') => `<button data-f="al-${f}" data-v="${v}" class="${c}">${t}</button>`;
/* what the bubble says. More than one that waited for the same moment come together, as one short list */
function alFace(l, now) {
  const q = l[0], a = q.a, many = l.length > 1, g = a.k === 'ready' ? Alarms.goal(a, q.i, q.n, AC) : null, own_ = a.list?.length ? a.list : null, st = AR.on?.did || {}, W = q.why?.how === 'after' ? `Waited until ${q.why.n} was over` : q.why ? `Early, because ${q.why.n} comes next` : '';
  const rows = many ? l.map((x, i) => [x.a.n, st[i]]) : own_ ? own_.map((t, i) => [t, st['l' + i]]) : [], z = S.now + (q.end - now) / 60;
  return { al: l, b: { id: 'al', n: ' ', c: KW[a.k][1] }, k: 'alarm', name: many ? `${l.length} things waited` : a.n, over: many ? `${q.why?.n || 'Deep work'} is over` : W || (a.k === 'habit' ? 'A habit of yours' : `Set for ${alClock(q.t0)}`), about: g ? `${g.n[0].toUpperCase() + g.n.slice(1)} at ${alClock(g.t)}.` : a.k === 'habit' && !many ? (Alarms.times(a) ? `${Alarms.times(a)} times so far.` : 'The first time.') : '', then: '', from: S.now, until: g ? S.now + (g.t - now) / 60 : z, still: !g, tm: alClock(q.t),
    an: (rows.length ? `<div class="arw w">${rows.map(([t, on], i) => `<button data-f="al-row" data-v="${i}" aria-pressed="${!!on}">${ring_(on)}<span>${esc(t)}</span></button>`).join('')}</div>` : '') + (many ? B_('later', 'Later', 'w') : B_('done', a.k === 'ready' ? 'I’m on it' : 'Done', 'on1') + B_('later', 'Later')) };
}
const laterAn = (q, now) => { const l = Alarms.later(q.a, now, q.end); return `<div class="g3 w">${l.map(m => B_('m', `${m} min`, '', m)).join('')}${Alarms.most(now, q.end) > 5 ? B_('dial', 'Other') : ''}</div>` + B_('back', 'Back') + B_('skip', q.a.k === 'habit' || q.a.days.length ? 'Not this time' : 'Not today'); };
{ const say = isleSay, to = isleTo, away = isleAway, sync = isleSync, now_ = isleNow;
  isleSay = (f, q) => { say(f, q); $('.rde', isle)?.remove(); if (f.ride?.length) $('.wd', isle).append(el(`<div class="rde">${f.ride.map((x, i) => `<button data-f="al-ride" data-v="${i}" aria-pressed="${!!x.on}">${ring_(x.on)}<span>${esc(x.a.n)}</span></button>`).join('')}</div>`)); };
  isleTo = s => { to(s); if (I.f?.al) { clearTimeout(I.z); if (s !== 'small') I.z = setTimeout(() => { if (I.f?.al && I.size === s && !$('.dial', isle)) isleTo('small'); }, 25000); } };
  isleSync = how => { if (I.f?.al && I.size || I.f?.try_) return; sync(how); }; // an alarm keeps the front until it's answered
  isleNow = () => { const f = now_(); if (f && f.k === 'pray' && f.b === blockNow()) f.ride = alRides(f.b); return f; };
  isleAway = () => { const me = I.f?.al && AR.on; if (!me?.l) return away(); const q = me.l[0], m = Alarms.CALL[q.a.k].again; asStop(); AR.on = null; I.size = ''; clearTimeout(I.z); I.y.go(isleTop()); I.x.go(0); isleRun(); me.done(m && me.now + m < q.end && !q.put ? { how: 'later', m, self: 1 } : { how: 'miss' }); }; // swiped away is no answer: an errand comes once more, a habit just goes
  for (const k of ['row', 'done', 'back', 'skip', 'later', 'm', 'dial', 'set', 'ride', 'shut', 'hold']) ISLE['al-' + k] = b => alSaid(k, b.dataset.v, b); }
/* the habits that go with this Salah. A tick here is kept like any other, and a second tap takes it back */
const alRides = p => own && live ? S.alarms.filter(a => a.on && Alarms.onDay(a, TODAY)).flatMap(a => a.at.map((s, i) => ({ a, i, s }))).filter(q => q.s.a === p.key && Alarms.rides(q.a, q.s, AC)).map(q => ({ a: q.a, on: Alarms.isDone(q.a, TODAY, q.i), said: on => { on ? alMark(q.a, TODAY, q.i) : q.a.did[TODAY] = q.a.did[TODAY].filter(x => x[0] !== q.i); alKeep(); } })) : [];
const anSay = html => { const n = $('.an', isle); n._h = html; n.innerHTML = html; mv(n, [{ opacity: 0 }, { opacity: 1 }], 240, null); isleTo('ask'); };
function ringBubble(l, o = {}) {
  const me = AR.on = { l, now: l[0].t, did: {}, done: o.done || (() => {}) }, K = Alarms.CALL[l[0].a.k]; other.classList.remove('ask'); isleIn(alFace(l, me.now), 'ask'); const go_ = () => { asPlay(l.length > 1 ? 'errand' : K.sound); hum(l[0].a.k === 'ready' ? [30, 80, 30, 80, 60] : [30, 90, 30]); }; setTimeout(() => AR.on === me && go_(), 420); return me;
}
function alSaid(f, v, b) {
  const me = AR.on; if (f === 'hold') return; if (f === 'shut') return I.f.shut?.(); if (f === 'ride') { const x = I.f.ride[v]; x.on = !x.on; b.setAttribute('aria-pressed', x.on); $('.ar', b).classList.toggle('on', x.on); hum(x.on ? 14 : 6); x.said?.(x.on); return; } if (!me?.l) return; const l = me.l, q = l[0];
  const end = r => { AR.on = null; asStop(); me.done(r); };
  if (f === 'row') { const many = l.length > 1, k = many ? +v : 'l' + v, on = me.did[k] = !me.did[k]; b.setAttribute('aria-pressed', on); $('.ar', b).classList.toggle('on', on); const all = many ? l.length : q.a.list.length; if (Object.values(me.did).filter(Boolean).length === all) { const nm = $('.nm', isle); setTimeout(() => { if (AR.on === me && Object.values(me.did).filter(Boolean).length === all) alDone(me, end, nm); }, 620); } return; }
  if (f === 'done') return alDone(me, end); if (f === 'back') return anSay(I.f.an); if (f === 'skip') return end({ how: 'skip' });
  if (f === 'later') { asStop(); return anSay(laterAn(q, me.now)); } if (f === 'm') return end({ how: 'later', m: +v });
  if (f === 'dial') { const max = Alarms.most(me.now, q.end); anSay(`<div class="dial w" data-f="al-hold"></div>${B_('later', 'Back')}${B_('set', 'Remind me', 'on1')}`); me.dial = new Dial($('.dial', isle), { value: Math.min(25, max), min: 1, max, at: m => `at ${alClock(me.now + m)}` }); return isleTo('ask'); } if (f === 'set') return end({ how: 'later', m: me.dial.value });
}
function alDone(me, end) { const a = me.l[0].a, h = a.k === 'habit'; asStop(); I.f = { ...I.f, an: '' }; $('.an', isle)._h = null; const t = Alarms.times(a) + 1, w = $('.ab', isle), o = $('.ov', isle); o.textContent = 'Done'; roll(o); w.textContent = h ? `${t} time${t > 1 ? 's' : ''} so far.` : a.k === 'ready' ? w.textContent : 'Off your mind.'; roll(w); isle.classList.add('okd'); isleTo('big'); AR.on = null; setTimeout(() => { isle.classList.remove('okd'); end({ how: 'done' }); }, calm() ? 700 : 1500); }

/* ---------- called for real, while the page is open, or tried from its sheet ---------- */
const alMark = (a, n, i, early) => { a.did ??= {}; (a.did[n] ??= []).push([i, Math.round(alNow() - n * AD), early ? 1 : 0]); }, call_ = q => q.a.k === 'wake' ? 1 : 0;
function alCall(l, o = {}) { // one or more at the same moment. Waking up comes first and alone
  quiet_(); const w = l.find(call_); if (w) return ringWake(w, o); const me = ++run; openOther(); setTimeout(() => me === run && ringBubble(l, o), calm() ? 100 : 520);
}
const quiet_ = () => { closeSheet(); AR.on = null; asStop(); };
function alLeave() { AR.on = null; asStop(); ++run; other.inert = true; isleOut(); return sink(other); }
function alTry(a, e) { // from the sheet: exactly as it will come, without changing anything
  const t = e ? e.t : alNow(), q = { a, i: e?.i ?? 0, n: e?.n ?? TODAY, t, t0: e?.t0 ?? t, end: e?.end ?? t + 60, why: e?.why || null, ride: e?.ride }; if (q.ride) return rideTry(q);
  alCall([q], { done: r => { const say = r.how === 'done' ? 'That’s how it comes.' : r.how === 'later' ? `It would come again at ${alClock(t + r.m)}.` : 'Then it leaves you alone until the next one.'; if (a.k === 'wake') { if (r.how === 'later') setTimeout(() => toast(say), 1700); return; } alLeave().then(() => toast(say)); } });
}
function rideTry(q) { // the adhaan's own bubble, with the habit in it
  const p = (S.plan[q.n] || []).find(b => b.k === 'pray' && b.key === q.ride); if (!p) return; quiet_(); const s = S.now, keep = live, me = ++run; openOther(); setTimeout(() => { if (me !== run) return; live = false; S.now = p.s; const f = isleSalah(p); f.try_ = 1; f.an = B_('shut', 'Close', 'w'); f.shut = () => back(); f.ride = [{ a: q.a, on: false, said: on => { if (on) setTimeout(() => me === run && back(), 1500); } }]; isleIn(f); clearTimeout(I.z); I.z = setTimeout(() => {}, 0); hum([60, 120, 60]); }, 520);
  const back = () => { S.now = s; live = keep; alLeave().then(() => { toast('It stands in the adhaan’s bubble, without a sound.'); q.after?.(); }); };
}
/* What the app needs to ring alone, with this page closed: every moment of the next 120 days, worked out by the same rules. n, i: which day and which spot, for
   the answer. t, t0, end, g: minutes after midnight of day d, and g is what you get ready for */
function alHand(days = 120) {
  const far = new Map(), AC_ = Object.create(AC, { boxes: { value: n => S.plan[n] ? AC.boxes(n) : far.get(n) ?? (far.set(n, blankDay(n).map(b => ({ s: Math.round(n * AD + b.s * 60), e: Math.round(n * AD + b.e * 60), n: nameOf(b), k: kind(b), rest: kind(b) === 'rest', key: b.key }))), far.get(n)) } }); // days that aren't open yet have their Salah too
  const out = [], now = alNow(), iso = n => { const [d, m, y] = dm(n); return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
  for (const a of S.alarms) { if (!a.on) continue; if (a.put && a.put.t >= now) out.push({ id: a.id, n: a.put.n, i: a.put.i, d: iso(a.put.n), t: a.put.t - a.put.n * AD, t0: a.put.t - a.put.n * AD, end: Alarms.limit(a, a.put.i, a.put.n, AC_) - a.put.n * AD, put: 1 });
    for (const n of a.days.length ? Array.from({ length: days }, (_, k) => TODAY + k) : [a.date]) { if (!Alarms.onDay(a, n) || a.off?.[n]) continue; a.at.forEach((s, i) => { if (Alarms.isDone(a, n, i) || a.put?.n === n && a.put.i === i) return; const m = Alarms.moment(a, i, n, AC_); if (!m || (m.ride ? m.end : m.t) < now) return; const g = a.k === 'ready' && Alarms.goal(a, i, n, AC_), o = n * AD; out.push({ id: a.id, n, i, d: iso(n), t: m.t - o, t0: m.t0 - o, end: m.end - o, ...(m.ride ? { ride: m.ride } : {}), ...(m.why ? { why: [m.why.how, m.why.n] } : {}), ...(g ? { g: [g.n, g.t - o] } : {}), ...(a.k === 'wake' ? { say: wakeSub({ a, i, n, t: m.t, end: m.end }, m.t) } : {}) }); }); } }
  return { known: store('dw-alarms') !== null, seen: AR.seen || 0, to: iso(TODAY + days), full: S.alarms, alarms: S.alarms.filter(a => a.on).map(a => ({ id: a.id, n: a.n, k: a.k, list: a.list || [], loud: !!a.loud, times: Alarms.times(a) })), moments: out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : x.t - y.t) };
}
/* what was answered in the app while this page was closed: { id, n, i, how: done | later | skip | miss, at, t }. at: minutes after midnight of day n, t: when it comes again */
function alTake(l) { for (const q of l) { const a = S.alarms.find(x => x.id === q.id); if (!a) continue; a.put = null; a.did ??= {}; if (q.how === 'done') { if (!Alarms.isDone(a, q.n, q.i)) (a.did[q.n] ??= []).push([q.i, q.at, q.early ? 1 : 0]); } else if (q.how === 'later') a.put = { i: q.i, n: q.n, t: q.n * AD + q.t }; else if (q.how === 'skip') a.off = { ...a.off, [q.n]: 1 }; } alSweep(); alKeep(); if (S.tab === 'today' && S.sub.today === 'alarms' && !inHand()) again(); }
/* the plan, the routine or the city can change after an alarm was set. Then the moments are worked out again */
const alKey = () => { let k = TODAY + JSON.stringify([S.who, S.alarms]); for (let n = TODAY - 1; n < TODAY + 9; n++) for (const b of S.plan[n] || []) k += `${b.s},${b.e},${b.t},${b.n},${b.k};`; return k; };
setInterval(() => { if (!document.hidden && follows() && own && alKey() !== AR.key) alPlan(); }, 5000);
function alPlan() { // one timer, for the next moment. In the app the phone rings, and this page only tells it when
  clearTimeout(AR.T); if (!follows() || !own) return; AR.key = alKey(); if (globalThis.Shell?.alarms) return Shell.alarms(JSON.stringify(alHand())); const now = alNow(), l = Alarms.coming(S.alarms, now, AC).filter(q => !q.ride); if (!l.length) return; const sec = device(), ms = (l[0].t - now) * 6e4 - sec.getSeconds() * 1000 - sec.getMilliseconds(); AR.T = setTimeout(() => { if (ms > 2e7) return alPlan(); const t = l[0].t, due = l.filter(q => q.t === t); if (AR.on || S.tour >= 0) return setTimeout(alPlan, 30000); alCall(due, { done: r => alAnswer(due, t, r) }); }, Math.max(0, Math.min(2.1e7, ms)));
}
function alAnswer(l, t, r) { for (const q of l) { const a = S.alarms.find(x => x.id === q.a.id); if (!a) continue; a.put = null; if (r.how === 'done') alMark(a, q.n, q.i); else if (r.how === 'later') a.put = { i: q.i, n: q.n, t: t + r.m }; else if (r.how === 'skip') a.off = { ...a.off, [q.n]: 1 }; } if (own && live) store('dw-alarms', JSON.stringify(S.alarms)); setTimeout(alPlan, 61000 - (Date.now() % 60000)); if (l[0].a.k !== 'wake') alLeave().then(() => { if (S.sub.today === 'alarms' && S.tab === 'today') again(); }); }
