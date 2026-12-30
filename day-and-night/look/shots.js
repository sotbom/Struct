// Opens the page at the size of a budget phone and prints pictures into the log as text: node shots.js
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright-core');
const ROOT = path.join(__dirname, '..', 'page'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, wait = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const browser = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb'] });
  await Promise.all(require('./list.js').map(async job => {
    const ctx = await browser.newContext({ viewport: { width: job.w || 360, height: job.h || 760 }, deviceScaleFactor: job.k || 1.5, isMobile: !job.w, hasTouch: true, colorScheme: 'light', timezoneId: 'Asia/Karachi', locale: 'en-GB' }), page = await ctx.newPage(); page.on('pageerror', e => console.log('ERR ' + job.name + ' ' + String(e.stack || e).slice(0, 400)));
    await page.addInitScript(() => { globalThis.__clock = '2026-12-31T14:30'; }); await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await wait(700); if (job.slow) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: job.slow });
    for (const [name, f, ms, clip] of job.shots) { try { const r = await page.evaluate(f); if (r) console.log('SAY ' + name + ' ' + JSON.stringify(r)); await wait(ms || 900); const b = await page.screenshot({ type: 'jpeg', quality: 74, ...(clip ? { clip } : {}) }); console.log(`PICTURE ${name.replace(/\W+/g, '-')} ${b.toString('base64')}`); } catch (e) { console.log('ERR ' + name + ' ' + String(e).slice(0, 300)); } }
    await ctx.close();
  }));
  await browser.close(); server.close();
})();
