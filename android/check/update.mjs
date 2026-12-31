/* Tries the updater on the emulator, with a small server in place of the real address: nothing new, a damaged file, a file
   signed by someone else, a real update by hand, and one by itself while the app is closed. Usage: node update.mjs folder-with-90001-90002-90003 */
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { PKG, adb, sh, wait, check, note, shot, until, find, press, front, part, finish } from './lib.mjs';
const dir = process.argv[2], apk = v => readFileSync(`${dir}/${v}.apk`), base = 'http://127.0.0.1:8099', seen = [];
const about = (v, over = {}) => { const b = apk(v); return { version: v, name: `0.1.${v}`, size: b.length, sha256: createHash('sha256').update(b).digest('hex'), url: `${base}/${v}.apk`, notes: 'A test version. The blocks glide a little better.', ...over }; };
let latest = about(90001), damaged = false;
createServer((q, r) => {
  seen.push(`${q.method} ${q.url} ${q.headers['user-agent']}`); const v = q.url.match(/^\/(\d+)\.apk$/)?.[1];
  if (q.url === '/latest.json') return r.end(JSON.stringify(latest)); if (!v) { r.statusCode = 404; return r.end(); }
  const b = Buffer.from(apk(v)); if (damaged) b[b.length >> 1] ^= 1; r.setHeader('content-length', b.length); r.end(b);
}).listen(8099);
const version = () => Number(sh(`dumpsys package ${PKG}`).match(/versionCode=(\d+)/)?.[1]);
const start = async a => { sh(`am start -W -n ${PKG}/.${a}`); await wait(2500); };
const fresh = async () => { try { adb('uninstall', PKG); } catch {} adb('install', `${dir}/90001.apk`); sh('input keyevent WAKEUP'); sh('wm dismiss-keyguard'); };
const again = async () => { sh('input keyevent HOME'); await wait(1200); await start('DesignActivity'); };
adb('reverse', 'tcp:8099', 'tcp:8099');

await part('updates by hand', async () => {
  await fresh(); await start('DesignActivity');
  check('nothing new, nothing shown', !!await until(() => seen.some(s => s.includes('latest.json')), 15000) && !find('Later'), seen.join(' | '));
  latest = about(90003); await again(); check('it says that a new version is there', !!find('Version 0.1.90003 is ready')); shot('update-ready');
  check('it asks for the switch first', !!find('Allow updates')); await press('Allow updates'); await wait(1200); shot('update-switch'); note(front());
  sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`); await wait(800); await start('DesignActivity'); await wait(4500);
  if (!find('Version 0.1.90003 is ready')) await again(); // Android may restart the app when the switch changes
  if (find('Update now')) await press('Update now'); await wait(5000); shot('update-stranger');
  check('a file signed by someone else is refused', version() === 90001 && !!find('The new version isn’t signed with this app’s key, so it wasn’t installed.'));
  latest = about(90002); damaged = true; await press('Later'); await again(); await press('Update now'); await wait(4000);
  check('a damaged file is refused', version() === 90001 && !!find('The new version arrived damaged, so it wasn’t installed.')); shot('update-damaged');
  damaged = false; await press('Update now'); await until(() => version() === 90002, 40000); await wait(4000); shot('update-done');
  check('one tap installs the new version', version() === 90002, `now ${version()}, on the screen ${front()}`);
  if (!front().includes(PKG)) { note('the app had to be opened again by hand'); await start('DesignActivity'); }
  check('it says what changed', !!await until(() => find('Updated to 0.1.90002'), 8000)); shot('update-news');
});

await part('updates by itself', async () => {
  await wait(45000); // Android lets an app update itself without a tap only once in a while, 30 seconds apart
  latest = about(90001); await fresh(); sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`); sh(`appops set ${PKG} SYSTEM_ALERT_WINDOW allow`); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
  await start('TestsActivity'); await press('An example task'); await wait(1000); shot('update-tests'); await start('DesignActivity'); sh('input keyevent HOME'); await wait(1500);
  latest = about(90002); note(sh(`cmd jobscheduler run -f ${PKG} 1`)); await until(() => version() === 90002, 60000);
  note(sh('logcat -d -s StructUpdate PackageInstallerSession PackageInstaller').split('\n').slice(-6).join(' | '));
  check('it updates itself while closed, with no tap', version() === 90002 && !front().includes(PKG), `now ${version()}`); await wait(4000); shot('update-quiet');
  check('the bubble carries on after it', !!await until(() => /isForeground=true/.test(sh(`dumpsys activity services ${PKG}/.BubbleService`)), 20000));
  await start('DesignActivity'); check('it says what changed, the next time you open it', !!await until(() => find('Updated to 0.1.90002'), 8000));
  const crash = sh('logcat -d -b crash').split('\n').filter(l => l.includes(PKG)); check('no crash', !crash.length, crash.slice(0, 3).join(' | '));
});
const asked = [...new Set(seen)]; note('everything it asked for: ' + asked.join(' | ')); check('it sends nothing about the phone', asked.every(s => /^GET \/(latest\.json|pages\.json|\d+\.apk) Struct$/.test(s)));
finish('updates');
