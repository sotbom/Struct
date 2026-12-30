/* The bubble on a running emulator: a real day from the page, the phone's clock moved to the moments that matter. Usage: node bubble.mjs app.apk */
import { PKG, adb, sh, wait, check, note, shot, until, screen, find, tap, press, front, attach, js, touch, setTop, errors, part, finish, back, isle } from './lib.mjs';
const Z = async (d, t) => { const [y, m, q] = d.split('-'), [h, i, s = '00'] = t.split(':'); sh(`date ${m}${q}${h}${i}${y}.${s}`); await wait(1200); }, D = '2026-12-30';
const open = async () => { sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(1500); }, dialer = async () => { sh('am start -W -a android.intent.action.DIAL'); await wait(900); };
const said = t => until(() => find(t), 9000), zen = () => sh('settings get global zen_mode'), ringer = () => sh('dumpsys audio').match(/Ringer mode:[\s\S]*?- mode \(internal\) = (\w+)/)?.[1], note_ = () => sh(`dumpsys notification --noredact`).includes(`pkg=${PKG}`);
const alive = () => sh(`dumpsys activity services ${PKG}/.BubbleService`).includes('isForeground=true'), shade = async on => { sh(`cmd statusbar ${on ? 'expand-notifications' : 'collapse'}`); await wait(1500); };
const hm = h => { const s = Math.round(h * 3600), p = v => String(v).padStart(2, '0'); return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
const quick = async p => { if (p) tap(p); await wait(1000); }, settle = () => wait(6500), swipeAway = async p => { sh(`input swipe ${p.x} ${p.y} ${p.x} ${Math.max(5, p.y - 260)} 120`); await wait(1200); };

await part('bubble', async () => {
  adb('root'); await wait(2500); adb('wait-for-device'); sh('settings put global auto_time 0; settings put global auto_time_zone 0; settings put system screen_off_timeout 1800000'); sh('cmd alarm set-timezone Asia/Karachi'); await Z(D, '09:40:00');
  try { adb('uninstall', PKG); } catch {} check('installs', /Success/.test(adb('install', process.argv[2]))); sh('logcat -c'); sh('cmd audio set-ringer-mode VIBRATE || true');
  const place = async () => setTop(await until(() => { const m = screen().match(/class="android\.webkit\.WebView"[^>]*bounds="\[\d+,(\d+)\]/); return m && Number(m[1]); }, 20000) ?? 136);
  await open(); await attach(); await place(); await wait(2500); await touch('[data-w=skip]'); await wait(1500); sh(`am force-stop ${PKG}`); await open(); await attach(); await wait(1500);
  /* a day of one's own: a finished box, two that touch, free time, and Salah in Lahore */
  await js(`() => { applyWho({ ...Routine.fresh(), salah: true, short: 'usual' }); const t = addTask('Garden design', null, 1); S.boxes = around([box(9, 10, 'read', 1), box(10, 11, t.id, 1), box(11, 11.25, 'break'), box(11.5, 12, 'small'), box(13, 13.5, 'lunch'), ...S.boxes.filter(b => b.k === 'pray')], TODAY, S.who); go('today', 'plan', true); }`);
  const sheet = await until(() => js(`() => !!document.querySelector('#sheet.on .bub')`), 15000); check('Struct shows the bubble\'s switches by itself', !!sheet); await wait(800); shot('bubble-switches');
  sh(`appops set ${PKG} SYSTEM_ALERT_WINDOW allow`); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); sh(`cmd notification allow_dnd ${PKG}`); await wait(800);
  await touch('#sheet [data-a=on]'); await wait(1500); shot('bubble-switched-on'); check('it runs', await until(alive, 8000)); await js('() => closeSheet()'); await wait(700);

  /* a task begins */
  await dialer(); await Z(D, '09:59:52'); let b; await wait(9500); await until(() => isle()?.w > 600, 9000); const wide = isle()?.w; b = isle(); check('a new task opens the bubble over another app', b?.w > 600 && !front().includes(PKG), front()); shot('begins'); { const x = screen(); check('it says what ended and what is next', !!find('Read a hard book has ended', x) && !!find('Next: Break', x)); } await until(() => isle()?.w < 600, 20000); b = isle(); check('it gets small by itself', b?.w > 100 && b.w < 600, `${wide} then ${b?.w} wide`); shot('small');
  await quick(b); shot('answers'); let x = screen(); check('a tap opens the three answers', !!find('On it', x) && !!find('Something else', x) && !!find('On a break', x));
  await quick(find('Something else', x)); shot('something-else'); x = screen(); check('no sample tasks in the list', !!find('Small tasks', x) && !!find('Read a hard book', x) && !/Website plan|Order form|Client calls|Invoices/.test(x));
  await quick(find('Add new', x) ?? { x: 360, y: 900 }); await wait(1200); shot('add-new'); sh('input text Bills'); await wait(600); { const i = isle(); await quick({ x: i.x - .22 * i.w | 0, y: i.b[3] - 194 }); } // the cursor blinks, so the screen can't be read here
  await wait(1600); shot('instead'); check('the bubble shows what you said', !!find('Bills'));
  b = await until(() => find('Bills.'), 6000); await wait(2500); b = find('Bills.') ?? b; await swipeAway(isle() ?? b); check('a swipe sends it away', !isle()); check('and it stays in the notifications', note_() && alive());
  await shade(true); shot('notification'); let n = find('Bills'); check('the notification has the name and the countdown', !!n && /\d\d:\d\d/.test(screen().match(/class="android\.widget\.Chronometer"[^>]*/)?.[0] ?? screen().match(/text="\d?\d:\d\d"/)?.[0] ?? ''));
  if (n) { sh(`input swipe ${n.x} ${n.y} 715 ${n.y} 150`); await wait(2500); check('swiped away, the notification comes back', note_() && !!find('Bills')); shot('notification-back'); n = find('Bills'); if (n) tap(n); await wait(1800); shot('from-notification'); check('a tap on it opens the answers', !!find('On it')); await press('On it'); await wait(1500); }
  await shade(false); check('the answers are in the journal', await until(async () => { await open(); return js(`() => S.acts.filter(a => a.said).length > 0`); }, 9000)); await dialer();

  /* one task goes over into the next, with the screen off */
  sh('locksettings set-pin 1379'); await Z(D, '10:59:40'); sh('input keyevent SLEEP'); await wait(24000); sh('input keyevent WAKEUP'); await wait(1800); shot('locked'); { const x = screen(); check('locked, the name of the task stays private', !find('Break', x) && !find('Break. 15min', x)); note('on the lock screen: ' + (find('A task is running', x) ? 'A task is running' : 'no notification')); note('the bubble on the lock screen: ' + JSON.stringify(isle()?.b ?? 'none')); } sh('wm dismiss-keyguard'); await wait(1500); sh('input text 1379'); sh('input keyevent ENTER'); await wait(1500); shot('after-lock'); sh('locksettings clear --old 1379'); check('the next one is there after the screen was off', !!await said('Break. 15min'));
  await Z(D, '11:14:55'); await wait(8000); shot('free'); check('free time says so, and until when', !!find('Free time. 15min, until 11:30')); await swipeAway(isle() ?? { x: 360, y: 60 });

  /* the page starts again without what you planned */
  await open(); const t = sh('am stack list').split('\n').find(l => l.includes('DesignActivity'))?.match(/taskId=(\d+)/)?.[1]; if (t) sh(`am stack remove ${t}`); await wait(1500); check('closed in recent apps, the bubble goes on', alive());
  await open(); await attach(); await wait(3500); shot('page-again'); check('the page says that the bubble follows the earlier plan', await js(`() => !!document.querySelector('#keep')`)); await dialer();
  await Z(D, '11:29:57'); check('and it does', !!await said('Small tasks. 30min')); await wait(500);

  /* the phone closes the app */
  const pid = sh(`pidof ${PKG}`); sh(`kill -9 ${pid}`); await wait(1500); check('back after the phone closed it', !!await until(() => { try { const p = sh(`pidof ${PKG}`); return p && p !== pid && alive(); } catch { return false; } }, 60000));

  /* Salah */
  const P = JSON.parse(sh(`cat /data/data/${PKG}/shared_prefs/bubble.xml`).match(/name="day">([^<]*)/)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&')).days[D].filter(b => b.k === 'pray'), z = P.find(p => p.n === 'Zuhr'), leave = z.a - z.w; note(`Zuhr ${hm(z.s / 60)}, congregation ${hm(z.a / 60)}, back ${hm(z.e / 60)}`); const was = [zen(), ringer()];
  await Z(D, hm(z.s / 60 - 6 / 3600)); await until(() => find('Zuhr. Close your laptop'), 15000); await wait(1000); shot('adhaan'); check('at the adhaan it says to close the laptop and make wudu', !!find('Close your laptop and make wudu.')); check('not silent yet', zen() === was[0]);
  await Z(D, hm(leave / 60 - 6 / 3600)); await until(() => find('Zuhr. Your phone is silent'), 15000); await wait(1000); shot('salah'); check('during Salah it shows the name, and the phone is silent', !!find('Zuhr. Your phone is silent') && zen() !== '0', `zen mode ${zen()}`); note('the sound mode for now: ' + ringer());
  await shade(true); shot('salah-notification'); await shade(false); await until(() => isle()?.w < 600, 25000); await quick(isle()); shot('salah-back'); sh(`kill -9 ${sh(`pidof ${PKG}`)}`); await wait(2000); check('still silent when the phone closes the app', zen() !== '0'); note((sh(`dumpsys activity services ${PKG}/.BubbleService`).match(/.*(restart|crash).*/gi) ?? ['no restart planned']).join(' | ')); { const t = Date.now(), ok = await until(alive, 60000); check('back after it was closed twice', ok, `${Math.round((Date.now() - t) / 1000)} seconds`); }
  await Z(D, hm(z.e / 60 - 4 / 3600)); check('the sound is back when Salah ends', await until(() => zen() === was[0] && ringer() === was[1], 20000), `${zen()} ${ringer()}`); await wait(1500); shot('after-salah');
  const a = P.find(p => p.n === 'Asr'); await Z(D, hm((a.a - a.w) / 60 + 1 / 60)); await until(() => zen() !== '0', 12000); b = await until(isle, 8000); check('Asr too', zen() !== '0' && !!b, `${zen()} ${!!b}`);
  await until(() => isle()?.w < 600, 25000); await quick(isle()); shot('asr-back'); await press('I’m back'); check('back early, the sound returns at once', await until(() => zen() === '0', 6000)); { const i = P.find(p => p.n === 'Isha'); const e = P.find(p => p.n === 'Maghrib'); note(`Isha ${hm(i.a / 60)}, Maghrib ${hm(e.a / 60)}`); await Z(D, hm((i.a - i.w) / 60 + 1 / 60)); await until(() => zen() !== '0', 12000); sh('cmd audio set-ringer-mode NORMAL || true'); await wait(2500); shot('sound-on-again'); check('switching the sound on yourself wins, and the bubble says so', ringer() === 'NORMAL' && !!find('Isha. Until'), `${ringer()} zen ${zen()}`); await Z(D, hm(i.e / 60 + 1 / 60)); await wait(3000); check('and your change stays', ringer() === 'NORMAL', ringer()); }

  /* a restart in the middle of Maghrib */
  const g = P.find(p => p.n === 'Maghrib'); await Z(D, hm(g.a / 60 + 1 / 60)); check('Maghrib is silent', await until(() => zen() !== '0', 12000)); sh('settings put system screen_off_timeout 1800000'); adb('reboot'); await wait(8000); adb('wait-for-device'); await until(() => { try { return sh('getprop sys.boot_completed') === '1'; } catch { return false; } }, 90000); await wait(12000); try { adb('root'); } catch {} await wait(2500); adb('wait-for-device'); sh('wm dismiss-keyguard'); note('after the restart: ' + sh('date') + `, zen ${zen()}`);
  check('the bubble is back after a restart', !!await until(alive, 60000)); await dialer(); shot('restarted'); await Z(D, hm(g.e / 60 + 1 / 60)); check('and the sound comes back after Maghrib', await until(() => zen() === '0', 20000), zen());

  /* the dark */
  sh('cmd uimode night yes'); await wait(1500); await open(); await attach(); await place(); await wait(2500); await js(`() => { document.querySelector('#keep button')?.click(); const t = addTask('Garden design', null, 1); S.boxes = [box(20, 21, t.id, 1), box(21, 21.5, 'dinner')]; go('today', 'plan', true); }`); await settle(); await dialer(); await Z(D, '19:59:55'); await said('Garden design. 1hr'); await wait(900); shot('dark-begins'); await until(() => isle()?.w < 600, 20000); shot('dark-small'); await quick(isle()); shot('dark-answers'); await press('Something else'); await wait(900); shot('dark-something-else'); await press('Add new'); await wait(1500); shot('dark-add-new'); { const i = isle(); await quick({ x: i.x, y: i.b[3] - 98 }); } await press('Back'); await press('On it'); await wait(1200);
  await shade(true); shot('dark-notification'); await shade(false);
  sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(1000); await press('An example of Salah'); await dialer(); await wait(2500); shot('dark-adhaan'); await wait(28000); shot('dark-salah'); sh('cmd uimode night no'); await wait(75000);
  /* changing the box that runs, on the page */
  await Z(D, '20:10:00'); await open(); await attach(); await wait(1500); await js(`() => { document.querySelector('#keep button')?.click(); S.boxes.find(b => b.s === 20).e = 20.5; go('today', 'plan', true); }`); await settle(); await dialer(); await wait(1500); check('a shorter box changes the countdown', !!find('Garden design. 30min, until 20:30'));
  await open(); await js(`() => { S.boxes = S.boxes.filter(b => b.s !== 20); go('today', 'plan', true); }`); await settle(); await dialer(); await wait(1500); check('a removed box leaves the bubble too', !isle() || !find('Garden design.'));
  /* the day ends */
  await Z(D, '21:29:57'); await wait(6000); shot('day-ends'); check('after the last box it says goodbye', !!find('Dinner has ended')); await wait(65000); check('and is gone, without a notification', !alive() && !find('Dinner has ended'));
  sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(1200); for (let i = 0; i < 3; i++) { sh('input swipe 360 1300 360 300 200'); await wait(500); } shot('what-happened');
  note('log: ' + (sh(`cat /data/data/${PKG}/shared_prefs/bubble.xml`).match(/name="log">([^<]*)/)?.[1] ?? '').replaceAll('&quot;', '"').slice(-3500));
  check('no errors in the page', !errors.length, errors.join(' | ')); const crash = sh('logcat -d -b crash').split('\n').filter(l => l.includes(PKG) || l.includes('FATAL')); check('no crash', !crash.length, crash.slice(0, 4).join(' | ')); sh('settings put global auto_time 1; settings put global auto_time_zone 1');
});
finish('bubble');
