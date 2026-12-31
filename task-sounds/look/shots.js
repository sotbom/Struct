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
      const l = await p.evaluate(async () => { const o = {}; for (const k of ['shore-5', 'courtyard-5', 'duff-5']) { const r = await fetch(`p/${k}.json`); if (!r.ok) throw Error(k); const a = await r.json(); o[k] = 0; for (const f in a) { await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(Uint8Array.from(atob(a[f]), c => c.charCodeAt(0)).buffer); o[k]++; } } return o; }); console.log('SAY decoded', JSON.stringify(l));
      const is = async (w, f, v) => { const g = await p.evaluate(f); if (g !== v) { bad++; console.log('ERR', w, 'is', g, 'not', v); } }, put = (k, v) => p.locator('#k-' + k).fill(String(v));
      await is('worker', () => __t.bench, true); await p.tap('#quick [data-k=shallow]'); await wait(1500); await is('no error', () => document.querySelector('#err').hidden, true); await pic('3-shallow');
      await put('pitch', 3); await put('soft', 9); await put('damp', 8); await put('space', 7); await wait(1600); await is('shown', () => document.querySelector('#code').textContent, 'Wood: pitch 3, softness 9, damping 8, hollow 5, space 7, pace 5'); await pic('4-shaped');
      await p.tap('#st-3'); await wait(1500); await is('big log', () => __t.mine.hollow, 8); await is('pressed', () => document.querySelector('#st-3').getAttribute('aria-pressed'), 'true');
      await p.tap('#set-shore'); await wait(2600); await is('kept', () => __t.mine.pitch, 3); await is('only pitch', () => document.querySelectorAll('.knob').length, 1); await pic('5-shore');
      await p.tap('#set-wood'); await is('sliders back', () => document.querySelectorAll('.knob').length, 6); await p.tap('#quick [data-k=salah]'); await wait(1400); await p.evaluate(() => scrollTo(0, 260)); await wait(200); await pic('6-scrolled'); await p.reload(); await wait(700); await is('kept after a reload', () => document.querySelector('#code').textContent, 'Wood: pitch 3, softness 7, damping 4, hollow 8, space 5, pace 4');
      await p.locator('#copy').tap(); await wait(300); console.log('SAY copy says', await p.evaluate(() => document.querySelector('#copy').textContent)); await p.tap('#st-0'); await wait(300);
      await p.tap('#ask'); await wait(500); await p.tap('#ans [data-k=deep]'); console.log('SAY', await p.evaluate(() => [document.querySelector('#say').textContent, __t.ctx.state]));
    }),
    one('slow phone', {}, async (p, pic) => { await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 6 }); console.log('SAY ms to make, six times slower:', JSON.stringify(await p.evaluate(() => ['end_deep', 'end_break', 'salah'].map(n => { const t = performance.now(); Wood.make(n, { pitch: 4, damp: 3 }); return n + ' ' + Math.round(performance.now() - t); })))); }),
    one('dark', { colorScheme: 'dark' }, async (p, pic) => { await p.tap('#quick [data-k=break]'); await wait(2400); await pic('a-dark', true); }),
    one('pc', { viewport: { width: 1200, height: 760 }, isMobile: false, deviceScaleFactor: 1 }, async (p, pic) => { await p.click('#mo-break'); await wait(1700); await pic('c-pc'); }),
    one('all', {}, async p => { const t = Date.now(); await p.tap('#all'); await p.waitForFunction(() => document.querySelector('#all').textContent === 'Play all six', null, { timeout: 45000 }); console.log('SAY play all took', Date.now() - t); }),
  ]); await b.close(); server.close(); process.exit(bad ? 1 : 0);
})();
