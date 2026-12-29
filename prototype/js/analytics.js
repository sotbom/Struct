/* ---------- Analytics: deep hours counted on the phone, in plain columns. Dark is the period you look at, grey the one before ---------- */
HELP['stats.compare'] = ['Fair comparisons', ['The number on top is your deep work so far. Tap <b>Today</b>, <b>This week</b> or <b>This month</b> to change it.', 'A period that is still running is compared with the same part of the one before. On a Tuesday, that is last week up to Tuesday, at the same time of day.', 'Glide across the columns to read them. The strong color is now, grey is the time before, and an outline is what came later in it.']];
HELP['stats.weekly'] = ['Your week in deep hours', ['The arrows at the top go to other weeks.', 'The bar fills toward your weekly target. You change it on the Week screen.', 'Your best hours are the two hours in a row that held the most deep work.', '<b>One change to try</b> is a simple rule: the workday with the least deep work, at your best hours, on the next day they are free.', 'Everything is counted on this phone.']];
HELP['stats.monthly'] = ['Your month in deep hours', ['The arrows at the top go to other months.', 'The target is your weekly one, shared over the month’s workdays without the days off. You change it on the Week screen.']];
/* where a day's deep hours stood, as stretches of the clock. Today comes from the journal, and days before 2027 are 0 and below */
function stretches(n) {
  if (n === TODAY) return S.acts.filter(a => a.deep).map(a => ({ s: a.s, e: a.e, c: task(a.t)?.c || 'slate' }));
  const o = n > TODAY ? {} : S.done[n] || {}, l = [], k = ((n * 5) % 3 + 3) % 3; let s = 9 + k / 2; if (o.blue) { l.push({ s, e: s + o.blue, c: 'blue' }); s += o.blue; } if (o.plum) { s = n % 4 === 0 ? 15 : Math.max(s + (n % 2 ? .5 : 0), 10); l.push({ s, e: s + o.plum, c: 'plum' }); } if (o.indigo) l.push({ s: 20, e: 20 + o.indigo, c: 'indigo' }); return l;
}
const deepIn = (n, a = 0, z = 24) => stretches(n).reduce((t, q) => t + Math.max(0, Math.min(q.e, z) - Math.max(q.s, a)), 0), range_ = (a, z) => Array.from({ length: Math.max(0, z - a + 1) }, (_, i) => a + i), sumOf = (l, z) => l.reduce((t, n) => t + deepIn(n, 0, z), 0);
/* months count on from January 2027: -1 is December 2026 */
const m1 = m => m >= 0 ? doy(m, 1) : m === -1 ? -30 : m === -2 ? -60 : -91, mLen = m => m >= 0 ? ML[m] : m === -2 ? 30 : 31, mName = m => MN[(m + 12) % 12];
const PARTS = [[0, 9, 'to 9'], [9, 12, '9 to 12'], [12, 15, '12 to 15'], [15, 18, '15 to 18'], [18, 24, 'after 18']], WKS = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 31]];
/* a period, and the same part of the one before. What is still to come in the earlier one is kept apart, so a running week never looks like a bad one */
function period(kind_) {
  const T = TODAY, now = S.now, cut = (n, last) => n < last ? deepIn(n) : n === last ? deepIn(n, 0, now) : 0;
  if (kind_ === 'day') { const by = PARTS.map(([a, z, l]) => { const b = Math.min(z, Math.max(a, now)); return { l, now: now >= a && now < z, to: a > now, name: `${a ? clock(a) : 'Before 9:00'}${a ? z === 24 ? ' and later' : ` to ${clock(z)}` : ''}`, cur: deepIn(T, a, b), prev: deepIn(T - 1, a, b), rest: deepIn(T - 1, b, z) }; }); return { by, cur: deepIn(T, 0, now), prev: deepIn(T - 1, 0, now), from: T - 1, end: T, head: 'Through the day', later: 'later that day', title: 'today', was: 'yesterday', when: `today, by ${clock(now)}` }; }
  if (kind_ === 'week') { const w = weekOf(T), by = DN.map((l, i) => { const a = w + i, b = a - 7, c = cut(b, T - 7); return { l, now: a === T, to: a > T, name: `${FULL[i]}`, cur: a <= T ? deepIn(a, 0, a === T ? now : 24) : 0, prev: c, rest: deepIn(b) - c }; }); return { by, cur: by.reduce((t, q) => t + q.cur, 0), prev: by.reduce((t, q) => t + q.prev, 0), from: w - 7, end: w + 6, head: 'Day by day', later: 'later that week', title: 'this week', was: 'last week', when: `this week, by ${clock(now)} on ${FULL[wd(T)]}` }; }
  const [d, m] = dm(T), A = m1(m), B = m1(m - 1), last = Math.min(d, mLen(m - 1)), by = WKS.filter(([a]) => a <= Math.max(mLen(m), mLen(m - 1))).map(([a, z]) => { const C = range_(a, Math.min(z, mLen(m))), P = range_(a, Math.min(z, mLen(m - 1))), c = P.reduce((t, i) => t + cut(B + i - 1, d > mLen(m - 1) ? B + 40 : B + last - 1), 0); return { l: a === 29 ? '29 on' : `${a} to ${z}`, now: d >= a && d <= z, to: a > d, name: a === 29 ? 'From the 29th' : `Days ${a} to ${z}`, cur: C.reduce((t, i) => t + (i <= d ? deepIn(A + i - 1, 0, i === d ? now : 24) : 0), 0), prev: c, rest: sumOf(P.map(i => B + i - 1)) - c }; });
  return { by, cur: by.reduce((t, q) => t + q.cur, 0), prev: by.reduce((t, q) => t + q.prev, 0), from: B, end: A + mLen(m) - 1, head: 'Week by week', later: 'later that month', title: 'this month', was: mName(m - 1), when: `in ${mName(m)}, by ${clock(now)} on the ${d}${d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th'}` };
}
/* deep work that is planned and still ahead, up to and including day z */
const deepAhead = z => range_(TODAY, Math.min(z, 365)).reduce((t, n) => t + S.plan[n].filter(b => kind(b) === 'deep').reduce((q, b) => q + Math.max(0, b.e - Math.max(b.s, n === TODAY ? S.now : 0)), 0), 0);
/* the comparison in words: first the answer, then what it is measured against. It states what happened, up or down, and gives no percent where a percent would mean nothing.
   With less than before, what is still planned follows, because that is the part that can still change */
