const at = (tab, sub, d) => async p => { await p.open(14.5, d); await p.tab(tab, sub); await p.wait(600); };
module.exports = [
  { name: 'Compare', go: at('stats', 'compare'), film: async p => { await p.js(() => [...document.querySelectorAll('.cmp')][2].click()); await p.wait(700); } },
  { name: 'Compare, after four months', go: at('stats', 'compare', 147) }, { name: 'Weekly', go: at('stats', 'weekly') }, { name: 'Monthly', go: at('stats', 'monthly', 147) },
  { name: 'First week', go: async p => { await p.open(14.5, 7); await p.js(() => { S.since = 4; S.rw = 4; for (const n in S.done) if (n < 4) delete S.done[n]; }); await p.tab('stats', 'compare'); await p.wait(500); } },
  { name: 'Glide over the columns', dark: false, go: at('stats', 'compare'), film: async p => { const [x, y] = await p.mid('.cols'); await p.drag(60, y, 320, y, 700); await p.wait(300); } },
  { name: 'Season', go: at('goals', 'season') }, { name: 'Projects', go: at('goals', 'projects') }
];
