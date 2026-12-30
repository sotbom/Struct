// the phone's own date and time, and a day that holds only the person's own things
const T = '2026-12-30T07:15', tab = (t, u, at = T) => async p => { await p.phone(at); await p.wait(300); await p.tab(t, u); await p.wait(500); };
const mine = p => p.js(() => { const t = addTask('Garden design', null, 1); S.boxes.push(box(9, 10.5, t.id, 1), box(12.5, 13, 'lunch'), box(19, 20, 'dinner')); go('today', 'plan', true); });
module.exports = [
  { name: 'Wednesday 30 December at 7 15', go: async p => { await p.phone(T); await mine(p); await p.wait(700); } },
  { name: 'A minute goes by and the day turns', dark: false, go: async p => { await p.phone('2026-12-31T23:59'); await p.wait(500); await p.back('2027-01-01T00:00'); }, film: async p => { await p.back('2027-01-01T23:59'); await p.wait(500); await p.back('2027-01-02T00:00'); await p.wait(900); } },
  { name: 'What is this time for by day', go: async p => { await p.phone(T); await mine(p); await p.js(() => { const b = box(14, 15); S.boxes.push(b); chooseTask(b); }); await p.wait(600); } },
  { name: 'What is this time for in the evening', go: async p => { await p.phone(T); await mine(p); await p.js(() => { const b = box(18, 19); S.boxes.push(b); chooseTask(b); }); await p.wait(600); } },
  { name: 'The week over New Year', go: async p => { await p.phone(T); await mine(p); await p.tab('week', 'plan'); await p.wait(900); } },
  { name: 'December in Month', go: tab('month', 'plan') }, { name: 'The year 2026', go: tab('month', 'year') }, { name: 'February 2028', go: tab('month', 'plan', '2028-02-29T09:00') },
  { name: 'The sample says so', go: async p => { await p.phone(T, false); await p.wait(700); } },
  { name: 'An example says so', go: async p => { await p.phone(T); await p.js(() => { aside(); TRY[1][1](); }); await p.wait(700); } },
  { name: 'An example on the day page', go: async p => { await p.phone(T); await p.js(() => { aside(); reset(14.5); }); await p.wait(700); } },
  { name: 'Now on a day of my own', go: async p => { await p.phone('2026-12-30T09:40'); await mine(p); await p.tab('today', 'now'); await p.wait(700); } },
  { name: 'Fill my day with my own', go: async p => { await p.phone(T); await p.js(() => { addTask('Garden design', null, 1); S.boxes = fillPlan(TODAY); go('today', 'plan', true); }); await p.wait(700); } },
  { name: 'My habits when the day closes', go: async p => { await p.phone('2026-12-30T17:30'); await mine(p); await p.js(() => shutdown()); await p.wait(700); await p.js(() => { document.querySelector('#qh').value = 'A short walk'; document.querySelector('[data-q=ha]').click(); }); await p.wait(500); } },
  { name: 'Coming back with nothing planned', go: async p => { await p.js(() => { store('dw-start', '1'); __clock = '2026-12-30T07:15'; __plain = false; }); await p.page.reload({ waitUntil: 'load' }); await p.wait(900); } },
  { name: 'No goals yet', go: tab('goals', 'season') }, { name: 'No projects yet', go: tab('goals', 'projects') }, { name: 'Next week without goals', go: tab('week', 'next') }, { name: 'Analytics on the first day', go: tab('stats', 'compare') },
  { name: 'A new goal', go: async p => { await tab('goals', 'season')(p); await p.js(() => addTask('Garden design', null, 1)); await p.tap('[data-ng]'); await p.js(() => { document.querySelector('#gn').value = 'Learn to design gardens'; }); await p.wait(500); } },
  { name: 'My first goal', go: async p => { await tab('goals', 'season')(p); await p.js(() => { const t = addTask('Garden design', null, 1); GOALS.push({ n: 'Learn to design gardens', why: 'Work outdoors one day', t: t.id, c: t.c, ms: ['Finish the course', 'Draw one plan'], done: 1 }); S.share.push(2); openG = 0; go('goals', 'season', true); }); await p.wait(500); } },
];
