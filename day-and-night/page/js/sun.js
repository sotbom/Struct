/* Day and night, the part without drawing: where the sun is, and the light of each hour. It asks for no location and no internet.
   Days are the app's own whole numbers (1 is 1 January 2027). Hours count from midnight of day n on a clock tz hours ahead of UTC, and may go below 0 or past 24 */
const Sun = (() => {
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, mod = (a, n) => ((a % n) + n) % n;

/* ---------- the place: a city the person picked, else the place their time zone is named after, else usual hours ---------- */
function place(city, zone, tz = 0) {
  const c = city && Routine.CITY[city]; if (c) return { n: city, lat: c[0], lng: c[1], sure: true };
  const i = (zone || '').indexOf('/'), t = i > 0 && ZONES[zone.slice(0, i)]?.split('|').find(l => l.startsWith(zone.slice(i + 1) + ' ')); if (t) { const [, a, b] = t.split(' '); return { n: zone.slice(zone.lastIndexOf('/') + 1).replace(/_/g, ' '), lat: +a, lng: +b, sure: false }; }
  return { n: '', lat: 0, lng: tz * 15, sure: false }; // an unknown zone: light from about 6 to about 18
}

/* ---------- the sun's day ---------- */
function where(jd) {
  const d = jd - 2451545, g = rad(mod(357.529 + .98560028 * d, 360)), q = mod(280.459 + .98564736 * d, 360), l = rad(mod(q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g), 360)), e = rad(23.439 - .00000036 * d);
  let eq = q / 15 - mod(deg(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))), 360) / 15; if (eq > 12) eq -= 24; if (eq < -12) eq += 24; return [Math.asin(Math.sin(e) * Math.sin(l)), eq];
}
const memo = new Map();
/* first and last light (18 degrees below the horizon), light and dark (4.5 below: the minute the app turns), rise, noon and set. up: 1 when the sun never sets, -1 when it never rises */
function day(n, P, tz) {
  const key = [n, P.lat, P.lng, tz].join(); if (memo.has(key)) return memo.get(key); const jd = 2461405.5 + n, la = rad(P.lat); let up = 0;
  const solve = (a, side, t) => { for (let i = 0; i < 4; i++) { const [dec, eq] = where(jd + (t - tz) / 24), noon = 12 + tz - P.lng / 15 - eq; if (a === null) { t = noon; continue; } const c = (Math.sin(rad(a)) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec)); if (a === -.833) up = c < -1 ? 1 : c > 1 ? -1 : 0; t = noon + side * deg(Math.acos(Math.max(-1, Math.min(1, c)))) / 15; } return t; };
  const r = { rise: solve(-.833, -1, 6), set: solve(-.833, 1, 18), noon: solve(null, 0, 12), light: solve(-4.5, -1, 5), dark: solve(-4.5, 1, 19), first: solve(-18, -1, 4), last: solve(-18, 1, 20), up }; if (memo.size > 400) memo.clear(); memo.set(key, r); return r;
}
/* one moment: is the sun up, how far along its way is it (0 to 1), when does it change, and how much of the sun and of the moon is seen */
const SOFT = 1 / 6; // ten minutes, in which one goes and the other comes
function at(n, h, P, tz) {
  const D = k => { const d = day(n + k, P, tz); return { rise: d.rise + 24 * k, set: d.set + 24 * k, up: d.up }; }, a = D(-1), b = D(0), c = D(1);
  if (b.up) { const lo = b.up > 0 ? b.rise : b.set - 24; return { sun: b.up > 0, f: mod((h - lo) / 24, 1), left: Infinity, next: null, up: b.up, oSun: b.up > 0 ? 1 : 0, oMoon: b.up > 0 ? 0 : 1, since: 0 }; }
  const [sun, s, e] = h < b.rise ? h < a.set ? [true, a.rise, a.set] : [false, a.set, b.rise] : h < b.set ? [true, b.rise, b.set] : h < c.rise ? [false, b.set, c.rise] : [true, c.rise, c.set], come = Math.min(1, (h - s) / SOFT), gone = 1 - come;
  return { sun, f: (h - s) / (e - s), left: e - h, next: e, up: 0, oSun: sun ? come : gone, oMoon: sun ? gone : come, since: h - s };
}

/* ---------- the light ---------- */
/* Eleven looks. Each color is lightness, chroma and hue (OKLCH). Between two looks every color blends, a small step each minute. Only twice a day the app
   turns, when the words change between dark and light: about 20 minutes after sunset, and as long before sunrise.
   No sky comes near the orange-red of now: sunset goes to rose and pale gold instead */
