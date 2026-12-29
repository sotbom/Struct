HELP['goals.season'] = ['Two or three goals', ['These lead everything else this season, which is three months long.', 'The hours are the deep work you’ve done for each goal since the season began. They come from your journal.', 'Tap a goal to see its steps, and tick a step when it’s done.']];
HELP['goals.projects'] = ['Three at a time', ['Only three projects can be active. The rest wait, so nothing is forgotten and nothing piles up.', 'The hours are the deep work done for each one this season.']];
/* a season is three calendar months, and its hours are counted from its first day */
const seasonOf = () => { const m = Math.floor(dm(TODAY)[1] / 3) * 3; return [doy(m, 1), m]; }, deepOn = (c, a, z = TODAY) => range_(a, Math.min(z, TODAY)).reduce((t, n) => t + stretches(n).filter(q => q.c === c).reduce((q, x) => q + Math.max(0, (n === TODAY ? Math.min(x.e, S.now) : x.e) - x.s), 0), 0);
WHEN.goals = () => { const m = seasonOf()[1]; return `This season, ${MN[m]} to ${MN[m + 2]}`; };
const ticks = g => g.on ??= g.ms.map((_, j) => j < g.done), steps_ = g => g.done === g.ms.length ? `All ${g.ms.length} steps done` : `${g.done} of ${g.ms.length} steps`, DOWN = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>';
let openG = 0;
V['goals.season'] = () => {
  const from = seasonOf()[0], w = weekOf(TODAY), hrs = GOALS.map(g => deepOn(g.c, from)), all = hrs.reduce((a, b) => a + b, 0), week = g => { const a = deepOn(g.c, w), b = w - 7 < S.since ? null : deepOn(g.c, w - 7, w - 1); return `<b>${Cap(hr0(a))}</b> this week${b === null ? '' : `, ${hr0(b)} last week`}`; };
  pane.innerHTML = `<div class="gtop"><p class="s">Deep work on your goals this season</p><p class="big sum">${huge(all)}</p></div>` + GOALS.map((g, i) => `<div class="item goal" style="--c:${HUES[g.c]}"><button class="ghead" data-g="${i}" aria-expanded="${openG === i}"><h2>${esc(g.n)}</h2><b class="num${hrs[i] > 1 / 120 ? '' : ' no_'}">${hr0(hrs[i])}</b><span class="s">${esc(g.why)}</span><span class="gst">${dots(g)}<small class="num">${steps_(g)}</small></span><i class="gch">${DOWN}</i></button><div class="gopen"><p class="s num">${week(g)}</p>${g.ms.map((m, j) => `<button class="mile" data-s="${j}" aria-pressed="${ticks(g)[j]}"><span class="tick">${TICK}</span><span>${esc(m)}</span></button>`).join('')}</div></div>`).join('');
  /* a goal opens by uncovering its steps while the goals under it make room. One spring for each, so a second tap turns it around half way */
  const nodes = $$('.goal', pane), into = nodes.map(n => $('.gopen', n)), chev = nodes.map(n => $('.gch svg', n)), sp = GOALS.map((_, i) => new Spring(openG === i ? 1 : 0, SP.move, .002)), sc = new Spring(0, SP.move, .5), H = []; let M = 0, going = false, dead = false, pull = false;
  const draw = () => {
    let up = 0; nodes.forEach((n, i) => {
      const p = sp[i].x, o = into[i]; n.style.transform = Math.abs(up) > .05 ? `translateY(${(-up).toFixed(1)}px)` : ''; chev[i].style.transform = `rotate(${(p * 180).toFixed(1)}deg)`; o.hidden = !p && !sp[i].to; if (o.hidden) return;
      const hid = (1 - p) * H[i]; o.style.clipPath = p === 1 ? '' : `inset(0 -20px ${hid.toFixed(1)}px)`; o.style.opacity = Math.max(0, Math.min(1, p * 1.5 - .3)).toFixed(2); up += hid;
    });
    const lim = Math.max(0, M - up); if (pull) pane.scrollTop = Math.min(lim, sc.x); else if (pane.scrollTop > lim) pane.scrollTop = lim;
  };
  const size = () => { into.forEach((o, i) => { if (!o.hidden) H[i] = o.offsetHeight; }); M = pane.scrollHeight - pane.clientHeight; };
  const run_ = () => { if (going) return; going = true; flow(dt => { if (dead) return false; let m = false; sp.forEach(q => { m = q.step(dt) || m; }); if (pull && !sc.step(dt) && !m) { draw(); pull = false; } draw(); if (!m && !pull) going = false; return going; }); };
  const turn = i => {
    openG = openG === i ? -1 : i; into.forEach((o, j) => { if (openG === j) o.hidden = false; }); size(); sp.forEach((q, j) => q.go(openG === j ? 1 : 0)); nodes.forEach((n, j) => $('.ghead', n).setAttribute('aria-expanded', openG === j)); pull = false;
    if (openG >= 0) { const top = nodes[i].offsetTop - pane.offsetTop - into.reduce((t, o, j) => t + (j < i && !o.hidden ? H[j] : 0), 0), y = pane.scrollTop, want = Math.max(0, Math.min(top - 8, Math.max(y, top + nodes[i].offsetHeight - pane.clientHeight))); if (want !== y) { sc.set(y).go(want); pull = true; } } // the page follows, so the steps are in view
    draw(); run_();
  };
  size(); draw(); pane.onpointerdown = () => { pull = false; };
  pane.onclick = e => {
    const a = e.target.closest('[data-g]'), b = e.target.closest('[data-s]'); if (a) turn(+a.dataset.g); if (!b) return; const i = nodes.indexOf(b.closest('.goal')), g = GOALS[i], j = +b.dataset.s, t = ticks(g); t[j] = !t[j]; g.done = t.filter(Boolean).length; b.setAttribute('aria-pressed', t[j]); mv($('.tick', b), [{ transform: 'scale(.7)' }, { transform: 'none' }], 420, '--pop');
    $$('.ms i', nodes[i]).forEach((n, k) => n.classList.toggle('on', k < g.done)); $('.ms', nodes[i]).setAttribute('aria-label', steps_(g)); const l = $('.gst small', nodes[i]); l.textContent = steps_(g); roll(l, t[j] ? 1 : -1);
  };
  offPage = () => { dead = true; pane.onpointerdown = null; };
};
let ACT = [['Client proposal', 'blue'], ['Website plan', 'plum'], ['Order form', 'teal']], HOLD = [['Price list as a PDF', 'ochre'], ['Reading notes', 'indigo'], ['Portfolio photos', 'pink']];
V['goals.projects'] = () => {
  const from = seasonOf()[0], left = 3 - ACT.length, r = ([n, c], a) => { const h = deepOn(c, from); return `<div class="item row proj" data-e="${esc(n)}"><i class="sw" style="--c:${HUES[c]}"></i><span class="f"><b>${esc(n)}</b><small class="num">${h > 1 / 120 ? `${dur(h)} of deep work` : 'No deep work yet'}</small></span>${a}</div>`; };
  pane.innerHTML = `<div class="ph" data-e="act"><h2>Active</h2><span class="s num">${ACT.length} of 3</span></div>` + ACT.map((p, i) => r(p, `<button class="pill" data-p="${i}">Pause</button>`)).join('') + (left ? `<div class="item" data-e="room"><p class="s">Room for ${['', 'one', 'two', 'three'][left]}${ACT.length ? ' more' : ''}. ${HOLD.length ? 'Start one from below.' : 'Nothing is waiting.'}</p></div>` : '') + '<div class="ph" data-e="hold"><h2>Waiting</h2></div>' + (HOLD.map((p, i) => r(p, `<button class="pill" data-s="${i}">Start</button>`)).join('') || '<div class="item" data-e="none"><p class="s">No projects are waiting.</p></div>');
  const lift = n => { again(); const q = $$('.proj', pane).find(x => x.dataset.e === n); if (q) q.style.zIndex = 1; }; // the one that changes place passes over the others
  pane.onclick = e => {
    const p = e.target.closest('[data-p]'), s = e.target.closest('[data-s]'); if (p) { HOLD.unshift(ACT.splice(+p.dataset.p, 1)[0]); lift(HOLD[0][0]); } if (!s) return; const w = HOLD[s.dataset.s], start = () => { HOLD.splice(HOLD.indexOf(w), 1); ACT.push(w); lift(w[0]); };
    if (ACT.length < 3) return start(); openSheet(top_('Three is the limit', `Which one makes room for ${esc(w[0])}?`) + `<div class="stack">${ACT.map((a, i) => `<div class="row"><b class="f" style="font-weight:600">${esc(a[0])}</b><button class="pill" data-a="pz" data-i="${i}">Pause</button><button class="pill" data-a="fn" data-i="${i}">Finish</button></div>`).join('')}</div>`, { pz: x => { HOLD.unshift(ACT.splice(+x.dataset.i, 1)[0]); closeSheet(); start(); }, fn: x => { const was = [[...ACT], [...HOLD]], [a] = ACT.splice(+x.dataset.i, 1); closeSheet(); start(); toast(`${a[0]} is finished.`, () => { [ACT, HOLD] = was; if (S.tab === 'goals') again(); }); } });
  };
};
