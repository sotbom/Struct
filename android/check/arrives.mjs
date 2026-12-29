/* The released version before this one gets this one from GitHub, with nothing in between. Usage: node arrives.mjs old.apk new-number */
import { PKG, adb, sh, wait, check, note, shot, until, find, press, front, part, finish } from './lib.mjs';
const [, , old, wanted] = process.argv, version = () => Number(sh(`dumpsys package ${PKG}`).match(/versionCode=(\d+)/)?.[1]);
await part('update from GitHub', async () => {
  adb('install', old); note(`installed ${version()}, waiting for ${wanted}`); sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`);
  const seen = await until(async () => { sh('input keyevent HOME'); await wait(1000); sh(`am start -W -n ${PKG}/.DesignActivity`); return until(() => find(`Version 0.1.${wanted} is ready`), 9000); }, 180000);
  check('it finds the new version on GitHub', !!seen); shot('arrived'); await press('Update now'); await until(() => version() === Number(wanted), 90000); await wait(4000); shot('arrived-after');
  check('it installs it over itself, so both have the same signature', version() === Number(wanted), `now ${version()}, on the screen ${front()}`);
});
finish('arrives');
