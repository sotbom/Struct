// the ways from one screen to another, and what happens when a finger changes its mind
const at = (t, s) => async p => { await p.open(14.5); await p.tab(t, s); await p.wait(300); };
const dayIn = (p, n) => p.mid(`#mo [data-d="${n}"]`), weekDay = (p, i) => p.js(i => { const g = page.geometry(), r = document.querySelector('#wk').getBoundingClientRect(); return [r.left + (g.xs[i] + g.xs[i + 1]) / 2, r.top + 330]; }, i);
module.exports = [
  { name: 'Tab to tab', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-t=week]'); await p.wait(450); await p.tap('[data-t=month]'); await p.wait(450); await p.tap('[data-t=today]'); await p.wait(450); } },
  { name: 'Small tab to small tab', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-u=now]'); await p.wait(450); await p.tap('[data-u=journal]'); await p.wait(450); await p.tap('[data-u=plan]'); await p.wait(400); } },
  { name: 'Week to a day and back', dark: false, go: at('week', 'plan'), film: async p => { await p.tap(...await weekDay(p, 4)); await p.wait(800); await p.tap('[data-t=week]'); await p.wait(450); } },
  { name: 'Month to a day', dark: false, go: at('month', 'plan'), film: async p => { await p.tap(...await dayIn(p, 14)); await p.wait(800); await p.tap('[data-t=month]'); await p.wait(450); } },
  { name: 'Month to year and back', dark: false, go: at('month', 'plan'), film: async p => { await p.tap('[data-u=year]'); await p.wait(450); await p.tap('[data-u=plan]'); await p.wait(400); } },
  { name: 'The next day, twice', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-m=next]'); await p.wait(60); await p.tap('[data-m=next]'); await p.wait(400); await p.tap('[data-m=prev]'); await p.wait(400); } },
  { name: 'Tabs pressed fast', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-t=week]'); await p.wait(50); await p.tap('[data-t=today]'); await p.wait(50); await p.tap('[data-t=week]'); await p.wait(500); } },
  { name: 'A box opens into its sheet', dark: false, go: async p => { await at('today', 'plan')(p); await p.see(9); }, film: async p => { await p.tap(200, await p.hour(12.5)); await p.wait(450); await p.tap(200, 60); await p.wait(450); } },
  { name: 'A box opens, in the dark', go: async p => { await at('today', 'plan')(p); await p.see(9); await p.tap(200, await p.hour(12.5)); await p.wait(500); } },
  { name: 'Sheet pulled down', dark: false, go: async p => { await at('today', 'plan')(p); await p.see(9); await p.tap(200, await p.hour(12.5)); await p.wait(500); }, film: async p => { await p.drag(120, 300, 120, 390, 160); await p.wait(350); await p.drag(120, 300, 124, 480, 120); await p.wait(450); } },
  { name: 'Sheet closed half way', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-m=menu]'); await p.wait(90); await p.js(() => closeSheet()); await p.wait(70); await p.tap('[data-m=menu]'); await p.wait(400); } },
  { name: 'Day to whole day and back', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-m=zoom]'); await p.wait(500); await p.tap(200, 400); await p.wait(500); } },
  { name: 'Pinch, and back again', dark: false, go: at('today', 'plan'), film: async p => { await p.pinch(420, 200, 300); await p.wait(60); await p.pinch(200, 420, 250); await p.wait(400); } },
  { name: 'Toast after toast', dark: false, go: at('today', 'plan'), film: async p => { await p.js(() => toast('Noted.')); await p.wait(350); await p.js(() => toast('Moved to Sunday, 8:30', () => {})); await p.wait(400); await p.tap('#toast button'); await p.wait(300); } },
  { name: 'A to-do is ticked', dark: false, go: at('today', 'todo'), film: async p => { await p.tap('.td .tk'); await p.wait(1500); } },
  { name: 'Reduced motion', dark: false, go: async p => { await at('today', 'plan')(p); await p.js(() => { calmSet = true; setCalm(); }); }, film: async p => { await p.tap('[data-t=week]'); await p.wait(250); await p.tap('[data-t=today]'); await p.wait(250); } }
];
