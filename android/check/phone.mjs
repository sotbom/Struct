/* Tries the finished app on a running emulator: touches it like a finger, takes pictures, and lists what it found.
   Usage: node phone.mjs app.apk */
import { PKG, K, adb, sh, wait, check, note, shot, until, screen, find, tap, press, front, attach, js, rect, touch, told, back, at, errors, setTop, part, finish } from './lib.mjs';

sh('settings put system screen_off_timeout 600000'); sh('cmd overlay enable com.android.internal.systemui.navbar.threebutton || true'); await wait(3000);
note(`${sh('wm size')}, ${sh('wm density')}`); note(`Android ${sh('getprop ro.build.version.release')}, WebView ${sh('dumpsys webviewupdate').match(/Current WebView package.*?, ([\d.]+)/)?.[1]}`);
check('installs', /Success/.test(adb('install', process.argv[2])));
sh('logcat -c');


await part('design', async () => {
/* ---------- the design ---------- */
sh(`am start -W -n ${PKG}/.DesignActivity`); await attach(); await wait(1500); await told();
const place = async () => { const top = await until(() => { const m = screen().match(/class="android\.webkit\.WebView"[^>]*bounds="\[\d+,(\d+)\]/); return m && Number(m[1]); }, 20000) ?? 136; setTop(top); note(`the page starts ${top}px down`); }; await place();
const first = Date.now(); await until(() => js(`() => { const n = document.querySelector('[data-w=setup]'); let v = n ? 1 : 0; for (let p = n; p; p = p.parentElement) v *= getComputedStyle(p).opacity; return v > .95; }`), 20000); note(`the first screen stood ${Date.now() - first + 1500} ms after the page opened`); await wait(1200);
shot('welcome');
check('its own font is there', await js(`() => document.fonts.check('16px Figtree') && [...document.fonts].some(f => f.status === 'loaded')`));
check('the page is 360 wide', await js('() => innerWidth') === 360, await js('() => innerWidth + " x " + innerHeight'));
const tall = await js('() => innerHeight'); // with the three buttons. Swipe gestures leave more room
/* the first day: every question, then the day it makes */
const head = () => js(`() => document.querySelector('.w-head h1,.w-head h2')?.textContent ?? ''`), pick = v => touch(`#welcome .w-ans [data-v="${v}"]`), asked = [];
const answer = async v => { await pick(v); await wait(700); asked.push(await head()); };
const tabsStay = async name => { for (const t of ['week', 'month', 'stats', 'goals', 'today']) { await touch(`[data-t=${t}]`); await wait(900); shot(`${name}-${t}`); const r = await rect('#tabs'), h = await js('() => innerHeight'); check(`${name}: ${t} opens and keeps its tabs`, await js(`() => document.querySelector('#tabs [aria-current=page]')?.dataset.t`) === t && r[1] + r[3] <= h + 1); } };
const unhint = async () => { await js(`() => document.querySelector('#hint:not([hidden]) [data-n=no]')?.click()`); await wait(600); };
await touch('[data-w=setup]'); await wait(700); asked.push(await head()); shot('question-1'); await answer('free');
await back(); check('Back goes to the question before', await head() === asked[0] && front().includes('DesignActivity'), await head()); await wait(300); await pick('free'); await wait(700);
await answer('home'); await answer(0); await answer(1); shot('question-city'); await answer('Lahore'); await answer('h'); shot('question-times');
check('every question comes', new Set(asked).size === 7, asked.join(' > '));
await touch('#welcome input[type=time]'); await wait(1200); shot('phone-clock'); check('a time opens the phone\'s own clock', !!find('Cancel') || !!find('CANCEL')); await back();
await touch('[data-w=next]'); await wait(900); shot('day-ready'); await touch('[data-w=use]'); await wait(2500); shot('my-day');
const mine = await js('() => __dw.S.boxes.length'); check('the ready day lands on the page', mine > 8, `${mine} boxes`); await unhint(); await tabsStay('mine'); await wait(3000);
sh(`am force-stop ${PKG}`); sh(`am start -W -n ${PKG}/.DesignActivity`); await attach(); await wait(1500); await told(); check('the answers and the day are still there after closing', await js(`() => !document.querySelector('#welcome').classList.contains('on') && __dw.S.boxes.length`) === mine);

/* the sample day, for the gestures */
sh(`pm clear ${PKG}`); sh(`am start -W -n ${PKG}/.DesignActivity`); await attach(); await wait(1500); await told(); await touch('[data-w=skip]'); await wait(4500); shot('today'); await tabsStay('sample'); await unhint();
sh('cmd vibrator_manager cancel || true');
const count = () => js('() => __dw.S.boxes.length'), before = await count(), ends = '() => Math.max(...[...document.querySelectorAll("#page .bx")].map(n => n.getBoundingClientRect().bottom))';
await js(`() => { document.querySelector('#page').scrollTop += (${ends})() - document.querySelector('#page').getBoundingClientRect().top - 90; }`); await wait(600); // the evening, where nothing is planned
const [X, Y] = at(230, await js(ends) + 100);
sh(`input tap ${X} ${Y}; input tap ${X} ${Y}`); await wait(700);
check('a double tap starts planning', await js(`() => !!document.querySelector('#pane .armed')`)); shot('planning');
sh(`input swipe ${X} ${Y} ${X} ${Y + 60 * K} 1500`); await wait(1200); shot('box-made');
check('a glide makes a box', await count() === before + 1, `${before} then ${await count()}`);
const v = sh('dumpsys vibrator_manager').split('\n').filter(l => l.includes(PKG)); check('real vibration', v.length > 0, `${v.length} buzzes`); v.slice(-3).forEach(l => note(l.trim().slice(0, 260)));
await back(); check('Back closes the sheet', !await js(`() => { const s = document.querySelector('#sheet'); return s.classList.contains('on') && !s.inert; }`) && front().includes('DesignActivity'));
await back(); await wait(500); check('Back then leaves the app', !front().includes('DesignActivity'), front());
sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(900); check('the box is still there afterwards', await count() === before + 1);
/* pinch can't be sent with adb. The page must at least never zoom by itself */
check('the page is not zoomed', await js('() => visualViewport.scale') === 1);
await js(`() => document.querySelector('#subs').children[2].click()`); await wait(600); check('nothing of the closed sheet stays on the screen', await js(`() => ![...document.querySelectorAll('#sheet, #sheet *')].some(n => getComputedStyle(n).visibility === 'visible')`)); await wait(900); await touch('#pane input'); await wait(1500);
const box = await rect('#pane input'), high = await js('() => innerHeight'); check('the keyboard leaves the field in view', box[1] + box[3] <= high && high < 700, `page ${high} high, field ends at ${Math.round(box[1] + box[3])}`); shot('keyboard'); await back();
await js('() => { SKY.on = false; skyKeep(); skyPaint(true); }'); sh('cmd uimode night yes'); await wait(1500); await touch('[data-t=today]'); await unhint(); shot('dark'); check('follows dark mode', await js(`() => getComputedStyle(document.querySelector('#app')).backgroundColor`) === 'rgb(16, 22, 23)'); sh('cmd uimode night no'); await wait(800); await js('() => { SKY.on = true; skyKeep(); skyPaint(true); }'); await wait(900);
sh('cmd overlay disable com.android.internal.systemui.navbar.threebutton; cmd overlay enable-exclusive com.android.internal.systemui.navbar.gestural'); await wait(3500); sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(800);
await attach(); await until(async () => await js('() => innerHeight') > tall, 8000); const g = await rect('#tabs'), gh = await js('() => innerHeight'); note(`with swipe gestures the page is ${gh} high`); await js(`() => document.querySelector('#subs').children[0].click()`); await wait(900); shot('swipe-gestures'); await place(); check('the tabs stay above the gesture line', g[1] + g[3] <= gh + 1 && gh > tall);
/* a prayer pause: nothing may ask anything before "I'm back" is tapped */
const asks = () => js(`() => document.querySelector('#other').classList.contains('on')`), dotUp = () => js(`() => getComputedStyle(document.querySelector('#isle')).visibility === 'visible' && document.querySelector('#other').classList.contains('on')`);
await touch('[data-m=menu]'); await wait(700); await js(`() => Prefs.open(['help'])`); await wait(700); check('the adhaan can be tried', await js(`() => { const n = [...document.querySelectorAll('#prefs [data-a=ex]')].find(n => /adhaan/.test(n.textContent)); n?.click(); return !!n; }`)); await wait(3000); shot('adhaan'); await js(`() => isleTo('ask')`); await wait(900); shot('adhaan-answers'); await js(`() => leave('', 'now')`); await wait(1500); shot('paused');
const during = []; for (const later of [0, .4, 1]) for (const k of ['task', 'free', 'stop']) { await js(`() => { S.now = Math.max(S.now, 13.25 + ${later}); moment('${k}', S.now + .5); }`); await wait(1300); if (await asks()) during.push(`${k} at ${later}`); }
check('nothing asks during a prayer pause, late ones included', !during.length && /Paused for prayer/.test(await js(`() => document.querySelector('#pane').textContent`)), during.join(', ')); shot('still-paused');
await touch('#pane [data-o=back]'); await wait(700); await js(`() => document.querySelector('#sheet.on [data-a=rest]')?.click()`); await wait(1200); await js(`() => { moment('task'); }`); await wait(1800); check('after "I\'m back" a new task shows again', await dotUp()); shot('back-from-prayer'); await back();
check('the page itself has no way out to the internet', await js(`async () => { const no = p => Promise.race([p.then(() => false, () => true), new Promise(r => setTimeout(() => r(true), 4000))]);
  const socket = new Promise((r, j) => { try { const w = new WebSocket('wss://echo.websocket.org'); w.onopen = r; w.onerror = j; } catch (e) { j(e); } }), img = new Promise((r, j) => { const i = new Image(); i.onload = r; i.onerror = j; i.src = 'https://github.com/favicon.ico'; });
  return (await Promise.all([no(fetch('https://github.com/', { mode: 'no-cors' })), no(socket), no(img)])).every(Boolean); }`));
errors.splice(0, errors.length, ...errors.filter(e => !/Content Security|websocket/i.test(e)));
check('no errors in the page', !errors.length, errors.join(' | '));
});

finish('found');
