// Opens the page at the size of a budget phone, checks the rules and prints pictures into the log as text: node shots.js
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright-core');
const ROOT = path.join(__dirname, '..', 'page'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg' }, wait = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const browser = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'] });
  await Promise.all(require('./list.js').map(async job => {
    const ctx = await browser.newContext({ viewport: { width: job.w || 360, height: job.h || 740 }, deviceScaleFactor: job.k || 1.5, isMobile: !job.w, hasTouch: true, colorScheme: job.dark ? 'dark' : 'light', timezoneId: 'Asia/Karachi', locale: 'en-GB' }), page = await ctx.newPage(); page.on('pageerror', e => console.log('ERR ' + job.name + ' ' + String(e.stack || e).slice(0, 500)));
    await page.addInitScript(([c, d]) => { globalThis.__clock = c; if (d) globalThis.__sky = 0; }, [job.clock || '2026-12-31T14:30', !!job.dark]); page.setDefaultTimeout(6000); await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await wait(900);
    for (const [name, f, ms, clip] of job.shots) { try { if (f && typeof f === 'object') await page.locator(f.tap).first().tap(); else if (f) { const r = await page.evaluate(f); if (r) console.log('SAY ' + name + ' ' + JSON.stringify(r)); } await wait(ms || 900); if (clip === 0) continue; const b = await page.screenshot({ type: 'jpeg', quality: 78, ...(clip ? { clip } : {}) }); console.log(`PICTURE ${job.dark ? 'dark-' : ''}${name.replace(/\W+/g, '-')} ${b.toString('base64')}`); } catch (e) { console.log('ERR ' + name + ' ' + String(e).replace(/\n/g, ' | ').slice(0, 1500)); } }
    await ctx.close();
  }));
  await browser.close(); server.close();
})();
