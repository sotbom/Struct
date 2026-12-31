// node tests/templates.js   the six ready days on the screen: read one, pick another, change a box, keep the change, go back (needs jsdom)
const L = require('./load.js'), { JSDOM, VirtualConsole } = L.jsdom, vc = new VirtualConsole(); let bad = 0; const ok = (l, b, m = '') => { console.log(b ? 'ok  ' : 'BAD ', l, m); if (!b) bad++; };
vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) ok('no script error', false, e.detail?.stack || e.message); });
const dom = new JSDOM(L.html, { runScripts: 'outside-only', virtualConsole: vc, pretendToBeVisual: true, url: 'https://x.test/' }), w = dom.window;
w.navigator.vibrate = () => true; w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.Element.prototype.setPointerCapture = () => {};
w.Element.prototype.animate = () => ({ finished: new Promise(r => setTimeout(r, 3)) }); w.Element.prototype.scrollTo = function (o) { this.scrollTop = o.top; };
w.Element.prototype.getBoundingClientRect = function () { return { left: 10, top: 20, width: 100, height: 40, right: 110, bottom: 60 }; };
Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return this.id === 'page' ? 500 : 700; } }); Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 340; } });
L.run(dom);
const js = c => w.eval(c), $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)], W = ms => new Promise(r => setTimeout(r, ms)), txt = s => ($(s)?.textContent || '').replace(/\s+/g, ' ').trim();
const click = async (s, ms = 60) => { const n = typeof s === 'string' ? $(s) : s; if (!n) return ok('there is ' + s, false); n.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await W(ms); };
const { S } = w.__dw, at = (r, n = S.day) => S.plan[n].find(b => b.role === r), hours = b => b && `${b.s}-${b.e}`, SAL = /Salah|prayer|adhaan|Fajr|Zuhr|Asr|Maghrib|Isha|dhikr|Quran|mosque/i;
const who = o => `({ ...Routine.fresh(), owl: false, salah: false, ...${JSON.stringify(o)} })`, home = who({ w: 'free', p: 'home' }), start = `reset(9, 11); useRoutine(${home}); go('today', 'plan', true);`;
const KIND = [{ w: 'free', p: 'home' }, { w: 'biz', p: 'site' }, { w: 'emp', p: 'home' }, { w: 'emp', p: 'both' }, { w: 'free', p: 'home', owl: true }, { w: 'emp', p: 'site', owl: true }];
(async () => {
  w.eval('lookAround()'); await W(60);
  // every kind of person, with and without Salah: a finished day, a why, and no word about Salah for whoever didn't choose it
  for (const k of KIND) for (const salah of [false, true]) for (const job of k.w === 'emp' ? ['emp'] : ['free', 'biz']) {
    const o = { ...k, w: job, salah }, id = JSON.stringify(o), card = js(`dayCard(11, ${who(o)})`), why = js(`routineWhy(${who(o)})`);
    if (!/bx deep/.test(card) || !why || /undefined|NaN|null/.test(card + why)) ok('a finished day for ' + id, false, why); if (SAL.test(card + why) !== salah) ok('Salah only when chosen ' + id, false);
  }
  js(`routineSheet(${home})`); await W(500); ok('opens on the finished day', $('#rout').classList.contains('on') && /Own hours, at home/.test(txt('.rd')) && /Use this day/.test(txt('#rfoot')), txt('.rd').slice(0, 160));
  await click('.rd [data-a=back]', 700); ok('three that fit, one suggested', $$('.rc').length === 3 && $$('.rc em').length === 1, $$('.rc .rt').map(n => n.textContent).join(' | '));
  await click('.rp [data-a=all]'); ok('all six on request', $$('.rc').length === 6); ok('no word about Salah in the list', !SAL.test(txt('.rp')));
  // caught half way: opened, folded and opened again before it has settled
  await click('.rc[data-r="5"]', 90); await click('.rd [data-a=back]', 60); await click('.rc[data-r="5"]', 900);
  ok('turned round twice, and settled', /Night owl, own hours/.test(txt('.rd .rt')) && !$$('.rr>div').some(n => n.style.transform) && $('.rp').style.visibility === 'hidden');
  await click('.rd [data-a=back]', 900); await click('.rc[data-r="1"]', 900); const own8 = hours(S.plan[8][0]); await click('#rfoot [data-a=use]', 900);
  ok('used: a filled day opens', !$('#rout').classList.contains('on') && S.tab === 'today' && !!at('bf'), `day ${S.day}, ${txt('#toast')}`); ok('planned days stay', hours(S.plan[8][0]) === own8 && !S.plan[8].some(b => b.role));
  const ahead = Object.keys(S.plan).filter(n => n > 7 && n < 35 && S.plan[n].some(b => b.ahead)); ok('deep blocks booked ahead stay, and count as a session', ahead.length > 5 && ahead.every(n => S.plan[n].filter(b => b.deep).length <= 2), ahead.length);
  for (const n of ahead) { const l = [...S.plan[n]].sort((a, b) => a.s - b.s); l.forEach((b, i) => { if (l[i + 1] && l[i + 1].s < b.e - 1e-6) ok('no overlap on day ' + n, false, hours(b) + ' ' + hours(l[i + 1])); }); }
  // a box changed by hand, from its own sheet
  js(start); await W(60); js(`editBox(S.boxes.find(b => b.role === 'pm2'))`); await W(60); ok('a routine box opens with its times', !!$('#sheet #s') && /Lighter work/.test(txt('#sheet .top')), txt('#sheet .top'));
  await click('#sheet [data-a=ok]', 120); ok('no change, no question', $('#rask').hidden);
  js(`editBox(S.boxes.find(b => b.role === 'close'))`); await W(40); for (let i = 0; i < 6; i++) await click('#sheet [data-a=s][data-v="1"]', 10); ok('nothing asked while the sheet is open', $('#rask').hidden); await click('#sheet [data-a=ok]', 120);
  ok('one question', !$('#rask').hidden && /Close the workday starts at 17:00 today/.test(txt('#rask')), txt('#rask')); ok('today is the person’s own now', S.mine[11] === 1);
  await click('#rask [data-q=no]', 60); ok('just today', $('#rask').hidden && hours(at('close', 12)) === '16.5-16.75', hours(at('close', 12)));
  js(`${start} { const b = S.boxes.find(b => b.role === 'close'); b.s += .5; b.e += .5; } page.sync()`); const id12 = at('close', 12).id; await click('#main', 120); await click('#rask [data-q=yes]', 80);
  ok('every day like this', at('close', 12).s === 17 && at('close', 12).id === id12 && S.who.adj.close.d === 30 && !S.mine[11], txt('#rask')); await click('#rask [data-q=undo]', 80); ok('and undone', at('close', 12).s === 16.5 && !S.who.adj.close && at('close', 11).s === 17);
  js(`${start} removeBox(S.boxes.find(b => b.role === 'brk'))`); await click('#main', 120); ok('a removed box', /Break is left out today/.test(txt('#rask')), txt('#rask')); await click('#rask [data-q=yes]', 60); ok('left out every day', !at('brk', 12) && !at('brk', 11));
  js('routineSheet()'); await W(400); ok('Your routine says what was changed', /Break is left out/.test(txt('.rd .chg')), txt('.rd .chg')); await click('.rd [data-a=undo]', 500); ok('back to the suggested day', !!at('brk', 12) && !!at('brk', 11) && !S.who.adj.brk, txt('#toast'));
  await click('#toast button', 60); ok('with a way back', !at('brk', 12));
  js(`{ const b = S.boxes.find(b => b.role === 'pm'); b.e -= .5; } page.sync()`); await click('#main', 120); ok('a shorter box', /Lighter work takes 1hr/.test(txt('#rask')), txt('#rask')); js('hideAsk()'); await W(20);
  js(`S.boxes.push(box(20, 21, 'web')); page.sync()`); await click('#main', 100); ok('a box of one’s own is no question, and the day is kept', $('#rask').hidden && S.mine[11] === 1);
  js(`{ const b = S.plan[12].find(b => b.role === 'pm'); S.plan[12] = S.plan[12].filter(x => x !== b); b.s = 20; b.e = 21; S.plan[13] = [...S.plan[13], b]; }`); await click('#main', 100); ok('carried to another day: no question', $('#rask').hidden && S.mine[12] === 1 && S.mine[13] === 1);
  js(`chooseTask(S.boxes.find(b => b.role === 'd1'))`); await click('#sheet [data-id=web]', 30); await click('#sheet [data-a=ok]', 100); ok('a task given to a session is just that box', S.boxes.some(b => b.t === 'web' && !b.role && !b.n) && $('#rask').hidden);
  js('S.who = null; routineSheet()'); await W(300); ok('with no answers yet: all six, none suggested', $$('.rc').length === 6 && !$$('.rc em').length, txt('.rp h2'));
  console.log('bad', bad); process.exit(bad ? 1 : 0);
})();
