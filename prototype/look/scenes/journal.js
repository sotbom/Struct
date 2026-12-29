const at = (h, more) => async p => { await p.open(h); if (more) await p.js(more); await p.tab('today', 'journal'); await p.wait(400); };
const back = n => async p => { await at(14.5)(p); for (let i = 0; i < n; i++) { await p.tap('.head [data-m=prev]'); await p.wait(500); } };
const keys = async p => { await p.page.setViewportSize({ width: 360, height: 440 }); await p.wait(300); }; // about what is left above a phone's keyboard
module.exports = [
  { name: 'The journal at 14.30', go: at(14.5) }, { name: 'The journal at 17.30', go: at(17.5) }, { name: 'From the top', go: async p => { await at(14.5)(p); await p.js(() => { pane.scrollTop = 0; }); } },
  { name: 'All as planned', go: at(14.5, () => { S.acts = S.boxes.filter(b => b.s < 14.5).map(b => ({ s: b.s, e: Math.min(b.e, 14.5), t: b.t, deep: b.deep })); }) },
  { name: 'Not at all as planned', go: at(13, () => { S.acts = [{ s: 9, e: 10.25, t: null, n: 'Server problem', deep: 1 }, { s: 10.25, e: 11, t: 'calls', deep: 0 }, { s: 11, e: 12.5, t: null, n: '' }, { s: 12.5, e: 13, t: 'small', deep: 0 }]; S.lines = { 9: 'The site was down, so everything else had to wait.' }; }) },
  { name: 'Nothing noted yet', go: at(14.5, () => { S.acts = []; S.lines = {}; }) }, { name: 'Before the day begins', go: at(8) }, { name: 'Ten past nine', go: at(9 + 1 / 6) },
  { name: 'Small pieces and long words', go: at(12.5, () => { TASKS[1].n = 'Website plan for the new customer portal'; S.boxes.find(b => b.t === 'small').t = 'web'; S.acts = [[9, 9.25, 'small'], [9.25, 9 + 1 / 3, null, 'Printer'], [9 + 1 / 3, 9.5, 'break'], [9.5, 10.75, 'web'], [10.75, 10 + 5 / 6, null, ''], [10 + 5 / 6, 11, null, 'A very long name for something else'], [11, 11.5, 'break'], [11.5, 12.5, 'prop']].map(([s, e, t, n]) => ({ s, e, t, n, deep: task(t)?.deep || 0 })); S.lines = { 9.25: 'Paper jam again.', 9.5: 'The menu took longer than I thought, because every page needs its own short text and nobody has written those yet. Felt slow at first and good at the end. Next: ask for the texts, then the home page.', 11.5: 'Back on it.' }; }) },
  { name: 'Yesterday', go: back(1) }, { name: 'Two days ago', go: back(2) }, { name: 'A Sunday', go: back(4) }, { name: 'After four months', go: async p => { await p.open(14.5, 147); await p.tab('today', 'journal'); await p.tap('.head [data-m=prev]'); await p.wait(500); } },
  { name: 'Open a line', go: async p => { await at(14.5)(p); await p.tap('#jr .ja:not(.rest)'); await p.wait(600); } },
  { name: 'Open a gap', go: async p => { await at(17.5)(p); await p.tap('#jr .gap'); await p.wait(600); } },
  { name: 'Write with the keyboard open', go: async p => { await at(14.5)(p); await p.tap('#wl'); await keys(p); await p.page.keyboard.type('Two of them want the new'); } },
  { name: 'Change a line with the keyboard open', go: async p => { await at(14.5)(p); await p.tap('#jr .ja:not(.rest)'); await p.wait(600); await p.tap('#al'); await keys(p); } },
  { name: 'Drag when it stopped', dark: false, go: at(17.5), film: async p => { const [x, y] = await p.mid('#jr .je:nth-last-of-type(4)'); await p.drag(x, y, x, y + 45, 500); await p.wait(500); } },
  { name: 'While dragging', go: async p => { await at(17.5)(p); const [x, y] = await p.mid('#jr .je:nth-last-of-type(4)'); await p.down(x, y); await p.move(x, y - 40, 300); } },
  { name: 'Add a line', dark: false, go: async p => { await at(14.5)(p); await p.js(() => { document.querySelector('#wl').value = 'Two of them want the new date in writing.'; }); }, film: async p => { await p.tap('#jadd .btn'); await p.wait(800); } },
  { name: 'Fill a gap', dark: false, go: async p => { await at(17.5)(p); await p.tap('#jr .gap'); await p.wait(600); }, film: async p => { await p.tap('[data-a=same]'); await p.wait(800); } },
  { name: 'To the day before', dark: false, go: at(14.5), film: async p => { await p.tap('.head [data-m=prev]'); await p.wait(700); } }
];
