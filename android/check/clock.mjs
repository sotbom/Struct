/* The app's date and time against the phone's own, on a running emulator. Usage: node clock.mjs new.apk [the released version before it] */
import { PKG, adb, sh, wait, check, note, shot, until, screen, attach, js, touch, setTop, errors, part, finish } from './lib.mjs';
const [, , now, old] = process.argv, pad = v => String(v).padStart(2, '0');

const set = async (day, time) => { const [y, m, d] = day.split('-'), [h, i, s = '00'] = time.split(':'); sh(`date ${m}${d}${h}${i}${y}.${s}`); await wait(400); };
const phone = () => { const [d, h, m, z] = sh('date "+%Y-%m-%d %H %M %z"').split(' '); return { d, h: +h + m / 60, z: +z.slice(0, 3) + z.slice(3) / 60 }; };
const app = () => js(`() => { const [d, m, y] = dm(TODAY); return { d: y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'), h: S.now, z: -new Date().getTimezoneOffset() / 60, head: document.querySelector('#app .head').innerText.replace(/\\s+/g, ' ').trim(), own }; }`);
const said = (a, p) => `the phone ${p.d} ${Math.floor(p.h)}:${pad(Math.round(p.h % 1 * 60))}, the app ${a.d} ${Math.floor(a.h)}:${pad(Math.round(a.h % 1 * 60))}, "${a.head}"`;
const agrees = async what => { let a, p; await until(async () => { a = await app(); p = phone(); return a.d === p.d && Math.abs(a.h - p.h) < .02 && a.z === p.z; }, 5000); check(what, a.d === p.d && Math.abs(a.h - p.h) < .02 && a.z === p.z, said(a, p)); };
const open = async () => { sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(1500); }, away = async () => { sh('input keyevent HOME'); await wait(1200); }, fresh = async () => { sh(`am force-stop ${PKG}`); await open(); await attach(); await wait(1500); };
const place = async () => { const top = await until(() => { const m = screen().match(/class="android\.webkit\.WebView"[^>]*bounds="\[\d+,(\d+)\]/); return m && Number(m[1]); }, 20000) ?? 136; setTop(top); };

await part('clock', async () => {
  adb('root'); await wait(2500); adb('wait-for-device'); sh('settings put global auto_time 0; settings put global auto_time_zone 0'); sh('cmd alarm set-timezone Asia/Karachi'); await wait(500);
  try { adb('uninstall', PKG); } catch {} await set('2026-12-30', '07:15:20'); note('the phone: ' + sh('date'));

  /* someone who set up their day in the version before finds a day of their own, on the real date */
  adb('install', old ?? now); await open(); await attach(); await place(); await wait(2500); if (old) { note(`version before: "${await js(`() => document.querySelector('#app .head').innerText.replace(/\\s+/g, ' ')`)}"`); }
  await touch('[data-w=setup]'); for (const v of ['free', 'home', 0, 1, 'Lahore', 'h']) { await touch(`#welcome .w-ans [data-v="${v}"]`); await wait(500); } await touch('[data-w=next]'); await wait(900); await touch('[data-w=use]'); await wait(2500); shot('clock-before');
  if (old) { check('it installs over the version before', /Success/.test(adb('install', '-r', now))); await wait(1000); await open(); await attach(); await wait(2000); }
  await js('() => { window.Shell.seen(); closeSheet(); }'); await wait(600); // the bubble's own sheet, which comes up once
  const a = await app(); check('it opens on the person\'s own day, not the sample', a.own && await js(`() => !document.querySelector('#welcome').classList.contains('on') && document.querySelector('#ex').hidden && S.boxes.length > 8`)); await agrees('the date, the time and the time zone are the phone\'s'); shot('clock-own-day');
  const names = await js('() => TASKS.map(t => t.n)'); check('only general tasks to start with', !names.some(n => /client|website|order form|invoice/i.test(n)), names.join(', '));

  await set('2026-12-30', '07:29:50'); await away(); await open(); await wait(16000); await agrees('a minute later it has moved on by itself');
  await away(); await set('2026-12-31', '09:40'); await open(); await agrees('back from the background on another day'); shot('clock-next-day');
  await away(); await set('2027-01-01', '00:30'); await open(); await wait(1500); note('after midnight, with Salah: ' + said(await app(), phone()));
  const dawn = await js('() => dayFrom(TODAY)'); note(`this day began at ${dawn}`);
  await away(); sh('cmd alarm set-timezone Europe/London'); await set('2027-01-02', '11:20'); await open(); await agrees('another time zone'); await away(); sh('cmd alarm set-timezone Asia/Karachi'); await set('2027-01-02', '16:20'); await open(); await agrees('and home again');

  /* a day without a routine turns at midnight, with the app open the whole time */
  sh(`pm clear ${PKG}`); await set('2026-12-31', '21:00'); await open(); await attach(); await wait(2500); await touch('[data-w=skip]'); await wait(1500); const s = await app(); check('looking around first shows a sample that says so', !s.own && await js(`() => !document.querySelector('#ex').hidden && /Sample/.test(document.querySelector('#ex').textContent)`)); shot('clock-sample');
  await fresh(); check('the next time it opens empty, not on the sample', (await app()).own && await js('() => S.boxes.length') === 0); await away(); await set('2026-12-31', '23:59:35'); await open(); await agrees('a minute before midnight'); await wait(28000); await agrees('past midnight with the app open, into the new year'); shot('clock-new-year');
  check('no errors in the page', !errors.length, errors.join(' | ')); sh('settings put global auto_time 1; settings put global auto_time_zone 1');
  const crash = sh('logcat -d -b crash').split('\n').filter(l => l.includes(PKG)); check('no crash', !crash.length, crash.slice(0, 3).join(' | '));
});
finish('clock');
