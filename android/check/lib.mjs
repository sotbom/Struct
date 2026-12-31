/* What both checks on the emulator use: adb, pictures, finding words on the screen, and a look into the app's page */
import { execFileSync } from 'node:child_process'; import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
export const PKG = 'com.sotbom.struct.test', K = 2, out = [], bad = [];
export const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 28 }), sh = c => adb('shell', c).trim();
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const root = async () => { for (let i = 0; i < 6; i++) { try { adb('root'); await wait(2500); adb('wait-for-device'); if (sh('id -u') === '0') return; } catch {} await wait(4000); } };
export const check = (what, ok, more = '') => { const l = `${ok ? 'ok  ' : 'FAIL'} ${what} ${more}`; console.log(l); out.push(l); if (!ok) bad.push(what); };
export const note = t => { console.log('     ' + t); out.push('     ' + t); };
mkdirSync('pictures', { recursive: true }); let n = Number(process.env.FIRST_PICTURE ?? 0);
export const shot = name => writeFileSync(`pictures/${String(++n).padStart(2, '0')}-${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }));
export const until = async (f, ms = 15000) => { const t = Date.now(); let v; while (!(v = await f()) && Date.now() - t < ms) await wait(300); return v; };
/* native screens and the floating windows, found by their words */
export const screen = () => { for (let i = 0; i < 4; i++) try { sh('rm -f /data/local/tmp/u.xml; uiautomator dump --windows /data/local/tmp/u.xml 2>&1'); return sh('cat /data/local/tmp/u.xml'); } catch {} return ''; }; // it gives up when something moves, like a countdown, so ask again
export const find = (t, x = screen()) => { for (const m of x.matchAll(/<node [^>]*>/g)) { const a = k => m[0].match(new RegExp(` ${k}="([^"]*)"`))?.[1] ?? ''; if (a('text') === t || a('content-desc').startsWith(t)) { const b = a('bounds').match(/\d+/g).map(Number); return { x: (b[0] + b[2]) / 2 | 0, y: (b[1] + b[3]) / 2 | 0, b }; } } };
export const tap = p => sh(`input tap ${p.x} ${p.y}`);
export const press = async t => { const p = await until(() => find(t)); if (!p) { check(`"${t}" is on the screen`, false); return false; } tap(p); await wait(700); return true; };
export const front = () => sh('dumpsys activity activities').match(/topResumedActivity=.*? ([\w.]+\/[\w.]+)/)?.[1] ?? '';

/* the bubble's own window. Asking Android for it is quicker than reading the screen, which waits until nothing moves */
export const isle = () => { const w = sh('dumpsys window windows').split(/\n(?=\s*Window #\d+ )/).find(w => w.includes(`package=${PKG}`) && w.includes('ty=APPLICATION_OVERLAY') && !/isOnScreen=false/.test(w)), m = w?.match(/ frame=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/)?.slice(1).map(Number); return m && { b: m, w: m[2] - m[0], h: m[3] - m[1], x: (m[0] + m[2]) / 2 | 0, y: (m[1] + m[3]) / 2 | 0 }; };

/* the page inside the app. Test images of Android let a computer look into it, a normal phone doesn't */
let ws, id = 0; const waiting = new Map(); export const errors = [];
export async function attach() {
  ws?.close(); const pid = await until(() => { try { return sh(`pidof ${PKG}`); } catch { return ''; } });
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const page = await until(async () => { try { return (await (await fetch('http://127.0.0.1:9333/json')).json()).find(p => p.type === 'page'); } catch { return null; } });
  ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { waiting.get(m.id)?.(m.result); waiting.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
  const mine = ws; ws.onclose = () => { if (ws === mine) { for (const f of waiting.values()) f({}); waiting.clear(); } }; // the page was opened anew
  await send('Runtime.enable');
}
export const send = (method, params = {}) => new Promise(r => { if (ws.readyState !== 1) return r({}); waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
export const js = async f => { const r = await send('Runtime.evaluate', { expression: `(${f})()`, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
/** the two sheets that come up by themselves once: day and night, and the bubble's switches */
export const told = () => js(`() => { window.Shell.seen(); if (typeof SKY === 'object') { SKY.told = true; skyKeep(); if (document.querySelector('#sheet.on [data-a=no]')) closeSheet(); } }`), toldSky = () => js(`() => { SKY.told = true; SKY.toldAt = -1e6; skyKeep(); if (document.querySelector('#sheet.on [data-a=no]')) closeSheet(); }`);
/** the color of one point of the screen */
export const dots = l => { const b = execFileSync('adb', ['exec-out', 'screencap'], { maxBuffer: 1 << 28 }), w = b.readUInt32LE(0), n = b.length - w * b.readUInt32LE(4) * 4; return l.map(([x, y]) => { const i = n + (y * w + x) * 4; return [b[i], b[i + 1], b[i + 2]]; }); }, dot = (x, y) => dots([[x, y]])[0];
let top = 0; export const setTop = v => { top = v; }; export const at = (x, y) => [Math.round(x * K), Math.round(y * K + top)];
export const rect = s => js(`() => { const r = document.querySelector(${JSON.stringify(s)})?.getBoundingClientRect(); return r && [r.left, r.top, r.width, r.height]; }`);
/* a finger waits until a button has come to rest and nothing lies over it. A build machine is slow, so a fixed wait isn't enough */
export const settled = async s => { const now = () => js(`() => { const n = document.querySelector(${JSON.stringify(s)}), r = n?.getBoundingClientRect(); if (!r?.width) return null; const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); let v = 1; for (let p = n; p; p = p.parentElement) v *= getComputedStyle(p).opacity; return o && v > .95 && (n.contains(o) || o.contains(n)) ? [r.left, r.top, r.width, r.height] : null; }`);
  const a = await now(); if (!a) return null; await wait(200); const b = await now(); return b && a.every((v, i) => Math.abs(v - b[i]) < 1) ? b : null; };
export const touch = async s => { const r = await until(() => settled(s), 8000) ?? await rect(s); if (!r) throw new Error('nothing at ' + s); sh(`input tap ${at(r[0] + r[2] / 2, r[1] + r[3] / 2).join(' ')}`); await wait(900); };
export const back = async () => { sh('input keyevent BACK'); await wait(900); };

export const part = async (name, f) => { try { await f(); } catch (e) { check(name + ' ran to the end', false, String(e.stack).split('\n').slice(0, 3).join(' ')); try { shot('stopped-' + name); } catch {} } };
export const finish = name => { writeFileSync(`pictures/${name}.txt`, out.join('\n')); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + out.join('\n') + '\n```\n');
  console.log(bad.length ? `${bad.length} failed` : 'all passed'); process.exit(bad.length ? 1 : 0); };
