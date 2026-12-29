/* Tries the finished app on a running emulator: touches it like a finger, takes pictures, and lists what it found.
   Usage: node phone.mjs app.apk */
import { execFileSync } from 'node:child_process'; import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
const PKG = 'com.sotbom.struct.test', K = 2, out = [], bad = [];
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 28 }), sh = c => adb('shell', c).trim();
const wait = ms => new Promise(r => setTimeout(r, ms));
const check = (what, ok, more = '') => { const l = `${ok ? 'ok  ' : 'FAIL'} ${what} ${more}`; console.log(l); out.push(l); if (!ok) bad.push(what); };
const note = t => { console.log('     ' + t); out.push('     ' + t); };
mkdirSync('pictures', { recursive: true }); let n = 0;
const shot = name => writeFileSync(`pictures/${String(++n).padStart(2, '0')}-${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }));
const until = async (f, ms = 15000) => { const t = Date.now(); let v; while (!(v = await f()) && Date.now() - t < ms) await wait(300); return v; };
/* native screens and the floating windows, found by their words */
const screen = () => { try { sh('uiautomator dump --windows /sdcard/u.xml'); return sh('cat /sdcard/u.xml'); } catch { return ''; } };
const find = (t, x = screen()) => { for (const m of x.matchAll(/<node [^>]*>/g)) { const a = k => m[0].match(new RegExp(` ${k}="([^"]*)"`))?.[1] ?? ''; if (a('text') === t || a('content-desc').startsWith(t)) { const b = a('bounds').match(/\d+/g).map(Number); return { x: (b[0] + b[2]) / 2 | 0, y: (b[1] + b[3]) / 2 | 0, b }; } } };
const tap = p => sh(`input tap ${p.x} ${p.y}`);
const press = async t => { const p = await until(() => find(t)); if (!p) { check(`"${t}" is on the screen`, false); return false; } tap(p); await wait(700); return true; };
const front = () => sh('dumpsys activity activities').match(/topResumedActivity=.*? ([\w.]+\/[\w.]+)/)?.[1] ?? '';

