// planning the day by gliding
const at = async (p, now = 14.5) => { await p.open(now); await p.tab('today', 'plan'); };
const empty = async (p, h = 9) => { await p.open(8.5); await p.js(() => { S.boxes = []; }); await p.tab('today', 'plan'); await p.see(h - 1); };
const plan = async (p, h, x = 200) => { const y = await p.hour(h); await p.dbl(x, y + 20); await p.wait(250); };
module.exports = [
  { name: 'The day', go: at },
  { name: 'Whole day', go: async p => { await at(p); await p.tap('[data-m=zoom]'); await p.wait(700); } },
  { name: 'Planning is on', go: async p => { await empty(p); await plan(p, 10); await p.wait(300); } },
  { name: 'A glide under way', go: async p => { await empty(p); await plan(p, 9); const a = await p.hour(9), b = await p.hour(11); await p.down(200, a + 30); await p.wait(30); await p.move(200, b + 20, 160); await p.wait(400); }, film: async p => { await p.up(); } },
  { name: 'Glide', dark: false, go: async p => { await empty(p); await plan(p, 9); }, film: async p => { const a = await p.hour(9), b = await p.hour(11); await p.down(200, a + 30); await p.wait(20); await p.move(200, b + 20, 500); await p.wait(150); await p.up(); } },
  { name: 'Quarters open', go: async p => { await empty(p); await plan(p, 10); await p.hold(230, await p.hour(10) + 40, 800); }, film: async p => { await p.move(230, p.at[1] - 25, 200); await p.wait(700); await p.move(275, p.at[1], 160); await p.wait(250); await p.move(230, p.at[1], 160); await p.wait(250); await p.up(); } },
  { name: 'Hold from nothing', dark: false, go: async p => { await empty(p); await plan(p, 10); }, film: async p => { await p.hold(230, await p.hour(10) + 40, 1300); await p.up(); } },
  { name: '5-minute blocks', go: async p => { await empty(p); await plan(p, 10); await p.hold(200, await p.hour(10) + 40, 1300); await p.move(235, p.at[1], 120); await p.wait(400); } },
  { name: 'Stopped by the next task', go: async p => { await at(p, 8.5); await p.js(() => { S.boxes = S.boxes.filter(b => b.s >= 12); }); await p.tab('today', 'plan'); await p.see(8); await plan(p, 9); await p.down(200, await p.hour(9) + 30); await p.wait(20); await p.move(200, await p.hour(13), 300); await p.wait(300); } },
  { name: 'Give it a job', go: async p => { await empty(p); await plan(p, 9); await p.drag(200, await p.hour(9) + 30, 200, await p.hour(10) + 40, 200); await p.wait(700); }, film: async p => { await p.tap('#sheet [data-id=prop]'); await p.wait(700); } },
  { name: 'Carry a box', go: async p => { await at(p); await p.see(9); const y = await p.hour(11.75); await p.hold(200, y, 600); await p.move(200, y + 60, 200); await p.wait(200); }, film: async p => { await p.move(200, p.at[1] - 200, 500); await p.wait(200); await p.up(); } }
];
