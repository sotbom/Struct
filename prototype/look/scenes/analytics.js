const at = (tab, sub, d) => async p => { await p.open(14.5, d); await p.tab(tab, sub); await p.wait(700); };
const down = y => async p => { await p.js(y => { document.querySelector('#pane').scrollTop = y; }, y); await p.wait(200); };
const long = p => p.js(() => { GOALS[0].n = 'Two steady clients who pay on time every single month'; GOALS[0].why = 'So that I never again have to chase an invoice at the end of the month'; GOALS[1].n = 'Dokumentationsüberarbeitung abschliessen'; GOALS[0].ms[1] = 'Send it to three firms in the city, and call each one a week later'; });
const first = async p => { await p.open(14.5, 7); await p.js(() => { S.since = 7; S.rw = 0; S.done = {}; S.acts = S.acts.filter(a => a.s < 11); }); };
module.exports = [
  { name: 'Compare', go: at('stats', 'compare'), film: async p => { await p.js(() => [...document.querySelectorAll('.cmp')][2].click()); await p.wait(700); } },
  { name: 'Compare, today', go: async p => { await at('stats', 'compare')(p); await p.js(() => document.querySelector('[data-c=day]').click()); await p.wait(700); } },
  { name: 'Compare, month', go: async p => { await at('stats', 'compare', 147)(p); await p.js(() => document.querySelector('[data-c=month]').click()); await p.wait(700); } },
  { name: 'Compare, after four months', dark: false, go: at('stats', 'compare', 147) },
  { name: 'Compare, less than before', go: async p => { await p.open(14.5); await p.js(() => { S.done[-3] = { blue: 3, plum: 2 }; S.done[-2] = { blue: 4 }; S.done[5] = {}; }); await p.tab('stats', 'compare'); await p.wait(700); }, film: async p => { await p.js(() => document.querySelector('[data-c=month]').click()); await p.wait(700); } },
  { name: 'Compare, tiny and huge', dark: false, go: async p => { await p.open(14.5); await p.js(() => { S.done[4] = { blue: 1 / 12 }; S.done[5] = { blue: 6, plum: 5 }; S.done[6] = {}; }); await p.tab('stats', 'compare'); await p.wait(700); } },
  { name: 'Compare, read Thursday', go: async p => { await at('stats', 'compare')(p); const q = await p.js(() => { const q = document.querySelector('#ac').getBoundingClientRect(); return [q.left + 38 + 41 * 3.5, q.top + 60]; }); await p.tap(...q); await p.wait(400); } },
  { name: 'Compare as a table', dark: false, go: async p => { await at('stats', 'compare')(p); await p.js(() => document.querySelector('[data-tb]').click()); await p.wait(600); } },
  { name: 'First day', dark: false, go: async p => { await first(p); await p.tab('stats', 'compare'); await p.wait(500); } }, { name: 'First day, weekly', dark: false, go: async p => { await first(p); await p.tab('stats', 'weekly'); await p.wait(500); } },
  { name: 'First week', go: async p => { await p.open(14.5, 7); await p.js(() => { S.since = 4; S.rw = 4; for (const n in S.done) if (n < 4) delete S.done[n]; }); await p.tab('stats', 'compare'); await p.wait(500); } },
  { name: 'Weekly', go: at('stats', 'weekly'), film: async p => { await p.tap('.head [data-m=next]'); await p.wait(700); } },
  { name: 'Weekly, further down', go: async p => { await at('stats', 'weekly', 147)(p); await down(430)(p); } }, { name: 'Weekly, the end', go: async p => { await at('stats', 'weekly', 147)(p); await down(9999)(p); } },
  { name: 'Weekly, long names', dark: false, go: async p => { await p.open(14.5); await long(p); await p.tab('stats', 'weekly'); await p.wait(400); await down(560)(p); } },
  { name: 'Weekly, a night owl', dark: false, go: async p => { await p.open(23.75); await p.js(() => { S.rw = 4; for (let n = 4; n < 7; n++) S.done[n] = {}; S.acts = [{ s: 0, e: 2, t: 'read', deep: 1 }, { s: 21, e: 23.5, t: 'web', deep: 1 }]; }); await p.tab('stats', 'weekly'); await p.wait(400); await down(430)(p); } },
  { name: 'Weekly, reduced motion', dark: false, go: async p => { await p.js(() => { calmSet = true; setCalm(); }); await at('stats', 'weekly')(p); await p.tap('.head [data-m=next]'); await p.wait(300); } },
  { name: 'Monthly, further down', dark: false, go: async p => { await at('stats', 'monthly', 147)(p); await down(430)(p); } },
  { name: 'Monthly', go: at('stats', 'monthly', 147), film: async p => { await p.tap('.head [data-m=prev]'); await p.wait(700); } },
  { name: 'Glide over the columns', dark: false, go: at('stats', 'compare'), film: async p => { const [x, y] = await p.mid('.cols'); await p.drag(60, y, 320, y, 700); await p.wait(300); } },
  { name: 'Season', go: at('goals', 'season'), film: async p => { await p.tap('[data-g="1"]'); await p.wait(600); } }, { name: 'Season, caught half way', dark: false, go: at('goals', 'season'), film: async p => { await p.tap('[data-g="0"]'); await p.wait(60); await p.tap('[data-g="0"]'); await p.wait(600); } },
  { name: 'Season, ticking', dark: false, go: at('goals', 'season', 147), film: async p => { await p.tap('.goal:nth-of-type(2) .mile:nth-of-type(3)'); await p.wait(500); } }, { name: 'Season, long names', go: async p => { await p.open(14.5, 147); await long(p); await p.tab('goals', 'season'); await p.wait(400); } },
  { name: 'Season, last goal open', dark: false, go: async p => { await at('goals', 'season')(p); await p.tap('[data-g="2"]'); await p.wait(800); } },
  { name: 'Projects', go: at('goals', 'projects'), film: async p => { await p.tap('[data-p="1"]'); await p.wait(600); } }, { name: 'Projects, room for one', dark: false, go: async p => { await at('goals', 'projects')(p); await p.tap('[data-p="1"]'); await p.wait(700); } },
  { name: 'Projects, three is the limit', go: async p => { await at('goals', 'projects')(p); await p.tap('[data-s="0"]'); await p.wait(700); } }
];
