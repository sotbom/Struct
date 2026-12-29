const at = async p => { await p.open(14.5); await p.tab('week', 'plan'); await p.wait(500); };
const box = p => p.js(() => { const n = [...document.querySelectorAll('#pane .wpage:not(.old) [data-b]')].map(n => n.getBoundingClientRect()).filter(q => q.width && q.left > innerWidth * .55).sort((a, b) => b.height - a.height)[0]; return [n.left + n.width / 2, n.top + n.height / 2]; });
const to = (n, today) => async p => { await p.open(14.5, today); await p.js(n => { S.week = weekOf(n); }, n); await p.tab('week', 'plan'); await p.wait(500); };
module.exports = [
  { name: 'The week', go: at },
  { name: 'Carry a box to another day', go: async p => { await at(p); const [x, y] = await box(p); await p.hold(x, y, 600); await p.move(x + 50, y + 20, 250); await p.wait(300); }, film: async p => { await p.move(p.w - 26, p.at[1] - 40, 500); await p.wait(200); await p.up(); } },
  { name: 'Glide a day', go: async p => { await at(p); await p.dbl(330, 420); await p.wait(400); }, film: async p => { await p.down(330, 300); await p.wait(20); await p.move(330, 420, 450); await p.wait(150); await p.up(); await p.wait(500); } },
  { name: 'Gliding', go: async p => { await at(p); await p.dbl(330, 420); await p.wait(400); await p.down(330, 400); await p.wait(20); await p.move(330, 470, 300); await p.wait(500); } },
  { name: 'Let go to cancel', go: async p => { await at(p); await p.dbl(330, 420); await p.wait(400); await p.down(330, 300); await p.wait(20); await p.move(330, 420, 200); }, film: async p => { await p.move(300, p.h - 24, 350); await p.wait(250); await p.up(); await p.wait(500); } },
  { name: 'Carry it off the week', dark: false, go: async p => { await at(p); const [x, y] = await box(p); await p.hold(x, y, 600); }, film: async p => { await p.move(200, p.h - 24, 450); await p.wait(250); await p.up(); await p.wait(500); } },
  { name: 'Undo a carry', dark: false, go: async p => { await at(p); const [x, y] = await box(p); await p.hold(x, y, 600); await p.move(p.w - 30, y + 90, 300); await p.wait(200); await p.up(); await p.wait(700); }, film: async p => { await p.tap('#toast button'); await p.wait(700); } },
  { name: 'Glide across to read', go: async p => { await at(p); await p.down(70, 600); await p.move(222, 560, 300); await p.wait(300); } },
  { name: 'Next week slides in', dark: false, go: at, film: async p => { await p.tap('.head [data-m=next]'); await p.wait(600); } },
  { name: 'Next, next and back, fast', dark: false, go: at, film: async p => { await p.tap('.head [data-m=next]'); await p.wait(120); await p.tap('.head [data-m=next]'); await p.wait(120); await p.tap('.head [data-m=prev]'); await p.wait(600); } },
  { name: 'A day off, and an event', go: to(36) },
  { name: 'Three days of Eid', go: to(67) },
  { name: 'Your own event', dark: false, go: to(21) },
  { name: 'An empty week', go: to(130) },
  { name: 'After four months', go: to(147, 147) },
  { name: 'A very full day, and very short boxes', go: async p => { await p.open(14.5); await p.js(() => { const n = TODAY + 1; S.plan[n] = [box(6, 8, 'read'), box(8, 10.5, 'prop'), box(10.5, 11, 'break'), box(11, 13, 'web'), box(13, 13.5, 'lunch'), box(13.5, 14, 'inv'), box(14, 16, 'form'), box(16, 17.5, 'calls'), box(17.5, 18, 'small'), box(20, 22, 'web')]; S.plan[n + 1] = [Object.assign(box(9, 9.25, null, 0), { n: 'Stand-up' }), Object.assign(box(9.5, 9.75, null, 1), { n: 'Short one' }), Object.assign(box(10, 13, 'web'), { n: 'Internationalization of the storefront' }), box(14, 15, null)]; }); await p.tab('week', 'plan'); await p.wait(600); } },
  { name: 'Shaped by Salah', go: async p => { await p.open(14.5, 11); await p.js(() => { useRoutine({ ...Routine.fresh(), w: 'free', p: 'home', owl: false, salah: true }); }); await p.tab('week', 'plan'); await p.wait(600); } },
  { name: 'Targets', dark: false, go: async p => { await at(p); await p.tap('#deepm'); await p.wait(500); } },
  { name: 'Review', go: async p => { await p.open(14.5); await p.tab('week', 'review'); } },
  { name: 'Review, read a day', dark: false, go: async p => { await p.open(14.5); await p.tab('week', 'review'); await p.wait(500); await p.tap(125, 330); } },
  { name: 'Review, written, after four months', dark: false, go: async p => { await p.open(14.5, 147); await p.tab('week', 'review'); await p.js(() => { $('#r1').value = 'I started before opening my messages, and the phone stayed in the other room.'; $('#r2').value = 'Two calls ran long'; }); } },
  { name: 'Review on a first morning', dark: false, go: async p => { await p.open(9, 4); await p.js(() => { S.acts = []; }); await p.tab('week', 'review'); } },
  { name: 'Next week', go: async p => { await p.open(14.5); await p.tab('week', 'next'); }, film: async p => { await p.tap('[data-j="2"][data-d="1"]'); await p.wait(350); await p.tap('[data-j="1"][data-d="1"]'); await p.wait(350); await p.tap('[data-j="1"][data-d="-1"]'); await p.wait(350); await p.tap('[data-k]'); await p.wait(600); } },
  { name: 'Next week, full', go: async p => { await p.open(14.5); await p.tab('week', 'next'); for (let i = 0; i < 4; i++) { await p.tap('[data-j="2"][data-d="1"]'); await p.wait(60); } } }
];