function versus({ cur, prev, from, was, title = '', run = true, ahead = 0 }) {
  const by = run ? ' by this time' : '', cap = was[0].toUpperCase() + was.slice(1), say = (lead, more) => ({ lead, more, text: `${lead}. ${more}` });
  if (from < S.since) return say('Nothing to compare with yet', `Your records start on ${dname(S.since)}.`);
  const m = Math.round((cur - prev) * 60), p = m && cur > 1 / 120 && prev >= .5 && (cur - prev) / prev <= 3 ? Math.round((cur - prev) / prev * 100) : 0;
  if (!m) return cur ? say(`The same as ${was}`, `${cap} had ${dur(prev)}${by} too.`) : say(run ? 'None so far' : 'No deep work', `${cap} had none${by} either.`);
  return say(`${dur(Math.abs(m) / 60)} ${m > 0 ? 'more' : 'less'} than ${was}`, `${cap} had ${hr0(prev)}${by}.${p ? ` ${m > 0 ? 'Up' : 'Down'} ${Math.abs(p)}%.` : ''}${m < 0 && run && ahead > .01 ? ` ${dur(ahead)} more is planned ${title}.` : ''}`);
}
/* columns that keep their identity: when the numbers change, the same columns, lines and names move to their new place. Glide across to read them */
function columns(box, read, { h = 176 } = {}) {
  box.className = 'cols'; box.style.height = h + 'px'; box.innerHTML = '<div class="cgrid"><b class="zero"></b></div><div class="cbars"></div>'; const grid = $('.cgrid', box), bars = $('.cbars', box), P = [], L = new Map(), scale = new Spring(0, SP.move, .02); let G = [], one = false, v = 0, dead = false, going = false, on = -1, W = box.clientWidth || 320, f = null; const base = h - 22, X0 = 38, tick = t => t < 1 ? t * 60 + 'min' : t + 'hr';
  $('.zero', grid).style.transform = `translateY(${base}px)`;
  const mk = c => { const n = el(`<i class="${c}"></i>`); bars.append(n); return { n, s: new Shape(SP.move) }; }, geo = i => { const g = (W - X0) / G.length, x = X0 + g * i, gap = Math.min(10, g * .22), w = one ? g - gap : (g - gap - 2) / 2; return { g, x, a: x + gap / 2, w, b: x + gap / 2 + (one ? 0 : w + 2) }; };
  const nub = (v_, past) => v_ > 1 / 120 ? 0 : past ? 2.5 : 0; // a day with none keeps a sliver at the bottom, so it doesn't look like a day still to come
  function place() {
    const top = Math.max(.5, ...G.map(q => Math.max(q.cur, (q.prev || 0) + (q.rest || 0)))), step = [.25, .5, 1, 2, 3, 5, 10, 20, 40].find(s => top / s <= 3) || 60, rows = Math.ceil(top / step - 1e-6), k = (base - 12) / (rows * step), lines = range_(1, rows).map(i => i * step), first = !scale.x;
    if (first) scale.set(k); else scale.go(k);
    for (const t of lines) if (!L.has(t)) { const n = el(`<b class="num"><span>${tick(t)}</span></b>`); grid.append(n); L.set(t, { n, o: new Spring(first ? 1 : 0, SP.fade, .01) }); } L.forEach((q, t) => q.o.go(lines.includes(t) ? 1 : 0));
    while (P.length < G.length) { const p = { r: mk('rest_'), p: mk('prev'), c: mk('cur'), t: el('<span class="num"><em></em></span>'), x: new Spring(W, SP.move), o: new Spring(first ? 1 : 0, SP.fade, .01) }, z = geo(P.length); bars.append(p.t); P.push(p); if (first) p.x.set(z.x + z.g / 2); for (const [q, x] of [[p.r, z.b], [p.p, z.b], [p.c, z.a]]) q.s.put(first ? x : W, base, first ? z.w : 4, 0, 'new'); }
    v++; P.forEach((p, i) => {
      const q = G[i]; if (!q) { p.gone = true; p.x.go(W + 24); p.o.go(0); return; } const z = geo(i), n = p.t.firstChild, R = q.rest || 0, V_ = q.prev || 0; p.gone = false; p.o.go(1); p.x.go(z.x + z.g / 2); if (n.textContent !== q.l) { const had = n.textContent; n.textContent = q.l; if (had) mv(n, [{ opacity: .15 }, { opacity: 1 }], 260, null); }
      p.t.classList.toggle('now_', !!q.now); p.c.n.className = 'cur' + (q.lo ? ' lo' : ''); p.p.n.className = 'prev' + (R > 1 / 120 ? ' part' : ''); p.to = { c: [z.a, q.cur * k || nub(q.cur, !q.to && !q.bare), z.w], p: [z.b, V_ * k || nub(R, !q.to && q.prev !== undefined && !one), z.w], r: [z.b, R > 1 / 120 ? (V_ + R) * k : V_ * k, z.w] }; p.r.n.classList.toggle('none_', R <= 1 / 120);
    });
    run_();
  }
  function run_() {
    if (going) return; going = true; flow(dt => {
      if (dead) return false; let m = scale.step(dt);
      L.forEach((q, t) => { const a = q.o.step(dt), y = base - t * scale.x; m = a || m; if (!a && !q.o.x) { q.n.remove(); L.delete(t); return; } q.n.style.transform = `translateY(${y.toFixed(1)}px)`; q.n.style.opacity = Math.max(0, Math.min(q.o.x, (y + 6) / 12)).toFixed(2); });
      P.forEach(p => {
        for (const [k, q] of [['c', p.c], ['p', p.p], ['r', p.r]]) { const [x, hh, w] = p.gone ? [W + 4, 0, 4] : p.to[k]; const put = () => q.s.at(v, x, base - hh, Math.max(1, w), Math.max(.01, hh)); put(); if (q.s.step(dt)) m = true; else put(); const H = q.s.h, s = q.n.style; s.visibility = H > 1.2 ? 'visible' : 'hidden'; s.transform = `translate(${q.s.x.toFixed(1)}px,${(q.s.y).toFixed(1)}px)`; s.width = q.s.w.toFixed(1) + 'px'; s.height = H.toFixed(1) + 'px'; }
        m = p.x.step(dt) | p.o.step(dt) || m; p.t.style.transform = `translateX(${(p.x.x - 30).toFixed(1)}px)`; p.t.style.opacity = p.o.x.toFixed(2);
      }); if (!m) going = false; return !!m;
    });
  }
  const mark = i => { box.classList.toggle('peeking', i >= 0); P.forEach((p, j) => { for (const n of [p.c.n, p.p.n, p.r.n, p.t]) n.classList.toggle('on', j === i); }); }, point = i => { if (i === on) return; on = i; mark(i); read(i < 0 ? null : G[i]); if (i >= 0) try { navigator.vibrate?.(4); } catch {} }, at = e => Math.max(0, Math.min(G.length - 1, Math.floor((e.clientX - box.getBoundingClientRect().left - X0) / ((W - X0) / G.length))));
  box.onpointerdown = e => { f = { id: e.pointerId, was: on, x: e.clientX }; point(at(e)); }; box.onpointermove = e => { if (f?.id === e.pointerId) { if (Math.abs(e.clientX - f.x) > 6) f.go = true; point(at(e)); } }; box.onpointerup = () => { if (f && !f.go && f.was === on) point(-1); f = null; }; box.onpointercancel = () => { f = null; }; // a tap keeps a column read, a second tap or a tap beside the columns lets it go
  const ro = globalThis.ResizeObserver ? new ResizeObserver(() => { const w = box.clientWidth; if (w && w !== W) { W = w; if (G.length) place(); } }) : null; ro?.observe(box);
  return { set(g, label, single = true) { G = g; one = single; on = -1; mark(-1); box.setAttribute('role', 'img'); box.setAttribute('aria-label', label); place(); }, clear: () => point(-1), kill() { dead = true; ro?.disconnect(); }, shapes: P };
}
const tableSheet = (t, head, rows) => openSheet(top_(t) + `<table class="tbl num"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table>`), hr0 = h => h > 1 / 120 ? dur(h) : 'none', words = (n, t) => { if (n._t === t) return; const had = n._t; n._t = t; n.innerHTML = t; if (had) roll(n); };
const huge = h => dur(h).replace(/hr|min/g, '<small>$&</small>'), Cap = t => t[0].toUpperCase() + t.slice(1), off100 = v => `translateX(${(Math.max(0, Math.min(1, v || 0)) * 100 - 100).toFixed(1)}%)`;
const top3 = `<p class="s" id="an"></p><p class="big sum" id="av"></p><p class="lead" id="ad"></p><p class="s num more" id="am"></p>`, colHead = id => `<div class="chd"><h3 id="${id}h"></h3><p class="s num" id="${id}p"></p></div>`; // the words above the columns are the reading place, clear of the thumb and always the same height
WHEN.stats = () => S.sub.stats === 'weekly' ? shortWeek(S.rw) : S.sub.stats === 'monthly' ? `${mName(S.rm)} ${S.rm < 0 ? 2026 : 2027}` : `${FULL[wd(TODAY)]} ${dname(TODAY)}`;
const shortWeek = w => { const [a, m] = dm(w), [b, n] = dm(w + 6); return m === n ? weekName(w) : `${a} ${MN[m].slice(0, 3)} to ${b} ${MN[n].slice(0, 3)}`; }; // a long name would push the page down
const CMP = [['day', 'Today'], ['week', 'This week'], ['month', 'This month']];
V['stats.compare'] = () => {
  pane.innerHTML = `${top3}${colHead('a').replace('</h3><p class="s num" id="ap"></p>', '</h3><p class="s num key2"><span><i class="k1"></i><em id="k1"></em></span><span><i class="k2"></i><em id="k2"></em></span><span><i class="k3"></i><em id="k3"></em></span></p>')}<div id="ac"></div><div id="cmp"><i id="cmpi"></i>${CMP.map(([k, n]) => `<button class="cmp" data-c="${k}"><b>${n}</b><span class="num"></span><small class="num"></small></button>`).join('')}</div><button class="link" data-tb>See it as a table</button>`;
  const P = Object.fromEntries(CMP.map(([k]) => [k, period(k)])), rows = $$('.cmp', pane), ch = columns($('#ac'), q => readout(q)), ok = p => p.from >= S.since, say = p => versus({ ...p, ahead: deepAhead(p.end) }); let k = S.cmp;
  const key = (n, t) => { n.parentNode.hidden = t === null; if (t !== null) words(n, t); }, readout = q => { // the same three marks, first with their names, then with their numbers
    const p = P[k], c = ok(p), l = q ? [q.to ? 'still to come' : hr0(q.cur), c && (q.prev > 1 / 120 || q.rest <= 1 / 120) ? hr0(q.prev) : null, c && q.rest > 1 / 120 ? `${dur(q.rest)} later` : null] : [Cap(p.title), c ? Cap(p.was) : null, c && p.by.some(b => b.rest > 1 / 120) ? p.later : null]; words($('#ah'), q ? q.name : p.head); [1, 2, 3].forEach(i => key($('#k' + i), l[i - 1]));
  };
  const show = () => { const p = P[k], i = CMP.findIndex(q => q[0] === k), t = say(p), c = ok(p); S.cmp = k; words($('#an'), `Deep work ${p.when}`); words($('#av'), huge(p.cur)); words($('#ad'), t.lead); words($('#am'), t.more); readout(null); ch.set(p.by, `Deep work ${p.when}: ${p.by.map(q => `${q.name} ${hr0(q.cur)}`).join(', ')}. ${t.text}`, !c); rows.forEach((r, j) => r.setAttribute('aria-pressed', i === j)); $('#cmpi').style.transform = `translateY(${i * 100}%)`; };
  for (const p of Object.values(P)) if (!ok(p)) p.by.forEach(q => { q.prev = q.rest = 0; });
  rows.forEach(r => { const p = P[r.dataset.c]; $('span', r).textContent = dur(p.cur); $('small', r).textContent = say(p).lead; });
  pane.onclick = e => { const c = e.target.closest('[data-c]'); if (!e.target.closest('.cols')) ch.clear(); if (c && c.dataset.c !== k) { k = c.dataset.c; pane.scrollTo?.({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); show(); } if (e.target.closest('[data-tb]')) { const p = P[k]; tableSheet(`Deep work, ${p.title}`, ['', 'Now', ...(ok(p) ? ['Before, by now', 'Before, all'] : [])], p.by.map(q => [q.name, q.to ? 'to come' : hr0(q.cur), ...(ok(p) ? [hr0(q.prev), hr0(q.prev + q.rest)] : [])])); } };
  offPage = () => ch.kill(); statsView = { P, ch }; show();
};
let statsView = null;
/* a report: one week or one month, in the same order every time */
const bestTwo = by => { const top = by.reduce((a, q, i) => { const v = q + (by[i + 1] || 0); return v > a[1] + 1e-6 ? [i, v] : a; }, [0, 0]); return by.reduce((a, b) => a + b, 0) >= 3 ? top[0] : null; };
const dayFree = (n, a, z) => n > TODAY && n <= 365 && wd(n) < 5 && !dayOff(n) && !S.plan[n].some(b => a < b.e - 1e-6 && z > b.s + 1e-6);
function oneChange(best, last) { // a rule, not a guess: the workday with the least deep work in the last four full weeks, at the hours that work best
  const w = weekOf(last), weeks = range_(1, 4).map(i => w + 7 - 7 * i).filter(q => q >= S.since && q + 6 < TODAY); if (best === null || weeks.length < 2) return null;
  const by = range_(0, 4).map(i => { const l = weeks.map(q => q + i).filter(n => !(n > 0 && dayOff(n))); return { i, v: l.length ? sumOf(l) / l.length : 99 }; }).sort((a, b) => a.v - b.v || a.i - b.i);
  for (const { i, v } of by) { const n = range_(1, 14).map(q => TODAY + q).find(q => wd(q) === i && dayFree(q, best, best + 1.5)); if (n) return { n, i, v, weeks: weeks.length }; } return null;
}
function report(kind_) {
  const wk_ = kind_ === 'week', T = TODAY, a = wk_ ? S.rw : m1(S.rm), z = wk_ ? a + 6 : a + mLen(S.rm) - 1, run = T <= z, end = Math.min(z, T), all = range_(a, end), sum = all.reduce((t, n) => t + deepIn(n, 0, n === T ? S.now : 24), 0), was = wk_ ? run ? 'last week' : 'the week before' : mName(S.rm - 1), pa = wk_ ? a - 7 : m1(S.rm - 1), pl = wk_ ? 7 : mLen(S.rm - 1);
  const prev = run ? range_(0, Math.min(end - a, pl - 1)).reduce((t, i) => t + deepIn(pa + i, 0, i === T - a ? S.now : 24), 0) : sumOf(range_(pa, pa + pl - 1)), vs = versus({ cur: sum, prev, from: pa, was, run, title: wk_ ? 'this week' : 'this month', ahead: run ? deepAhead(z) : 0 }), work_ = all.filter(n => wd(n) < 5 && !(n > 0 && dayOff(n)) && n >= S.since && (n !== T || deepIn(n) >= dayAim() - 1e-6)), offs = wk_ && range_(a, z).some(n => wd(n) < 5 && (n > 0 && dayOff(n) || n < S.since)), met = work_.filter(n => deepIn(n) >= dayAim() - 1e-6).length, span_ = range_(a, z).filter(n => wd(n) < 5 && n >= S.since && !(n > 0 && dayOff(n))).length, aim = wk_ && !offs ? FULL_.deep : FULL_.deep / 5 * span_;
  const by = wk_ ? DN.map((l, i) => ({ l, now: a + i === T, to: a + i > T, name: `${FULL[i]} ${dname(a + i)}`, cur: a + i <= T ? deepIn(a + i, 0, a + i === T ? S.now : 24) : 0 })) : WKS.filter(([s]) => s <= mLen(S.rm)).map(([s, e]) => ({ now: a + s - 1 <= T && a + e - 1 >= T, to: a + s - 1 > T, l: s === 29 ? '29 on' : `${s} to ${e}`, name: s === 29 ? 'From the 29th' : `Days ${s} to ${e}`, cur: range_(s, Math.min(e, mLen(S.rm))).reduce((t, i) => t + (a + i - 1 <= T ? deepIn(a + i - 1, 0, a + i - 1 === T ? S.now : 24) : 0), 0) }));
  const hrs = range_(0, 23).map(h => all.reduce((t, n) => t + deepIn(n, h, n === T ? Math.max(h, Math.min(h + 1, S.now)) : h + 1), 0)), best = bestTwo(hrs), used = range_(0, 23).filter(h => hrs[h] > 1 / 120), hb = range_(Math.min(6, ...used), Math.max(21, ...used)).map(h => ({ l: h % 3 === 0 ? String(h) : '', bare: 1, name: `${clock(h)} to ${clock(h + 1)}`, cur: hrs[h], lo: best !== null && h !== best && h !== best + 1 })), per = {}; all.forEach(n => stretches(n).forEach(q => { per[q.c] = (per[q.c] || 0) + (n === T ? Math.max(0, Math.min(q.e, S.now) - q.s) : q.e - q.s); }));
  const goals = GOALS.map(g => ({ n: g.n, c: g.c, v: per[g.c] || 0 })); goals.push({ n: 'Other deep work', c: 'slate', v: Math.max(0, sum - goals.reduce((t, g) => t + g.v, 0)) }); const most = Math.max(.1, ...goals.map(g => g.v)), longest = Math.max(0, ...all.flatMap(n => stretches(n).map(q => q.e - q.s))), ch1 = run ? oneChange(best, T) : a === weekOf(T) - 7 || !wk_ && S.rm === dm(T)[1] - 1 ? oneChange(best, T) : null;
  return { a, z, offs, run, sum, prev, vs, met, days: work_.length, aim, by, hrs, best, hb, goals, most, longest, change: ch1, span: span_ };
}
function reportView(kind_) {
  const wk_ = kind_ === 'week', G = [...GOALS, { n: 'Other deep work', c: 'slate' }]; let r, C1, C2;
  if (wk_ && S.rw + 6 < S.since) S.rw = weekOf(TODAY); $('#hs').textContent = WHEN.stats(); // the first report is the first week, from its first day
  pane.innerHTML = `${top3}<div class="aim"><i></i></div><p class="s num" id="ag"></p>
    ${colHead('b')}<div id="c1"></div>${colHead('h')}<div id="c2"></div>
    <h3 class="rh">Time for each goal</h3>${G.map(g => `<div class="gb"><span>${esc(g.n)}</span><b class="num"></b><div><i style="--c:${HUES[g.c]}"></i></div></div>`).join('')}
    <h3 class="rh">In numbers</h3><div class="item row sp nr"><span class="f">Workdays with ${dur(dayAim())} or more<small>A fifth of your weekly target</small></span><b class="num" id="nm"></b></div><div class="item row sp nr"><span class="f">Longest deep stretch</span><b class="num" id="nl"></b></div>
    <div class="chg" hidden><h3>One change to try</h3><p></p><button class="btn go wide" data-ch></button></div><button class="link" data-tb>See it as a table</button>`;
  const rowsG = $$('.gb', pane), chg = $('.chg', pane), arrows = [['prev', -1], ['next', 1]].map(([m, d]) => [$(`.head [data-m=${m}]`), d]), r1 = q => { words($('#bh'), q ? q.name : wk_ ? 'Day by day' : 'Week by week'); words($('#bp'), q ? q.to ? 'Still to come' : hr0(q.cur) === 'none' ? 'No deep work' : dur(q.cur) : r.sum > 1 / 120 ? 'Glide across to read each one.' : 'No deep work recorded.'); }, r2 = q => { words($('#hh'), q ? q.name : 'Your best hours'); words($('#hp'), q ? hr0(q.cur) === 'none' ? 'No deep work' : dur(q.cur) : r.best === null ? 'There isn’t enough deep work here yet to tell.' : `<b>${clock(r.best)} to ${clock(r.best + 2)}</b> held the most, ${dur(r.hrs[r.best] + r.hrs[r.best + 1])} in all.`); };
  C1 = columns($('#c1'), r1, { h: 150 }); C2 = columns($('#c2'), r2, { h: 130 });
  function fill() { // the page stays, and its numbers, bars and columns move to the next report
    r = report(kind_); statsView = { r, fill }; const c = r.change, ago = wk_ ? (weekOf(TODAY) - S.rw) / 7 : dm(TODAY)[1] - S.rm, when = ['this ', 'last '][ago], about_ = Math.round(r.aim * 2) / 2;
    words($('#an'), `Deep work ${when ? when + (wk_ ? 'week' : 'month') : wk_ ? `from ${WHEN.stats()}` : `in ${mName(S.rm)}`}${r.run ? ', so far' : ''}`); words($('#av'), huge(r.sum)); words($('#ad'), r.vs.lead); words($('#am'), r.vs.more); $('.aim i', pane).style.transform = off100(r.sum / r.aim);
    words($('#ag'), r.aim < .01 ? 'No workdays to count, so there’s no target.' : `${Math.round(r.sum / r.aim * 100)}% of ${wk_ && !r.offs ? `your weekly target of ${dur(r.aim)}` : `${dur(about_)}, your weekly target over ${r.span} workday${r.span === 1 ? '' : 's'}`}`); r1(null); r2(null);
    C1.set(r.by, `Deep work: ${r.by.map(q => `${q.name} ${hr0(q.cur)}`).join(', ')}`); C2.set(r.hb, `Deep work by hour of the day. ${r.best === null ? '' : `Most from ${clock(r.best)} to ${clock(r.best + 2)}`}`);
    r.goals.forEach((g, i) => { const n = rowsG[i]; n.hidden = i === GOALS.length && g.v < .01; words($('b', n), hr0(g.v)); $('i', n).style.transform = off100(g.v / r.most); }); words($('#nm'), r.days ? `${r.met} of ${r.days}` : 'none yet'); words($('#nl'), hr0(r.longest));
    if (c) { $('p', chg).textContent = `${FULL[c.i]}s get the least deep work, ${c.v < 1 / 120 ? 'none' : dur(c.v) + ' on average'} over the last ${c.weeks} weeks. Your best hours are free on ${FULL[c.i]} ${dname(c.n)}.`; $('button', chg).textContent = `Plan ${FULL[c.i]} at ${clock(r.best)}`; $('button', chg).dataset.ch = c.n; } if (chg.hidden === !!c) { chg.hidden = !c; if (c) mv(chg, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 300, '--move'); }
    arrows.forEach(([b, d]) => { b.disabled = !reportTo(d); });
  }
  $$('.aim i,.gb i', pane).forEach(n => { n.style.transform = off100(0); }); pane.offsetWidth; fill(); // the bars start empty, so they can fill
  pane.onclick = e => { const b = e.target.closest('[data-ch]'); if (!e.target.closest('.cols')) { C1.clear(); C2.clear(); } if (b) { S.arm = true; openDay(+b.dataset.ch, r.best, 1); } if (e.target.closest('[data-tb]')) tableSheet('This report as a table', ['', 'Deep work'], [...r.by.map(q => [q.name, q.to ? 'to come' : hr0(q.cur)]), ...r.goals.filter((g, i) => i < GOALS.length || g.v > .01).map(g => [esc(g.n), hr0(g.v)]), ...r.hb.filter(q => q.cur).map(q => [q.name, hr0(q.cur)])]); };
  offPage = () => { C1.kill(); C2.kill(); arrows.forEach(([b]) => { b.disabled = false; }); };
}
/* the arrows: another week or month, or nothing past the first record and past today */
const reportTo = d => { if (S.sub.stats === 'weekly') { const w = S.rw + d * 7; return w < weekOf(S.since) || w > TODAY ? 0 : () => { S.rw = w; }; } const m = S.rm + d; return m1(m) + mLen(m) <= S.since || m1(m) > TODAY ? 0 : () => { S.rm = m; }; };
function turnReport(d) { const f = reportTo(d); if (!f) return; f(); $('#hs').textContent = WHEN.stats(); roll($('#hs'), d); statsView.fill(); }
V['stats.weekly'] = () => reportView('week'); V['stats.monthly'] = () => reportView('month');
