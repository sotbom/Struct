const at = sub => async p => { await p.open(14.5); await p.tab('month', sub); await p.wait(500); }, late = sub => async p => { await p.open(14.5, 147); await p.tab('month', sub); await p.wait(500); };
const on = (m, f, today) => async p => { await p.open(14.5, today); if (f) await p.js(f); await p.js(m => { S.tab = 'month'; S.mon = m; go('month', 'plan', true); }, m); await p.wait(500); };
const busy = () => { // several events at once, long names, full days
  const add = (id, n, d, len, off) => S.events.push({ id, n, k: n, d, len, off, set: 'me' }); add('x1', 'Grandmother’s eightieth birthday', 215, 1, 0); add('x2', 'Family trip to the mountains', 233, 9, 1); add('x3', 'Appointment', 236, 1, 0); add('x4', 'Exhibition', 220, 2, 0);
  for (const n of [214, 215, 217, 220, 224, 243]) S.plan[n] = sample();
};
module.exports = [
  { name: 'January', go: at('plan'), film: async p => { await p.drag(60, 330, 320, 420, 700); await p.wait(300); } },
  { name: 'A finger on a full day', go: async p => { await at('plan')(p); await p.down(150, 330); await p.move(182, 330, 150); await p.wait(400); } },
  { name: 'A finger on Eid', dark: false, go: async p => { await on(4)(p); await p.down(60, 480); await p.move(82, 480, 150); await p.wait(400); } },
  { name: 'May, after four months', go: late('plan') },
  { name: 'February, four rows', dark: false, go: on(1) }, { name: 'March, Eid', go: on(2) }, { name: 'August, six rows and long names', go: on(7, busy) }, { name: 'October, no plan', dark: false, go: on(9) },
  { name: 'A routine for four weeks', go: on(0, () => { useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true }, 7, 28); }) },
  { name: 'Next month slides in', dark: false, go: at('plan'), film: async p => { await p.tap('.head [data-m=next]'); await p.wait(500); } },
  { name: 'Next, next, back', dark: false, go: at('plan'), film: async p => { await p.tap('.head [data-m=next]'); await p.wait(90); await p.tap('.head [data-m=next]'); await p.wait(120); await p.tap('.head [data-m=prev]'); await p.wait(500); } },
  { name: 'Open a day', dark: false, go: at('plan'), film: async p => { await p.tap(180, 400); await p.wait(700); } },
  { name: 'The year', go: at('year') }, { name: 'The year, after four months', go: late('year') },
  { name: 'A finger on the year', dark: false, go: async p => { await late('year')(p); await p.down(150, 330); await p.move(178, 346, 150); await p.wait(400); } },
  { name: 'Month to year', dark: false, go: late('plan'), film: async p => { await p.tap('[data-u=year]'); await p.wait(700); } },
  { name: 'Year to month', dark: false, go: late('year'), film: async p => { await p.tap(300, 340); await p.wait(700); } },
  { name: 'Events', go: at('events'), film: async p => { await p.tap('[data-set=is]'); await p.wait(500); } }, { name: 'Events, further down', dark: false, go: async p => { await at('events')(p); await p.js(() => { pane.scrollTop = 500; }); } },
  { name: 'A new event', go: async p => { await at('events')(p); await p.tap('[data-e=new]'); await p.wait(2500); } },
  { name: 'A moon date', dark: false, go: async p => { await at('events')(p); await p.js(() => { eventSheet(S.events.find(e => e.n === 'Eid al-Fitr')); }); await p.wait(2500); } },
  { name: 'Threads on', go: async p => { await p.open(14.5); await p.js(() => { S.threads = true; }); await p.tab('month', 'plan'); await p.wait(600); } }
];
