/* Routines: the first questions in, a ready day out. Fixed rules only, no drawing, no internet, no location.
   Minutes count from midnight and may pass 1440 for the hours after it. Days are whole numbers: 1 is 1 January 2027, a Friday, and they go on in both directions.

   who = { w: 'free' | 'biz' | 'emp', p: 'home' | 'site' | 'both', days: [weekdays on site], open: [from, to], trip,
           owl, salah, city, asr: 'h' | 's', cong: { F, Z, J, A, I } or null, typed: the day they were typed, walk,
           jum, bf: 'between' | 'first', lunch: 'after' | 'before', short: 'auto' | 'usual' | 'short', adj: { role: { d, len } or { off } } } */
(() => { // its short names stay in here
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, mod = (a, n) => ((a % n) + n) % n;
const CITY = { Lahore: [31.5497, 74.3436], Karachi: [24.8607, 67.0011], Islamabad: [33.6844, 73.0479], Rawalpindi: [33.5984, 73.0441], Faisalabad: [31.4180, 73.0790], Multan: [30.1968, 71.4782], Peshawar: [34.0080, 71.5785], Quetta: [30.1920, 67.0070], Hyderabad: [25.3960, 68.3578], Sialkot: [32.4945, 74.5229] };
const NAME = { F: 'Fajr', Z: 'Zuhr', A: 'Asr', M: 'Maghrib', I: 'Isha' }, LEN = { F: 15, Z: 20, A: 15, M: 15, I: 20 };
const wday = n => mod(n + 3, 7), f5 = m => Math.floor(m / 5 + 1e-9) * 5, c5 = m => Math.ceil(m / 5 - 1e-9) * 5, f30 = m => Math.max(0, Math.floor(m / 30 + 1e-9) * 30);

/* the sun's place gives all five times. Method: Karachi, 18 degrees for Fajr and Isha */
function sun(jd) {
  const d = jd - 2451545, g = rad(mod(357.529 + .98560028 * d, 360)), q = mod(280.459 + .98564736 * d, 360), l = rad(mod(q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g), 360)), e = rad(23.439 - .00000036 * d);
  let eq = q / 15 - mod(deg(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))), 360) / 15; if (eq > 12) eq -= 24; if (eq < -12) eq += 24; return [Math.asin(Math.sin(e) * Math.sin(l)), eq];
}
const memo = new Map();
function times(n, city, asr = 'h', tz = globalThis.Routine?.zone?.(n) ?? 5) { // minutes from midnight, on a clock tz hours ahead of UTC
  const key = n + city + asr + tz; if (memo.has(key)) return memo.get(key); const [lat, lng] = CITY[city], jd = 2461405.5 + n, la = rad(lat);
  const ha = (angle, dec) => deg(Math.acos(Math.max(-1, Math.min(1, (Math.sin(rad(angle)) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec)))))) / 15;
  const solve = (f, t) => { for (let i = 0; i < 4; i++) { const [dec, eq] = sun(jd + (t - tz) / 24); t = f(dec, 12 + tz - lng / 15 - eq); } return t * 60; }, k = asr === 's' ? 1 : 2;
  const r = { F: solve((d, m) => m - ha(-18, d), 5), S: solve((d, m) => m - ha(-.833, d), 6), Z: solve((d, m) => m, 12), A: solve((d, m) => m + ha(deg(Math.atan(1 / (k + Math.tan(Math.abs(la - d))))), d), 15), M: solve((d, m) => m + ha(-.833, d), 18), I: solve((d, m) => m + ha(-18, d), 19) };
  memo.set(key, r); return r;
}
/* a prayer block runs from the adhaan until you're back: the congregation, 15 to 20 minutes, and the walk. It rounds outward to 5 minutes.
   Jumu'ah has 40 minutes between the adhaan and the congregation, for the sermon. No adhaan, and no congregation, comes before its prayer begins */
