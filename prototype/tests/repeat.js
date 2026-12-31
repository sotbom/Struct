// node tests/repeat.js   days that come back by themselves, and what the later chapters start from (needs jsdom)
const L = require('./load.js'), { JSDOM, VirtualConsole } = L.jsdom, vm = require('vm'), errs = [], W = ms => new Promise(r => setTimeout(r, ms)), ok = (l, b, m = '') => { console.log(b ? 'ok  ' : 'BAD ', l, m); if (!b) errs.push(l + ' ' + m); };
process.on('unhandledRejection', e => { console.log('UR', e.stack.slice(0, 600)); process.exit(1); });
function phone(at, keep = { 'dw-start': '1', 'dw-tour': '1', 'dw-clock': '1' }) { // a phone with that date and time, and what the app had kept on it
  const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) errs.push(e.detail?.stack || e.message); });
  const dom = new JSDOM(L.html, { runScripts: 'outside-only', virtualConsole: vc, pretendToBeVisual: true, url: 'https://x.test/' }), w = dom.window; w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.Element.prototype.setPointerCapture = () => {}; w.Element.prototype.animate = () => ({ finished: new Promise(r => setTimeout(r, 3)), cancel() {} }); w.Element.prototype.scrollTo = function (o) { this.scrollTop = o.top; };
  Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return this.id === 'page' ? 500 : 700; } }); Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 340; } }); w.addEventListener('error', e => errs.push(e.error?.stack || e.message)); w.localStorage.setItem('dw-sky', '{"told":true}'); for (const k in keep) w.localStorage.setItem(k, keep[k]);
  L.run(dom, at); const run = s => new vm.Script(s).runInContext(dom.getInternalVMContext()), $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)], txt = s => ($(s)?.textContent || '').replace(/\s+/g, ' ').trim(), click = s => { const n = typeof s === 'string' ? $(s) : s; if (!n) return errs.push('missing ' + s); n.dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail: 1 })); };
  return { w, run, $, $$, txt, click, S: run('S'), head: () => [txt('.head h1'), txt('#hs')].join(' · '), at: t => { w.__clock = t; }, back: t => { w.__clock = t; w.dispatchEvent(new w.Event('focus')); }, tab: async (t, u) => { click(`[data-t=${t}]`); if (u) click(`[data-u=${u}]`); await W(60); }, close: () => w.close() };
}
// what stands on a day, as short words
const B = (p, n) => p.run(`S.plan[${n}].filter(b => b.k !== 'pray').map(b => nameOf(b) + '@' + b.s).join()`), DAY = 'Site@9,Mail@14';
const seed = (p, n, who = '{}') => p.run(`ownDay({ ...Routine.fresh(), self: true, w: 'free', p: 'home', ...${who} }); { const a = addTask('Site', 'teal', 1), b = addTask('Mail', 'ochre', 0); a.mine = b.mine = 1; S.plan[${n}] = around([box(9, 11, a.id, 1), box(14, 15, b.id, 0)], ${n}); }`);
const rep = (p, days, from, until = null) => p.run(`Repeat.set({ days: ${JSON.stringify(days)}, from: ${from}, until: ${until}, boxes: Repeat.take(${from}) }, ${from})`);
(async () => {
  { // Friday 1 January is the source. Day 4 is Monday
    const p = phone('2026-12-31T20:00'); seed(p, 1); ok('nothing comes by itself', B(p, 4) === '' && B(p, 5) === '');
    p.run(`S.plan[6].push(box(10, 11, TASKS[0].id, 1))`); const own6 = B(p, 6), back = rep(p, [0, 1, 2, 3, 4], 1); ok('a day looked at before is filled', B(p, 4) === DAY, B(p, 4)); ok('and one nobody looked at', B(p, 11) === DAY); ok('the weekend stays free', B(p, 2) === '' && B(p, 3) === '');
    ok('a planned day stays as it was, and is counted', B(p, 6) === own6 && back.kept === 1, B(p, 6) + ' ' + back.kept); ok('today is before it begins', B(p, 0) === '');
    p.run(`S.plan[7].splice(0, 1)`); rep(p, [0, 1, 2, 3, 4, 5], 1); ok('a changed day stays changed', B(p, 7) === 'Mail@14', B(p, 7)); ok('a new choice reaches the others', B(p, 2) === DAY && B(p, 4) === DAY);
    const stop = p.run('Repeat.set(null)'); ok('stopping empties only what was repeated', B(p, 4) === '' && B(p, 7) === 'Mail@14' && B(p, 6) === own6 && B(p, 1) === DAY, [B(p, 4), B(p, 7), B(p, 1)].join(' / ')); stop(); ok('and undo brings it back', B(p, 4) === DAY);
    p.back('2027-01-04T00:01'); await W(80); ok('over midnight the day is there', p.run('TODAY') === 4 && B(p, 4) === DAY, B(p, 4)); p.back('2027-01-20T08:00'); await W(80); ok('and weeks later', p.run('TODAY') === 20 && B(p, 20) === DAY && B(p, 24) === '');
  }
  { // only this week, on a Monday
    const p = phone('2027-01-04T07:00'); seed(p, 4); rep(p, [0, 1, 2], 4, 10); ok('only this week', B(p, 5) === DAY && B(p, 6) === DAY && B(p, 7) === '' && B(p, 11) === '', B(p, 11));
  }
  { // with Salah: the prayers of each day stand around the same boxes
    const p = phone('2026-12-31T20:00'); seed(p, 1, `{ salah: true, city: 'Karachi' }`); rep(p, [0, 1, 2, 3, 4], 1); const n = p.run(`S.plan[5].filter(b => b.k === 'pray').length`); ok('each day has its own prayers', n >= 5, n); ok('and nothing lies on a prayer', p.run(`[4, 5, 6, 7, 8, 40, 180].every(n => S.plan[n].every((b, i, l) => !l.some((c, j) => j > i && c.s < b.e - 1e-6 && c.e > b.s + 1e-6)))`)); ok('with the work of the day', p.run(`S.plan[40].some(b => b.deep)`)); 
    const four = p.run(`JSON.stringify(S.plan[5].map(b => [b.s, b.e]))`); rep(p, [0, 1, 2, 3, 4], 1); ok('twice gives the same', p.run(`JSON.stringify(S.plan[5].map(b => [b.s, b.e]))`) === four);
  }
  { // kept on the phone, with its tasks
    const p = phone('2026-12-31T20:00'); seed(p, 1); rep(p, [0, 1, 2, 3, 4], 1); const kept = p.run(`store('dw-rep')`), who = p.run(`JSON.stringify(S.who)`); ok('it is kept', !!kept && JSON.parse(kept).tasks.length === 2);
    const q = phone('2027-01-05T09:30', { 'dw-start': '1', 'dw-tour': '1', 'dw-clock': '1', 'dw-who': who, 'dw-rep': kept }); await W(60); ok('and read back when the app opens', B(q, 5) === DAY && B(q, 6) === DAY && B(q, 9) === '', B(q, 5)); ok('new tasks never take an old number', q.run(`{ const t = addTask('New', 'plum', 1); TASKS.filter(x => x.id === t.id).length }`) === 1);
    const r = phone('2027-02-05T09:30', { 'dw-start': '1', 'dw-tour': '1', 'dw-clock': '1', 'dw-who': who, 'dw-rep': JSON.stringify({ ...JSON.parse(kept), until: 10 }) }); await W(60); ok('one that has ended is gone', r.run('S.rep') === null);
  }
  { // what may call: made from the person's own day, and the chapters keep their order
    const p = phone('2026-12-31T20:00'); seed(p, 1, `{ salah: true, city: 'Karachi', bfm: 480 }`); p.run('Chapters.begin()'); ok('three chapters are left', p.run('Chapters.left') >= 2, p.run('Chapters.left')); ok('the first one is the repeating day', /Days that repeat/.test(p.run('Chapters.row()'))); p.run(`Chapters.start('al')`); await W(60); ok('chips from the day itself', /Wake for Fajr/.test(p.txt('#story .st-a')) && /Get ready for Site/.test(p.txt('#story .st-a')), p.txt('#story .st-a'));
  }
  console.log(errs.length ? 'BAD ' + errs.length + ': ' + errs[0] : 'all good'); process.exit(errs.length ? 1 : 0);
})();
