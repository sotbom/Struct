const at = (h, more) => async p => { await p.open(h); await p.tab('today', 'now'); if (more) { await more(p); await p.wait(500); } };
module.exports = [
  { name: 'A box is running', go: at(14.5) }, { name: 'Deep work is running', go: at(9.5) }, { name: 'A break', go: async p => { await p.open(11); await p.js(() => moment('free')); await p.wait(600); } },
  { name: 'Drag the end', go: at(14.5), film: async p => { const [x, y] = await p.mid('#grip'); await p.drag(x, y, x, y + 70, 500); await p.wait(500); } },
  { name: 'Stop here', go: at(9.75), film: async p => { await p.js(() => [...document.querySelectorAll('#pane button')].find(b => /Stop here/.test(b.textContent)).click()); await p.wait(700); } },
  { name: 'A fixed stop', go: async p => { await p.open(10.25); await p.js(() => moment('stop', 10.75)); await p.wait(700); } },
  { name: 'The check-in', go: async p => { await p.open(14.5); await p.js(() => { S.acts = history(14); moment('card'); }); await p.wait(700); } },
  { name: 'The dot', go: async p => { await p.open(9.5); await p.js(() => { S.acts = []; S.lines = {}; moment('dot'); }); await p.wait(700); }, film: async p => { await p.tap('#dot'); await p.wait(600); } },
  { name: 'A box ends', go: async p => { await p.open(10.9); await p.js(() => { S.acts = history(10.5); boxEnd(S.boxes[0]); }); await p.wait(600); }, film: async p => { await p.tap('#ask .btn.go'); await p.wait(600); } },
  { name: 'Running over', go: async p => { await at(14.5)(p); await p.js(() => over(cur())); await p.wait(600); } },
  { name: 'Close the day', go: async p => { await p.open(17); await p.js(() => shutdown()); await p.wait(600); } },
  { name: 'The day folds', dark: false, go: async p => { await p.open(17.5); await p.tab('today', 'journal'); }, film: async p => { await p.js(() => { fold([]); }); await p.wait(1600); } }
];
