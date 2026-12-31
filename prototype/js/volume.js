/* ---------- how loud the sounds are ----------
   Two sliders, 0 to 200%, and 100% is the sound as it is: one for the Salah reminder, one for the sounds of tasks. The app plays the sounds and makes them louder,
   so the sliders show only there. You hear the real sound, on the volume it will really use, for as long as your finger holds the slider.
   Kept as dw-set { vol: { al, ta }, loud: { al, ta }, scale: 2 }. loud: this slider has said what to mind above 100% */
const VOL = { vol: { al: 100, ta: 100 }, loud: {} }, volOn = () => typeof globalThis.Shell === 'object' && typeof Shell.pull === 'function';
{ let o = null; try { o = JSON.parse(store('dw-set') || 'null'); } catch {} if (o?.scale === 2) { Object.assign(VOL.vol, o.vol); Object.assign(VOL.loud, o.loud); } }
const volKeep = () => { let o = {}; try { o = JSON.parse(store('dw-set') || '{}'); } catch {} store('dw-set', JSON.stringify({ ...o, ...VOL, scale: 2 })); volTell(); }, volTell = () => { if (volOn()) Shell.volume(VOL.vol.al, VOL.vol.ta); };
const volWord = g => VOL.vol[g] ? VOL.vol[g] + '%' : 'Silent';
const volRow = (g, n) => volOn() ? `<div class="vl${VOL.vol[g] > 100 ? ' up' : ''}" data-g="${g}"><span><b>${n}</b><small class="num">${volWord(g)}</small></span><input type="range" min="0" max="200" step="5" value="${VOL.vol[g]}" data-vol="${g}" style="--v:${VOL.vol[g] / 200}" aria-label="${n}" aria-valuetext="${volWord(g)}"><button class="v1" data-v100="${g}" aria-label="Back to 100%"><i></i>100%</button><p class="s" aria-live="polite" hidden></p></div>` : '';
const VOLSAY = { silent: 'Your phone is on silent, so you can’t hear it now.', dnd: 'Do Not Disturb is on, so you can’t hear it now.', call: 'You can’t hear it during a call.', zero: 'Your phone’s own volume for this is at zero.', ears: 'With earphones, it stays at 100%.', low: 'Your phone’s own volume is low. Turn that up first, it sounds cleaner.' };
/* again: draws the sheet that the slider stands on, for the way back from the precaution */
function volWire(root, again) {
  for (const i of $$('[data-vol]', root)) {
    const g = i.dataset.vol, box = i.parentNode; let hold = false, plays = false;
    const show = () => { i.value = VOL.vol[g]; i.style.setProperty('--v', VOL.vol[g] / 200); i.setAttribute('aria-valuetext', volWord(g)); box.classList.toggle('up', VOL.vol[g] > 100); $('small', box).textContent = volWord(g); };
    const say = t => { const p = $('p', box); p.hidden = !t; if (t && p.textContent !== t) { p.textContent = t; roll(p); } };
    const hear = () => { plays = true; say(VOLSAY[Shell.pull(g, VOL.vol[g])]); }, done = () => { if (!plays) return; plays = false; Shell.pulled(); };
    const set = v => { const was = VOL.vol[g]; VOL.vol[g] = v; show(); if (v === 100 && was !== 100) hum(12); hear(); };
    for (const t of ['pointerdown', 'touchstart']) i.addEventListener(t, () => { hold = true; }, { passive: true });
    i.oninput = () => { let v = +i.value; if (Math.abs(v - 100) === 5 && hold) v = 100; if (g === 'al') v = Math.max(10, v); if (v > 100 && !VOL.loud[g]) { v = 100; if (v !== VOL.vol[g]) set(v); else show(); done(); volKeep(); return volMind(g, again); } if (v !== VOL.vol[g]) set(v); else show(); };
    for (const t of ['pointerup', 'pointercancel', 'touchend', 'touchcancel']) i.addEventListener(t, () => { hold = false; done(); });
    i.onchange = () => { hold = false; volKeep(); done(); };
    $('.v1', box).onclick = () => { set(100); volKeep(); done(); };
  }
}
function volMind(g, again) {
  hum([12, 40, 12]);
  openSheet(top_('Louder than normal?', '', '') + '<ul class="mind"><li>Turn up your phone’s own volume first. That sounds cleaner.</li><li>Keep the phone away from your ear, and go up a little at a time.</li><li>With earphones, Struct stays at 100%.</li></ul><div class="row"><button class="btn f" data-a="stay">Stay at 100%</button><button class="btn go f" data-a="ok">Go louder</button></div>', {
    stay: () => again(), ok: () => { VOL.loud[g] = true; VOL.vol[g] = 110; volKeep(); again(); if (volOn()) { Shell.pull(g, 110); Shell.pulled(); } }
  });
}
