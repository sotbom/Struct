const at = sub => async p => { await p.open(14.5); await p.tab('month', sub); await p.wait(500); }, late = sub => async p => { await p.open(14.5, 147); await p.tab('month', sub); await p.wait(500); };
module.exports = [
  { name: 'January', go: at('plan'), film: async p => { await p.drag(60, 330, 320, 420, 700); await p.wait(300); } },
  { name: 'May, after four months', go: late('plan') },
  { name: 'Next month slides in', dark: false, go: at('plan'), film: async p => { await p.tap('.head [data-m=next]'); await p.wait(600); } },
  { name: 'Open a day', dark: false, go: at('plan'), film: async p => { await p.tap(180, 400); await p.wait(700); } },
  { name: 'The year', go: at('year') }, { name: 'The year, after four months', go: late('year') },
  { name: 'Month to year', dark: false, go: late('plan'), film: async p => { await p.tap('[data-u=year]'); await p.wait(800); } },
  { name: 'Events', go: at('events') }, { name: 'A new event', go: async p => { await at('events')(p); await p.tap('[data-e=new]'); await p.wait(500); } },
  { name: 'Threads on', go: async p => { await p.open(14.5); await p.js(() => { S.threads = true; }); await p.tab('month', 'plan'); await p.wait(600); } }
];
