// the page as one string, and its scripts in the order it loads them
process.env.TZ = 'Asia/Karachi'; // the phone the tests pretend to be. Its clock is a string that a test can change: w.__clock
const fs = require('fs'), vm = require('vm'), path = require('path'), D = path.join(__dirname, '..') + '/';
const page = fs.readFileSync(D + 'index.html', 'utf8'), scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => [m[1], fs.readFileSync(D + m[1], 'utf8')]);
const css = [...page.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)"/g)].map(m => fs.readFileSync(D + m[1], 'utf8')).join('\n');
const html = page.replace(/<script src[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, '').replace('</head>', () => `<style>${css}</style></head>`);
let jsdom; try { jsdom = require('jsdom'); } catch { jsdom = require('/tmp/t/node_modules/jsdom'); }
module.exports = { html, css, scripts, jsdom, run: (dom, at = '2027-01-07T14:30') => { dom.window.__clock ??= at; if (at === '2027-01-07T14:30') dom.window.localStorage.setItem('dw-start', '1'); /* firstday.js plays the story of the first day. For the others it is behind them */ const run = s => new vm.Script(s).runInContext(dom.getInternalVMContext()); scripts.forEach(([n, s]) => new vm.Script(s, { filename: n }).runInContext(dom.getInternalVMContext())); if (at === '2027-01-07T14:30') run('live = false'); } }; // the older tests set the hour by hand, so there the clock doesn't correct them
