// the six ready routines, as boxes on the page
const day = (o, n = 11) => async p => { await p.open(9, n); await p.js(o => { useRoutine({ ...Routine.fresh(), owl: false, salah: false, ...o }); }, o); await p.tab('today', 'plan'); await p.js(() => page.look()); await p.wait(800); };
module.exports = [{ name: 'Own hours at home', go: day({ w: 'free', p: 'home' }) }, { name: 'Own hours on site', go: day({ w: 'free', p: 'site' }) }, { name: 'Fixed hours at home', go: day({ w: 'emp', p: 'home' }) }, { name: 'Fixed hours on site', go: day({ w: 'emp', p: 'site' }) }];
