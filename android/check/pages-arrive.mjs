/* The installed version gets the new pages from GitHub, with nothing in between. Usage: node pages-arrive.mjs app.apk number-of-the-pages */
import { PKG, adb, sh, wait, check, shot, until, front, attach, js, screen, part, finish } from './lib.mjs';
const [, , app, wanted] = process.argv;
await part('pages from GitHub', async () => {
  adb('install', app); const open = async () => { sh(`am start -W -n ${PKG}/.DesignActivity`); await wait(2500); }; await open(); await attach(); await js(`() => document.querySelector('[data-w=skip]').click()`); await wait(1500);
  const log = () => sh(`cat /data/data/${PKG}/shared_prefs/pages.xml 2>/dev/null || true`); adb('root'); await wait(2500); adb('wait-for-device');
  const got = await until(async () => { sh(`am force-stop ${PKG}`); await open(); return until(() => log().includes(`name="use" value="${wanted}"`), 12000); }, 180000);
  check('it finds the new pages on GitHub and opens them', !!got && !/packageinstaller/i.test(front()), log().replace(/\s+/g, ' ')); await wait(3000); await attach(); check('and they work', await js(`() => document.querySelector('#pane').childElementCount > 0`) && !log().includes('name="trial"')); shot('pages-from-github');
});
finish('pages-arrive');
