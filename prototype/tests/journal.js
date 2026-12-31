// node tests/journal.js   the journal: where a line goes, gaps, the scale that stretches, earlier days
const L = require('./load.js'), { JSDOM, VirtualConsole } = L.jsdom, vc = new VirtualConsole(), errs = [];
vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) errs.push(e.detail?.stack || e.message); });
const dom = new JSDOM(L.html, { runScripts: 'outside-only', virtualConsole: vc, pretendToBeVisual: true, url: 'https://x.test/' }), w = dom.window;
w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.Element.prototype.setPointerCapture = () => {}; w.Element.prototype.animate = () => ({ finished: Promise.resolve() });
L.run(dom); w.eval("lookAround()");
const js = s => w.eval(s), $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)], W = ms => new Promise(r => setTimeout(r, ms)), S = w.__dw.S;
const click = s => (typeof s === 'string' ? $(s) : s).dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail: 1 }));
const ok = (n, v, x = '') => { if (!v) errs.push(n + ' ' + x); console.log(v ? '  ok ' : '  NO ', n, x); };
const acts = () => js("S.acts.map(a => clock(a.s) + '-' + clock(a.e) + ' ' + (a.t || a.n || '?')).join(', ')"), names = () => $$('#jr .ja').sort((a, b) => pos(a) - pos(b)).map(n => n.querySelector('span').textContent).join(', ');
const pos = n => +n.style.transform.match(/translateY\(([\d.-]+)px/)[1];
const tidy = () => { const l = $$('#jr .ja').map(n => [pos(n), parseFloat(n.style.height)]).sort((a, b) => a[0] - b[0]); return l.every((a, i) => a[1] > 25 && (!i || l[i - 1][0] + l[i - 1][1] <= a[0] + .2)); };
const at = async (h, list) => { js(`reset(${h})`); if (list) js(`S.acts = ${list}`); js("go('today', 'journal', true)"); await W(150); };
const write = async t => { $('#wl').value = t; $('#jadd').dispatchEvent(new w.Event('submit', { cancelable: true })); await W(500); };
(async () => {
  js("store('dw-tour', '1'); welcome.classList.remove('on')");
  await at(14.5); ok('a line goes to what just ended', $('#wl').placeholder === 'A line about Client calls', $('#wl').placeholder);
  await write('Called back'); await write('And again'); ok('two lines stay apart', S.lines[14] === 'Called back\nAnd again'); ok('boxes never overlap', tidy());
  await at(14.5, '[]'); ok('an empty morning is one gap', names() === 'Not noted yet', names()); ok('no percent without a record', !$('#jm'));
  click('.ja'); await W(20); ok('one tap for as planned', /It went as planned/.test($('#sheet').textContent)); click('#sheet [data-a=same]'); await W(100);
  ok('filled from the plan', S.acts.length === 6, acts()); ok('all of it matches', $('#jm').textContent === '100%'); ok('every ended box is ticked', $$('.jp.ticked').length === 5);
  click('#toast button'); await W(100); ok('undo', S.acts.length === 0);
  await at(14.5, '[]'); await write('Good start'); ok('a line makes a record of the box you are in', acts() === '14:00-14:30 calls', acts());
  await at(8); ok('before the day begins', /Nothing yet/.test($('#pane').textContent)); await write('Slept well'); ok('a line outside the plan is a note', acts() === '7:55-8:00 Note', acts());
  await at(14.5, "[{s:9,e:9+1/12,t:'prop',deep:1},{s:9+1/12,e:9+2/12,t:null,n:'Printer',deep:0},{s:9+2/12,e:9+5/12,t:'small',deep:0},{s:9+5/12,e:14.5,t:'web',deep:1}]");
  ok('tiny pieces stay readable', tidy(), $$('#jr .ja').map(n => parseInt(n.style.height)).join()); ok('something else has its own look', $$('#jr .ja')[1].className.includes('shallow'));
  await at(16.5, "[{s:9,e:11,t:'prop',deep:1},{s:14,e:15,t:'calls',deep:0}]"); ok('gaps are where something was planned', names() === 'Client proposal, Nothing noted, Client calls, Not noted yet', names());
  click('.ja.gap'); await W(20); $('#al').value = 'The printer broke'; $('#al').dispatchEvent(new w.Event('input')); js('closeSheet()'); await W(900);
  click('.ja.gap'); await W(20); ok('typed words are kept', $('#al').value === 'The printer broke'); click('#sheet [data-a=ok]'); await W(100); ok('a line in a gap', acts().includes('11:00-14:00 Something else'), acts());
  await at(16.5, "[{s:9,e:12,t:'prop',deep:1}]"); js("S.boxes = S.boxes.filter(b => b.t !== 'lunch'); S.boxes.push({ id: 'p1', s: 13, e: 13.5, t: null, k: 'pray', n: 'Zuhr', role: 'Z', deep: 0 }); go('today', 'journal', true)"); await W(60);
  ok('a prayer is never a gap', js('S.boxes.length') && js("jHoles(S.acts, S.boxes, 16.5).every(a => a.e <= 13 || a.s >= 13.5)"), names());
  await at(14.5); for (let d = 1; d < 5; d++) {
    click('.head [data-m=prev]'); await W(150); const sum = js('!S.plan[S.day].length || Math.abs(deepDone(jDay(S.day).A) - Object.values(S.done[S.day] || {}).reduce((x, y) => x + y, 0)) < 1e-6');
    console.log('      ', $('#h').textContent, '|', $('.jfig').textContent, '|', names()); ok('the same deep hours as Analytics', sum); ok('nothing overlaps', tidy()); ok('no field for now on an earlier day', !$('#wl'));
  }
  for (let d = 0; d < 6; d++) { click('.head [data-m=next]'); await W(60); } ok('it stops at today', S.day === js('TODAY') && $('.head [data-m=next]').disabled);
  console.log('ERR', errs.length, errs.slice(0, 5)); process.exit(errs.length ? 1 : 0);
})();