const KEYS = ['sky', 'sky2', 'bg', 'raise', 'soft', 'line', 'ink', 'mute', 'k1', 'k2', 'edge'];
const LOOK = {
  early:     [[.885, .04, 300], [.945, .024, 330], [.984, .007, 320], [.996, .003, 320], [.95, .011, 310], [.895, .015, 305], [.24, .025, 295], [.46, .028, 300], [.33, .045, 300], [.25, .03, 290], [.88, .05, 60]],
  dawn:      [[.895, .05, 5], [.955, .034, 50], [.987, .009, 40], [.998, .003, 40], [.954, .013, 30], [.9, .017, 25], [.24, .022, 340], [.47, .024, 345], [.345, .045, 350], [.255, .028, 330], [.88, .095, 75]],
  morning:   [[.905, .05, 232], [.963, .02, 225], [.994, .003, 220], [1, 0, 0], [.957, .008, 225], [.9, .013, 225], [.24, .02, 225], [.47, .022, 225], [.345, .055, 238], [.25, .035, 235], [.89, .105, 85]],
  noon:      [[.865, .075, 236], [.95, .032, 232], [1, 0, 0], [1, 0, 0], [.955, .009, 225], [.898, .014, 222], [.235, .018, 215], [.465, .022, 220], [.335, .05, 234], [.245, .034, 234], [.9, .12, 88]],
  clear:     [[.925, .022, 48], [.97, .013, 55], [.996, .003, 70], [1, 0, 0], [.956, .008, 65], [.897, .011, 60], [.24, .016, 50], [.467, .02, 50], [.33, .022, 340], [.247, .016, 340], [.89, .125, 85]],
  afternoon: [[.915, .068, 88], [.963, .036, 86], [.989, .012, 86], [.998, .004, 86], [.953, .018, 84], [.895, .026, 82], [.245, .02, 70], [.47, .028, 72], [.34, .042, 52], [.252, .027, 45], [.88, .125, 82]],
  sunset:    [[.82, .08, 352], [.91, .064, 62], [.983, .014, 58], [.994, .006, 55], [.936, .024, 45], [.875, .031, 38], [.235, .035, 350], [.415, .045, 350], [.35, .075, 350], [.25, .045, 330], [.86, .125, 78]],
  dusk:      [[.36, .085, 325], [.275, .055, 312], [.212, .024, 305], [.253, .028, 305], [.285, .029, 305], [.355, .031, 305], [.94, .012, 320], [.765, .028, 315], [.31, .06, 322], [.225, .038, 305], [.82, .045, 290]],
  night:     [[.29, .06, 268], [.233, .036, 262], [.198, .017, 245], [.236, .019, 245], [.266, .021, 245], [.333, .024, 245], [.93, .009, 230], [.75, .02, 238], [.275, .05, 268], [.205, .03, 262], [.82, .04, 260]],
  deep:      [[.205, .034, 266], [.177, .021, 262], [.156, .011, 252], [.194, .013, 250], [.226, .015, 250], [.294, .018, 250], [.875, .009, 230], [.7, .017, 238], [.225, .034, 268], [.17, .02, 262], [.76, .035, 258]],
  before:    [[.345, .068, 262], [.275, .048, 282], [.21, .021, 268], [.25, .024, 268], [.281, .025, 268], [.35, .028, 268], [.935, .011, 262], [.76, .024, 265], [.31, .055, 266], [.225, .035, 268], [.83, .045, 275]]
};
const DARK = { dusk: 1, night: 1, deep: 1, before: 1 }, STARS = { dusk: .25, night: .8, deep: 1, before: .5 };
const lab = ([L, C, h]) => [L, C * Math.cos(rad(h)), C * Math.sin(rad(h))], LAB = Object.fromEntries(Object.entries(LOOK).map(([k, l]) => [k, l.map(lab)]));
function rgb([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3, g = x => Math.round(255 * Math.min(1, Math.max(0, x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)));
  return [g(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), g(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), g(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)];
}
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
/* the looks of one day, each at its time. Two at the same minute are a turn */
function marks(n, P, tz) {
  const l = []; for (const k of [-1, 0, 1]) {
    const y = day(n + k - 1, P, tz), d = day(n + k, P, tz), o = 24 * k, mid = (y.set - 24 + d.rise) / 2;
    if (d.up > 0) { l.push([o + d.noon - 11, 'morning'], [o + d.noon, 'noon'], [o + d.noon + 7, 'afternoon']); continue; } if (d.up < 0) { l.push([o + d.noon - 11, 'deep'], [o + d.noon, 'before'], [o + d.noon + 6, 'night']); continue; }
    l.push([o + mid, 'deep'], [o + Math.max(mid, d.first - .7), 'deep'], [o + Math.max(mid, d.first + (d.light - d.first) * .6), 'before'], [o + d.light, 'before'], [o + d.light, 'early'], [o + d.rise + .2, 'dawn'], [o + d.rise + (d.noon - d.rise) * .4, 'morning'], [o + d.noon, 'noon'], [o + d.noon + (d.set - d.noon) * .32, 'clear'], [o + d.noon + (d.set - d.noon) * .64, 'afternoon'], [o + d.set - .25, 'sunset'], [o + d.dark, 'sunset'], [o + d.dark, 'dusk'], [o + Math.min(d.last, d.dark + 1.5), 'night']);
  } for (let i = 1; i < l.length; i++) l[i][0] = Math.max(l[i][0], l[i - 1][0]); return l;
}
function light(n, h, P, tz) {
  const l = marks(n, P, tz); let i = 0; while (i < l.length - 2 && l[i + 1][0] <= h) i++; const [a, x] = l[i], [b, y] = l[i + 1], t = b > a ? Math.min(1, Math.max(0, (h - a) / (b - a))) : 0, c = {};
  KEYS.forEach((k, j) => { const p = LAB[x][j], q = LAB[y][j]; c[k] = rgb(p.map((v, z) => v + (q[z] - v) * t)); });
  return { dark: !!DARK[x], stars: (STARS[x] || 0) + ((STARS[y] || 0) - (STARS[x] || 0)) * t, look: t < .5 ? x : y, c };
}

/* ---------- the way of the sun along the top edge of a rounded shape: in at the left corner, over the top, out at the right corner ---------- */
function way(f, w, r) {
  const q = r * Math.PI / 2, all = 2 * q + Math.max(0, w - 2 * r), s = f * all;
  if (s < q) { const a = s / r; return [r - r * Math.cos(a), r - r * Math.sin(a)]; } if (s > all - q) { const a = (all - s) / r; return [w - r + r * Math.cos(a), r - r * Math.sin(a)]; } return [r + s - q, 0];
}
return { place, day, at, light, rgb, hex, way, LOOK, KEYS };
})();
