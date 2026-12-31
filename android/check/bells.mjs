/* Alarms on a running emulator: a wake-up over the lock screen, later, held to be up, the bubble's kinds, a habit in the adhaan's bubble, the one-minute test, and a wake-up after the phone
   restarted by itself and nobody has unlocked it. Usage: node bells.mjs app.apk */
import { PKG, adb, sh, wait, check, note, shot, until, screen, find, tap, press, attach, js, told, touch, errors, part, finish, isle, root, front, setTop } from './lib.mjs';
const Z = async (d, m) => { const s = Math.round(m * 60), p = v => String(v).padStart(2, '0'), q = new Date(Date.UTC(...d.split('-').map((v, i) => i === 1 ? v - 1 : +v)) + s * 1000).toISOString(); sh(`date ${q.slice(5, 7)}${q.slice(8, 10)}${q.slice(11, 13)}${q.slice(14, 16)}${q.slice(0, 4)}.${q.slice(17, 19)}`); await wait(1000); }, D = '2026-12-30', E = '2026-12-31', S3 = 3 / 60;
const open = async () => { sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(1500); }, dialer = async () => { sh('am start -W -a android.intent.action.DIAL'); await wait(900); }, awake = () => /mWakefulness=Awake/.test(sh('dumpsys power')), waking = () => front().includes('WakeActivity');
const raw = (f, k) => { const t = sh(`cat ${f}`).match(new RegExp(`name="${k}">([^<]*)`))?.[1]; return t ? JSON.parse(t.replaceAll('&quot;', '"').replaceAll('&amp;', '&')) : null; }, bells = k => raw(`/data/user_de/0/${PKG}/shared_prefs/bells.xml`, k), log = k => (bells('log') ?? []).filter(o => o.k === k), rang = n => log('rang').filter(o => o.n === n);
const sounds = () => sh('dumpsys audio').split('\n').some(l => /AudioPlaybackConfiguration/.test(l) && /USAGE_ALARM/.test(l) && /state:started/.test(l)), hold = async () => { const p = await until(() => find('Hold to say'), 8000); if (!p) return check('the button to hold is there', false); sh(`input swipe ${p.x} ${p.y} ${p.x} ${p.y} 1500`); await wait(1500); };
/* what was answered last, from the app's own list: the page may already have taken it over */
const last = () => (bells('log') ?? []).filter(o => ['later', 'done', 'skip', 'miss'].includes(o.k)).at(-1), again = d => (last().at2 - Date.parse(`${d}T00:00:00+05:00`)) / 60000;
const small = () => until(() => { const i = isle(); return i && i.w < 640 && i.h < 160 && i; }, 32000), shade = async on => { sh(`cmd statusbar ${on ? 'expand-notifications' : 'collapse'}`); await wait(1500); };
const add = t => js(`() => { const a = alRead(${JSON.stringify(t)}); alAdd(a); return a.n; }`);

const go = async (n, f) => { try { await f(); } catch (e) { shot('stopped-' + n.split(' ').at(-1)); check(`${n}: ran to the end`, false, String(e.stack).split('\n').slice(0, 3).join(' ')); } };

