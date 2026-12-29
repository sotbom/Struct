// a day shaped by the prayers
const day = (o, n, h = 9) => async p => { await p.open(h, n); await p.js(o => { useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true, ...o }); }, o); await p.tab('today', 'plan'); await p.wait(500); };
const whole = (o, n) => async p => { await day(o, n)(p); await p.js(() => page.look()); await p.wait(800); };
module.exports = [{ name: 'A winter day', go: day({}, 11) }, { name: 'A winter day, whole', go: whole({}, 11) }, { name: 'A Friday, whole', go: whole({}, 8) }, { name: 'A summer day, whole', go: whole({}, 182) }];
