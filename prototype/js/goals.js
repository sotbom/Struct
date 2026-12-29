HELP['goals.season'] = ['Two or three goals', ['These lead everything else. Tick a step when it’s done.']];
HELP['goals.projects'] = ['Three at a time', ['Only three projects can be active. The rest wait, so nothing is forgotten and nothing piles up.']];
let openG = 0;
V['goals.season'] = () => {
  pane.innerHTML = GOALS.map((g, i) => `<div class="item"><button class="wide" data-g="${i}" aria-expanded="${openG === i}"><h2 style="font-size:19px">${g.n}</h2><p class="s">${g.why}</p>${dots(g)}</button>${openG === i ? `<div style="margin-top:8px">${g.ms.map((m, j) => `<button class="mile" data-s="${j}" aria-pressed="${j < g.done}"><span class="tick">${TICK}</span>${m}</button>`).join('')}</div>` : ''}</div>`).join('');
  pane.onclick = e => { const g = e.target.closest('[data-g]'), s = e.target.closest('[data-s]'), y = pane.scrollTop; if (g) openG = openG === +g.dataset.g ? -1 : +g.dataset.g; if (s) { const j = +s.dataset.s; GOALS[openG].done = j < GOALS[openG].done ? j : j + 1; } if (g || s) { again(); pane.scrollTop = y; } };
};
let ACT = [['Client proposal', 'blue'], ['Website plan', 'plum'], ['Order form', 'teal']], HOLD = [['Price list as a PDF', 'ochre'], ['Reading notes', 'indigo'], ['Portfolio photos', 'pink']];
V['goals.projects'] = () => {
  const r = ([n, c], a) => `<div class="item row"><i class="sw" style="--c:${HUES[c]}"></i><span class="f" style="font-weight:600">${n}</span>${a}</div>`;
  pane.innerHTML = `<h2>Active, ${ACT.length} of 3</h2>` + ACT.map((p, i) => r(p, `<button class="pill" data-p="${i}">Pause</button>`)).join('') + '<h2 style="margin-top:20px">Waiting</h2>' + HOLD.map((p, i) => r(p, `<button class="pill" data-s="${i}">Start</button>`)).join('');
  pane.onclick = e => {
    const p = e.target.closest('[data-p]'), s = e.target.closest('[data-s]'); if (p) { HOLD.unshift(ACT.splice(+p.dataset.p, 1)[0]); again(); } if (!s) return; const w = HOLD[s.dataset.s], start = () => { HOLD.splice(HOLD.indexOf(w), 1); ACT.push(w); again(); };
    if (ACT.length < 3) return start(); openSheet(top_('Three is the limit', `Which one makes room for ${w[0]}?`) + `<div class="stack">${ACT.map((a, i) => `<div class="row"><b class="f" style="font-weight:600">${a[0]}</b><button class="pill" data-a="pz" data-i="${i}">Pause</button><button class="pill" data-a="fn" data-i="${i}">Finish</button></div>`).join('')}</div>`, { pz: x => { HOLD.unshift(ACT.splice(+x.dataset.i, 1)[0]); closeSheet(); start(); }, fn: x => { ACT.splice(+x.dataset.i, 1); closeSheet(); start(); } });
  };
};
