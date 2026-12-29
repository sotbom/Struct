// the first-time user: the welcome, and every step of the guide as it opens
const n = 14;
module.exports = [
  { name: 'Welcome', go: async p => { await p.wait(500); } }, { name: 'Menu', go: async p => { await p.open(14.5); await p.tap('[data-m=menu]'); await p.wait(500); } }, { name: 'Help', go: async p => { await p.open(14.5); await p.tab('today', 'plan'); await p.tap('[data-m=help]'); await p.wait(500); } },
  ...Array.from({ length: n }, (_, i) => ({ name: `Guide step ${i + 1}`, dark: i === 0, go: async p => { await p.js(i => { startTour(); if (i) { S.boxes = sample(); step(i); } }, i); await p.wait(900); } }))
];
