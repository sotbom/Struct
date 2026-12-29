const at = async (p, now = 14.5, day) => { await p.open(now, day); await p.tab('today', 'todo'); };
const press = (p, t, s = '#pane button') => p.js(([t, s]) => [...document.querySelectorAll(s)].find(b => b.textContent.trim() === t).click(), [t, s]);
const by = t => async p => { await at(p); await press(p, t); await p.wait(600); };
const type = async (p, t) => { await p.js(() => document.querySelector('#tnew').focus()); await p.page.keyboard.type(t); await p.wait(400); };
const keyboard = p => p.page.setViewportSize({ width: 360, height: 430 }); // what is left of the screen when the keyboard is up
const LONG = ['Ask the supplier in Karachi whether the second delivery can come before the end of the month, and what it costs', 'Donaudampfschifffahrtsgesellschaftskapitänsmütze', 'Fix it'];
const many = p => p.js(L => { S.todos.length = 0; const k = [null, 'prop', null, 'web', 'form', null, 'calls', 'inv']; for (let i = 0; i < 40; i++) S.todos.push(td(i < 3 ? L[i] : ['Call the printer', 'Send the drawings', 'Pay the phone bill', 'Read the contract once more before Friday', 'Water the plants'][i % 5] + ' ' + (i + 1), [0, 0, 1, 2, 3, 1][i % 6], [5, 10, 15, 30][i % 4], k[i % 8])); go('today', 'todo', true); }, LONG);
const from = t => p => p.js(t => { const n = [...document.querySelectorAll('#pane .td')].find(n => n.textContent.includes(t)).getBoundingClientRect(); return [n.left + 150, n.top + n.height / 2]; }, t);
const swipeTo = (t, x, y, ms = 420) => async p => { const [a, b] = await from(t)(p); await p.hold(a, b, 620); await p.move(x, y, ms); await p.wait(220); await p.up(); await p.wait(700); };
module.exports = [
  { name: 'List', go: p => at(p) }, { name: 'List, the end', go: async p => { await at(p); await p.js(() => { document.querySelector('#pane').scrollTop = 9999; }); } },
  { name: 'Four groups', go: by('Four groups') }, { name: 'By task', go: by('By task') },
  { name: 'Forty with long names', go: async p => { await at(p); await many(p); } },
  { name: 'Forty in four groups', go: async p => { await at(p); await many(p); await press(p, 'Four groups'); await p.wait(500); } },
  { name: 'Two groups empty', go: async p => { await at(p); await p.js(() => { S.todos = S.todos.filter(t => ![0, 2].includes(qOf(t))); go('today', 'todo', true); }); await press(p, 'Four groups'); await p.wait(500); } },
  { name: 'All done', go: async p => { await at(p); await p.js(() => { S.todos.forEach((t, i) => { t.done ??= 9 + i * .5; }); S.tdone = true; go('today', 'todo', true); }); } },
  { name: 'First day', go: async p => { await at(p); await p.js(() => { S.todos.length = 0; go('today', 'todo', true); }); } },
  { name: 'After four months', dark: false, go: p => at(p, 14.5, 147) },
  { name: 'Typing with the keyboard up', go: async p => { await at(p); await keyboard(p); await type(p, 'Call the bank about the card'); await p.tap('[data-dr=imp]'); } },
  { name: 'New to-do with the keyboard up', dark: false, go: async p => { await at(p); await type(p, 'Call the bank'); await p.tap('[data-dr=more]'); await p.wait(500); await keyboard(p); await p.wait(300); } },
  { name: 'Edit one', go: async p => { await at(p); await p.tap('#pane .td .tn'); await p.wait(700); } },
  { name: 'Edit a step', dark: false, go: async p => { await at(p); await p.js(() => editTodo(S.todos.find(t => t.t === 'form'))); await p.wait(700); } },
  { name: 'When they show up', go: async p => { await at(p); await p.js(() => whenSheet()); await p.wait(700); await p.tap('#sheet [data-v="1"]'); await p.wait(300); } },
  { name: 'Steps in deep work', go: async p => { await p.open(9.5); await p.tab('today', 'now'); await p.js(() => { document.querySelector('#pane').scrollTop = 9999; }); } },
  { name: 'Small things in a break', dark: false, go: async p => { await p.open(11.1); await p.tab('today', 'now'); await p.js(() => { document.querySelector('#pane').scrollTop = 9999; }); } },
  { name: 'Tick two', dark: false, go: p => at(p), film: async p => { await p.tap('#pane .td .tk'); await p.wait(260); const [x, y] = await from('Check the shipping')(p); await p.tap(40, y); await p.wait(1500); } },
  { name: 'Add one', dark: false, go: async p => { await at(p); await type(p, 'Call the bank'); }, film: async p => { await p.tap('[data-dr=imp]'); await p.wait(260); await p.tap('#tadd .go'); await p.wait(700); } },
  { name: 'List to four groups', dark: false, go: p => at(p), film: async p => { await p.tap('[data-by=grid]'); await p.wait(600); } },
  { name: 'Open a group', dark: false, go: by('Four groups'), film: async p => { await p.tap('[data-q="2"]'); await p.wait(600); } },
  { name: 'List to by task', dark: false, go: p => at(p), film: async p => { await p.tap('[data-by=task]'); await p.wait(600); } },
  { name: 'Carrying', go: async p => { await at(p); const [a, b] = await from('Book the')(p); await p.hold(a, b, 620); await p.move(100, 480, 200); } },
  { name: 'Carry', dark: false, go: p => at(p), film: swipeTo('Reply about', 270, 250) },
  { name: 'Carry a long name', dark: false, go: async p => { await at(p); await many(p); }, film: swipeTo('Ask the supplier', 270, 250) },
  { name: 'Carry far down', dark: false, go: p => at(p), film: swipeTo('Reply about', 270, 560) },
  { name: 'Carry to remove', dark: false, go: p => at(p), film: swipeTo('Book the', 180, 715) },
  { name: 'Over the bin', go: async p => { await at(p); const [a, b] = await from('Book the')(p); await p.hold(a, b, 620); await p.move(180, 712, 200); } }
];
