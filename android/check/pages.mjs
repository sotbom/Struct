/* New pages without an install, on the emulator: they arrive by themselves, wrong ones are refused, and broken ones give way to the ones before.
   A small server stands in for GitHub. Usage: node pages.mjs folder-with-the-pages */
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
import { PKG, adb, sh, wait, check, note, shot, until, find, press, front, attach, js, touch, setTop, screen, part, finish } from './lib.mjs';
const dir = process.argv[2], seen = []; let now = null, damaged = false;
createServer((q, r) => {
  seen.push(`${q.method} ${q.url} ${q.headers['user-agent']}`); const send = p => { try { const b = Buffer.from(readFileSync(p)); if (damaged && p.endsWith('.zip')) b[b.length >> 1] ^= 1; r.setHeader('content-length', b.length); r.end(b); } catch { r.statusCode = 404; r.end(); } };
  if (q.url === '/latest.json') return r.end(JSON.stringify({ version: 90001, name: '0.1.90001', size: 1, sha256: '', url: '', notes: '' }));
  if (now && q.url === '/pages.json') return send(`${dir}/${now}/pages.json`); if (now && /^\/pages-\d+\.zip$/.test(q.url)) return send(`${dir}/${now}${q.url}`); r.statusCode = 404; r.end();
}).listen(8099);
const open = async () => { sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(1500); }, away = async () => { sh('input keyevent HOME'); await wait(1200); }, cold = async () => { sh(`am force-stop ${PKG}`); await open(); };
const mark = async () => { try { return await js(`() => document.documentElement.dataset.pages ?? 'built in'`); } catch { return ''; } }, comes = (want, ms = 40000) => until(async () => { try { await attach(); } catch { return false; } const m = await Promise.race([mark(), wait(4000)]); if (m === want) return true; await wait(700); return false; }, ms);
const installer = () => /packageinstaller/i.test(front()), version = () => sh(`dumpsys package ${PKG}`).match(/versionCode=(\d+)/)?.[1], asked = n => seen.filter(s => s.includes(n)).length;
adb('reverse', 'tcp:8099', 'tcp:8099'); sh('settings put global hide_error_dialogs 1');

await part('new pages', async () => {
  try { adb('uninstall', PKG); } catch {} adb('install', `${dir}/90001.apk`); sh('input keyevent WAKEUP'); sh('wm dismiss-keyguard'); await open(); await attach();
  setTop(await until(() => { const m = screen().match(/class="android\.webkit\.WebView"[^>]*bounds="\[\d+,(\d+)\]/); return m && Number(m[1]); }, 20000) ?? 136); await wait(1500); await touch('[data-w=skip]'); await wait(1500); await js('() => window.Shell.seen()'); await wait(1500);
  check('it starts with the pages it came with', await mark() === 'built in');

  now = 'stranger'; await cold(); await wait(9000); await attach(); check('pages signed by someone else are refused', await mark() === 'built in' && asked('pages.json') > 0 && !asked('pages-90012'));
  now = 'newer'; await cold(); await wait(9000); await attach(); check('pages for a newer app are left alone', await mark() === 'built in' && !asked('pages-90013'));
  now = 'good'; damaged = true; await cold(); await wait(9000); await attach(); check('damaged pages are refused', await mark() === 'built in' && asked('pages-90011') > 0); damaged = false;

  await cold(); check('good pages open by themselves, a moment after the app', await comes('90011')); await wait(1200); shot('pages-arrived'); check('with no installer, and the app stays the same', !installer() && version() === '90001', front());
  await cold(); await attach(); await wait(1500); check('they are still there the next time', await mark() === '90011');

  /* with something of yours on the page, it asks */
  now = 'last'; await js(`() => { S.boxes = [...S.boxes, box(9, 10, 'small')]; go('today', 'plan', true); }`); await away(); await open(); await wait(9000); check('it doesn\'t restart by itself while there are boxes of yours', await mark() === '90011' && await js('() => S.boxes.length > 0'));
  await away(); await open(); const q = await until(() => find('A new design is ready'), 12000); shot('pages-ask'); check('it asks first', !!q); await press('Open it now'); check('and opens them when you say so', await comes('90016')); await wait(800); shot('pages-after-asking');

  /* pages that don't work. A lower number than the ones in use is refused, so these start on a fresh app */
  now = 'broken'; await cold(); await wait(9000); await attach(); check('older pages are refused', await mark() === '90016' && !asked('pages-90014'));
  sh(`pm clear ${PKG}`); await open(); await attach(); await wait(1500); await touch('[data-w=skip]'); await wait(1200); await js('() => window.Shell.seen()'); await wait(1500);
  await cold(); await until(() => asked('pages-90014') > 0, 15000); await wait(9000); await attach(); check('pages with a mistake give way to the ones before', await mark() === 'built in' && await js(`() => document.querySelector('#pane').childElementCount > 0`)); shot('pages-broken');
  const before = asked('pages-90014'); await cold(); await wait(8000); check('and are not fetched again', asked('pages-90014') === before);
  now = 'stuck'; await cold(); await until(() => asked('pages-90015') > 0, 15000); await wait(24000); check('pages that hang do too', await comes('built in') && await js(`() => document.querySelector('#pane').childElementCount > 0`)); shot('pages-stuck');
  now = 'last'; await cold(); check('later good ones come through again', await comes('90016'));
  sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(1000); for (let i = 0; i < 3; i++) { sh('input swipe 360 1300 360 300 200'); await wait(400); } check('Struct tests names the design', !!await until(() => /with the design of 0\.1\.90016/.test(screen()), 8000)); shot('pages-list');
  const what = [...new Set(seen)]; note('everything it asked for: ' + what.join(' | ')); check('it sends nothing about the phone', what.every(s => /^GET \/(latest\.json|pages\.json|pages-\d+\.zip) Struct$/.test(s)));
  const crash = sh('logcat -d -b crash').split('\n').filter(l => l.includes(PKG)); check('no crash', !crash.length, crash.slice(0, 3).join(' | '));
});
finish('pages');
