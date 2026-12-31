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
   The sky is blue for as long as the real one is, and turns only in the last hour. No sky comes near the orange-red of now: sunset goes to rose and pale gold instead */
const KEYS = ['sky', 'sky2', 'bg', 'raise', 'soft', 'line', 'ink', 'mute', 'k1', 'k2', 'edge'];
const LOOK = {
  early:     [[.885, .04, 300], [.945, .024, 330], [.984, .007, 320], [.996, .003, 320], [.95, .011, 310], [.895, .015, 305], [.24, .025, 295], [.46, .028, 300], [.33, .045, 300], [.25, .03, 290], [.88, .05, 60]],
  dawn:      [[.895, .05, 5], [.955, .034, 50], [.987, .009, 40], [.998, .003, 40], [.954, .013, 30], [.9, .017, 25], [.24, .022, 340], [.47, .024, 345], [.345, .045, 350], [.255, .028, 330], [.88, .095, 75]],
  morning:   [[.905, .05, 232], [.963, .02, 225], [.994, .003, 220], [1, 0, 0], [.957, .008, 225], [.9, .013, 225], [.24, .02, 225], [.47, .022, 225], [.345, .055, 238], [.25, .035, 235], [.89, .105, 85]],
  noon:      [[.865, .075, 236], [.95, .032, 232], [1, 0, 0], [1, 0, 0], [.955, .009, 225], [.898, .014, 222], [.235, .018, 215], [.465, .022, 220], [.335, .05, 234], [.245, .034, 234], [.9, .12, 88]],
  clear:     [[.882, .062, 237], [.96, .02, 228], [.996, .003, 70], [1, 0, 0], [.956, .008, 65], [.897, .011, 60], [.24, .016, 50], [.467, .02, 50], [.33, .022, 340], [.247, .016, 340], [.89, .125, 85]],
  afternoon: [[.893, .046, 242], [.966, .024, 78], [.989, .012, 86], [.998, .004, 86], [.953, .018, 84], [.895, .026, 82], [.245, .02, 70], [.47, .028, 72], [.34, .042, 52], [.252, .027, 45], [.88, .125, 82]],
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

/* ---------- the sun's own light ---------- */
/* how high the sun stands, in degrees. Below 0 it has set */
function high(n, h, P, tz) { const [dec, eq] = where(2461405.5 + n + (h - tz) / 24), la = rad(P.lat), H = rad((h - (12 + tz - P.lng / 15 - eq)) * 15); return deg(Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H))); }
/* the color of sunlight at that height: a clear sky's air and a little dust take the blue out of it, and the lower the sun, the more air it crosses. Lightness,
   chroma and hue (OKLCH), from the air's thickness (Kasten and Young) and how it scatters each color (Rayleigh) and nothing added: at noon it really is almost white. Under one degree it stays the orange of one degree, so it never comes near the orange-red of now.
   After sunset it is the afterglow: rose, then violet, gone at 7 degrees below. Clouds are unknown to it */
const cut = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const RAY = [[-7, .56, .1, 315], [-4.5, .72, .1, 335], [-2, .77, .125, 5], [-.8, .765, .15, 42], [1, .723, .189, 50], [2, .766, .17, 60], [3, .8, .157, 68], [4, .827, .146, 73], [6, .864, .125, 78], [8, .888, .109, 81], [10, .906, .095, 83], [15, .933, .072, 85], [20, .948, .058, 87], [30, .963, .043, 88], [41, .972, .033, 88], [60, .978, .025, 87], [90, .98, .022, 87]].map(([a, ...c]) => [a, lab(c)]);
/* the open sky behind it, which the light bubble carries: blue while the sun is up, lilac around sunset and sunrise */
const AIR = [[-6, .83, .055, 310], [0, .865, .048, 300], [4, .88, .045, 262], [12, .885, .055, 236], [50, .872, .066, 236]].map(([a, ...c]) => [a, lab(c)]);
const between = (l, a) => { let i = 0; while (i < l.length - 2 && l[i + 1][0] <= a) i++; const [p, x] = l[i], [q, y] = l[i + 1], t = cut((a - p) / (q - p)); return rgb(x.map((v, j) => v + (y[j] - v) * t)); };
const MOONLIGHT = lab([.7, .085, 272]);
/* what glows in from the right: its color, how strong (0 to 1) and how far down it stands (0 is the top). At night it's moonlight: as strong as the moon's
   face is lit, and only while the moon really is above the horizon. moonlight() gives that share */
function glow(a, lit = 0) {
  return a <= -7 ? { c: rgb(MOONLIGHT), o: .12 * lit * cut((-7 - a) / 4), y: .3, air: between(AIR, a) } : { c: between(RAY, a), o: cut((a + 7) / 7), y: .9 - .75 * cut(a / 50), air: between(AIR, a) };
}

/* ---------- the moon's real face ---------- */
/* Where the moon is, to about a tenth of a degree (the main terms of its path). From it and the sun: how much of the face is lit, whether it grows, and how it
   leans in the sky of this place. One face for one night: a growing moon as it stands 40 minutes after sunset, a shrinking one 40 minutes before sunrise.
   night: the day its evening belongs to */
