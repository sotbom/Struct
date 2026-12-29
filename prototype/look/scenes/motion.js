// the ways from one screen to another
const at = (t, s) => async p => { await p.open(14.5); await p.tab(t, s); await p.wait(300); };
module.exports = [
  { name: 'Tab to tab', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-t=week]'); await p.wait(600); await p.tap('[data-t=month]'); await p.wait(600); } },
  { name: 'Small tab to small tab', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-u=now]'); await p.wait(500); await p.tap('[data-u=journal]'); await p.wait(500); } },
  { name: 'A box opens into its sheet', dark: false, go: async p => { await at('today', 'plan')(p); await p.see(9); }, film: async p => { await p.tap(200, await p.hour(12.5)); await p.wait(600); await p.tap(200, 60); await p.wait(500); } },
  { name: 'Day to whole day and back', dark: false, go: at('today', 'plan'), film: async p => { await p.tap('[data-m=zoom]'); await p.wait(700); await p.tap(200, 400); await p.wait(700); } },
  { name: 'Pinch', dark: false, go: at('today', 'plan'), film: async p => { await p.pinch(420, 160, 400); await p.wait(600); } },
  { name: 'Sheet closed half way', dark: false, go: async p => { await at('today', 'plan')(p); }, film: async p => { await p.tap('[data-m=menu]'); await p.wait(120); await p.tap(180, 40); await p.wait(500); } },
  { name: 'Scroll the day', dark: false, go: at('today', 'plan'), film: async p => { await p.drag(180, 550, 180, 200, 250); await p.wait(700); } }
];