function prayers(n, who) {
  const s = times(n, who.city, who.asr), fri = wday(n) === 4 && who.jum !== false, c = who.cong, t0 = who.typed ?? n, o = {};
  for (const k of ['F', 'Z', 'A', 'M', 'I']) {
    const J = fri && k === 'Z'; let j = s[k] + (J ? 40 : 15); if (k === 'M') j = s.M + 5; else if (c) j = k === 'Z' ? (J ? c.J : c.Z) : n === t0 ? c[k] : Math.round((s[k] + c[k] - times(t0, who.city, who.asr)[k]) / 5) * 5; // the mosque keeps its gap to the adhaan until you change it
    j = Math.max(j, s[k] + 5); const a = k === 'M' ? s.M : Math.max(s[k], j - (J ? 40 : 15)), len = J ? 30 : LEN[k];
    o[k] = { a: f5(a), b: c5(j + len + who.walk), at: j, sun: s[k], n: J ? 'Jumu’ah' : NAME[k], key: k };
  }
  return o;
}

/* a day is filled from the morning on. What is fixed stays, and everything else finds its place around it */
class Fill {
  constructor(fix = []) { this.f = fix.map(p => [p.a, p.b]).sort((x, y) => x[0] - y[0]); this.o = []; this.t = 0; }
  to(t) { this.t = Math.max(this.t, t); return this; }
  put(len, n, k, role, { until = 1e9, split = false, min = 0 } = {}) {
    const w = k === 'deep' || k === 'work'; let t = this.t, part = 0;
    for (let i = 0; i < 12 && len > 0; i++) {
      const f = this.f.find(q => q[1] > t + 1e-9 && q[0] < q[1]); if (f && f[0] <= t) { t = f[1]; continue; }
      const room = Math.min(until, f ? f[0] : 1e9) - t; if (room >= len) { this.o.push({ a: t, b: t + len, n, k, role: role + (part || '') }); this.t = t + len; return this; }
      const p = w ? f30(room) : 0; if (split && p >= 30 && len - p >= 30) { this.o.push({ a: t, b: t + p, n, k, role: role + (part || '') }); part++; len -= p; }
      else if (min && room >= min) { const l = w ? f30(room) : Math.floor(room / 5) * 5; if (l >= min) { this.o.push({ a: t, b: t + l, n, k, role: role + (part || '') }); this.t = t + l; return this; } }
      if (!f || f[1] >= until) { if (part) this.t = Math.max(this.t, this.o.at(-1).b); return this; } t = f[1];
    }
    return this;
  }
  now() { let t = this.t; for (const f of this.f) if (f[0] <= t && f[1] > t) t = f[1]; return t; } // when something could start
  room(until = 1e9) { const t = this.now(), f = this.f.find(q => q[0] >= t && q[1] > q[0]); return Math.min(until, f ? f[0] : 1e9) - t; }
  /* the same work until a time, around whatever is fixed. After two hours without a pause comes a break */
  work(until, n, role, max = 1e9) {
    let i = 0, left = max; for (let z = 0; z < 8 && left >= 30; z++) {
      let t = this.now(); if (until - t < 30) return this; const room = this.room(until), end = t + room, l = Math.min(left, f30(room)), parts = Math.max(1, Math.ceil(l / 150)); let gap = 0, rest = l;
      if (parts > 1) { rest = Math.min(left, f30(room - 15 * (parts - 1))); gap = Math.min(30, f5((room - rest) / (parts - 1))); }
      for (let p = parts; p > 0 && rest >= 30; p--) { const w = Math.min(rest, Math.ceil(rest / p / 30) * 30); this.o.push({ a: t, b: t + w, n, k: 'work', role: role + (i++ || '') }); t += w; rest -= w; left -= w; if (p > 1) { this.o.push({ a: t, b: t + gap, n: 'Break', k: 'life', role: role + 'Rest' + (i > 1 ? i : '') }); t += gap; } }
      this.t = Math.max(this.t, t); const f = this.f.find(q => q[0] >= end - 1e-9 && q[1] > q[0]); if (!f || f[1] >= until) return this; this.t = Math.max(this.t, f[1]);
    }
    return this;
  }
}
const kindOf = who => (who.owl ? (who.w === 'emp' ? 6 : 5) : who.w === 'emp' ? (who.p === 'home' ? 3 : 4) : who.p === 'home' ? 1 : 2);
const siteOn = (who, n) => who.p === 'site' || who.p === 'both' && (who.days || [0, 2]).includes(wday(n));
const TITLE = { 1: 'Own hours, at home', 2: 'Own hours, on site', 3: 'Fixed hours, at home', 4: 'Fixed hours, on site', 5: 'Night owl, own hours', 6: 'Night owl, fixed hours' };
const MSG = who => who.w === 'biz' ? 'People and messages' : who.w === 'emp' ? 'Messages and meetings' : 'Messages and small tasks', MSG2 = who => who.w === 'biz' ? MSG(who) : 'Client messages';
const lateOwn = who => who.owl && who.w !== 'emp' && who.p === 'home'; // the one day that begins at 10:30
const wakeOf = who => (lateOwn(who) ? 630 : who.owl ? who.open[0] - (who.p === 'home' ? 0 : who.trip) - 60 : 0);
const dinnerFirst = (who, P, room) => room >= 45 && (who.short === 'short' || who.short !== 'usual' && P.F.a + 1440 - (P.I.b + 105) < 420); // a short night: under 7 hours if dinner waits for Isha

