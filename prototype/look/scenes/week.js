const at = async p => { await p.open(14.5); await p.tab('week', 'plan'); await p.wait(500); };
const box = p => p.js(() => { const n = [...document.querySelectorAll('#pane [data-b]')].map(n => n.getBoundingClientRect()).filter(q => q.width && q.left > innerWidth * .55).sort((a, b) => b.height - a.height)[0]; return [n.left + n.width / 2, n.top + n.height / 2]; });
module.exports = [
  { name: 'The week', go: at },
  { name: 'Carry a box to another day', go: async p => { await at(p); const [x, y] = await box(p); await p.hold(x, y, 600); await p.move(x + 50, y + 20, 250); await p.wait(300); }, film: async p => { await p.move(p.w - 26, p.at[1] - 40, 500); await p.wait(200); await p.up(); } },
  { name: 'Glide a day', go: async p => { await at(p); await p.dbl(330, 420); await p.wait(400); }, film: async p => { await p.down(330, 300); await p.wait(20); await p.move(330, 420, 450); await p.wait(150); await p.up(); await p.wait(500); } },
  { name: 'Next week slides in', dark: false, go: at, film: async p => { await p.tap('.head [data-m=next]'); await p.wait(600); } },
  { name: 'Review', go: async p => { await p.open(14.5); await p.tab('week', 'review'); } },
  { name: 'Next week', go: async p => { await p.open(14.5); await p.tab('week', 'next'); } }
];
