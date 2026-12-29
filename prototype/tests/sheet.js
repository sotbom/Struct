// a sheet that has closed takes everything with it: the box it came from too, whatever screen comes next. The pretend page has no sizes, so every box gets a made-up place
const { html, jsdom, run } = require('./load.js'), vm = require('vm'), errs = [], W = ms => new Promise(r => setTimeout(r, ms)); let bad = 0, n = 0;
const vc = new jsdom.VirtualConsole(); vc.on('jsdomError', e => { if (!/Not impl/.test(e.message)) errs.push(String(e.detail?.stack || e.message).slice(0, 300)); });
const dom = new jsdom.JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://x.test/', virtualConsole: vc }), w = dom.window;
w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.Element.prototype.animate = () => ({ finished: W(20), currentTime: 1e9, cancel() {} }); w.Element.prototype.scrollTo = () => {};
w.Element.prototype.getBoundingClientRect = function () { const b = this.dataset?.b, y = b ? 100 + [...b].reduce((a, c) => a + c.charCodeAt(0), 0) % 20 * 12 : 0, r = b ? 200 : 360, h = b ? 30 : 740; return { left: 0, top: y, right: r, bottom: y + h, width: r, height: h }; };
Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', { get: () => 360 }); run(dom);
const js = s => new vm.Script(s).runInContext(dom.getInternalVMContext()), ok = (l, b, m = '') => { n++; if (!b) { bad++; console.log('BAD', l, m); } };
const seen = () => js("(()=>{const l=[...document.querySelectorAll('.sheet:not(.on),.sheet:not(.on) *')].filter(n=>getComputedStyle(n).visibility==='visible').map(n=>n.id||n.className||n.tagName);return [...new Set(l)].join()})()"), up = () => js("getComputedStyle(document.querySelector('#hero')).visibility==='visible'");
(async () => {
  js("store('dw-tour','1');quiet();welcome.classList.remove('on');reset(14.5);S.tour=-1;go('today','plan',true)"); await W(60);
  const open = "(b=>openSheet(top_('A box'),{},b))(S.boxes.find(b=>nodeOf(b)))";
  for (const [name, go, from] of [['Plan', "go('today','plan',true)"], ['Week', "go('week','plan',true)"]]) for (const next of ["go('today','todo')", "go('month','plan')", ''])
    for (const [how, first, wait] of [['closed at rest', 700, 700], ['closed on its way up', 60, 700], ['left while it closes', 700, 0]]) {
      js(go); await W(40); const box = js(name === 'Week' ? "(()=>{const n=$('#pane [data-b]:not([inert])');return !!n&&(openSheet(top_('A box'),{},{id:n.dataset.b}),true)})()" : `(${open},true)`); await W(Math.min(first, 40)); const was = up(); await W(first);
      js('closeSheet()'); await W(wait); js(next || '0'); await W(600); const l = `${name}, ${how}, then ${next || 'nothing'}`; ok(l + ': it came out of the box', box && was, [box, was]); ok(l + ': gone', !js("sheet.classList.contains('on')") && !seen(), seen()); ok(l + ': the box is back', !js("[...document.querySelectorAll('#pane [data-b]')].filter(n=>n.style.opacity==='0').length")); }
  js("go('today','plan',true)"); await W(60); js(open); await W(700); js("sheet.classList.remove('on')"); ok('even a sheet that is cut off takes it along', !seen(), seen());
  console.log('sheet, checks', n, 'bad', bad, errs.slice(0, 2)); process.exit(bad || errs.length ? 1 : 0);
})();