/* the evening of a Salah day. On short nights dinner comes before Isha */
function evening(D, P, sw, more) {
  if (P.M.a - D.t >= 15 && D.t < P.M.a) D.put(P.M.a - Math.max(D.t, 0), 'Your own time', 'life', 'own', { until: P.M.a, min: 15 });
  const home = D.to(P.M.b).t, dk = P.I.a - home; if (!D.o.some(x => x.role === 'dhikr')) D.put(more && dk < 75 ? 10 : 15, 'Evening dhikr', 'life', 'dhikr', { until: dk >= 5 ? P.I.a : 1e9, min: 5 }); if (sw) D.put(60, 'Dinner with family', 'life', 'dinner', { until: P.I.a, min: 30 }); more?.();
  if (P.I.a - D.t >= 15) D.put(P.I.a - D.t, 'Family, a lecture or a side project', 'life', 'family', { until: P.I.a, min: 15 }); D.to(P.I.b); if (!D.o.some(x => x.role === 'dinner')) D.put(60, 'Dinner with family', 'life', 'dinner');
}
function salahHome(n, who, P) { // routine 1 with Salah: everything hangs on the prayers
  const D = new Fill(), add = (t, l, nm, k, role) => { if (l > 0) D.o.push({ a: t, b: t + l, n: nm, k, role }); return t + Math.max(0, l); }, biz = who.w === 'biz';
  const eve = sw => (sw ? P.I.b : P.I.b + 60) + 30 + 15, room = P.I.a - (P.M.b + 15), night = sw => P.F.a + 1440 - eve(sw), sw = dinnerFirst(who, P, room), nt = night(sw);
  let rest = Math.max(0, c5(420 - nt)); if (rest) rest = Math.min(90, Math.max(20, rest)); let t = add(P.F.b, 30, 'Quran and morning dhikr', 'life', 'quran'); if (who.bf === 'first') t = add(t, 30, 'Breakfast', 'life', 'bf');
  let a = P.Z.b; if (who.lunch !== 'before') a = add(a, 30, 'Lunch', 'life', 'lunch'); if (rest) { const l = f5(P.A.a - 15 - (who.lunch === 'before' ? 30 : 0) - a); rest = l >= 20 ? Math.min(rest, l) : 0; a = add(a, rest, 'Rest', 'life', 'rest'); } // a short Friday afternoon leaves less
  const last = P.A.a - 15 - (who.lunch === 'before' ? 30 : 0), pm = Math.min(120, f30(last - a)); let left = 420 - 90 - pm;
  t = add(t, 90, 'Deep session 1', 'deep', 'd1'); if (P.Z.a - t >= 120) { if (who.bf !== 'first') t = add(t, 30, 'Breakfast', 'life', 'bf'); t = add(t, 90, biz ? MSG(who) : 'Deep session 2', biz ? 'work' : 'deep', biz ? 'msg1' : 'd2'); left -= 90; }
  let L = Math.min(f30(P.Z.a - t - 15), Math.max(0, left)); if (L >= 30) { const one = Math.min(L, 120); t = add(t, 15, 'Break', 'life', 'brk'); t = add(t, one, MSG(who), 'work', 'msg'); L -= one; if (L >= 30 && P.Z.a - t - 15 >= 30) { t = add(t, 15, 'Break', 'life', 'brk2'); t = add(t, Math.min(L, f30(P.Z.a - t)), 'Other work', 'work', 'oth'); } }
  if (pm) { const two = pm >= 60 ? 30 : 0; a = add(a, pm - two, pm >= 60 ? 'Lighter work' : MSG(who), 'work', 'pm'); if (two) a = add(a, 30, MSG2(who), 'work', 'msg2'); }
  if (who.lunch === 'before') add(last, 30, 'Lunch', 'life', 'lunch'); D.o.push({ a: P.A.a - 15, b: P.A.a, n: 'Close the workday', k: 'life', role: 'close' }); D.t = P.A.b; evening(D, P, sw); D.put(30, 'Plan tomorrow', 'life', 'plan');
  return { o: D.o, sleep: [D.t + 15, P.F.a + 1440], sw, rest };
}
/* the other five, and all six without Salah, are filled with the same few moves */
function build(n, who) {
  const r = kindOf(who), P = who.salah ? prayers(n, who) : null, late = lateOwn(who), wk = wday(n) > 4;
  const q = who.self ? { o: [], sleep: selfSleep(who) } : wk ? { o: [], sleep: null } : r === 1 ? (P ? salahHome(n, who, P) : plainHome(who)) : late ? owlOwn(n, who, P) : hoursDay(n, who, P, r); let o = q.o;
  if (P) { // a weekend keeps only the prayers and the dhikr
    const F = late ? prayers(n + 1, who).F : P.F, d = late ? 1440 : 0; if (wk && !who.self) o = [{ a: F.b + d, b: F.b + d + 30, n: 'Quran and morning dhikr', k: 'life', role: 'quran' }, { a: P.M.b, b: P.M.b + 15, n: 'Evening dhikr', k: 'life', role: 'dhikr' }];
    o = o.concat(['F', 'Z', 'A', 'M', 'I'].map(k => k === 'F' ? { ...F, a: F.a + d, b: F.b + d, at: F.at + d, k: 'pray', role: 'F' } : { ...P[k], k: 'pray', role: k }));
  }
  o = tune(o, who.adj || {}).sort((x, y) => x.a - y.a); const sum = f => o.filter(f).reduce((t, x) => t + x.b - x.a, 0), parts = q.split || (q.sleep ? [q.sleep] : []); if (q.sleep && who.adj && Object.keys(who.adj).length) { const e = Math.max(0, ...o.filter(x => x.k !== 'pray' && x.role !== 'quran').map(x => x.b)) + 15; if (e > q.sleep[0] && e < q.sleep[1] - 60) q.sleep[0] = e; }
  return { r, title: TITLE[r], o, P, sleep: q.sleep, parts, sw: !!q.sw, rest: q.rest || 0, night: parts.reduce((t, x) => t + x[1] - x[0], 0), deep: sum(x => x.k === 'deep'), work: sum(x => x.k === 'deep' || x.k === 'work') };
}
/* up half an hour before the first box, and in bed eight hours before that, at 23:30 at the latest */
const plainSleep = o => { const up = Math.min(...o.map(x => x.a)) - 30; return [Math.min(1410, up + 960), up + 1440]; };
/* a day the person built by hand (who.self): the rules put nothing on it but the prayers. up: half an hour before breakfast */
const selfSleep = who => { const up = (who.bfm ?? 480) - 30, bed = up + 960; return [who.owl ? bed : Math.min(1410, bed), up + 1440]; };
function plainHome(who) {
  const D = new Fill(), biz = who.w === 'biz'; D.to(480).put(30, 'Breakfast', 'life', 'bf').put(90, 'Deep session 1', 'deep', 'd1').put(30, 'Break', 'life', 'brk'); if (biz) D.put(120, MSG(who), 'work', 'msg'); else D.put(90, 'Deep session 2', 'deep', 'd2').put(30, MSG(who), 'work', 'msg');
  D.put(45, 'Lunch', 'life', 'lunch').put(90, 'Lighter work', 'work', 'pm').put(15, 'Break', 'life', 'brk2').put(60, 'Lighter work', 'work', 'pm2').put(30, MSG2(who), 'work', 'msg2').put(15, 'Close the workday', 'life', 'close'); return { o: D.o, sleep: plainSleep(D.o) };
}
/* a day with opening or work hours: a shop, an office, a desk at home. 2 has its deep hour before leaving, 3 and 4 inside the hours, 6 from 15:00, and 5 at night */
function hoursDay(n, who, P, r, lack = 0) {
  const fix = P ? Object.values(P) : [], D = new Fill(fix), trip = siteOn(who, n) ? who.trip : 0, [from, to] = who.open, leave = from - trip, last = fix.find(p => p.a < to && p.b > to - 15 && p.a > from), end = (last ? last.a : to) - 15, own = who.w === 'free', msg = own ? 'Lighter work' : MSG(who), owl = who.owl, life = (len, nm, role, o) => D.put(len, nm, 'life', role, o);
  const sw = P && dinnerFirst(who, P, P.I.a - (P.M.b + 15)); let rest = 0;
  /* before leaving. Sleep that a short night lacks is made up first, then breakfast, then the deep session */
  if (P) {
    D.to(P.F.b); life(30, 'Quran and morning dhikr', 'quran'); const early = leave - D.t - 30, gap = early - (r === 2 && lack <= early ? 60 : 0); rest = f5(owl ? gap : Math.min(lack, gap)); if (rest >= 30) life(rest, 'Sleep again', 'rest'); else rest = 0;
  } else D.to(leave - (r === 2 ? 135 : 30));
  const am = leave - D.now(), first = r !== 2 ? 0 : am >= 120 ? 90 : am >= 75 ? 60 : 0; life(Math.min(30, am - first), 'Breakfast', 'bf', { until: leave, min: 15 }); if (first) D.put(first, 'Deep session 1', 'deep', 'd1', { until: leave });
  if (trip) { let g = leave; for (const p of fix) if (p.a < from && p.b > g) g = p.a - trip; D.to(g).put(trip, 'Travel', 'go', 'go1'); } else if (first) life(15, 'Break', 'brk0', { until: from + 15 }); D.to(from); if (!D.o.some(x => x.role === 'bf')) life(15, 'Breakfast', 'bf'); // a morning too short for it at home
  /* the hours themselves */
  const zuhr = P && P.Z.a < to - 60 && P.Z.b > from, noon = zuhr ? P.Z.b : Math.min(Math.max(750, from + 180), to - 120), z = zuhr ? P.Z.a : noon, lunch = () => { D.to(noon); life(P ? 30 : 60, 'Lunch', 'lunch'); };
  const people = (until, role, last) => { const i = D.o.length; D.work(until, msg, role); if (!own || !last) return; const x = D.o.slice(i).reverse().find(x => x.k === 'work'); if (x && x.b - x.a >= 60) { D.o.push({ a: x.b - 30, b: x.b, n: MSG2(who), k: 'work', role: last }); x.b -= 30; } }; // a freelancer has two blocks for client messages, and works between them
  if (r === 2) {
    const t = D.t; D.t = noon; lunch(); const after = D.room(end) >= 60; D.o.pop(); D.t = t; // one quiet hour after lunch. When a prayer comes too soon, it goes before the midday prayer instead
    if (after || z - from < 150) { people(z, own ? 'am' : 'msg', 'msg'); lunch(); D.put(60, 'Quiet hour', 'deep', 'd2', { until: end }); } else { people(z - 60, own ? 'am' : 'msg', 'msg'); D.to(z - 60).put(60, 'Quiet hour', 'deep', 'd2', { until: z }); lunch(); }
    if (D.room(end) >= 75) life(15, 'Break', 'brk'); people(end, 'pm', 'msg2');
  } else if (r === 6) {
    const t = D.t; D.t = noon; lunch(); const m = D.now(); D.o.pop(); D.t = t; let s = Math.max(900, m); const f = fix.find(p => p.b > s && p.a < s + 60); // 15:00, or as near to it as the prayer leaves room
    if (f) s = f.a - 90 >= m ? f.a - 90 : end - f.b >= 60 ? f.b : f.a - m >= 60 ? m : 0;
    if (!s) { D.work(z - 60, msg, 'msg'); D.to(z - 60).put(60, 'Deep session', 'deep', 'd1', { until: z }); lunch(); } // no hour is left between two prayers, so it comes before the first one
    else { D.work(z, msg, 'msg'); lunch(); s = Math.min(s, end - 90); D.work(s, msg, 'pm'); D.to(s).put(90, 'Deep session', 'deep', 'd1', { until: end, min: 60 }); } if (D.room(end) >= 45) life(15, 'Break', 'brk'); D.work(end, msg, 'late');
  } else if (r === 5) { people(z, own ? 'am' : 'msg', 'msg'); lunch(); people(end, 'pm', 'msg2'); }
  else { D.put(90, 'Deep session 1', 'deep', 'd1', { until: z, min: 60 }); life(15, 'Break', 'brk', { until: z }); D.work(z, msg, 'msg'); lunch(); D.put(90, 'Deep session 2', 'deep', 'd2', { until: end, min: 60 }); life(15, 'Break', 'brk2', { until: end - 30 }); D.work(end, msg, 'pm'); }
  D.to(end); life(15, 'Close the workday', 'close');
  if (trip) { // when an adhaan would fall during the trip, it waits. If waiting costs more than half an hour, the prayer comes on the way
    const t = D.now(), ways = []; let a = t, left = trip; for (let i = 0; i < 6 && left > 0; i++) { const f = fix.find(p => p.b > a + 1e-9 && p.b > p.a), l = Math.min(left, f ? f.a - a : 1e9); if (l > 0) { ways.push([a, a + l]); left -= l; a += l; } if (left > 0) a = f.b; }
    const W = new Fill(fix).to(t).put(trip, 'Travel', 'go', 'go2').t; if (P && t >= P.M.b && W - trip - t >= 15) { life(15, 'Evening dhikr', 'dhikr'); } if (W - a > 30) { ways.forEach(([x, y], i) => D.o.push({ a: x, b: y, n: 'Travel', k: 'go', role: 'go2' + ['', 'b', 'c', 'd', 'e'][i] })); D.o = D.o.filter(x => x.role !== 'dhikr'); D.to(a); } else D.put(trip, 'Travel', 'go', 'go2');
  }
  /* the evening */
  let sleep; const up = P ? P.F.a + 1440 : leave - 60 + 1440, plan = () => life(30, 'Plan tomorrow', 'plan');
  const night = () => { // as long as seven hours of sleep allow
    const left = () => up + rest - 465 - D.now(), one = left() >= 90 ? 90 : 60; if (r === 6) return D.put(one, 'Your own projects', 'deep', 'd2'); D.put(one, 'Deep session 1', 'deep', 'd1'); if (who.w !== 'biz' && left() >= 90) { life(30, 'Break', 'nbrk'); D.put(left() >= 90 ? 90 : 60, 'Deep session 2', 'deep', 'd2'); }
  };
  if (P && owl) {
    const after = P.I.b + (sw ? 0 : 60) + 90 <= 1365; if (sw && !after && P.M.a - D.now() >= 45) { D.to(P.M.a - Math.min(60, P.M.a - D.now())); life(60, 'Dinner with family', 'dinner', { until: P.M.a, min: 40 }); } const fed = D.o.some(x => x.role === 'dinner');
    evening(D, P, sw && !fed, r === 6 && !after ? () => D.put(60, 'Your own projects', 'deep', 'd2', { until: P.I.a, min: 30 }) : null); if (r === 5 || after) night(); plan(); sleep = [D.t + 15, up];
  } else if (P) { evening(D, P, sw); plan(); sleep = [D.t + 15, up]; }
  else if (owl) { D.to(1140); life(60, 'Dinner', 'dinner'); D.to(r === 5 ? 1230 : 1260); night(); plan(); sleep = [D.t + 15, up]; } else sleep = plainSleep(D.o);
  if (P && !owl && !lack && sleep[1] - sleep[0] <= 390) return hoursDay(n, who, P, r, c5(420 - sleep[1] + sleep[0]));
  return { o: smooth(D.o, fix), sleep, sw, rest };
}
/* no slivers: minutes left over before lunch or the end of the day go to the break before them, and a break with nothing after it is only free time */
function smooth(o, fix) {
  o.sort((x, y) => x.a - y.a); const work = x => x && (x.k === 'deep' || x.k === 'work');
  for (let i = 0; i < o.length; i++) {
    const x = o[i], y = o[i + 1], f = fix.find(p => p.a >= x.b - 1e-9 && p.b > p.a), pray = f && (!y || f.a < y.a), next = pray ? f.a : y?.a, gap = next - x.b; if (!(gap > 0 && gap <= 25) || !work(x)) continue; let j = i; while (j > 0 && o[j - 1].b === o[j].a && work(o[j - 1])) j--;
    const b = o[j - 1], more = b && b.n === 'Break' && b.b === o[j].a ? f5(Math.min(30 - (b.b - b.a), pray ? gap - 10 : gap)) : 0;
    if (more > 0) { b.b += more; for (let q = j; q <= i; q++) { o[q].a += more; o[q].b += more; } } const left = gap - Math.max(0, more); if (!pray && left <= 10 && y.role === 'close') y.a = x.b; else if (!pray && left >= 10 && y.k !== 'go') o.splice(i + 1, 0, { a: x.b, b: y.a, n: 'Break', k: 'life', role: x.role + 'Rest' });
  }
  return o.filter((x, i) => x.n !== 'Break' || o[i + 1]?.a === x.b);
}
function owlOwn(n, who, P) { // up at 10:30, lighter work by day, deep work at night
  const D = new Fill(P ? [P.Z, P.A, P.M, P.I] : []), biz = who.w === 'biz', night = (l = 90) => D.put(90, 'Deep session 1', 'deep', 'd1').put(30, 'Break', 'life', 'brk').put(l, biz ? 'Other work' : 'Deep session 2', biz ? 'work' : 'deep', biz ? 'oth' : 'd2').put(30, 'Plan tomorrow', 'life', 'plan'); D.to(630).put(30, 'Breakfast', 'life', 'bf');
  if (!P) { D.to(720).put(60, MSG(who), 'work', 'msg').put(90, 'Lighter work', 'work', 'pm').put(45, 'Lunch', 'life', 'lunch').put(60, 'Lighter work', 'work', 'pm2').put(30, MSG2(who), 'work', 'msg2'); D.put(1170 - D.t, 'Your own time', 'life', 'own').put(60, 'Dinner', 'life', 'dinner'); night(); return { o: D.o, sleep: [1530, 630 + 1440] }; }
  const F = prayers(n + 1, who).F; D.work(P.Z.a, MSG(who), 'msg', 120); D.to(P.Z.b).put(30, 'Lunch', 'life', 'lunch'); const pm = Math.min(180, f30(P.A.a - D.t)), two = pm >= 60 ? 30 : 0; if (pm > 150 && P.A.a - D.t >= pm + 15) D.put(90, 'Lighter work', 'work', 'pm').put(15, 'Break', 'life', 'brk2').put(pm - two - 90, 'Lighter work', 'work', 'pm2'); else D.put(pm - two, 'Lighter work', 'work', 'pm', { until: P.A.a }); if (two) D.put(30, MSG2(who), 'work', 'msg2', { until: P.A.a }); D.to(P.A.b);
  const room = P.I.a - (P.M.b + 15), sw = room >= 45 && who.short !== 'usual' && P.I.b + 330 > F.a + 1440 - 90; evening(D, P, sw); const q = F.b + 1440, one = F.a + 1440 - D.t - 255, all = (one >= 60 ? one : 0) + 600 - F.b; night(all < 390 ? 60 : 90); const s = D.t + 15; // the second session gives way before sleep does
  D.o.push({ a: q, b: q + 30, n: 'Quran and morning dhikr', k: 'life', role: 'quran' });
  return { o: D.o, sw, sleep: [s, 630 + 1440], split: [...(F.a + 1440 - s >= 60 ? [[s, F.a + 1440]] : []), [q + 30, 630 + 1440]] };
}
/* "every day like this": a changed box keeps its distance to where the rules would put it, and the rest makes room.
   kept holds what the day already has, like a deep block booked weeks ahead */
