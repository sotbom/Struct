/* ---------- the check-in and the dot, over a simulated app ---------- */
const other = $('#other'), dot = $('#dot'), fan = $('#fan'); let run = 0;
$('#lines').innerHTML = [92, 100, 84, 97, 60, 0, 95, 88, 100, 71, 0, 98, 90, 94, 40, 0, 86, 100].map(w => `<i class="l" style="width:${w}%"></i>`).join('');
const openOther = () => { other.classList.add('on'); other.inert = false; return mv(other, [{ transform: 'translateY(100%)' }, { transform: 'none' }]); };
const lastEnd = () => afterPrayer(S.acts.at(-1)?.e ?? cur()?.s ?? S.now);
function log(t, n, hrs, deep) { const last = lastEnd(), from = Math.max(last, r5(S.now - hrs)), b = cur(); if (from > last && b) S.acts.push({ s: last, e: from, t: b.t, deep: b.deep }); if (S.now > from) S.acts.push({ s: from, e: S.now, t, n, deep }); }
async function leave(msg, to = 'journal') { other.inert = true; other.classList.remove('ask'); await hideSheet(card); dot.style.visibility = fan.style.visibility = 'hidden'; if (S.tour < 0) go('today', to, true); await mv(other, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: calm() ? 0 : 1 }], 380); other.classList.remove('on'); fire('answered'); if (S.tour < 0) toast(msg || 'Noted in your journal.'); }
function askCard() {
  const b = cur(); other.classList.add('ask');
  const act = { on: x => { x.classList.add('hit'); log(b.t, null, 9, b.deep); setTimeout(leave, 260); }, else: pick, brk: () => { log('break', null, .5, 0); leave('Break noted.'); }, no: () => leave('That time waits in your journal.'), k: x => tick(x.dataset.k) }; const w = S.tour < 0 ? offer(kind(b) === 'rest' ? 'rest' : kind(b), 15, b.t)[0] : null; onCard = act;
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:26px;margin:2px 0 14px">What are you doing?</h2><div class="stack"><button class="opt" data-a="on">On it<small>${esc(nameOf(b))}</small></button><button class="opt" data-a="else">Something else</button><button class="opt" data-a="brk">On a break</button></div>${w ? `<div class="wtd"><small>Also waiting</small>${trow(w).replace('data-k=', 'data-a="k" data-k=')}</div>` : ''}<button class="link wide" style="text-align:center;margin-top:6px" data-a="no">Not now</button>`);
}
function pick() {
  other.classList.add('ask'); onCard = { t: x => { const t = task(x.dataset.id); howLong(t.n, t.id, t.deep); }, new: () => { onCard = { k: x => { const n = $('#cn').value.trim(); n ? howLong(n, null, +x.dataset.d) : $('#cn').focus(); } }; swap(card, '<h2 style="margin-bottom:12px">Add new</h2><input class="in" id="cn" placeholder="Name of the task" aria-label="Name of the task" autocomplete="off"><div class="row" style="margin-top:12px"><button class="btn f" data-a="k" data-d="0">Shallow</button><button class="btn go f" data-a="k" data-d="1">Deep</button></div>'); $('#cn').focus(); } };
  swap(card, `<h2 style="margin-bottom:12px">What instead?</h2><div class="stack">${TASKS.filter(t => !t.rest && t.id !== cur()?.t).slice(0, 4).map(t => taskBtn(t)).join('')}<button class="opt" data-a="new" style="justify-content:center">Add new</button></div>`);
}
function howLong(n, id, deep) {
  let m = .5; onCard = { m: x => { m = +x.dataset.v; $$('.pill', card).forEach(p => p.setAttribute('aria-pressed', p === x)); }, ok: () => { log(id, n, m, deep); leave(); } };
  swap(card, `<h2>${esc(n)}</h2><p class="s" style="margin:2px 0 14px">For how long?</p><div class="row w">${[[.5, 'All of it'], [1 / 3, '20 min'], [1 / 6, '10 min'], [0, 'Just now']].map(([v, l], i) => `<button class="pill" data-a="m" data-v="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div><button class="btn go wide" style="margin-top:16px" data-a="ok">Save</button>`);
}
const D = { x: 0, y: 200 }, putDot = () => dot.style.transform = `translate(${D.x}px,${D.y}px)`; let dd = null;
function dotIn() { D.x = 0; D.y = Math.min(230, (other.clientHeight || 600) * .36); putDot(); dot.style.visibility = 'visible'; mv(dot, [{ opacity: 0 }, { opacity: 1 }], 1400, null); }
dot.onpointerdown = e => { dd = { x: e.clientX, y: e.clientY, ox: D.x, oy: D.y }; try { dot.setPointerCapture(e.pointerId); } catch {} };
dot.onpointermove = e => { if (!dd) return; const x = e.clientX - dd.x, y = e.clientY - dd.y; if (!dd.go && Math.hypot(x, y) < 8) return; dd.go = true; fan.style.visibility = 'hidden'; D.x = Math.min(0, dd.ox + x); D.y = Math.max(0, Math.min(other.clientHeight - 60, dd.oy + y)); putDot(); };
dot.onpointerup = () => { if (dd?.go) { const f = dot.style.transform, W = other.clientWidth - 56; D.x = D.x < -W / 2 ? -W : 0; putDot(); mv(dot, [{ transform: f }, { transform: dot.style.transform }], 470); dot._d = true; setTimeout(() => dot._d = false, 60); } dd = null; };
dot.onclick = () => {
  if (dot._d) return; if (fan.style.visibility === 'visible') { fan.style.visibility = 'hidden'; return; }
  const l = D.x < 0; Object.assign(fan.style, { visibility: 'visible', right: l ? 'auto' : '62px', left: l ? '62px' : 'auto', justifyItems: l ? 'start' : 'end', transform: `translateY(${Math.max(8, Math.min((other.clientHeight || 600) - 190, D.y - 58))}px)` });
  fan.innerHTML = '<button data-f="on">On it</button><button data-f="else">Something else</button><button data-f="brk">On a break</button>'; $$('button', fan).forEach((b, i) => mv(b, [{ opacity: 0, transform: `translateX(${l ? -20 : 20}px)` }, { opacity: 1, transform: 'none' }], 380, '--settle', i * 40));
};
fan.onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f, b = cur(); if (!f) return; dot.style.visibility = fan.style.visibility = 'hidden'; if (f === 'on') { log(b.t, null, 9, b.deep); leave(); } if (f === 'else') pick(); if (f === 'brk') { log('break', null, .5, 0); leave('Break noted.'); } };
function freeCard() { // once, when a break begins
  const b = cur(), l = offer('rest', (b.e - S.now) * 60).slice(0, 3); other.classList.add('ask'); onCard = { k: x => { tick(x.dataset.k); const n = $('#fc'); if (n.textContent !== 'Done') { n.textContent = 'Done'; roll(n); } }, no: () => leave(l.some(t => t.done != null) ? 'Ticked off. Enjoy the rest of your break.' : 'Enjoy your break.', 'now') };
  swap(card, `<p class="s num">${clock(S.now)}</p><h2 style="font-size:26px;margin:2px 0 4px">Break until ${clock(b.e)}</h2><p class="s" style="margin-bottom:8px">These fit, if you feel like it.</p>${l.map(t => trow(t).replace('data-k=', 'data-a="k" data-k=')).join('')}<button class="btn go wide" style="margin-top:14px" data-a="no" id="fc">Just rest</button>`);
}
function stopCard(until) { // the same card for anything that is fixed and comes from outside the box
  const b = cur(), s = S.now, len = until - s, W = b.e - b.s + len, bar = (k, h, t, c = '') => `<div class="bx ${k}" style="--c:${hueB(b)};flex:${(h / W).toFixed(3)} 1 0;${c}">${t}</div>`; other.classList.add('ask'); hum([20, 60, 20]);
  const goNow = () => { const q = stopOutside('Fixed stop', until); leave(q.first ? `The rest starts again at ${clock(q.first.s)}.` : 'Your box is closed.', 'now'); };
  onCard = { ok: goNow, five: () => { S.now = r5(S.now + 1 / 12); goNow(); } };
  swap(card, `<p class="s num">${clock(s)}</p><h2 style="font-size:26px;margin:2px 0 4px">Time to stop</h2><p>${esc(nameOf(b))} pauses here. The other ${dur(b.e - s)} starts again at ${clock(until)}.</p><div class="cutbar num" aria-hidden="true">${bar(kind(b), s - b.s, dur(s - b.s))}${bar('rest', len, 'Stop')}${bar(kind(b), b.e - s, dur(b.e - s))}</div><div class="stack"><button class="btn go" data-a="ok">I’ve stopped</button><button class="btn" data-a="five">5 more minutes</button></div><p class="s" style="margin-top:12px">This is for anything with a fixed time, like a prayer or an appointment.</p>`);
}
async function moment(kindOf, x) { const me = ++run; openOther(); await wait(calm() ? 200 : 800); if (me === run) kindOf === 'dot' ? dotIn() : kindOf === 'free' ? freeCard() : kindOf === 'stop' ? stopCard(x) : askCard(); }
