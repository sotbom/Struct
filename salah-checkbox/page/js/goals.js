HELP['goals.season'] = ['Two or three goals', ['These lead everything else this season, which is three months long.', 'The hours are the deep work you’ve done for each goal since the season began. They come from your journal.', 'Tap a goal to see its steps, and tick a step when it’s done.']];
HELP['goals.projects'] = ['Three at a time', ['Only three projects can be active. The rest wait, so nothing is forgotten and nothing piles up.', 'The hours are the deep work done for each one this season.']];
/* a season is three calendar months, and its hours are counted from its first day */
const seasonOf = () => { const m = Math.floor(mi(TODAY) / 3) * 3; return [doy(m, 1), m]; }, deepOn = (c, a, z = TODAY) => range_(a, Math.min(z, TODAY)).reduce((t, n) => t + stretches(n).filter(q => q.c === c).reduce((q, x) => q + Math.max(0, (n === TODAY ? Math.min(x.e, S.now) : x.e) - x.s), 0), 0);
WHEN.goals = () => { const m = seasonOf()[1]; return `${mName(m)} to ${mName(m + 2)}`; };
/* a new goal or project: its name, and the work that counts toward it. Its hours are the deep hours of that task */
function workSheet(title, p, w, done, more = '') {
  const l = TASKS.filter(t => !t.rest); let t = w?.t ?? (w ? l.find(q => q.c === w.c)?.id : '') ?? '';
  openSheet(top_(title, p, 'Cancel') + `<input class="in" id="gn" placeholder="Name" aria-label="Name" autocomplete="off" enterkeyhint="done" value="${esc(w?.n || '')}">${more}<p class="s" style="margin:14px 2px 8px">Which work counts toward it?</p><div class="row w">${pillOn('t', '', 'A new task with this name', !t)}${l.map(k => pillOn('t', k.id, `<i class="sw3" style="--c:${hue(k)}"></i>${esc(k.n)}`, k.id === t)).join('')}</div><button class="btn go wide" style="margin-top:18px" data-a="ok">${w ? 'Save' : 'Add it'}</button>`, {
    t: x => { t = x.dataset.v; $$('[data-a=t]', sheet).forEach(q => q.setAttribute('aria-pressed', q === x)); },
    ok: () => { const n = $('#gn').value.trim(), why = $('#gw')?.value.trim() || ''; if (!n) return $('#gn').focus(); const k = task(t) || addTask(n, null, 1); closeSheet(); done({ n, why, t: k.id, c: k.c }); }
  }); if (!w) $('#gn').focus();
}
const goalSheet = (g, then) => workSheet(g ? 'Change this goal' : 'New goal', g ? '' : 'What should these three months lead to?', g, q => { if (g) Object.assign(g, q); else { GOALS.push({ ...q, ms: [], done: 0 }); S.share.push(2); openG = GOALS.length - 1; } then(); }, `<input class="in" id="gw" style="margin-top:10px" placeholder="Why it matters, if you like" aria-label="Why it matters" autocomplete="off" value="${esc(g?.why || '')}">`);
const ticks = g => g.on ??= g.ms.map((_, j) => j < g.done), steps_ = g => !g.ms.length ? 'No steps yet' : g.done === g.ms.length ? `All ${g.ms.length} steps done` : `${g.done} of ${g.ms.length} steps`, DOWN = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>';
let openG = 0;
V['goals.season'] = () => {
  if (!GOALS.length) { pane.innerHTML = '<div class="tnone"><h2>What matters this season?</h2><p class="s">Pick two or three goals for the next months. Your deep hours are then counted for each one.</p><button class="btn go wide" data-ng>Add a goal</button></div>'; pane.onclick = e => { if (e.target.closest('[data-ng]')) goalSheet(null, again); }; return; }
  const from = seasonOf()[0], w = weekOf(TODAY), hrs = GOALS.map(g => deepOn(g.c, from)), all = hrs.reduce((a, b) => a + b, 0), week = g => { const a = deepOn(g.c, w), b = w - 7 < S.since ? null : deepOn(g.c, w - 7, w - 1); return `<b>${Cap(hr0(a))}</b> this week${b === null ? '' : `, ${hr0(b)} last week`}`; };
  pane.innerHTML = `<div class="gtop"><p class="s">Deep work on your goals this season</p><p class="big sum">${huge(all)}</p></div>` + GOALS.map((g, i) => `<div class="item goal" style="--c:${HUES[g.c]}"><button class="ghead" data-g="${i}" aria-expanded="${openG === i}"><h2>${esc(g.n)}</h2><b class="num${hrs[i] > 1 / 120 ? '' : ' no_'}">${hr0(hrs[i])}</b><span class="s">${esc(g.why)}</span><span class="gst">${dots(g)}<small class="num">${steps_(g)}</small></span><i class="gch">${DOWN}</i></button><div class="gopen"><p class="s num">${week(g)}</p>${g.ms.map((m, j) => `<button class="mile" data-s="${j}" aria-pressed="${ticks(g)[j]}"><span class="tick">${TICK}</span><span>${esc(m)}</span></button>`).join('')}<div class="row gmore"><button class="link" data-gs="${i}">Add a step</button><button class="link" data-gc="${i}">Change</button><button class="link" data-gr="${i}">Remove</button></div></div></div>`).join('') + (GOALS.length < 3 ? '<div class="item"><button class="btn wide" data-ng>Add a goal</button></div>' : '');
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
    const m = e.target.closest('[data-ng],[data-gs],[data-gc],[data-gr]')?.dataset; if (m) {
      if ('ng' in m) return goalSheet(null, again); const g = GOALS[m.gs ?? m.gc ?? m.gr]; if (m.gc) return goalSheet(g, again);
      if (m.gr) { const i = +m.gr, sh = S.share[i]; GOALS.splice(i, 1); S.share.splice(i, 1); again(); return toast(`${g.n} is removed.`, () => { GOALS.splice(i, 0, g); S.share.splice(i, 0, sh); if (S.tab === 'goals') again(); }); }
      return openSheet(top_('New step', esc(g.n), 'Cancel') + '<input class="in" id="gn" placeholder="What comes next?" aria-label="Step" autocomplete="off" enterkeyhint="done"><button class="btn go wide" style="margin-top:14px" data-a="ok">Add it</button>', { ok: () => { const n = $('#gn').value.trim(); if (!n) return $('#gn').focus(); ticks(g).push(false); g.ms.push(n); closeSheet(); again(); } }), $('#gn').focus();
    }
    const a = e.target.closest('[data-g]'), b = e.target.closest('[data-s]'); if (a) turn(+a.dataset.g); if (!b) return; const i = nodes.indexOf(b.closest('.goal')), g = GOALS[i], j = +b.dataset.s, t = ticks(g); t[j] = !t[j]; g.done = t.filter(Boolean).length; b.setAttribute('aria-pressed', t[j]); mv($('.tick', b), [{ transform: 'scale(.7)' }, { transform: 'none' }], 420, '--pop');
    $$('.ms i', nodes[i]).forEach((n, k) => n.classList.toggle('on', k < g.done)); $('.ms', nodes[i]).setAttribute('aria-label', steps_(g)); const l = $('.gst small', nodes[i]); l.textContent = steps_(g); roll(l, t[j] ? 1 : -1);
  };
  offPage = () => { dead = true; pane.onpointerdown = null; };
};
V['goals.projects'] = () => {
  const add = () => workSheet('New project', ACT.length < 3 ? '' : 'Three are active, so this one waits.', null, q => { (ACT.length < 3 ? ACT : HOLD).push([q.n, q.c]); again(); });
  if (!ACT.length && !HOLD.length) { pane.innerHTML = '<div class="tnone"><h2>No projects yet</h2><p class="s">A project is work with an end. Three can be active, and the rest wait their turn.</p><button class="btn go wide" data-np>Add a project</button></div>'; pane.onclick = e => { if (e.target.closest('[data-np]')) add(); }; return; }
  const from = seasonOf()[0], left = 3 - ACT.length, r = ([n, c], a) => { const h = deepOn(c, from); return `<div class="item row proj" data-e="${esc(n)}"><i class="sw" style="--c:${HUES[c]}"></i><span class="f"><b>${esc(n)}</b><small class="num">${h > 1 / 120 ? `${dur(h)} of deep work` : 'No deep work yet'}</small></span>${a}</div>`; };
  pane.innerHTML = `<div class="ph" data-e="act"><h2>Active</h2><span class="s num">${ACT.length} of 3</span></div>` + ACT.map((p, i) => r(p, `<button class="pill" data-p="${i}">Pause</button>`)).join('') + (left ? `<div class="item" data-e="room"><p class="s">Room for ${['', 'one', 'two', 'three'][left]}${ACT.length ? ' more' : ''}. ${HOLD.length ? 'Start one from below.' : 'Nothing is waiting.'}</p></div>` : '') + '<div class="ph" data-e="hold"><h2>Waiting</h2></div>' + (HOLD.map((p, i) => r(p, `<button class="pill" data-s="${i}">Start</button>`)).join('') || '<div class="item" data-e="none"><p class="s">No projects are waiting.</p></div>') + '<div class="item" data-e="add"><button class="btn wide" data-np>Add a project</button></div>';
  const lift = n => { again(); const q = $$('.proj', pane).find(x => x.dataset.e === n); if (q) q.style.zIndex = 1; }; // the one that changes place passes over the others
  pane.onclick = e => {
    if (e.target.closest('[data-np]')) return add(); const p = e.target.closest('[data-p]'), s = e.target.closest('[data-s]'); if (p) { HOLD.unshift(ACT.splice(+p.dataset.p, 1)[0]); lift(HOLD[0][0]); } if (!s) return; const w = HOLD[s.dataset.s], start = () => { HOLD.splice(HOLD.indexOf(w), 1); ACT.push(w); lift(w[0]); };
    if (ACT.length < 3) return start(); openSheet(top_('Three is the limit', `Which one makes room for ${esc(w[0])}?`) + `<div class="stack">${ACT.map((a, i) => `<div class="row"><b class="f" style="font-weight:600">${esc(a[0])}</b><button class="pill" data-a="pz" data-i="${i}">Pause</button><button class="pill" data-a="fn" data-i="${i}">Finish</button></div>`).join('')}</div>`, { pz: x => { HOLD.unshift(ACT.splice(+x.dataset.i, 1)[0]); closeSheet(); start(); }, fn: x => { const was = [[...ACT], [...HOLD]], [a] = ACT.splice(+x.dataset.i, 1); closeSheet(); start(); toast(`${a[0]} is finished.`, () => { [ACT, HOLD] = was; if (S.tab === 'goals') again(); }); } });
  };
};
