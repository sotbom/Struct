// boxes that stand on two screens: they fly, they can be turned round half way, they land, and nothing is left behind. The pretend page has no sizes, so every box gets a made-up place
const { html, jsdom, run } = require('./load.js'), vm = require('vm'), errs = [], W = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const vc = new jsdom.VirtualConsole(); vc.on('jsdomError', e => errs.push(String(e.detail?.stack || e.message).slice(0, 300)));
const dom = new jsdom.JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://x.test/', virtualConsole: vc }), w = dom.window; let shift = 0;
w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.Element.prototype.animate = () => ({ finished: W(20), currentTime: 1e9, cancel() {} }); w.Element.prototype.scrollTo = () => {};
w.Element.prototype.getBoundingClientRect = function () { const b = this.dataset?.b, y = b ? 100 + parseInt(b.slice(1)) % 20 * 12 + shift : 0, r = b ? 200 : 360, h = b ? 30 : 740; return { left: 0, top: y, right: r, bottom: y + h, width: r, height: h }; };
Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', { get: () => 360 }); run(dom);
const js = s => new vm.Script(s).runInContext(dom.getInternalVMContext()), ok = (l, b, m = '') => { if (!b) { bad++; console.log('BAD', l, m); } }, left = () => js("[...document.querySelectorAll('.leaving,.fl,.was')].map(n=>n.className).concat([...document.querySelectorAll('#pane [data-b]')].filter(n=>n.style.opacity==='0').map(n=>'hidden '+n.dataset.b)).join()");
(async () => {
  js("store('dw-tour','1');quiet();welcome.classList.remove('on');reset(14.5);S.tour=-1;go('today','plan',true)"); await W(60);
  const way = async (name, s, wait = 1100) => { shift = shift ? 0 : 60; js(s); const n = js('flock.size'); await W(60); const k = js('[...flock.values()][0]?.k.x'); ok(name + ': boxes are on their way', n > 0 && k > 0 && k < 1.1, [n, k]); if (wait) { await W(wait); ok(name + ': nothing is left behind', !left() && !js('flock.size') && !js('aloft'), left()); } };
  await way('to Now', "go('today','now')"); await way('back to Plan', "go('today','plan')"); await way('to Week', "go('week','plan')");
  await way('turned round', "go('today','plan')", 0); await way('and again', "go('week','plan')", 0); await way('and once more', "go('today','now')"); ok('the state is right', js('S.tab+S.sub.today') === 'todaynow');
  js("go('week','plan');go('month','plan');go('stats','compare')"); await W(1100); ok('three at once', !left() && js('S.tab') === 'stats', left()); js("calmSet=true;setCalm();go('today','plan')"); ok('reduced motion: nothing flies', !js('flock.size') && !js("document.querySelectorAll('.fl,.leaving').length"));
  console.log('fly, bad', bad, errs); process.exit(bad || errs.length ? 1 : 0);
})();
