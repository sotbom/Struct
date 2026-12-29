const at = h => async p => { await p.open(h); await p.tab('today', 'journal'); await p.wait(400); };
module.exports = [
  { name: 'The journal at 14.30', go: at(14.5) }, { name: 'The journal at 17.30', go: at(17.5) },
  { name: 'Drag when it stopped', go: at(17.5), film: async p => { const [x, y] = await p.mid('#jr .je'); await p.drag(x, y, x, y + 45, 500); await p.wait(500); } },
  { name: 'Open a line', go: async p => { await at(14.5)(p); await p.tap('#jr .ja'); await p.wait(600); } }
];
