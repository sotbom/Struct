/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, app = $('#app');
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return document.adoptNode(t.content.firstChild); }; // adopted at once: an animation started on a node of a template's own document never runs
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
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
const appear = (n, step = 0) => n.forEach((x, i) => mv(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 380, '--settle', i * step));
const TICK = '<svg width="14" height="14" viewBox="0 0 14 14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
let toastT;
/* one object changes its words: they roll in, and nothing around them jumps */
const roll = (n, dir = 1) => mv(n, [{ opacity: .15, transform: `translateY(${7 * dir}px)` }, { opacity: 1, transform: 'none' }], 170, null);
function flow(step) { let last = 0; const f = ts => { const dt = Math.min(.034, (ts - (last || ts - 16)) / 1000); last = ts; if (step(dt)) requestAnimationFrame(f); }; requestAnimationFrame(f); }
class Label { // a floating label that reshapes to fit its words
  constructor(n) { this.n = n; n.innerHTML = '<div></div>'; this.w = new Spring(0, SP.snap); this.h = new Spring(0, SP.snap); this.t = ''; this.on = false; }
  set(html) { if (html === this.t) return false; const had = this.t && this.on; this.t = html; if (!html) return this.show(false); const d = this.n.firstChild; d.innerHTML = html; const w = (d.offsetWidth || 172) + 28, h = (d.offsetHeight || 34) + 12; if (!had) { this.w.set(Math.max(w * .8, w - 26)); this.h.set(h * .8); } else roll(d); this.w.go(w); this.h.go(h); this.show(true); return true; }
  show(v) { this.on = v; this.n.style.visibility = v ? 'visible' : 'hidden'; if (!v) this.t = ''; return true; }
  step(dt) { const m = this.w.step(dt) | this.h.step(dt); if (this.on || m) { this.n.style.width = this.w.x.toFixed(1) + 'px'; this.n.style.height = this.h.x.toFixed(1) + 'px'; } return !!m; }
}
function toast(t, undo) {
  let d = $('#toast>div:not(.bye)'); const had = !!d; if (!had) { d = el('<div></div>'); $('#toast').replaceChildren(d); } d.innerHTML = `<span>${esc(t)}</span>${undo ? '<button>Undo</button>' : ''}`;
  const bye = () => { d.classList.add('bye'); mv(d, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.96)' }], 200, null).then(() => d.classList.contains('bye') && d.remove()); }; if (undo) $('button', d).onclick = () => { undo(); d.remove(); };
  had ? roll(d.firstChild) : mv(d, [{ opacity: 0, transform: 'translateY(16px) scale(.94)' }, { opacity: 1, transform: 'none' }]); clearTimeout(toastT); toastT = setTimeout(bye, 3600);
}
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
