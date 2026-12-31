/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, app = $('#app');
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return document.adoptNode(t.content.firstChild); }; // adopted at once: an animation started on a node of a template's own document never runs
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = h => { let m = Math.round(h * 60); if (m > 1440 || m === 1440 && dayFrom()) m -= 1440; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
const dur = h => { const m = Math.round(h * 60), a = Math.floor(m / 60), b = m % 60; return a ? a + 'hr' + (b ? ' ' + b + 'min' : '') : b + 'min'; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const osCalm = matchMedia('(prefers-reduced-motion: reduce)'); let calmSet = null;
const calm = () => calmSet ?? osCalm.matches;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();
function mv(node, frames, ms = 470, ease = '--settle', delay = 0) { // every scripted movement passes here, so reduced motion has one switch
  if (!node?.animate) return Promise.resolve();
  if (calm()) { if (!frames.some(f => 'opacity' in f)) return Promise.resolve(); frames = frames.map(f => ({ opacity: f.opacity ?? 1 })); ms = 120; delay = 0; ease = null; }
  return node.animate(frames, { duration: ms, delay, easing: ease ? css(ease) || 'ease-out' : 'ease-out', fill: 'backwards' }).finished.then(() => {}, () => {});
}
/* The one way a thing on its own goes somewhere: slide(node, { x, y, k: scale, o: opacity }), and slide(node) for home. It is a spring that the phone
   plays by itself. Called again half way, it turns round from where it is, with the speed it has. Resolves to false when it was caught */
const REST = { x: 0, y: 0, k: 1, o: 1 }, NEAR = { x: .3, y: .3, k: .001, o: .01 };
function where(n) { // where it is now, and how fast it goes
  const g = n?._go, c = { ...REST, v: {} }; if (!g) return c; const u = Math.max(0, ((g.an.currentTime ?? 1e9) - g.delay) * .06);
  for (const p in REST) { const l = g.l[p], i = Math.min(l.length - 1, Math.floor(u)), j = Math.min(l.length - 1, i + 1); c[p] = l[i] + (l[j] - l[i]) * Math.min(1, u - i); c.v[p] = u ? (l[j] - l[i]) * 60 : 0; } return c;
}
function slide(n, to, { from, s = SP.move, fade = SP.fade, delay = 0 } = {}) {
  if (!n?.animate) return Promise.resolve(true); const goal = { ...REST, ...to }, c = where(n), v = { ...c.v, ...from?.v }, l = {}, still = calm(), was = n._go; Object.assign(c, from); let N = 2;
  for (const p in REST) { l[p] = p !== 'o' && still || c[p] === goal[p] && !v[p] ? [goal[p]] : bake(c[p], goal[p], v[p] || 0, p === 'o' ? fade : s, NEAR[p]); N = Math.max(N, l[p].length); }
  const at = (p, i) => l[p][Math.min(i, l[p].length - 1)];
  const an = n.animate(Array.from({ length: N }, (_, i) => ({ ...(still ? {} : { transform: `translate(${at('x', i).toFixed(2)}px,${at('y', i).toFixed(2)}px) scale(${at('k', i).toFixed(4)})` }), opacity: +at('o', i).toFixed(3) })), { duration: still ? 120 : (N - 1) / .06, delay: still ? 0 : delay, fill: 'both' });
  const g = n._go = { an, l, delay: still ? 0 : delay }; was?.an.cancel?.(); const home = Object.keys(REST).every(p => goal[p] === REST[p]);
  return an.finished.then(() => { if (n._go !== g) return false; if (home) { n._go = null; an.cancel?.(); } return true; }, () => false);
}
const appear = (n, step = 0) => n.forEach((x, i) => mv(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 380, '--settle', i * step));
const TICK = '<svg width="14" height="14" viewBox="0 0 14 14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
let toastT;
/* one object changes its words: they roll in, and nothing around them jumps */
function roll(n, dir = 1) { // under a moving finger the words just change. Rolling each time would make them flicker
  const t = performance.now(), quick = n && t - (n._r ?? -1e3) < 210; if (n) n._r = t; return quick ? Promise.resolve() : mv(n, [{ opacity: .15, transform: `translateY(${7 * dir}px)` }, { opacity: 1, transform: 'none' }], 170, null);
}
/* the same for a title or a whole step: the old words leave while the new ones come. change() puts the new ones in, dir is 1 for onward and -1 for back, side is true for steps that lie next to each other */
function turn(n, change, dir = 1, side) {
  if (calm() || !n?.animate || !n.offsetWidth) { change(); return mv(n, [{ opacity: 0 }, { opacity: 1 }], 120, null); } const g = n.cloneNode(true), o = getComputedStyle(n).opacity, d = (side ? 26 : 8) * dir, T = side ? 'translateX(' : 'translateY('; let up = 0; for (let p = n.parentElement; p && p !== n.offsetParent; p = p.parentElement) up += p.scrollTop; // the old words stand in the frame around the scrolling part
  g.removeAttribute('id'); $$('[id]', g).forEach(q => q.removeAttribute('id')); g.inert = true; g.setAttribute('aria-hidden', 'true'); g.classList.add('was'); Object.assign(g.style, { position: 'absolute', margin: 0, left: n.offsetLeft + 'px', top: n.offsetTop - up + 'px', width: n.offsetWidth + 1 + 'px', height: n.offsetHeight + 'px', pointerEvents: 'none' });
  change(); n.after(g); mv(g, [{ opacity: o, transform: 'none' }, { opacity: 0, transform: `${T}${-d}px)` }], 110, null).then(() => g.remove()); return mv(n, [{ opacity: 0, transform: `${T}${d}px)` }, { opacity: 1, transform: 'none' }], side ? 380 : 260, '--settle', 50);
}
function flow(step) { let last = 0; const f = ts => { const dt = Math.min(.034, (ts - (last || ts - 16)) / 1000); last = ts; if (step(dt)) requestAnimationFrame(f); }; requestAnimationFrame(f); }
class Label { // a floating label that reshapes to fit its words
  constructor(n) { this.n = n; n.innerHTML = '<div></div>'; this.w = new Spring(0, SP.snap); this.h = new Spring(0, SP.snap); this.t = ''; this.on = false; }
  set(html) { if (html === this.t) return false; const had = this.t && this.on; this.t = html; if (!html) return this.show(false); const d = this.n.firstChild; d.innerHTML = html; const w = (d.offsetWidth || 172) + 28, h = (d.offsetHeight || 34) + 12; if (!had) { this.w.set(w); this.h.set(h); mv(this.n, [{ opacity: 0, scale: .86 }, { opacity: 1, scale: 1 }], 260, '--pop'); } else roll(d); this.w.go(w); this.h.go(h); this.show(true); return true; }
  show(v) { if (this.on && !v && !calm()) mv(this.n, [{ opacity: 1, scale: 1, visibility: 'visible' }, { opacity: 0, scale: .94, visibility: 'visible' }], 130, null); this.on = v; this.n.style.visibility = v ? 'visible' : 'hidden'; if (!v) this.t = ''; return true; }
  step(dt) { const m = this.w.step(dt) | this.h.step(dt); if (this.on || m) { this.n.style.width = this.w.x.toFixed(1) + 'px'; this.n.style.height = this.h.x.toFixed(1) + 'px'; } return !!m; }
}
function toast(t, undo, more) { // one note at a time. A new one takes over the one that is there, also when that is already leaving
  let d = $('#toast>div'); const w0 = d?.offsetWidth, h0 = d?.offsetHeight, plain = !more && !d?.classList.contains('ask'); if (!d) { d = el('<div></div>'); $('#toast').replaceChildren(d); } d.classList.remove('bye'); d.innerHTML = `<span>${esc(t)}</span>${undo ? '<button>Undo</button>' : ''}`; if (!more && d.classList.contains('ask')) Meets.last = null; d.classList.toggle('ask', !!more); if (more) d.append(more); // more: a row of choices under the words
  const bye = toast.bye = () => { if (!d.isConnected || d.classList.contains('bye')) return; clearTimeout(toastT); if (d.classList.contains('ask')) Meets.last = null; d.classList.add('bye'); slide(d, { y: 12, k: .95, o: 0 }, { s: SP.snap }).then(ok => ok && d.classList.contains('bye') && d.remove()); }; if (undo) $('button', d).onclick = () => { undo(); if ($('span', d)?.textContent === t) bye(); };
  if (w0) { const w1 = d.offsetWidth; roll(d.firstChild); if (plain && w1 !== w0 && d.offsetHeight === h0) d.classList.add('grow'), mv(d, [{ width: w0 + 'px', whiteSpace: 'nowrap' }, { width: w1 + 'px', whiteSpace: 'nowrap' }], 300, '--move').then(() => d.classList.remove('grow')); slide(d); } else slide(d, {}, { from: { y: 18, k: .94, o: 0 } }); const stay = toast.stay = () => { clearTimeout(toastT); toastT = setTimeout(bye, more ? 9000 : 3600); }; stay();
}
/* every button answers the finger at once: it gives way on touch and springs back on release. Things that are picked up, or that move by themselves, do it their own way (data-own) */
{ let hit = null, x0 = 0, y0 = 0; const own = '[data-b],[data-own],.mday,.wc,.ym,.je,#grip,#isle', up = () => { if (!hit) return; const n = hit, k = getComputedStyle(n).scale; hit = null; n.classList.remove('prs'); if (k && k !== 'none') mv(n, [{ scale: k }, { scale: 1 }], 340, '--pop'); };
  app.addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (!b || b.disabled || b.matches(own) || e.button > 0) return; up(); hit = b; x0 = e.clientX; y0 = e.clientY; b.classList.add('prs'); }, true);
  app.addEventListener('pointermove', e => { if (hit && Math.hypot(e.clientX - x0, e.clientY - y0) > 12) up(); }, { capture: true, passive: true }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up, true); }
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
