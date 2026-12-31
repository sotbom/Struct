const at = h => `__demo.time(${h}, true)`, crop = { x: 0, y: 0, width: 360, height: 330 }, half = { x: 0, y: 0, width: 360, height: 430 };
const app = (tab, sub, l) => l.map(h => [`app-${tab}-${sub}-${h}`, `if (S.tab !== '${tab}' || S.sub.${tab} !== '${sub}') go('${tab}', '${sub}', true); ${at(h)}; page?.home?.(); 0`, 1000]);
const night = (v) => `(() => { const m = document.querySelector('#moons'); m.value = ${v}; m.dispatchEvent(new Event('input')); })(); 0`;
const bub = (h, big) => [`${big ? 'big' : 'small'}-${h}`, `${at(h)}; __demo.bubble(true); isleTo('${big ? 'big' : 'small'}'); 0`, 900, crop], open = ['v', `${at(12)}; __demo.view('bubble'); 0`, 1500, crop];
module.exports = [
  { name: 'app', shots: [...app('today', 'plan', [9.3, 14.5, 17.6, 18.05, 21.9]), ...app('week', 'plan', [17.6]), ...app('month', 'plan', [11])] },
  { name: 'bubble', shots: [open, ...[9.3, 11.5, 14.5, 17.6, 18.35, 21.9].flatMap(h => [bub(h, 1), bub(h, 0)]), ['ask-14.5', `${at(14.5)}; isleTo('ask'); 0`, 900, half], ['ask-17.6', `${at(17.6)}; isleTo('ask'); 0`, 900, half]] },
  { name: 'darkapp', shots: [['v2', `__demo.set('phone', 'dark'); ${at(14.5)}; __demo.view('bubble'); 0`, 1500, crop], ...[14.5, 17.6, 21.9].map(h => { const b = bub(h, 0); b[0] = 'dk-' + b[0]; return b; }), ['dk-note', `__demo.D.tall = true; ${at(17.6)}; __demo.view('note'); 0`, 900, half]] },
  { name: 'line', shots: [['v3', `__demo.set('line', true); ${at(14.5)}; __demo.view('bubble'); 0`, 1500, crop], ...[9.3, 14.5, 17.6, 21.9, 23.2].map(h => { const b = bub(h, h > 15 && h < 22); b[0] = 'ln-' + b[0]; return b; }), ['ln-app', `__demo.view('app'); ${at(16.6)}; 0`, 1200]] },
  { name: 'moon', shots: [['v4', `${at(21.9)}; __demo.view('bubble'); 0`, 1500, crop], ...[0, 4, 7, 9, 10, 12, 15, 18, 22].map(d => [`moon-${d}`, `${night(d)}; isleTo('small'); 0`, 1700, crop]), ['moon-page', `__demo.view('app'); 0`, 900], ['moon-note', `__demo.D.tall = true; __demo.view('note'); 0`, 900]] },
  { name: 'note', shots: [...[9.3, 14.5, 17.6, 21.9].map((h, i) => [`n-${h}`, `${at(h)}; __demo.view('note'); __demo.D.tall = ${i > 1}; __demo.time(${h}, true); 0`, 900])] },
  { name: 'menu', shots: [['z-first', '0', 600], ['z-opts', `document.querySelector('#more').click(); 0`, 900], ['z-menu', `document.querySelector('#more').click(); menu(); document.querySelector('[data-a=sky]').scrollIntoView({ block: 'center' }); 0`, 900], ['z-off', `document.querySelector('[data-a=sky]').click(); 0`, 1200]] },
  { name: 'small', w: 360, h: 600, k: 1, shots: [['y-low', at(16) + '; 0', 700]] }, { name: 'wide', w: 1100, h: 860, k: 1, shots: [['wide-day', at(9.5) + '; 0', 900]] }
];
