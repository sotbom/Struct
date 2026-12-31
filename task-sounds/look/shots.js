// Opens the listening page in Chrome at phone size, checks that every sound file decodes and the page works, and takes pictures: node shots.js
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright-core');
const ROOT = path.join(__dirname, '..', 'page'), wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : path.basename(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const b = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb'] });
  const one = async (name, o, f) => { const c = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, colorScheme: 'light', ...o }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', name, String(e.stack).slice(0, 400)); });
    await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.evaluate(() => document.fonts.ready); await wait(500); const pic = async (n, full) => console.log('PICTURE', n, (await p.screenshot({ type: 'jpeg', quality: 72, fullPage: !!full })).toString('base64'));
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) { bad++; console.log('ERR', name, 'wider by', over); } await f(p, pic); await c.close(); };
  await Promise.all([
    one('light', {}, async (p, pic) => {
      await pic('1-open'); await pic('2-whole', true);
      const l = await p.evaluate(async () => { const o = {}; for (const s in SOUNDS) for (const f in SOUNDS[s].files) { const x = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(Uint8Array.from(atob(SOUNDS[s].files[f]), c => c.charCodeAt(0)).buffer); o[s + '/' + f] = [+x.duration.toFixed(2), x.numberOfChannels]; } return o; }); console.log('SAY', Object.keys(l).length, 'files decode', JSON.stringify(l));
      await p.tap('#mo-deep'); await wait(470); await pic('3-end'); await wait(900); await pic('4-deep'); await wait(1500);
      await p.tap('#mo-break'); await wait(2700); await p.evaluate(() => scrollTo(0, 0)); await wait(100); await pic('5-wave'); await p.tap('#set-wood'); await wait(2300); await pic('5b-wood'); await p.tap('#mo-none'); await wait(1200); await pic('6-silence'); await p.tap('#mo-salah'); await wait(1400); await pic('7-salah');
      await p.tap('#solo [data-k=break]'); await wait(900); await p.evaluate(() => scrollTo(0, 0)); await pic('8-break-alone');
      await p.tap('#ask'); await wait(300); await p.tap('#ans [data-k=deep]'); await p.locator('#ans').scrollIntoViewIfNeeded(); await wait(200); await pic('9-game'); console.log('SAY', await p.evaluate(() => [document.querySelector('#say').textContent, __t.ctx.state]));
    }),
    one('dark', { colorScheme: 'dark' }, async (p, pic) => { await p.tap('#set-courtyard'); await p.tap('#mo-break'); await wait(2600); await p.evaluate(() => scrollTo(0, 0)); await wait(100); await pic('a-dark-courtyard'); await p.tap('#set-duff'); await wait(2400); await pic('b-dark-duff'); }),
    one('pc', { viewport: { width: 1200, height: 760 }, isMobile: false, deviceScaleFactor: 1 }, async (p, pic) => { await p.click('#mo-break'); await wait(1700); await pic('c-pc'); }),
    one('all', {}, async p => { const t = Date.now(); await p.tap('#all'); await p.waitForFunction(() => document.querySelector('#all').textContent === 'Play all six', null, { timeout: 45000 }); console.log('SAY play all took', Date.now() - t); }),
  ]); await b.close(); server.close(); process.exit(bad ? 1 : 0);
})();
