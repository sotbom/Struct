/* ---------- screens: four tabs, with small tabs inside each ---------- */
const NAV = { today: ['Today', { plan: 'Plan', now: 'Now', todo: 'To-dos', journal: 'Journal' }], week: ['Week', { plan: 'Plan', review: 'Review', next: 'Next week' }], month: ['Month', { plan: 'Plan', year: 'Year', events: 'Events' }], stats: ['Analytics', { compare: 'Compare', weekly: 'Weekly', monthly: 'Monthly' }], goals: ['Goals', { season: 'Season', projects: 'Projects' }] };
const WHEN = { today: () => `${FULL[wd(TODAY)]} ${dname(TODAY)}`, month: () => '2027', stats: () => S.sub.stats === 'weekly' ? weekName(S.rw) : S.sub.stats === 'monthly' ? `${mName(S.rm)} ${S.rm < 0 ? 2026 : 2027}` : `${FULL[wd(TODAY)]} ${dname(TODAY)}`, goals: () => 'This season' };
const HELP = {}; // each feature adds its own ? help beside its screen: a title, short lines, and 1 when Show me has a demonstration
const MOMENTS = []; // and its own entries for the menu's Try a moment: [name, what to do]
function stepDay(d) { // the arrows: a day earlier or later, or a week
  if (S.tab === 'stats') { if (S.sub.stats === 'weekly') { const w = S.rw + d * 7; if (w < weekOf(S.since) || w > TODAY) return; S.rw = w; } else { const m = S.rm + d; if (m1(m) + mLen(m) <= S.since || m1(m) > TODAY) return; S.rm = m; } return go('stats', S.sub.stats, true, d); }
  if (S.tab === 'week') { const w = S.week + d * 7; if (w < 4 || w > 354) return; S.week = w; go('week', 'plan', true, d); } else if (S.tab === 'month') { const n = S.mon + d; if (n < 0 || n > 11) return; S.mon = n; go('month', 'plan', true, d); } else { const n = S.day + d; const j = S.sub.today === 'journal'; if (n < 1 || n > (j ? TODAY : 365)) return; S.day = n; go('today', j ? 'journal' : 'plan', true, d); }
}
const pane = $('#pane'), V = {}; let offPage = null;
const FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ORDER = ['today', 'week', 'month', 'stats', 'goals'], place_ = () => ORDER.indexOf(S.tab) * 10 + Object.keys(NAV[S.tab][1]).indexOf(S.sub[S.tab]);
let touched = [50, 50]; app.addEventListener('pointerdown', e => { const q = pane.getBoundingClientRect(); if (q.width) touched = [(e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100]; }, true);
function depart() { // what was on the screen, kept for a moment so it can move away
  if (calm() || globalThis.__still || !pane.childElementCount) return null; $$('.leaving', pane.parentNode).forEach(n => n.remove()); const n = pane.cloneNode(true), a = $('#page', pane), b = $('#page', n); n.classList.add('leaving'); n.inert = true; Object.assign(n.style, { left: pane.offsetLeft + 'px', top: pane.offsetTop + 'px', width: pane.offsetWidth + 'px', height: pane.offsetHeight + 'px' }); pane.after(n); n.scrollTop = pane.scrollTop; if (a) b.scrollTop = a.scrollTop; return n;
}
function arrive(old, how) { // how is a direction, or a point and a scale: going into something, or out of it
  const z = Array.isArray(how), at = z ? `${how[0]}% ${how[1]}%` : '50% 50%', k = z ? how[2] : 1, d = z ? 0 : Math.sign(how) * 34; pane.style.transformOrigin = at; if (old) { old.style.transformOrigin = at; mv(old, [{ transform: 'none', opacity: 1 }, { transform: z ? `scale(${Math.max(.4, Math.min(2.4, 1 / k))})` : `translateX(${-d}px)`, opacity: 0 }], z ? 300 : 200, z ? '--settle' : null).then(() => old.remove()); }
  mv(pane, [{ transform: z ? `scale(${k})` : `translateX(${d}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], z ? 460 : 380, '--move').then(() => { pane.style.transformOrigin = ''; });
}
function go(tab, sub, still, how) {
  const from = place_(), old = how !== undefined || !still ? depart() : null, title = $('#h').textContent;
  S.tab = tab; if (sub) S.sub[tab] = sub; const s = S.sub[tab], [t, subs] = NAV[tab], key = tab + '.' + s; if (key !== 'today.plan' && !(key === 'today.journal' && S.day < TODAY)) S.day = TODAY; if (key !== 'week.plan') S.week = weekOf(TODAY); if (tab !== 'month') S.mon = dm(TODAY)[1];
  const other_ = S.day !== TODAY; const ev = tab === 'today' ? evNames(S.day) : ''; $('#h').textContent = other_ ? FULL[wd(S.day)] : key === 'month.plan' ? MN[S.mon] : key === 'month.year' ? '2027' : t; $('#hs').textContent = (other_ ? dname(S.day) : tab === 'week' ? weekName(S.week) : key === 'month.year' ? 'The whole year' : WHEN[tab]()) + (ev ? ', ' + ev : '');
  $$('.head [data-m=prev],.head [data-m=next]').forEach(b => { b.hidden = !['today.plan', 'today.journal', 'week.plan', 'month.plan', 'stats.weekly', 'stats.monthly'].includes(key); b.disabled = key === 'today.journal' && b.dataset.m === 'next' && S.day >= TODAY; });
  $('#subs').innerHTML = Object.entries(subs).map(([k, n]) => `<button role="tab" data-u="${k}" aria-selected="${k === s}">${n}</button>`).join('');
  $$('#tabs button').forEach(b => b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  offPage?.(); offPage = null; pane.className = ''; pane.scrollTop = 0; pane.onclick = null; V[tab + '.' + s]();
  for (const [n, i, c] of [[$('#subs'), Object.keys(subs).indexOf(s), Object.keys(subs).length], [$('#tabs'), ORDER.indexOf(tab), 5]]) { n.style.setProperty('--i', i); n.style.setProperty('--n', c); }
  if (title && title !== $('#h').textContent) roll($('#h').parentNode, Math.sign(place_() - from) || 1); if (how !== undefined || !still) arrive(old, how ?? (place_() - from || 1));
}
const items = () => [...pane.children].map(n => ({ n, k: n.dataset.e || (n.querySelector('b,h2,h3,.f') || n).textContent, y: n.offsetTop - pane.scrollTop, h: n.offsetHeight, w: n.offsetWidth, x: n.offsetLeft }));
function again() {
  const y = pane.scrollTop, was = pane.classList.contains('page') || calm() ? null : items(), on = $$('[aria-pressed=true]', pane).map(n => n.dataset.set).filter(Boolean); go(S.tab, null, true); pane.scrollTop = y; if (!was) return; const l = items(), old = new Map(was.map(q => [q.k, q]));
  for (const q of l) { const o = old.get(q.k); if (o) { old.delete(q.k); if (Math.abs(o.y - q.y) > 1) mv(q.n, [{ transform: `translateY(${o.y - q.y}px)` }, { transform: 'none' }], 400, '--move'); } else mv(q.n, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 300, '--move', 60); }
  for (const o of old.values()) { const n = o.n; Object.assign(n.style, { position: 'absolute', left: pane.offsetLeft + o.x + 'px', top: pane.offsetTop + o.y + 'px', width: o.w + 'px', pointerEvents: 'none' }); if (o.y > -o.h && o.y < pane.offsetHeight) { pane.after(n); mv(n, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], 170, null).then(() => n.remove()); } }
  $$('[data-set]', pane).forEach(n => { if (on.includes(n.dataset.set) !== (n.getAttribute('aria-pressed') === 'true')) mv(n, [{ scale: .88 }, { scale: 1 }], 360, '--pop'); });
}
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { closeSheet(); S.day = TODAY; go(b.dataset.t); } };
$('#subs').onclick = e => { const b = e.target.closest('button'); if (b) go(S.tab, b.dataset.u); };
