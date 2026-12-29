const at = async p => { await p.open(14.5); await p.tab('today', 'todo'); };
const view = t => async p => { await at(p); await p.js(t => [...document.querySelectorAll('#pane .pill')].find(b => b.textContent.trim() === t).click(), t); await p.wait(500); };
module.exports = [
  { name: 'List', go: at }, { name: 'Four groups', go: view('Four groups') }, { name: 'By task', go: view('By task') },
  { name: 'Tick one', dark: false, go: at, film: async p => { await p.tap('#pane .td .tk'); await p.wait(700); } },
  { name: 'Carry to another group', go: async p => { await at(p); const [x, y] = await p.mid('#pane .td .tn'); await p.hold(x, y, 650); }, film: async p => { await p.move(270, 520, 500); await p.wait(250); await p.up(); await p.wait(500); } },
  { name: 'Edit one', go: async p => { await at(p); await p.tap('#pane .td .tn'); await p.wait(600); } }
];
