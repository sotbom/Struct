/* ---------- colors: every task has one, and you pick it ----------
   A color belongs to the task, not to a box. So a new one shows on every screen at once, in the past and ahead, and the hours of a goal stay where they are.
   On the screen each task's color goes through a variable of its own on #app. When it changes, that one variable flows from the old color to the new one
   and everything that shows the task follows, also half way through an earlier change */
const COLORS = { blue: 'Blue', navy: 'Navy', teal: 'Teal', green: 'Green', ochre: 'Ochre', brown: 'Brown', indigo: 'Indigo', violet: 'Violet', plum: 'Plum', pink: 'Pink', wine: 'Wine', slate: 'Slate' }, CKEYS = Object.keys(COLORS);
const varOf = key => '--h-' + key.replace(/[^a-z0-9]/gi, c => '_' + c.codePointAt(0).toString(16)), dyes = new Map(); // the variables in use: those of the tasks that ever got a new color
const toneT = t => t ? `var(${varOf(t.id)},${hue(t)})` : 'transparent', toneN = (n, was) => `var(${varOf('n:' + n)},${S.tint[n] ? HUES[S.tint[n]] : was})`, tone = b => taskOf(b) || !b.n ? toneT(taskOf(b)) : toneN(b.n, b.c ? HUES[b.c] : 'transparent');
/* what gets a color: a task, or the name that a routine gives its boxes. Every box with that name wears it */
const paintOf = b => { const t = taskOf(b); return t ? { id: t.id, n: t.n, rest: !!t.rest } : b.n && b.role ? { n: b.n, rest: kind(b) === 'rest', was: b.c } : null; };
const paintIs = p => p.id ? task(p.id)?.c || '' : S.tint[p.n] || p.was || '', hexOf = p => HUES[paintIs(p)] || 'transparent', toneP = p => p.id ? toneT(task(p.id)) : toneN(p.n, p.was ? HUES[p.was] : 'transparent');
const dye = () => { for (const [v, p] of dyes) app.style.setProperty(v, hexOf(p)); }; // the sample and your own days have different tasks behind the same variables
function recolor(p, c) {
  const v = varOf(p.id || 'n:' + p.n); let from = hexOf(p);
  if (dyes.has(v)) from = getComputedStyle(app).getPropertyValue(v).trim() || from; // from where it is now
  else { try { CSS.registerProperty({ name: v, syntax: '<color>', inherits: true, initialValue: from }); } catch {} }
  dyes.set(v, p); if (p.id) task(p.id).c = c || undefined; else S.tint[p.n] = c || undefined;
  const to = hexOf(p); app.classList.add('dyeing'); clearTimeout(dyes.t); dyes.t = setTimeout(() => app.classList.remove('dyeing'), 500); app.style.setProperty(v, to); mv(app, [{ [v]: from }, { [v]: to }], 460, '--settle');
}
/* twelve colors, and one outline that goes from the old one to the new one */
const ringAt = c => { const i = CKEYS.indexOf(c); return i < 0 ? 'opacity:0' : `--x:${i % 6};--y:${Math.floor(i / 6)}`; };
const palette = c => `<div class="pal" role="group" aria-label="Color">${CKEYS.map(k => `<button data-a="c" data-c="${k}" aria-label="${COLORS[k]}" aria-pressed="${k === c}" style="--c:${HUES[k]}"><i></i></button>`).join('')}<i class="pring" style="${ringAt(c)}"></i></div>`;
function pickColor(c) {
  const r = $('.pring', sheet); if (c && r.style.opacity === '0') { r.style.transition = 'none'; r.style.cssText = ringAt(c) + ';opacity:0;transition:none'; r.offsetWidth; } // there was none, so it comes up where it is
  if (c) r.style.cssText = ringAt(c); else r.style.opacity = 0; $$('.pal [data-c]', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c));
}
/* the row on a box's sheet */
const colorRow = b => { const p = paintOf(b); if (!p) return ''; const c = paintIs(p); return `<button class="row sp crow" data-a="col"><span>Color</span><span class="cnow" style="--c:${toneP(p)}"><i class="sw${c ? '' : ' bare'}"></i>${COLORS[c] || 'None'}<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 5l5 5-5 5"/></svg></span></button>`; };
/* every name a routine puts on this week's pages, once */
const routineNames = () => { const m = new Map(); if (S.who?.w) for (let n = TODAY; n < TODAY + 7; n++) for (const b of n in S.plan ? S.plan[n] : []) if (b.role && !b.t && b.k !== 'pray' && b.k !== 'go' && b.n && !taskOf(b) && !m.has(b.n)) m.set(b.n, paintOf(b)); return [...m.values()]; };
const paints = () => { const l = TASKS.map(t => ({ id: t.id, n: t.n, rest: !!t.rest })), o = routineNames(); return [...l.filter(p => !p.rest), ...o.filter(p => !p.rest), ...l.filter(p => p.rest), ...o.filter(p => p.rest)]; };
function colorSheet(p, back) {
  const bx = (k, w) => `<div class="bx ${k}" style="--c:${toneP(p)}"><b>${esc(p.n)}</b><small>${w}</small></div>`, all = paints().filter(q => q.id !== p.id || q.n !== p.n); let c = paintIs(p);
  const say = () => { const l = c ? all.filter(q => paintIs(q) === c).map(q => esc(q.n)) : []; return `<b>${COLORS[c] || 'No color'}</b>${l.length ? `, also ${l.length > 2 ? `${l[0]} and ${l.length - 1} more` : l.join(' and ')}` : ''}`; };
  const to = n => { if (n === c) return; hum(8); c = n; recolor(p, c); pickColor(c); const s = $('#csay'); s.innerHTML = say(); roll(s); $('.nocol', sheet)?.setAttribute('aria-pressed', !c); };
  openSheet(top_('Pick a color', '', 'Back') + `<div class="cshow">${p.rest ? bx('rest', 'Rest') : bx('deep', 'Deep') + bx('shallow', 'Shallow')}</div>${palette(c)}${p.rest ? `<button class="pill nocol wide" data-a="none" aria-pressed="${!c}">No color</button>` : ''}<p class="s" id="csay" aria-live="polite">${say()}</p><button class="btn go wide" data-a="ok">Done</button>`, { x: back, ok: back, none: () => to(''), c: x => to(x.dataset.c) }, null);
}
function taskColors(back) {
  const l = paints(); openSheet(top_('Task colors', 'Tap one to give it another color', 'Back') + `<div class="tasks">${l.map((p, i) => `<button class="opt" data-a="p" data-i="${i}" style="--c:${toneP(p)}"><i class="sw${paintIs(p) ? '' : ' bare'}"></i>${esc(p.n)}</button>`).join('')}</div>`, { x: back, p: x => colorSheet(l[x.dataset.i], () => taskColors(back)) }, null);
}
