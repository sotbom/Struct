const at = (h, more) => async p => { await p.open(h); await p.tab('today', 'now'); if (more) { await more(p); await p.wait(500); } };
const press = t => p => p.js(t => [...document.querySelectorAll('#pane button')].find(b => b.textContent.trim() === t).click(), t), LONG = 'Quarterly pricing review and proposal draft for the new warehouse shelving client';
const box1 = (s, e, name = '') => p => p.js(([s, e, n]) => { if (n) task('prop').n = n; S.boxes = [box(s, e, 'prop', 1), box(e, e + .5, 'break'), box(e + .5, e + 1.5, 'calls', 0), box(e + 1.5, e + 2, 'small', 0)]; again(); }, [s, e, name]);
const card = (h, kind, more) => async p => { await p.open(h); await p.js(([h, k]) => { S.acts = history(h - .5); moment(k); }, [h, kind]); await p.wait(1400); if (more) { await p.js(more); await p.wait(700); } };
const dotIn_ = async p => { await p.open(9.5); await p.js(() => { S.acts = []; S.lines = {}; moment('dot'); }); await p.wait(2400); };
const dotAt = (x, y) => async p => { await dotIn_(p); if (x != null) { const [a, b] = await p.mid('#dot'); await p.drag(a, b, x, y, 260); await p.wait(500); } await p.tap('#dot'); await p.wait(500); };
const LIVE = '#ask .q>div:not(.bye) ', ask = n => async p => { await p.open(10.9); await p.js(() => { S.acts = history(10.5); boxEnd(S.boxes[0]); }); await p.wait(600); for (let i = 0; i < n; i++) { await p.tap(LIVE + '.btn.go'); await p.wait(450); } };
const close = n => async p => { await p.open(17); await p.js(() => shutdown()); await p.wait(600); for (let i = 0; i < n; i++) { await p.js(q => ($(q + '[data-q=n]') || $(q + '.opt')).click(), LIVE); await p.wait(420); } };
const MANY = () => { ['Quarterly tax papers', 'Photos for the website', 'Hiring calls', 'Warehouse visit', 'Newsletter', 'Learn the new camera properly', 'Backups', 'Supplier emails', 'Plan the exhibition stand'].forEach((n, i) => TASKS.splice(-2, 0, { id: 'x' + i, n, c: Object.keys(HUES)[i % 8], deep: 0 })); $('#card [data-a=else]').click(); };
module.exports = [
  { name: 'A box is running', go: at(14.5) }, { name: 'Deep work is running', go: at(9.5) }, { name: 'In a break', go: at(11.1) },
  { name: 'Nothing planned', go: at(9.5, p => p.js(() => { S.boxes = []; again(); })) }, { name: 'Before the day starts', go: at(8.25) }, { name: 'After the day ends', go: at(17.6) },
  { name: 'A very long name', go: at(9.5, box1(9, 11, LONG)) }, { name: 'A 30 minute box', go: at(9.25, box1(9, 9.5)) }, { name: 'A 3 hour box', go: at(9.75, box1(9, 12)) }, { name: 'The box is nearly over', dark: false, go: at(10.95) },
  { name: 'A box from a routine', dark: false, go: at(9.5, p => p.js(() => { S.boxes = [{ id: 'r1', s: 9, e: 10.5, t: null, deep: 0, role: 'msg', k: 'work', c: 'ochre', n: 'Messages' }, { id: 'r2', s: 10.5, e: 12, t: null, deep: 1, role: 'd1', k: 'deep', c: 'blue', n: 'Deep work' }]; again(); })) },
  { name: 'Drag the end', go: at(14.5), film: async p => { const [x, y] = await p.mid('#grip'); await p.drag(x, y, x, y + 70, 500); await p.wait(500); } },
  { name: 'Drag there and back', dark: false, go: at(9.5), film: async p => { const [x, y] = await p.mid('#grip'); await p.down(x, y); await p.move(x, y + 74, 380); await p.wait(120); await p.move(x, y - 40, 380); await p.wait(120); await p.up(); await p.wait(400); } },
  { name: 'Stop here', go: at(9.75, press('Stop here')), film: async p => { await p.tap('#sheet [data-a=later]'); await p.wait(700); } },
  { name: 'The rest is waiting', go: at(9.75, async p => { await press('Stop here')(p); await p.wait(500); await p.js(() => { $('#sl').value = 'At the price table, second column'; $('#sheet [data-a=mine]').click(); }); await p.wait(600); }), film: async p => { await p.tap('[data-o=pick]'); await p.wait(600); } },
  { name: 'More time', go: at(14.5, press('More time')), film: async p => { await p.tap('#sheet [data-v="1"]'); await p.wait(500); await p.tap('#sheet [data-a=tom]'); await p.wait(700); } },
  { name: 'More time, and it fits', dark: false, go: at(9.5, press('More time')) },
  { name: 'A fixed stop', go: async p => { await p.open(10.25); await p.js(() => { moment('stop', 10.75); }); await p.wait(1400); }, film: async p => { await p.tap('#card [data-a=ok]'); await p.wait(1300); } },
  { name: 'A stop with other words', dark: false, go: async p => { await p.open(10.25); await p.js(() => { moment('stop', 10.75, { name: 'Zuhr', h: 'Time for Zuhr', yes: 'I’m going', more: null, box: { k: 'pray' } }); }); await p.wait(1400); } },
  { name: 'Paused', go: async p => { await p.open(10.25); await p.tab('today', 'now'); await p.js(() => { stopOutside('Appointment', 10.75); again(); }); await p.wait(700); } },
  { name: 'A break card', go: card(11, 'free') },
  { name: 'The check-in', go: card(14.5, 'card'), film: async p => { await p.tap('#card [data-a=on]'); await p.wait(1100); } },
  { name: 'The check-in, a long name', dark: false, go: async p => { await p.js(n => { task('calls').n = n; }, LONG); await card(14.5, 'card')(p); } },
  { name: 'Something else', go: card(14.5, 'card', () => { $('#card [data-a=else]').click(); }) }, { name: 'Something else, many tasks', go: card(14.5, 'card', MANY) },
  { name: 'Something else, a new one', go: card(14.5, 'card', () => { $('#card [data-a=else]').click(); $('#card [data-a=new]').click(); }) }, { name: 'For how long', go: card(14.5, 'card', () => { $('#card [data-a=else]').click(); $('#card [data-a=t]').click(); }) },
  { name: 'From question to list', dark: false, go: card(14.5, 'card'), film: async p => { await p.tap('#card [data-a=else]'); await p.wait(550); await p.tap('#card [data-a=t]'); await p.wait(550); } },
  { name: 'The dot', go: dotIn_, film: async p => { await p.tap('#dot'); await p.wait(500); await p.tap('#dot'); await p.wait(120); await p.tap('#dot'); await p.wait(400); } },
  { name: 'The dot, open', go: dotAt() }, { name: 'The dot, top left', dark: false, go: dotAt(20, 5) }, { name: 'The dot, bottom left', dark: false, go: dotAt(20, 735) }, { name: 'The dot, bottom right', dark: false, go: dotAt(350, 735) },
  { name: 'The dot, thrown', dark: false, go: dotIn_, film: async p => { const [x, y] = await p.mid('#dot'); await p.down(x, y); await p.move(x - 120, y + 60, 130); await p.up(); await p.wait(500); } },
  { name: 'The dot, on it', dark: false, go: dotAt(), film: async p => { await p.tap('#fan [data-f=on]'); await p.wait(1000); } },
  { name: 'A box ends', go: ask(0), film: async p => { await p.tap(LIVE + '.pieces button'); await p.wait(250); await p.tap(LIVE + '.btn.go'); await p.wait(600); } }, { name: 'A box ends, the line', go: ask(1) }, { name: 'A box ends, what now', go: ask(2) },
  { name: 'A 3 hour box ends', dark: false, go: async p => { await at(11.9, box1(9, 12))(p); await p.js(() => { boxEnd(cur()); const l = $$('#ask .pieces button'); l[0].click(); l[1].click(); l[1].click(); }); await p.wait(700); } },
  { name: 'Finished early', go: at(10, async p => { await p.js(() => { S.acts = []; }); await press('Finished')(p); await p.wait(500); }), film: async p => { await p.js(q => { for (const v of ['n', 'n', 'done']) $(`${q}[data-q=${v}]`).click(); }, LIVE); await p.wait(900); } },
  { name: 'Close the day', go: close(0) }, { name: 'Close the day, a thought', dark: false, go: close(1) }, { name: 'Close the day, habits', go: close(4) }, { name: 'Close the day, tomorrow', dark: false, go: close(5) }, { name: 'Close the day, evening', go: close(6) },
  { name: 'The day folds', go: async p => { await close(6)(p); await p.tap(LIVE + '.btn.go'); await p.wait(2600); } },
  { name: 'The fold itself', dark: false, go: close(6), film: async p => { await p.tap(LIVE + '.btn.go'); await p.wait(2000); } },
  { name: 'The day is closed', go: at(17.2, p => p.js(() => { S.acts.shut = true; again(); })) }
];
