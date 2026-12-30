// the bubble on a day of one's own, at every prayer, and while it changes. Also two tight places on the day page: midnight, and a holiday in the header
const T = '2026-12-30T09:00', LONG = 'Quarterly pricing review and proposal draft for the new warehouse shelving client';
const mine = (n = 'Garden design') => async p => { await p.phone(T); await p.js(n => { const t = addTask(n, null, 1); S.boxes.push(box(9, 10.5, t.id, 1), box(12.5, 13, 'lunch'), box(19, 20, 'dinner')); moment('task'); }, n); await p.wait(2400); };
const pray = k => async p => { await p.open(9); await p.js(k => { adhaanDay(); const b = S.boxes.find(b => b.key === k); S.now = b.s; adhaanNow(); }, k); await p.wait(2600); };
module.exports = [
  { name: 'My own task begins', go: mine() },
  { name: 'My own list for something else', go: async p => { await mine()(p); await p.js(() => isleTo('ask')); await p.wait(700); await p.tap('#isle [data-f=else]'); await p.wait(700); } },
  { name: 'A very long name', dark: false, go: mine(LONG) }, { name: 'A very long name, small', dark: false, go: async p => { await mine(LONG)(p); await p.js(() => isleTo('small')); await p.wait(700); } },
  { name: 'Fajr', dark: false, go: pray('F') }, { name: 'Asr', dark: false, go: pray('A') }, { name: 'Maghrib', dark: false, go: pray('M') }, { name: 'Isha', dark: false, go: pray('I') },
  { name: 'The adhaan, a tap and back', dark: false, step: 50, go: pray('Z'), film: async p => { await p.tap(180, 60); await p.wait(700); await p.tap('#isle [data-f=back]'); await p.wait(1500); } },
  { name: 'One task to the next', dark: false, go: async p => { await p.open(11.45); await p.js(() => moment('task')); await p.wait(2400); }, film: async p => { await p.js(() => { S.now = 11.5; isleIn(taskFace(cur())); }); await p.wait(900); } },
  { name: 'An answer while it still opens', dark: false, go: async p => { await p.open(9); await p.js(() => { S.acts = []; moment('task'); }); await p.wait(2400); }, film: async p => { await p.tap(180, 60); await p.wait(60); await p.js(() => document.querySelector('#isle [data-f=else]').click()); await p.wait(1200); } },
  { name: 'New Year at midnight', go: async p => { await p.phone('2027-01-01T00:00'); await p.js(() => { go('today', 'plan', true); }); await p.wait(700); } },
  { name: 'New Year in the header', dark: false, go: async p => { await p.phone(T); await p.js(() => { S.day = TODAY + 2; go('today', 'plan', true); }); await p.wait(700); } }
];
