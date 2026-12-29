// the six ready routines and the Salah day, as boxes on the page. Until their screens exist, this shows what the rules make
const who = (o, n, h = 9) => async p => { await p.open(h, n); await p.js(o => { useRoutine({ ...Routine.fresh(), ...o }); S.boxes = S.boxes; }, o); await p.tab('today', 'plan'); await p.js(() => { page.look?.(); }); await p.wait(800); };
module.exports = [
  { name: 'Own hours at home', go: who({ w: 'free', p: 'home' }, 11) }, { name: 'Winter Salah day', go: who({ w: 'free', p: 'home', salah: true }, 11) }, { name: 'Friday', go: who({ w: 'free', p: 'home', salah: true }, 8) }, { name: 'Summer Salah day', go: who({ w: 'free', p: 'home', salah: true }, 182) }
];