function tune(o, adj, kept = []) {
  if (!Object.keys(adj).length && !kept.length) return o; const hold = [...kept, ...o.filter(x => x.k === 'pray')], hit = (x, l) => l.some(y => x.a < y.b && x.b > y.a), rest = [];
  for (const x of o) { const d = adj[x.role]; if (x.k === 'pray') continue; if (!d) { rest.push(x); continue; } if (d.off) continue; const y = { ...x, a: x.a + (d.d || 0) }; y.b = y.a + (d.len || x.b - x.a); if (hit(y, hold)) { rest.push(x); continue; } hold.push(y); }
  rest.sort((x, y) => x.a - y.a); for (const x of rest) { const w = x.k === 'deep' || x.k === 'work', len = x.b - x.a; let a = x.a; for (let i = 0; i < 24; i++) { const c = hold.find(y => a < y.b && a + (w ? 30 : 5) > y.a); if (c) { a = c.b; continue; } const nx = Math.min(...hold.filter(y => y.a >= a).map(y => y.a), 1e9), l = Math.min(len, w ? f30(nx - a) : nx - a); if (l >= (w ? 30 : Math.min(len, 10))) { hold.push({ ...x, a, b: a + l }); break; } a = nx; if (a - x.a > 240) break; } } // what finds no place within four hours is left out of this day
  return kept.length ? hold.filter(x => !kept.includes(x)) : hold;
}
/* the hour a page begins: midnight, the hour a night owl wakes, or the hour of the year's earliest Fajr */
function pageStart(who) { if (!who) return 0; if (who.self && !who.salah) return who.owl ? Math.max(4, Math.floor((who.bfm ?? 600) / 60) - 1) : 0; if (lateOwn(who) && !who.self) return 10; if (who.salah) { let m = 1e9; for (let n = 1; n < 367; n += 3) m = Math.min(m, times(n, who.city, who.asr).F); return Math.floor(m / 60); } return who.owl ? Math.floor(wakeOf(who) / 60) : 0; }
const fresh = () => ({ w: '', p: '', days: [0, 2], open: [540, 1020], trip: 45, owl: null, salah: null, city: 'Lahore', asr: 'h', cong: null, typed: null, walk: 5, jum: true, bf: 'between', lunch: 'after', short: 'auto', adj: {} });
globalThis.Routine = { times, prayers, build, tune, kindOf, pageStart, fresh, wday, CITY, NAME, TITLE, siteOn };
})();
