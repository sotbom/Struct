// Opens the listening page in Chrome at phone size, checks that every sound file decodes and the page works, and takes pictures: node shots.js
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright-core');
const ROOT = path.join(__dirname, '..', 'page'), wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : (q.url.startsWith('/p/') ? 'p/' : '') + path.basename(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const b = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb'] });
  const one = async (name, o, f) => { const c = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, colorScheme: 'light', ...o }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', name, String(e.stack).slice(0, 400)); });
    await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.evaluate(() => document.fonts.ready); await wait(500); const pic = async (n, full) => console.log('PICTURE', n, (await p.screenshot({ type: 'jpeg', quality: 72, fullPage: !!full })).toString('base64'));
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) { bad++; console.log('ERR', name, 'wider by', over); } await f(p, pic); await c.close(); };
  await Promise.all([
    one('light', {}, async (p, pic) => {
      await pic('1-open'); await pic('2-whole', true);
      const l = await p.evaluate(async () => { const o = {}; for (const k of ['wood-5', 'wood-4', 'wood-6', 'wood-2', 'shore-5', 'courtyard-5', 'duff-5']) { const r = await fetch(`p/${k}.json`); if (!r.ok) throw Error(k); const a = await r.json(); o[k] = {}; for (const f in a) { const x = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(Uint8Array.from(atob(a[f]), c => c.charCodeAt(0)).buffer); o[k][f] = +x.duration.toFixed(2); } } return o; }); console.log('SAY decoded', JSON.stringify(l));
      const is = async (w, f, v) => { const g = await p.evaluate(f); if (g !== v) { bad++; console.log('ERR', w, 'is', g, 'not', v); } };
      await p.tap('#mo-deep'); await wait(1700); await pic('3-deep'); await p.tap('#lower'); await wait(1500); await is('pitch', () => __t.pitch, 4); await pic('4-lower');
      await p.tap('#set-shore'); await wait(300); await is('pitch after a new set', () => __t.pitch, 4); await is('number shown', () => document.querySelector('#num').textContent, '4'); await p.tap('#mo-break'); await wait(300); await is('pitch after a new moment', () => __t.pitch, 4);
      await p.tap('#back'); await wait(2600); await is('back', () => __t.pitch, 5); await is('back hidden', () => document.querySelector('#back').hidden, true); await pic('5-wave');
      await p.tap('#set-wood'); await p.locator('#p').fill('2'); await wait(1500); await is('slider', () => __t.pitch, 2); await p.evaluate(() => scrollTo(0, 0)); await wait(100); await pic('6-too-low'); await p.tap('#mo-salah'); await wait(1400); await pic('7-scrolled'); await is('no error', () => document.querySelector('#err').hidden, true);
      await p.tap('#back'); await p.tap('#ask'); await wait(300); await p.tap('#ans [data-k=deep]'); await p.locator('#ans').scrollIntoViewIfNeeded(); await wait(200); await pic('9-game'); console.log('SAY', await p.evaluate(() => [document.querySelector('#say').textContent, __t.ctx.state]));
    }),
    one('dark', { colorScheme: 'dark' }, async (p, pic) => { await p.tap('#mo-break'); await wait(2600); await p.evaluate(() => scrollTo(0, 0)); await wait(100); await pic('a-dark-wood'); await p.tap('#set-duff'); await wait(2400); await pic('b-dark-duff'); }),
    one('pc', { viewport: { width: 1200, height: 760 }, isMobile: false, deviceScaleFactor: 1 }, async (p, pic) => { await p.click('#mo-break'); await wait(1700); await pic('c-pc'); }),
    one('all', {}, async p => { const t = Date.now(); await p.tap('#all'); await p.waitForFunction(() => document.querySelector('#all').textContent === 'Play all six', null, { timeout: 45000 }); console.log('SAY play all took', Date.now() - t); }),
  ]); await b.close(); server.close(); process.exit(bad ? 1 : 0);
})();