function moonAt(jd, P) {
  const d = jd - 2451545, s = x => Math.sin(rad(x)), D = 297.8501921 + 12.19074912 * d, M = 357.5291092 + .98560028 * d, A = 134.9633964 + 13.06499295 * d, F = 93.272095 + 13.22935024 * d;
  const l = 218.3164477 + 13.17639648 * d + 6.289 * s(A) + 1.274 * s(2 * D - A) + .658 * s(2 * D) + .214 * s(2 * A) - .185 * s(M) - .114 * s(2 * F) + .059 * s(2 * D - 2 * A) + .057 * s(2 * D - M - A) + .053 * s(2 * D + A) + .046 * s(2 * D - M) - .041 * s(M - A) - .035 * s(D) - .03 * s(M + A);
  const b = 5.128 * s(F) + .281 * s(A + F) + .278 * s(A - F) + .173 * s(2 * D - F) + .055 * s(2 * D - A + F) + .046 * s(2 * D - A - F) + .033 * s(2 * D + F), L = 280.459 + .98564736 * d + 1.915 * s(M) + .02 * s(2 * M), e = rad(23.439 - .00000036 * d);
  const eqa = (x, y) => { const X = rad(x), Y = rad(y); return [Math.atan2(Math.sin(X) * Math.cos(e) - Math.tan(Y) * Math.sin(e), Math.cos(X)), Math.asin(Math.sin(Y) * Math.cos(e) + Math.cos(Y) * Math.sin(e) * Math.sin(X))]; }, [ra, de] = eqa(l, b), [rs, ds] = eqa(L, 0);
  const far = Math.cos(rad(b)) * Math.cos(rad(l - L)), k = (1 - far) / 2, wax = s(l - L) > 0, limb = Math.atan2(Math.cos(ds) * Math.sin(rs - ra), Math.sin(ds) * Math.cos(de) - Math.cos(ds) * Math.sin(de) * Math.cos(rs - ra));
  const H = rad(280.46061837 + 360.98564736629 * d + P.lng) - ra, la = rad(P.lat), q = Math.atan2(Math.sin(H), Math.tan(la) * Math.cos(de) - Math.sin(de) * Math.cos(H));
  return { k, wax, alt: deg(Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H))), age: mod(l - L, 360) / 360, turn: -deg(limb - q) - 90, lean: deg(q) }; // turn: clockwise, for a face drawn with its light on the right. lean: the same for the marks on it
}
const moons = new Map();
function moon(night, P, tz) {
  const key = [night, P.lat, P.lng, tz].join(); if (moons.has(key)) return moons.get(key); const jd = (n, h) => 2461405.5 + n + (h - tz) / 24, a = moonAt(jd(night, day(night, P, tz).set + 2 / 3), P), r = a.wax ? a : moonAt(jd(night + 1, day(night + 1, P, tz).rise - 2 / 3), P), k = r.k;
  const m = { ...r, dark: k < .01, full: k > .985, n: k < .01 ? 'New moon' : k > .985 ? 'Full moon' : k < .15 ? 'Thin crescent' : k < .44 ? 'Crescent' : k < .56 ? 'Half moon' : k < .86 ? 'More than half' : 'Nearly full' }; if (moons.size > 200) moons.clear(); moons.set(key, m); return m;
}
const moonUp = (n, h, P, tz) => cut(moonAt(2461405.5 + n + (h - tz) / 24, P).alt / 8), moonlight = (n, h, P, tz) => moonAt(2461405.5 + n + (h - tz) / 24, P).k * moonUp(n, h, P, tz);
/* the moon behind the timer. It's there all night. The sun's glow gives way to it while the sun goes from 3 to 7 degrees below the horizon, and the other way round
   at dawn. While the real moon is up its face is bright and light spreads around it, by as much as the face is lit. While it's below the horizon the face is dimmer.
   c is the lit part behind the numbers, dark enough for them (4.5 to 1), and x the lit part toward the rim */
const LOW = lab([.7, .026, 268]), HI = lab([.84, .022, 262]), seen = high => cut((-3 - high) / 4), DIM = lab([.435, .03, 268]), BRIGHT = lab([.525, .03, 262]), shine = (up, k) => ({ c: rgb(DIM.map((v, i) => v + (BRIGHT[i] - v) * up)), x: rgb(LOW.map((v, i) => v + (HI[i] - v) * up)), o: up * k });
const nightOf = (n, h, P, tz) => h < day(n, P, tz).noon ? n - 1 : h - 24 >= day(n + 1, P, tz).noon ? n + 1 : n;
/* the lit part as a path, with its light on the right. R: the moon's radius. A thin crescent never gets thinner than fine, so it can still be seen */
function lit(m, R, fine = 1.25) { if (m.dark) return ''; if (m.full) return `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${R} ${R} 0 0 1 0 ${-R}Z`; const k = Math.max(m.k, fine / 2 / R); return `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${(R * Math.abs(1 - 2 * k)).toFixed(3)} ${R} 0 0 ${k < .5 ? 0 : 1} 0 ${-R}Z`; }
return { place, day, at, light, rgb, hex, way, high, glow, moon, moonAt, moonlight, moonUp, seen, shine, nightOf, lit, LOOK, KEYS };
})();
