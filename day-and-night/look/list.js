const at = h => `__demo.time(${h}, true)`, H = [5.2, 7.1, 7.6, 10, 12.6, 15.3, 17.6, 17.95, 18.6, 21.9];
const app = (tab, sub) => H.map(h => [`app-${tab}-${sub}-${h}`, `if (S.tab !== '${tab}' || S.sub.${tab} !== '${sub}') go('${tab}', '${sub}', true); ${at(h)}; page?.home?.(); 0`, 1300]);
module.exports = [
  { name: 'app', shots: [...app('today', 'plan')] },
  { name: 'week', shots: app('week', 'plan').filter((_, i) => [3, 6, 8].includes(i)) },
  { name: 'others', shots: [['today', 'now'], ['today', 'todo'], ['today', 'journal'], ['month', 'plan'], ['month', 'year'], ['stats', 'compare'], ['goals', 'season']].flatMap(([t, s]) => app(t, s).filter((_, i) => [4, 6, 9].includes(i))) },
  { name: 'bubble', shots: [['b-open', `${at(12)}; __demo.view('bubble'); 0`, 1600], ...H.map(h => [`b-big-${h}`, `${at(h)}; __demo.bubble(true); isleTo('big'); 0`, 1200]), ...[10, 12.6, 15.3, 17.6, 18.45, 21.9].map(h => [`b-small-${h}`, `${at(h)}; isleTo('small'); 0`, 900]), ['b-ask-17.6', `${at(17.2)}; isleTo('ask'); 0`, 900]] },
  { name: 'note', shots: [...[10, 17.6, 17.95, 21.9].map((h, i) => [`n-${h}`, `${at(h)}; __demo.view('note'); __demo.D.tall = ${i > 1}; __demo.time(${h}, true); 0`, 900])] },
  { name: 'wide', w: 1100, h: 860, k: 1, shots: [['wide-day', at(16.5) + '; 0', 900], ['wide-night', at(21.9) + '; 0', 1200]] }
];
