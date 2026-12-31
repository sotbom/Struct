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
  const copy = () => {
    const days = {}; for (let n = TODAY; n < TODAY + AHEAD; n++) days[iso(n)] = (n in S.plan ? S.plan[n] : blankDay(n)).filter(b => b.e > b.s).map(b => ({ s: m2(b.s), e: m2(b.e), n: nameOf(b), k: kind(b), c: hueB(b), ...(b.k === 'pray' ? { a: m2(b.at), w: S.who.walk } : {}) })).sort((a, b) => a.s - b.s);
    return { days, tasks: TASKS.filter(t => !t.rest).map(t => ({ id: t.id, n: t.n, c: hue(t), d: +!!t.deep, m: +!!t.mine })) };
  };
  const seen = (c, d) => JSON.stringify((c.days[d] || []).filter(b => d !== iso(TODAY) || b.e > S.now * 60).map(b => [b.s, b.e, b.n, b.k])), differ = (a, b) => Object.keys(a.days).some(d => d >= iso(TODAY) && b.days[d] && seen(a, d) !== seen(b, d));
  let base = null, held = null, said = '', sun = '';
  const bar = on => { let n = $('#keep'); if (!on) return n?.remove(); if (n) return; n = document.createElement('div'); n.id = 'keep'; n.setAttribute('role', 'status'); n.innerHTML = '<span>The bubble follows the plan you had before Struct closed.</span><button>Use this page</button>'; $('#ex').after(n); $('button', n).onclick = () => { follow(); toast('The bubble follows this page now.'); }; };
  const follow = () => { held = null; bar(false); Shell.day(JSON.stringify(base = copy())); };
  function feed() {
    if (typeof S === 'undefined') return;
    if (typeof SKY === 'object' && SKY.P) { const k = JSON.stringify({ on: SKY.on, line: SKY.line, lat: SKY.P.lat, lng: SKY.P.lng, still: calm() }); if (k !== sun) Shell.sky(sun = k); } // the bubble works out the light by itself, so it needs only the place
    if (!mine()) return; const c = copy();
    if (!base) { try { held = JSON.parse(Shell.held() || 'null'); } catch { held = null; } if (held && !(JSON.parse(seen(held, iso(TODAY))).length && differ(held, c))) held = null; base = c; } // the first look after the page opened
    if (held && !differ(held, c)) held = null;
    if (held && differ(base, c)) { const was = held; follow(); toast('The bubble follows this page now.', () => { held = was; base = copy(); Shell.day(JSON.stringify(was)); bar(true); }); } // you changed the day here, so this one counts
    bar(!!held); base = c; if (!held) Shell.day(JSON.stringify(c));
    const a = Shell.answers(); if (!held && (a !== said || a !== '[]')) { said = a; noteSaid(JSON.parse(a)); }
    first();
  }
  let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(feed, 250); };
  for (const t of ['click', 'pointerup', 'touchend', 'keyup', 'change']) addEventListener(t, later, true);
  addEventListener('visibilitychange', () => { if (!document.hidden) { steps(); later(); } }); addEventListener('DOMContentLoaded', () => setTimeout(feed, 600)); setInterval(() => { if (!document.hidden) feed(); }, 5000);
  window.shellSaid = later; window.shellPrayed = () => { if (!held && mine() && prayerOn()) { backNow(); later(); } }; window.shellNow = () => { if (mine()) go('today', 'now'); };

  /* its switches, in the menu and once by itself */
  let up = false; const state = () => JSON.parse(Shell.bubble());
  const steps = window.shellSteps = () => { if (up && sheetOpen() && $('#sheet .bub')) bubbleSheet(); };
  function bubbleSheet() {
    const q = state(), ok = q.steps.filter(s => s.id !== 'quiet').every(s => s.on !== false); up = true;
    openSheet(top_('The bubble', 'Your running task and the time left, over any app', '') + `<div class="stack bub">${q.steps.map(s => `<div class="row sp"><span class="f">${s.name}${s.on ? '' : `<small style="display:block">${s.about}</small>`}</span>${s.on ? '<b class="pill" style="background:none;display:grid;place-items:center" aria-label="On">✓</b>' : `<button class="pill" data-a="al" data-v="${s.id}">${s.on === null ? 'Open' : 'Allow'}</button>`}</div>`).join('')}</div>
      <div class="row" style="margin-top:18px">${q.on ? '<button class="btn f" data-a="off">Switch off</button>' : ''}<button class="btn f${q.on ? '' : ''}" data-a="ex">Show me</button>${q.on ? '' : '<button class="btn go f" data-a="on">Switch on</button>'}</div>${q.on && ok ? '' : `<p class="s" style="margin:12px 2px 0">${q.on ? 'It’s on, and works fully once these are allowed.' : 'It opens when a task begins, and moves to your notifications when you swipe it.'}</p>`}`, {
      al: x => Shell.allow(x.dataset.v), on: () => { Shell.turn(true); feed(); setTimeout(() => { const s = state().steps[0]; bubbleSheet(); if (!s.on) Shell.allow('over'); }, 150); }, off: () => { Shell.turn(false); setTimeout(bubbleSheet, 150); },
      ex: () => { if (!state().steps[0].on) return Shell.allow('over'); closeSheet(); Shell.example('task'); toast('An example, for two minutes. Swipe it up, or tap it.'); }, bye: () => { up = false; } });
  }
  window.bubbleRow = () => { const q = state(), no = q.on && q.steps.some(s => s.on === false); return `<div class="row sp" style="margin-top:8px"><span class="f">Bubble${no ? '<small style="display:block">Something is still to allow</small>' : ''}</span><button class="pill" data-a="bub">${q.on ? 'On' : 'Set up'}</button></div>`; };
  window.bubbleActs = { bub: bubbleSheet };
  function first() { if (typeof SKY === 'object' && SKY.on && (!SKY.told || performance.now() - (SKY.toldAt ?? -1e6) < 45e3) || state().asked || S.tab !== 'today' || !S.boxes.some(b => b.k !== 'pray') || sheetOpen() || inHand() || !$('#hint').hidden || !$('#coach').hidden) return; Shell.seen(); bubbleSheet(); }
})();
