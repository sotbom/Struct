/* ---------- when boxes meet: the live page, and the three ways to choose from ---------- */
const WAY = { stop: ['Stop', 'It ends where the next box begins'], push: ['Push', 'The next box moves later'], trim: ['Trim', 'The next box gets shorter'] }, way_ = () => WAYS.includes(SET.rule.meet) ? SET.rule.meet : 'push';
const setWay = w => { if (SET.rule.meet !== w) { SET.rule.meet = w; setKeep(); } };
/* One movement of one box in one day. It remembers where every other box was, so they can make room while the finger moves, and go home when it goes away */
class Meeting {
  constructor(n, b) { this.n = n; this.b = b; this.key = ''; this.parts = new Map(); this.base = S.plan[n].filter(x => x !== b).map(x => [x, x.s, x.e]); this.list = this.base.map(([x]) => ({ ...x })); this.env = { o: dayFrom(n), now: n === TODAY ? S.now : n < TODAY ? 1e9 : -1e9 }; }
  try(s, e, from, way = way_()) { return Meet.solve(this.list, { s, e, from }, way, this.env); }
  show(r) { // puts the others where r wants them, and home without it. True when something changed
    const key = r?.ok ? [...r.moves, ...r.parts].map(m => m.b.id + m.s + '-' + m.e).join() : ''; if (key === this.key) return false; this.key = key; this.r = r;
    const to = new Map((key ? r.moves : []).map(m => [m.b.id, m])); for (const [x, s, e] of this.base) { const m = to.get(x.id); x.s = m ? m.s : s; x.e = m ? m.e : e; }
    const now = new Set((key ? r.parts : []).map(p => p.b.id)); for (const [id, x] of this.parts) if (!now.has(id)) { this.parts.delete(id); S.plan[this.n] = S.plan[this.n].filter(q => q !== x); }
    if (key) for (const p of r.parts) { let x = this.parts.get(p.b.id); if (!x) { const { own, ahead, ...q } = p.b; x = { ...q, id: 'b' + ++uid, from: p.b.id, part: 1 }; this.parts.set(p.b.id, x); S.plan[this.n].push(x); } x.s = p.s; x.e = p.e; } return true;
  }
  get on() { return !!this.key; }
}
const cutName = (t, n = 20) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
/* what happened to the others, or why it goes no further. One short sentence */
function meetWords(r, way = way_()) { // the box in your hand is the one that does it, so a name can stand for one thing or for many
  const N = b => cutName(nameOf(b)), l = r.moves; if (!r.ok) return r.why === 'pin' ? `${N(r.b)} can’t move` : r.why === 'begun' ? `${N(r.b)} can’t move any more` : r.why === 'short' ? `${N(r.b)} can’t get shorter` : r.why === 'room' ? `No room to move ${N(r.b)}` : r.why === 'box' ? `It meets ${N(r.b)}` : dayFrom() ? 'The day has no room left' : 'No room left before midnight';
  if (!l.length) return ''; if (way === 'trim') return r.parts.length ? `Splits ${N(l[0].b)} in two` : l.length > 1 ? `Trims ${l.length} boxes` : `Trims ${N(l[0].b)} by ${dur(l[0].b.e - l[0].b.s - l[0].e + l[0].s)}`; return `Moves ${N(l[0].b)} to ${clock(l[0].s)}${l.length > 1 ? `, and ${l.length - 1} more` : ''}`;
}
/* the choice after a box was let go. opts holds for each way where the box would be and what the others would do, or why it can't be */
const Meets = {
  last: null, sig: o => o && !o.no ? [o.s, o.e, ...o.r.moves.map(m => m.b.id + m.s + m.e)].join() : '',
  offer(mt, b, opts, undo, put) { const l = new Set(WAYS.map(w => Meets.sig(opts[w])).filter(Boolean)); return Meets.last = l.size > 1 || mt.on ? { ask: l.size > 1, mt, b, opts, undo, put: put || (o => { b.s = o.s; b.e = o.e; }) } : null; }, // ask: there is something to choose
  seg: (l, on = way_()) => `<div class="wy" role="group" aria-label="When boxes meet" style="--i:${WAYS.indexOf(on)}">${WAYS.map(w => `<button data-a="way" data-w="${w}" aria-pressed="${w === on}"${l?.opts[w].no || l && !Meets.sig(l.opts[w]) ? ' class="cant"' : ''}>${WAY[w][0]}</button>`).join('')}</div>`,
  words(l, w = way_()) { const o = l.opts[w]; if (o.no) return meetWords(o.no, w); return meetWords(o.r, w) || o.say || (o.at ? `It stops at ${clock(o.at)}` : 'Nothing else moves'); },
  slide(g, w) { g.style.setProperty('--i', WAYS.indexOf(w)); $$('button', g).forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)); hum(8); },
  lands: (s, was) => s === was ? `It stays at ${clock(s)}` : `It lands at ${clock(s)}`,
  /* another way: the page goes there from where it is */
  pick(x, say) { const l = Meets.last, w = x.dataset.w, o = l?.opts[w]; if (!l) return; const p = (n, t) => { if (n.textContent !== t) { n.textContent = t; roll(n); } }; if (x.classList.contains('cant')) { hum(24); mv(x, [{ transform: 'none' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return p(say, Meets.words(l, w) + '.'); } Meets.slide(x.parentNode, w); setWay(w); l.mt.show(null); l.put(o); l.mt.show(o.r); page?.sync(); p(say, Meets.words(l) + '.'); },
  back() { const l = Meets.last; Meets.last = null; if (!l) return; l.mt.show(null); l.undo(); page?.sync(); }, // everything as it was before the finger came
  note() { const l = Meets.last; if (!l) return; if (!l.ask) return toast(Meets.words(l) + '.', () => { Meets.last = l; Meets.back(); }); const x = el(Meets.seg(l)); toast(Meets.words(l) + '.', () => Meets.back(), x); x.onclick = e => { const b = e.target.closest('button'); if (b) { Meets.pick(b, $('#toast span')); toast.stay?.(); } }; },
  gone() { if (Meets.last) { Meets.last = null; if ($('#toast .wy')) toast.bye?.(); } },
  row: b => Meets.last?.b === b ? `<div class="wyr"><p class="s">${esc(Meets.words(Meets.last))}.</p>${Meets.last.ask ? Meets.seg(Meets.last) : ''}</div>` : ''
};
/* the same in a sheet that changes one box by hand: a line that says what happens, and the three ways once boxes meet */
const clashRow = () => `<div class="wyf shut" id="clf"><div><p class="s" id="clash" aria-live="polite"></p></div></div><div class="wyf shut" id="wyf" inert><div>${Meets.seg()}</div></div>`;
function clash(words_, meets) { const n = $('#clash'), f = $('#wyf'); $('#clf').classList.toggle('shut', !words_ && f.inert && !meets); if (words_ && n.textContent !== words_) { const o = n.textContent; n.textContent = words_; if (o) roll(n); } else if (!words_ && n.textContent) { n.textContent = f.inert ? '' : 'Nothing else moves.'; } if (meets) { f.classList.remove('shut'); f.inert = false; } }
