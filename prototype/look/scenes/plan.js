// planning the day by gliding
const at = async (p, now = 14.5) => { await p.open(now); await p.tab('today', 'plan'); };
const empty = async (p, h = 9) => { await p.open(8.5); await p.js(() => { S.boxes = []; }); await p.tab('today', 'plan'); await p.see(h - 1); };
const plan = async (p, h, x = 200) => { const y = await p.hour(h); await p.dbl(x, y + 20); await p.wait(250); };
const fill = (p, l) => p.js(l => { S.boxes = l.map(([s, e, t, n]) => Object.assign(box(s, e, t), n ? { n } : {})); page.sync(); }, l).then(() => p.wait(400));
const lift = async (p, w = 700) => { await p.up(); await p.wait(w); };
module.exports = [
  { name: 'Empty day', go: async p => { await empty(p, 9); } },
  { name: 'Very full day', go: async p => { await at(p); await fill(p, [[8, 8.5, 'small'], [8.5, 9, 'inv'], [9, 10.5, 'prop'], [10.5, 11, 'break'], [11, 11.5, 'calls'], [11.5, 12, 'small'], [12, 12.5, 'form'], [12.5, 13, 'read'], [13, 13.5, 'lunch'], [13.5, 14, 'inv'], [14, 15, 'web'], [15, 15.5, 'small'], [15.5, 16, null], [16, 17, 'calls'], [17, 17.5, 'inv'], [18, 21, 'read']]); await p.see(11); } },
  { name: 'Very full whole day', go: async p => { await at(p); await fill(p, [[0, 1, 'read'], [8, 8.5, 'small'], [8.5, 9, 'inv'], [9, 10.5, 'prop'], [10.5, 11, 'break'], [11, 11.5, 'calls'], [11.5, 12, 'small'], [12, 12.5, 'form'], [12.5, 13, 'read'], [13, 13.5, 'lunch'], [13.5, 14, 'inv'], [14, 15, 'web'], [15, 15.5, 'small'], [15.5, 16, null], [16, 17, 'calls'], [17, 17.5, 'inv'], [18, 21, 'read'], [23, 24, 'small']]); await p.tap('[data-m=zoom]'); await p.wait(700); } },
  { name: 'Box at midnight', go: async p => { await at(p); await fill(p, [[0, 1.5, 'read'], [2, 2.5, 'small']]); await p.js(() => { document.querySelector('#page').scrollTop = 0; }); } },
  { name: 'Box that ends at midnight', dark: false, go: async p => { await at(p); await fill(p, [[20 + 5 / 60, 21 + 35 / 60, 'read'], [22.5, 24, null]]); await p.js(() => { document.querySelector('#page').scrollTop = 1e5; }); } },
  { name: 'Long names, and now on a name', go: async p => { await at(p, 14.2); await fill(p, [[12, 13, 'prop', 'A client proposal with a very long name'], [13, 13.5, 'small', 'Answer every message from last week'], [14, 15, 'web', 'Website plan, second round with the client'], [15, 15.5, null]]); } },
  { name: 'After four months', dark: false, go: async p => { await p.open(14.5, 147); await p.tab('today', 'plan'); } },
  { name: 'Whole day and back', dark: false, go: at, film: async p => { await p.tap('[data-m=zoom]'); await p.wait(550); await p.tap('[data-m=zoom]'); await p.wait(400); } },
  { name: 'Double tap', dark: false, go: async p => { await empty(p); }, film: async p => { await p.dbl(200, await p.hour(10) + 20); } },
  { name: 'The start waits', go: async p => { await empty(p); await plan(p, 10); await p.hold(200, await p.hour(10) + 40, 800); await lift(p); }, film: async p => { const y = await p.hour(10.9); await p.down(200, y); await p.wait(30); await p.move(200, y + 100, 350); await p.wait(100); await p.up(); } },
  { name: 'Quarters by the right edge', dark: false, go: async p => { await empty(p); await plan(p, 10); await p.hold(320, await p.hour(10) + 40, 1300); await p.move(338, p.at[1], 120); await p.wait(300); } },
  { name: 'Quarters by the left edge', dark: false, go: async p => { await empty(p); await plan(p, 10); await p.hold(110, await p.hour(10) + 40, 1300); await p.move(132, p.at[1], 120); await p.wait(300); } },
  { name: 'Quarters at the top', dark: false, go: async p => { await empty(p); await plan(p, 8); await p.hold(200, await p.hour(8) + 30, 1300); await p.move(222, p.at[1], 120); await p.wait(300); } },
  { name: 'Quarters at the bottom', dark: false, go: async p => { await empty(p); await plan(p, 10); await p.hold(200, 670, 1300); await p.move(222, p.at[1], 120); await p.wait(300); } },
  { name: 'Quarters between boxes', go: async p => { await at(p); await fill(p, [[9, 10.25, 'prop'], [11, 12, 'web']]); await p.see(8); await plan(p, 10.5); await p.hold(200, await p.hour(10.5), 800); } },
  { name: 'Over the cancel strip', go: async p => { await empty(p); await plan(p, 9); await p.down(200, await p.hour(9) + 30); await p.wait(20); await p.move(200, await p.hour(11), 160); await p.move(200, 712, 200); await p.wait(250); }, film: async p => { await p.up(); } },
  { name: 'The page rolls at the edge', dark: false, go: async p => { await empty(p); await plan(p, 10); await p.down(200, await p.hour(10) + 30); await p.wait(20); await p.move(200, 560, 200); }, film: async p => { await p.move(200, 668, 150); await p.wait(700); await p.move(200, 560, 150); await p.wait(150); } },
  { name: 'Deep or shallow', go: async p => { await empty(p); await plan(p, 9); await p.drag(200, await p.hour(9) + 30, 200, await p.hour(10) + 40, 200); await p.wait(700); await p.tap('#sheet [data-id=web]'); await p.wait(800); }, film: async p => { await p.tap('#sheet [data-a=ok]'); } },
  { name: 'Change a box', go: async p => { await at(p); const y = await p.hour(15.75), was = await p.js(() => S.boxes.map(b => b.deep).join()); await p.tap(200, y); await p.wait(700); if (await p.js(() => S.boxes.map(b => b.deep).join()) !== was) throw Error('opening a box changed it'); } },
  { name: 'Open and close a box', dark: false, go: at, film: async p => { await p.tap(200, await p.hour(14.75)); await p.wait(600); await p.tap('#sheet [data-a=ok]'); await p.wait(500); } },
  { name: 'New task', go: async p => { await at(p); await fill(p, [[14, 15, null]]); await p.tap(200, await p.hour(14.75)); await p.wait(700); await p.tap('#sheet [data-a=new]'); await p.wait(500); } },
  { name: 'Add by hand', go: async p => { await at(p); await p.tap('[data-m=add]'); await p.wait(700); } },
  { name: 'Fill my day', go: async p => { await empty(p); await p.tap('[data-m=add]'); await p.wait(700); await p.tap('#sheet [data-a=fill]'); await p.wait(600); }, film: async p => { await p.tap('#toast button'); } },
  { name: 'Short boxes early', dark: false, go: async p => { await at(p); await fill(p, [[5, 5.5, 'read'], [6.5, 7, 'small'], [9, 11, 'prop'], [20, 20.5, 'inv'], [21, 22, 'read']]); await p.tap('[data-m=zoom]'); await p.wait(700); } },
  { name: 'Remove a box and take it back', dark: false, go: async p => { await at(p); await p.tap(200, await p.hour(15.75)); await p.wait(700); await p.tap('#sheet [data-a=rm]'); await p.wait(500); await p.tap('#toast button'); await p.wait(500); } },
  { name: 'Remove a box', dark: false, go: async p => { await at(p); await p.tap(200, await p.hour(15.75)); await p.wait(700); }, film: async p => { await p.tap('#sheet [data-a=rm]'); } },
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
