// the page as one string, and its scripts in the order it loads them
const fs = require('fs'), vm = require('vm'), path = require('path'), D = path.join(__dirname, '..') + '/';
const page = fs.readFileSync(D + 'index.html', 'utf8'), scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => [m[1], fs.readFileSync(D + m[1], 'utf8')]);
const css = [...page.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)"/g)].map(m => fs.readFileSync(D + m[1], 'utf8')).join('\n');
const html = page.replace(/<script src[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, '').replace('</head>', () => `<style>${css}</style></head>`);
let jsdom; try { jsdom = require('jsdom'); } catch { jsdom = require('/tmp/t/node_modules/jsdom'); }
module.exports = { html, css, scripts, jsdom, run: dom => scripts.forEach(([n, s]) => new vm.Script(s, { filename: n }).runInContext(dom.getInternalVMContext())) };