/* the page inside the app. Test images of Android let a computer look into it, a normal phone doesn't */
let ws, id = 0; const waiting = new Map(), errors = [];
async function attach() {
  ws?.close(); const pid = await until(() => { try { return sh(`pidof ${PKG}`); } catch { return ''; } });
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const page = await until(async () => { try { return (await (await fetch('http://127.0.0.1:9333/json')).json()).find(p => p.type === 'page'); } catch { return null; } });
  ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { waiting.get(m.id)?.(m.result); waiting.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
  await send('Runtime.enable');
}
const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async f => { const r = await send('Runtime.evaluate', { expression: `(${f})()`, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
let top = 0; const at = (x, y) => [Math.round(x * K), Math.round(y * K + top)];
const rect = s => js(`() => { const r = document.querySelector(${JSON.stringify(s)})?.getBoundingClientRect(); return r && [r.left, r.top, r.width, r.height]; }`);
const touch = async s => { const r = await until(() => rect(s), 5000); if (!r) throw new Error('nothing at ' + s); sh(`input tap ${at(r[0] + r[2] / 2, r[1] + r[3] / 2).join(' ')}`); await wait(900); };
const back = async () => { sh('input keyevent BACK'); await wait(900); };

sh('settings put system screen_off_timeout 600000'); sh('cmd overlay enable com.android.internal.systemui.navbar.threebutton || true'); await wait(3000);
note(`${sh('wm size')}, ${sh('wm density')}`); note(`Android ${sh('getprop ro.build.version.release')}, WebView ${sh('dumpsys webviewupdate').match(/Current WebView package.*?, ([\d.]+)/)?.[1]}`);
check('installs', /Success/.test(adb('install', process.argv[2])));
sh('logcat -c');

const part = async (name, f) => { try { await f(); } catch (e) { check(name + ' ran to the end', false, String(e.stack).split('\n').slice(0, 3).join(' ')); try { shot('stopped-' + name); } catch {} } };

await part('design', async () => {
/* ---------- the design ---------- */
sh(`am start -W -n ${PKG}/.DesignActivity`); await attach(); await wait(1500);
top = await js('() => 0') + Number(sh('dumpsys window').match(/type=statusBars frame=\[0,0\]\[\d+,(\d+)\]/)?.[1] ?? 48); note(`status bar ${top}px`);
shot('welcome');
check('its own font is there', await js(`() => document.fonts.check('16px Figtree') && [...document.fonts].some(f => f.status === 'loaded')`));
check('the page is 360 wide', await js('() => innerWidth') === 360, await js('() => innerWidth + " x " + innerHeight'));
const tall = await js('() => innerHeight'); // with the three buttons. Swipe gestures leave more room
await touch('[data-w=skip]'); await wait(4500); shot('today');
for (const t of ['week', 'month', 'stats', 'goals', 'today']) { await touch(`[data-t=${t}]`); await wait(700); if (t !== 'today') shot(t); const r = await rect('#tabs'), h = await js('() => innerHeight'); check(`${t} opens and keeps its tabs`, await js(`() => document.querySelector('#tabs [aria-current=page]')?.dataset.t`) === t && r[1] + r[3] <= h + 1); }
sh('cmd vibrator_manager cancel || true');
const count = () => js('() => __dw.S.boxes.length'), before = await count(), pg = await until(() => rect('#page'), 5000), [X, Y] = at(230, pg[1] + pg[3] * .8);
sh(`input tap ${X} ${Y}; input tap ${X} ${Y}`); await wait(700);
check('a double tap starts planning', await js(`() => !!document.querySelector('#pane .armed')`)); shot('planning');
sh(`input swipe ${X} ${Y} ${X} ${Y + 60 * K} 900`); await wait(1200); shot('box-made');
check('a glide makes a box', await count() === before + 1, `${before} then ${await count()}`);
const v = sh('dumpsys vibrator_manager').split('\n').filter(l => l.includes(PKG)); check('real vibration', v.length > 0, `${v.length} buzzes`); v.slice(-3).forEach(l => note(l.trim().slice(0, 260)));
await back(); check('Back closes the sheet', !await js(`() => { const s = document.querySelector('#sheet'); return s.classList.contains('on') && !s.inert; }`) && front().includes('DesignActivity'));
await back(); await wait(500); check('Back then leaves the app', !front().includes('DesignActivity'), front());
sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(900); check('the box is still there afterwards', await count() === before + 1);
/* pinch can't be sent with adb. The page must at least never zoom by itself */
check('the page is not zoomed', await js('() => visualViewport.scale') === 1);
await js(`() => document.querySelector('#subs').children[2].click()`); await wait(900); await touch('#pane input'); await wait(1500);
const box = await rect('#pane input'), high = await js('() => innerHeight'); check('the keyboard leaves the field in view', box[1] + box[3] <= high && high < 700, `page ${high} high, field ends at ${Math.round(box[1] + box[3])}`); shot('keyboard'); await back();
sh('cmd uimode night yes'); await wait(1500); await touch('[data-t=today]'); shot('dark'); check('follows dark mode', await js(`() => getComputedStyle(document.querySelector('#app')).backgroundColor`) === 'rgb(16, 22, 23)'); sh('cmd uimode night no'); await wait(800);
sh('cmd overlay disable com.android.internal.systemui.navbar.threebutton; cmd overlay enable-exclusive com.android.internal.systemui.navbar.gestural'); await wait(3500); sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(800);
await attach(); await until(async () => await js('() => innerHeight') > tall, 8000); const g = await rect('#tabs'), gh = await js('() => innerHeight'); note(`with swipe gestures the page is ${gh} high`); await js(`() => document.querySelector('#subs').children[0].click()`); await wait(900); shot('swipe-gestures'); check('the tabs stay above the gesture line', g[1] + g[3] <= gh + 1 && gh > tall);
check('no errors in the page', !errors.length, errors.join(' | '));
});

await part('dot', async () => {
/* ---------- the dot ---------- */
sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(1200); shot('tests'); check('asks for the switch first', !!find('Allow'));
sh(`appops set ${PKG} SYSTEM_ALERT_WINDOW allow`); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); sh('input keyevent HOME'); sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(1000);
await press('Show the dot in 10 seconds'); sh('am start -W -a android.intent.action.DIAL'); 
let dot = await until(() => find('Check-in. What'), 25000); await wait(1500); check('the dot shows over another app', !!dot && !front().includes(PKG), front()); shot('dot');
if (dot) {
  tap(dot); await wait(900); shot('answers'); await press('Something else'); await wait(700); shot('something-else');
  await press('Add new'); await wait(1500); shot('add-new'); sh('input text Call'); await press('Shallow'); await wait(900);
  check('an answer sends the dot away', !find('Check-in. What')); shot('answered');
}
sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(900); await press('Every 2 min'); shot('running');

/* due while the screen is off, and the app swiped away */
sh('am start -W -a android.intent.action.DIAL'); await wait(500); sh('input keyevent SLEEP');
const task = sh('am stack list').split('\n').find(l => l.includes('TestsActivity'))?.match(/taskId=(\d+)/)?.[1]; if (task) sh(`am stack remove ${task}`);
await wait(125000); sh('input keyevent WAKEUP'); sh('wm dismiss-keyguard'); await wait(1500);
dot = await until(() => find('Check-in. What'), 8000); check('shown after two minutes with the screen off', !!dot); shot('after-sleep');
if (dot) { tap(dot); await wait(700); await press('On it'); }

/* the phone closes the app: does the alarm bring it back? */
adb('root'); await wait(2500); adb('wait-for-device'); const pid = sh(`pidof ${PKG}`); sh(`kill -9 ${pid}`); await wait(1500);
check('back after the phone closed it', !!await until(() => { try { const p = sh(`pidof ${PKG}`); return p && p !== pid; } catch { return false; } }, 140000));
sh(`am start -W -n ${PKG}/.TestsActivity`); await wait(1200); sh('input swipe 360 1300 360 300 200'); await wait(600); sh('input swipe 360 1300 360 300 200'); await wait(1000); shot('what-happened');
note('log: ' + (sh(`cat /data/data/${PKG}/shared_prefs/dot.xml`).match(/name="log">([^<]*)/)?.[1] ?? '').replaceAll('&quot;', '"'));
const crash = sh('logcat -d -b crash').split('\n').filter(l => l.includes(PKG) || l.includes('FATAL')); check('no crash', !crash.length, crash.slice(0, 3).join(' | '));
});

writeFileSync('pictures/found.txt', out.join('\n')); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + out.join('\n') + '\n```\n');
console.log(bad.length ? `${bad.length} failed` : 'all passed'); process.exit(bad.length ? 1 : 0);