await part('alarms', async () => {
  await root(); sh('settings put global auto_time 0; settings put global auto_time_zone 0; settings put system screen_off_timeout 1800000; settings put global hide_error_dialogs 1'); sh('cmd alarm set-timezone Asia/Karachi'); await Z(D, 14 * 60);
  try { adb('uninstall', PKG); } catch {} check('installs', /Success/.test(adb('install', process.argv[2]))); sh('logcat -c'); await open(); await attach(); setTop(await until(() => { const m = screen().match(/class="android\.webkit\.WebView"[^>]*bounds="\[\d+,(\d+)\]/); return m && Number(m[1]); }, 20000) ?? 136); await wait(2000); await touch('[data-w=skip]'); await wait(1200); sh(`am force-stop ${PKG}`); await open(); await attach(); await wait(1800); await told(); await wait(600);
  sh(`appops set ${PKG} SYSTEM_ALERT_WINDOW allow`); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); sh(`appops set ${PKG} USE_FULL_SCREEN_INTENT allow`); sh(`cmd notification allow_dnd ${PKG}`); await js('() => window.Shell.turn(true)');
  await js(`() => { applyWho({ ...Routine.fresh(), salah: true, short: 'usual' }); keepWho(); const t = addTask('Garden design', null, 1); S.boxes = around([box(14.25, 15.25, t.id, 1), box(16.5, 17, 'small'), ...S.boxes.filter(b => b.k === 'pray')], TODAY, S.who); go('today', 'alarms', true); }`); await wait(1200); shot('page-empty');
  await add('wake me for fajr every day'); await add('brush teeth with every salah'); await add('groceries: milk, eggs, bread at 14:40'); await add('get ready 30 min before 18:30'); await add('drink water at 19:30 every day'); await wait(1500); shot('page-alarms');
  const h = bells('hand'), of = n => { const a = h.alarms.find(a => a.n === n); return h.moments.filter(m => m.id === a?.id); }; note(h.alarms.map(a => `${a.n} (${a.k}): ${of(a.n).slice(0, 2).map(m => `${m.d} ${m.t}${m.why ? ' ' + m.why : ''}`).join(', ')}`).join(' | ')); check('the app keeps the alarms', h.alarms.length === 5 && h.moments.length > 300, h.moments.length);
  const clocks = sh('dumpsys alarm').split('\n').filter(l => l.includes(PKG) && /AlarmClock|alarmClock/i.test(l)); check('a wake-up is set as a real alarm clock', clocks.length > 0 || /Next alarm clock information[\s\S]{0,400}2026|mNextAlarmClock/.test(sh('dumpsys alarm')), clocks[0] ?? ''); note(sh('settings get system next_alarm_formatted'));
  await js('() => trustSheet()'); await wait(1000); shot('trust'); await js('() => closeSheet()'); await dialer();

  /* an errand waits for the end of deep work, and then comes with its list */
  await go('an errand waits for the end of deep work', async () => {
  const g = of('Groceries')[0]; await Z(D, 14 * 60 + 40); await wait(2500); check('nothing in deep work', !rang('Groceries').length); await Z(D, g.t - S3); check('the errand comes when deep work is over', !!await until(() => rang('Groceries').length, 12000), `${g.t} ${g.why}`); await wait(900); shot('errand'); check('its list is there', !!find('milk') && !!find('Later')); await press('Later'); await wait(700); shot('errand-later'); await press('10 min'); await wait(1500); check('later is kept', last()?.k === 'later', JSON.stringify(last()));
  await Z(D, again(D) - S3); check('it comes again', !!await until(() => rang('Groceries').length === 2, 12000)); await wait(900); for (const t of ['milk', 'eggs', 'bread']) { await press(t); } await wait(500); shot('errand-ticked'); await wait(2800); check('all ticked is done', last()?.k === 'done' || !of('Groceries').length, JSON.stringify(last())); shot('errand-done');
  });

  /* the habit in the adhaan's bubble */
  await go("the habit in the adhaan's bubble", async () => {
  const A = raw(`/data/data/${PKG}/shared_prefs/bubble.xml`, 'day').days[D].find(b => b.q === 'M'); await Z(D, A.s - S3); await until(() => find('Maghrib. Close your laptop'), 12000); await wait(900); shot('habit-at-adhaan'); check('the habit stands in the bubble of the adhaan', !!find('Brush teeth')); await press('Brush teeth'); await wait(700); shot('habit-ticked'); check('and is ticked there', last()?.k === 'done' && last().n === 'Brush teeth', JSON.stringify(last()));
  });

  /* getting ready counts down. Swiped away, it comes once more */
  await go('getting ready counts down', async () => {
  const r = of('Get ready')[0] ?? h.moments.find(m => h.alarms.find(a => a.id === m.id).k === 'ready'); await Z(D, r.t - S3); await until(() => log('rang').length >= 3, 12000); await wait(900); shot('ready'); await small(); await wait(500); shot('ready-small'); check('getting ready calls', !!isle()); { const i = isle(); sh(`input swipe ${i.x} ${i.y} ${i.x} ${Math.max(2, i.y - 110)} 120`); } await wait(1800); check('swiped away, it comes again in three minutes', last()?.k === 'later', JSON.stringify(last()));
  await open(); await attach(); await wait(2500); check('the page knows what was answered', await js(`() => S.alarms.find(a => a.n === 'Groceries').did && Object.keys(S.alarms.find(a => a.n === 'Groceries').did).length === 1`)); shot('page-after'); await dialer();
  });

  /* waking up, over the lock screen */
  await go('waking up', async () => {
  sh('locksettings set-pin 1234'); const w = of('Fajr')[0] ?? h.moments.find(m => h.alarms.find(a => a.id === m.id).k === 'wake'); note(JSON.stringify(w)); sh('input keyevent SLEEP'); await wait(1500); sh('cmd audio set-ringer-mode VIBRATE'); await Z(w.d, w.t - S3); check('a wake-up lights the screen over the lock', !!await until(() => awake() && waking(), 15000), front()); await wait(1500); shot('wake'); check('it sounds on a silent phone', await until(sounds, 6000)); const W = log('rang').at(-1); check('on time', W?.k === 'rang' && W.at - W.due < 3000 && W.locked && !W.mute, JSON.stringify(W)); await wait(9000); shot('wake-dawn');
  await press('5 more min'); await wait(900); shot('wake-later'); await wait(2500); check('later: quiet again', !waking() && !sounds(), front()); sh('input keyevent SLEEP'); await wait(800); await Z(w.d, again(w.d) - S3); check('it knocks again', !!await until(() => awake() && waking(), 15000)); await wait(1200); { const p = find('Hold to say'); sh(`input tap ${p?.x ?? 360} ${p?.y ?? 1300}`); await wait(500); shot('wake-tapped'); check('a tap is not enough', waking() && sounds()); } await hold(); shot('wake-up'); check('held: up, and quiet', last()?.k === 'done' && !sounds(), JSON.stringify(last())); await press('Done'); await wait(900); check('it leaves the screen', !waking());
  });

  /* the one-minute test, while the phone is in use */
  await go('the one-minute test', async () => {
  sh('input keyevent WAKEUP'); await wait(500); sh('input keyevent 82'); await wait(800); sh('input text 1234; input keyevent 66'); await wait(1800); await dialer(); await open(); await attach(); await wait(1500); await js('() => { go("today", "alarms", true); trustSheet(); }'); await wait(700); await js(`() => document.querySelector('#sheet [data-a=try]').scrollIntoView({ block: 'center' })`); await wait(500); await touch('#sheet [data-a=try]'); await wait(600); shot('trust-soon'); await dialer(); check('the test rings within a minute', !!await until(waking, 75000)); await wait(800); shot('test-in-use'); await hold(); shot('test-rang'); await press('Done'); await open(); await attach(); await wait(1200); await js('() => trustSheet()'); await wait(800); shot('trust-tested'); check('and says so', /last test rang on time/.test(await js(`() => document.querySelector('#sheet').textContent`)), await js(`() => JSON.stringify(JSON.parse(Shell.trust()).test)`));
  });

  /* the phone restarts at night, and nobody unlocks it */
  await go('the phone restarts at night', async () => {
  await js('() => closeSheet()'); await js(`() => { const a = alRead('wake up at 23:30 today'); a.date = TODAY; alAdd(a); }`); await wait(1500); const l = bells('hand').moments.filter(m => m.t === 1410)[0]; note(JSON.stringify(l)); await Z(l.d, l.t - 6); adb('reboot'); await wait(8000); adb('wait-for-device'); await until(() => { try { return sh('getprop sys.boot_completed') === '1'; } catch { return false; } }, 180000); await root(); await wait(6000); note(`locked: ${sh('dumpsys user').match(/State: (\w+)/)?.[1]}`);
  await Z(l.d, l.t - S3); check('it rings after a restart, before the first unlock', !!await until(() => awake() && waking(), 25000), front()); await wait(3500); shot('wake-before-unlock'); check('with its sound', await until(sounds, 6000)); await hold(); await press('Done'); await wait(800); sh('input keyevent 82'); await wait(1500); sh('input text 1234; input keyevent 66'); await wait(4000); sh('locksettings clear --old 1234');
  await open(); await attach(); await wait(3000); check('the page takes the answer over', await js(`() => !!S.alarms.find(a => a.at[0].t === 1410)?.did?.[${l.n}]?.length`), JSON.stringify(bells('said')));
  });

  check('no errors in the page', !errors.length, errors.join(' | ')); const crash = sh('logcat -d -b crash').split('\n').filter(l => l.includes(PKG)); check('no crash', !crash.length, crash.slice(0, 4).join(' | ')); sh('settings put global auto_time 1; settings put global auto_time_zone 1; cmd audio set-ringer-mode NORMAL');
  note('log: ' + JSON.stringify(bells('log').map(o => [o.k, o.n, o.at - o.due, o.mute ?? ''])).slice(-2500));
});
finish('bells');
