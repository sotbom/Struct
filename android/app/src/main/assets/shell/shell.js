/* Runs before the prototype's own scripts, so the prototype's files stay as they are. It gives the page
   the phone's real vibration, tells the app which background to put behind the bars, answers Back, and hands the day to the bubble. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { Shell.buzz([].concat(p).join()); return true; } });

  // the only way to the internet that the page's own rules can't close
  for (const k of ['RTCPeerConnection', 'webkitRTCPeerConnection']) delete window[k];

  const shown = n => !!n && n.classList.contains('on') && !n.inert;
  const visible = n => !!n && getComputedStyle(n).visibility === 'visible';
  const backToScrolling = () => [...document.querySelectorAll('#pane button')].find(b => /Back to scrolling/.test(b.textContent) && b.getClientRects().length && visible(b));

  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  /* Back goes one step back in whatever is on top. true: something closed. false: nothing left to close, so the
     app steps aside and keeps its state */
  window.shellBack = () => {
    const other = $('#other'), card = $('#card'), ask = $('#ask'), sheet = $('#sheet');
    if (shown($('#rout'))) { escape(); return true; }
    if (shown($('#welcome'))) { if (!visible($('.w-top', $('#welcome')))) return false; escape(); return true; }
    if (shown(ask)) { ($('[data-q=back]:not([disabled])', ask) ?? $('[data-q=x]', ask))?.click(); return true; }
    if (shown($('#fold'))) { $('#fold').click(); return true; }
    if (shown(other)) {
      if (shown(card)) { const x = $('[data-a=x],[data-a=no]', card); x?.click(); return !!x; }
      if (I.size === 'ask') { isleTo('small'); return true; } leave('', 'plan'); return true;
    }
    if (shown(sheet)) { const x = $('[data-a=x]', sheet); x ? x.click() : escape(); return true; }
    const b = backToScrolling(); if (b) { b.click(); return true; }
    if ($('#app').classList.contains('touring')) return false;
    const tab = $('#tabs [aria-current=page]'); if (tab && tab.dataset.t !== 'today') { $('#tabs [data-t=today]').click(); return true; }
    return false;
  };

  /* The pages may be newer than the app. They say once that they opened well, or what went wrong, and then the app goes back to the ones before */
  let fine = false, first_ = ''; const made = () => JSON.stringify([S.plan, S.acts.filter(a => !a.said), S.lines, S.todos, S.who, TASKS.length, S.tab === 'today']);
  addEventListener('error', e => { if (!fine) Shell.broken(String(e.message || `${e.target?.src || e.target?.href || 'a file'} is missing`)); }, true);
  addEventListener('load', () => setTimeout(() => {
    const ok = typeof S === 'object' && [typeof noteSaid, typeof backNow, typeof isleTo, typeof reset].every(t => t === 'function') && (shown($('#welcome')) || $('#pane')?.childElementCount > 0);
    if (!ok) return Shell.broken('The page stayed empty.'); fine = true; first_ = made(); Shell.opened();
  }, 700));
  let hands = 0; for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { hands = performance.now(); }, true);
  /* may the page be opened anew? free: nothing of yours would go. yours: there is something. busy: you're in the middle of it */
  window.shellFree = () => !fine || S.tour >= 0 || inHand() || shown($('#rout')) || hands && performance.now() - hands < 1500 ? 'busy' : first_ === made() ? 'free' : 'yours';
  window.shellNew = () => setTimeout(() => toast('The design is updated.'), 500);

  /* the light of the hour, before the page has drawn anything */
  try { const f = JSON.parse(Shell.first() || 'null'); f && localStorage.setItem('dw-sky-last', JSON.stringify([Date.now(), ...f])); } catch {}
  /* The strips behind the phone's own bars go on with the page: the sky and its glow above it, the tabs' color below. A whole screen that lies over the page
     brings its own color. ms: how long the page itself takes to turn */
  const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = c => { dot.clearRect(0, 0, 1, 1); dot.fillStyle = c; dot.fillRect(0, 0, 1, 1); return [...dot.getImageData(0, 0, 1, 1).data.slice(0, 3)]; };
  let lit = '', later_ = 0; const light = window.shellLight = () => { cancelAnimationFrame(later_); later_ = requestAnimationFrame(() => {
    if (typeof SKY === 'undefined' || !SKY.on || !SKY.li) { const c = rgb(getComputedStyle($('#app')).backgroundColor), k = JSON.stringify({ top: c, low: c }); if (k !== lit) Shell.look(lit = k); return; }
    if (document.documentElement.dataset.look !== (SKY.li.dark ? 'dark' : 'light')) return; // half way into a turn. It comes back once the page has its new colors
    const over = [...document.querySelectorAll('.full.on:not(.clear),#other.on')].filter(n => !n.inert).at(-1), g = SKY.ray, li = SKY.li, s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n), low = rgb(over ? getComputedStyle(over).backgroundColor : getComputedStyle($('#tabs')).backgroundColor), d = $('#dome');
    const k = JSON.stringify({ top: over ? low : li.c.sky, low, ...(over ? {} : { g: g.c, gc: rgb(`rgb(${v('--gc')})`), gw: rgb(`rgb(${v('--gw')})`), o: +v('--go'), y: g.y, w: d.clientWidth, h: d.clientHeight }), ms: SKY.busy ? SKY.turn : 240 }); if (k.replace(/"ms".*/, '') === lit.replace(/"ms".*/, '')) return; Shell.look(lit = k); }); };

  addEventListener('DOMContentLoaded', () => {
    const app = $('#app'), look = light, plan = () => Shell.planning(!!$('#pane .armed'));
    look(); plan();
    const scrim = $('#scrim'), sheet = $('#sheet'); let dim_ = 0; new MutationObserver(() => { const o = +scrim.style.opacity || 0; if (o !== dim_) Shell.dim(dim_ = o, ...rgb(getComputedStyle(sheet).backgroundColor)); }).observe(scrim, { attributes: true, attributeFilter: ['style'] }); // a sheet darkens the page, so the strips go along
    new MutationObserver(look).observe(document.documentElement, { attributes: true }); for (const n of document.querySelectorAll('.full,#other')) new MutationObserver(look).observe(n, { attributes: true, attributeFilter: ['class', 'inert'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(look));
    new MutationObserver(plan).observe($('#pane'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- the bubble ----------
     The bubble lives in the app, outside this page. It gets a copy of the coming days: only names, times and colors, kept on the phone. The page itself
     still saves nothing, so after a restart it can show another day than the bubble follows. Then the bubble keeps your earlier plan until you say otherwise */
  const AHEAD = 7, iso = n => { const [d, m, y] = dm(n); return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }, m2 = h => Math.round(h * 6000) / 100, mine = () => own && live && S.tour < 0;
  /* for the checkbox: which prayer it is, when its time ends, and how long you usually pray */
  const pray_ = (b, n) => ({ q: b.key, o: m2(b.extra ? endsAt(salahs().find(p => p.key === b.key) || b) : n === TODAY ? endsAt(b) : endsAt(b, n, (S.plan[n] || blankDay(n)).filter(p => p.k === 'pray' && !p.extra).sort((p, q) => p.s - q.s))), l: S.who.len?.[ofK(b)] || LENS[ofK(b)], ...(b.extra ? { x: 1 } : {}) });
  const copy = () => {
    const days = {}; for (let n = TODAY; n < TODAY + AHEAD; n++) days[iso(n)] = (n in S.plan ? S.plan[n] : blankDay(n)).filter(b => b.e > b.s).map(b => ({ s: m2(b.s), e: m2(b.e), i: b.id, n: nameOf(b), k: kind(b), c: hueB(b), f: +!!fixed_(b), ...(b.from ? { from: b.from } : {}), ...(b.k === 'pray' ? { a: m2(b.at), w: S.who.walk, ...(boxOn() ? pray_(b, n) : {}) } : {}) })).sort((a, b) => a.s - b.s);
    if (boxOn() && S.night) days[iso(TODAY)]?.unshift({ s: m2(S.night.s), e: m2(S.night.e), i: 'night', n: S.night.n, k: 'pray', c: '', f: 1, a: m2(S.night.at), w: 0, q: 'I0', o: m2(endsAt(S.night)) });
    return { box: +boxOn(), chime: +(S.who?.chime !== false), days, tasks: TASKS.filter(t => !t.rest).map(t => ({ id: t.id, n: t.n, c: hue(t), d: +!!t.deep, m: +!!t.mine })) };
  };
  const seen = (c, d) => JSON.stringify((c.days[d] || []).filter(b => b.i !== 'night' && (d !== iso(TODAY) || b.e > S.now * 60)).map(b => [b.s, b.e, b.n, b.k])), differ = (a, b) => Object.keys(a.days).some(d => d >= iso(TODAY) && b.days[d] && seen(a, d) !== seen(b, d));
  let base = null, held = null, said = '', sun = '', told_ = false;
  const bar = on => { let n = $('#keep'); if (!on) return n?.remove(); if (n) return; n = document.createElement('div'); n.id = 'keep'; n.setAttribute('role', 'status'); n.innerHTML = '<span>The bubble follows the plan you had before Struct closed.</span><button>Use this page</button>'; $('#ex').after(n); $('button', n).onclick = () => { follow(); toast('The bubble follows this page now.'); }; };
  const follow = () => { held = null; bar(false); base = copy(); send(base); };
  /* What the bubble changed comes back here: a tick, a prayer that ended early, the task that goes on. turn counts these changes. A copy of the day with an
     older count is refused, so the page never undoes what you did on the bubble */
  let turn = null; const send = c => Shell.day(JSON.stringify({ ...c, turn })), T_ = (o, k) => Object.fromEntries(Object.entries(o || {}).map(([a, v]) => [a, k(v)]));
  window.shellTicks = () => { if (turn === null || !mine() || !boxOn()) return; const later = {}; for (const p of salahs()) if (S.later[p.id] != null) later[p.key] = m2(S.later[p.id]); Shell.ticked(JSON.stringify({ turn, day: iso(TODAY), ticks: T_(S.ticks, m2), later, ...(S.remind ? { remind: { key: S.remind.key, at: m2(S.remind.at) } } : {}) })); };
  function ticksIn() {
    let o = null, d = null; try { o = JSON.parse(Shell.ticks() || 'null'); d = JSON.parse(Shell.held() || 'null'); } catch {} if (!boxOn()) return;
    const n = d?.days?.[iso(TODAY)]?.find(b => b.q === 'I0'); if (n && !S.night) S.night = { id: 'night', key: 'I0', k: 'pray', n: n.n, s: n.s / 60, e: n.e / 60, at: n.a / 60 };
    if (!o) return; const old = o.day === iso(TODAY - 1); if (!old && o.day !== iso(TODAY)) return; const t = {}, r = o.remind, keys = m => old ? (m?.I != null ? { I0: m.I - 1440 } : {}) : m || {};
    Object.assign(t, T_(keys(o.ticks), v => v / 60)); S.ticks = t; S.later = {}; for (const [k, v] of Object.entries(keys(o.later))) { const p = salahs().find(q => q.key === k); if (p) S.later[p.id] = v / 60; }
    S.remind = r && (!old || r.key === 'I') ? { key: old ? 'I0' : r.key, at: r.at / 60 - (old ? 24 : 0) } : null;
    for (const p of salahs()) { const x = S.ticks[p.key] ?? S.later[p.id]; if (x != null && x >= p.s && x < p.e - 1 / 60) p.e = Math.max(p.s + 5e-7, min_(x)); } // done early, so its time ended there
  }
  function boxesIn() {
    let l = null; try { l = JSON.parse(Shell.held() || 'null')?.days?.[iso(TODAY)]; } catch {} const own_l = S.plan[TODAY]; if (!l || !own_l) return; const by = new Map(own_l.map(b => [b.id, b])), near = (a, b) => Math.abs(a - b) < 1e-3;
    const out = l.filter(x => x.q !== 'I0').map(x => { const s = x.s / 60, e = x.e / 60; let b = by.get(x.i); const f = by.get(x.from);
      if (!b) { b = x.k === 'pray' ? put_(s, e, 'away', 0, { n: x.n, k: 'pray', key: x.q, at: s, extra: 1, fix: 1 }) : f ? put_(s, e, f.t, f.deep, { from: f.id, ...(x.p ? { part: 1 } : {}), ...own_(f) }) : x.t === 'break' ? put_(s, e, 'break') : (t => put_(s, e, t.id, t.deep))(task(x.t) || TASKS.find(t => t.n === x.n) || addTask(x.n, null, x.k === 'deep')); b.id = x.i; }
      else { if (!near(b.s, s)) b.s = s; if (!near(b.e, e)) b.e = Math.max(e, s + 5e-7); if (x.p === 0) b.part = 0; } return b; });
    const gone = own_l.filter(b => !out.includes(b) && b.e - b.s < 1e-3); S.plan[TODAY] = out.concat(gone).sort((a, b) => a.s - b.s);
  }
  function turnIn() { const n = Shell.turned(); if (n === turn || !mine()) return; const first = turn === null; turn = n; ticksIn(); if (!first && !held) { boxesIn(); base = copy(); } if (!inHand()) again(); }
  window.shellTurn = () => { turnIn(); bellsIn(); };
  /* What you answered on an alarm while this page was closed or behind. seq counts the answers, and the app drops those the page has seen */
  function bellsIn() { if (!mine() || typeof alTake !== 'function') return; const l = JSON.parse(Shell.rung()).filter(q => q.seq > (AR.seen || 0)); if (!l.length) return; AR.seen = Math.max(...l.map(q => q.seq)); alTake(l); }
  function feed() {
    if (typeof S === 'undefined') return;
    if (typeof SKY === 'object' && SKY.P) { const k = JSON.stringify({ on: SKY.on, line: SKY.line, lat: SKY.P.lat, lng: SKY.P.lng, still: calm() }); if (k !== sun) Shell.sky(sun = k); } // the bubble works out the light by itself, so it needs only the place
    if (typeof volTell === 'function' && !told_) { told_ = true; volTell(); }
    if (!mine()) return; turnIn(); bellsIn(); const c = copy();
    if (!base) { try { held = JSON.parse(Shell.held() || 'null'); } catch { held = null; } if (held && !(JSON.parse(seen(held, iso(TODAY))).length && differ(held, c))) held = null; base = c; } // the first look after the page opened
    if (held && !differ(held, c)) held = null;
    if (held && differ(base, c)) { const was = held; follow(); toast('The bubble follows this page now.', () => { held = was; base = copy(); send(was); bar(true); }); } // you changed the day here, so this one counts
    bar(!!held); base = c; if (!held) send(c);
    const a = Shell.answers(); if (!held && (a !== said || a !== '[]')) { said = a; noteSaid(JSON.parse(a)); }
    first();
  }
  let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(feed, 250); };
  for (const t of ['click', 'pointerup', 'touchend', 'keyup', 'change']) addEventListener(t, later, true);
  addEventListener('visibilitychange', () => { if (!document.hidden) { steps(); later(); } }); addEventListener('DOMContentLoaded', () => setTimeout(feed, 600)); setInterval(() => { if (!document.hidden) feed(); }, 5000);
  window.shellSaid = later; window.shellPrayed = () => { if (!held && mine() && prayerOn()) { backNow(); later(); } }; window.shellNow = () => { if (mine()) go('today', 'now'); };

  /* its switches, in the menu and once by itself */
  const heard = n => { const w = Shell.hear(n); if (w) toast(`It’s on. You can’t hear it now, because ${w.replace(' was ', ' is ').replace('you were', 'you’re')}.`); }; addEventListener('click', e => { if (e.target.closest?.('[data-a=chm]') && S.who?.chime !== false) heard('salah'); }); // the reminder's own switch stands with the Salah times
  let up = false; const state = () => JSON.parse(Shell.bubble());
  const steps = window.shellSteps = () => { if (up && sheetOpen() && $('#sheet .bub')) bubbleSheet(); };
  function bubbleSheet() {
    const q = state(), ok = q.steps.filter(s => s.id !== 'quiet').every(s => s.on !== false); up = true;
    openSheet(top_('The bubble', 'Your running task and the time left, over any app', '') + `<div class="stack bub">${q.steps.map(s => `<div class="row sp"><span class="f">${s.name}${s.on ? '' : `<small style="display:block">${s.about}</small>`}</span>${s.on ? '<b class="pill" style="background:none;display:grid;place-items:center" aria-label="On">✓</b>' : `<button class="pill" data-a="al" data-v="${s.id}">${s.on === null ? 'Open' : 'Allow'}</button>`}</div>`).join('')}${q.on ? swRow('Task sounds', 'When a task ends or begins. A silent phone stays silent', 'snd', q.sounds) : ''}${q.on && q.sounds && typeof volRow === 'function' ? volRow('ta', 'How loud they are') : ''}</div>
      <div class="row" style="margin-top:18px">${q.on ? '<button class="btn f" data-a="off">Switch off</button>' : ''}<button class="btn f${q.on ? '' : ''}" data-a="ex">Show me</button>${q.on ? '' : '<button class="btn go f" data-a="on">Switch on</button>'}</div>${q.on && ok ? '' : `<p class="s" style="margin:12px 2px 0">${q.on ? 'It’s on, and works fully once these are allowed.' : 'It opens when a task begins, and moves to your notifications when you swipe it.'}</p>`}`, {
      al: x => Shell.allow(x.dataset.v), snd: x => { const on = !state().sounds; Shell.sounds(on); setTimeout(bubbleSheet, 60); if (on) heard('end_deep'); }, on: () => { Shell.turn(true); feed(); setTimeout(() => { const s = state().steps[0]; bubbleSheet(); if (!s.on) Shell.allow('over'); }, 150); }, off: () => { Shell.turn(false); setTimeout(bubbleSheet, 150); },
      ex: () => { if (!state().steps[0].on) return Shell.allow('over'); closeSheet(); Shell.example('task'); toast('An example, for two minutes. Swipe it up, or tap it.'); }, bye: () => { up = false; } }); if (typeof volWire === 'function') volWire($('#sheet'), bubbleSheet);
  }
  window.bubbleRow = () => { const q = state(), no = q.on && q.steps.some(s => s.on === false); return `<div class="row sp" style="margin-top:8px"><span class="f">Bubble${no ? '<small style="display:block">Something is still to allow</small>' : ''}</span><button class="pill" data-a="bub">${q.on ? 'On' : 'Set up'}</button></div>`; };
  window.bubbleActs = { bub: bubbleSheet };

  /* ---------- alarms: the app rings them. Here is whether they can be trusted ---------- */
  addEventListener('DOMContentLoaded', () => { if (typeof asPlay === 'function') { window.asPlay = k => { if (AR.sound) Shell.hear(k); }; window.asStop = () => Shell.hush(); } }); // the page's scripts come after this one
  const need = q => q.steps.filter(s => s.on === false), trusts = () => JSON.parse(Shell.trust()), hhmm = ms => { const d = new Date(ms); return clock(d.getHours() + d.getMinutes() / 60); };
  window.shellTrustNote = () => { const l = need(trusts()); return l.length ? `<b style="font-weight:600;color:var(--time)">${l.length === 1 ? esc(l[0].name) + ' is' : l.length + ' things are'} still to allow</b>` : ''; };
  let open_ = false, seenLog = false;
  window.shellTrust = () => {
    const q = trusts(), t = q.test, soon = q.soon > Date.now(), w = S.alarms.filter(a => a.on && a.k === 'wake').map(a => Alarms.next(a, alNow(), AC)).filter(Boolean).sort((a, b) => a.t - b.t)[0], at = w && (Math.round(w.t) + 10) % AD, was = +(store('dw-clockat') ?? -1), moved = w && was >= 0 ? Math.abs(at - was) : 0; open_ = true;
    openSheet(top_('Will it ring?', need(q).length ? 'Allow these, then try it once' : 'Try it once, with your phone locked', 'Close') + `<div class="stack bub tru">${q.steps.map(s => `<div class="row sp"><span class="f">${s.name}${s.on ? '' : `<small style="display:block">${s.about}</small>`}</span>${s.on ? '<b class="pill" style="background:none;display:grid;place-items:center" aria-label="On">✓</b>' : `<button class="pill" data-a="al" data-v="${s.id}">${s.on === null ? 'Open' : s.id === 'volume' ? 'Turn up' : 'Allow'}</button>`}</div>`).join('')}</div>
      <h3 class="gh" style="margin-top:18px"><b>A real test</b></h3><p style="margin:4px 0 10px">${soon ? `It rings at ${hhmm(q.soon)}. Lock your phone now and put it down.` : t ? `The last test rang ${t.late < 5000 ? 'on time' : Math.round(t.late / 1000) + ' seconds late'}, at ${hhmm(t.at)}${t.locked ? ', with your phone locked' : '. Your phone wasn’t locked, so try it once more'}.${t.mute ? ` It made no sound: ${esc(t.mute)}.` : ''}` : 'It rings in one minute. Lock your phone and put it down. It should light up and knock by itself.'}</p><button class="btn${t || soon ? '' : ' go'} wide" data-a="try">${soon ? 'Start again' : 'Ring in one minute'}</button><div style="height:16px"></div>${typeof volRow === 'function' ? volRow('al', 'How loud alarms are') : ''}
      ${w ? `<h3 class="gh" style="margin-top:20px"><b>A second one, to be safe</b></h3><p style="margin:4px 0 10px">${moved >= 10 ? `The one in your phone’s Clock stands at ${alClock(was)}, but ${alClock(at)} would fit now.` : was >= 0 ? `You set one in your phone’s Clock at ${alClock(was)}. It stays at that time.` : `Until this has woken you for some mornings, keep one in your phone’s own Clock, ten minutes later. It stays at that time, so it doesn’t move with Fajr.`}</p><button class="btn wide" data-a="clk">Set ${alClock(at)} in my Clock</button>` : ''}
      ${q.log.length ? `<h3 class="gh" style="margin-top:20px"><b>What happened</b></h3><div class="stack">${q.log.map(([a, b]) => `<p style="margin:0"><b style="font-weight:600">${esc(a)}</b><br><span class="s">${esc(b)}</span></p>`).join('')}</div>` : ''}`, {
      al: x => { Shell.allow(x.dataset.v); if (x.dataset.v === 'volume') setTimeout(shellTrust, 500); }, try: () => { Shell.tryWake(); setTimeout(shellTrust, 200); }, clk: () => { store('dw-clockat', at); Shell.inClock(Math.floor(at / 60), at % 60, w.a.n); }, bye: () => { open_ = false; if (S.sub.today === 'alarms' && S.tab === 'today' && !inHand()) again(); } }); if (typeof volWire === 'function') volWire($('#sheet'), shellTrust);
  };
  window.shellNoClock = () => toast('Your phone’s Clock didn’t open. Set it there by hand.');
  addEventListener('visibilitychange', () => { if (!document.hidden && open_ && sheetOpen() && $('#sheet .tru')) shellTrust(); });
  function first() { if (typeof SKY === 'object' && SKY.on && (!SKY.told || performance.now() - (SKY.toldAt ?? -1e6) < 45e3) || state().asked || S.tab !== 'today' || !S.boxes.some(b => b.k !== 'pray') || sheetOpen() || inHand() || !$('#hint').hidden || !$('#coach').hidden) return; Shell.seen(); bubbleSheet(); }
})();
