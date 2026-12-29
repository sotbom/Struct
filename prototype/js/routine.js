/* Routines: the first questions in, a ready day out. Fixed rules only, no drawing, no internet, no location.
   Minutes count from midnight and may pass 1440 for the hours after it. Days are numbered through 2027: 1 is 1 January, a Friday.

   who = { w: 'free' | 'biz' | 'emp', p: 'home' | 'site' | 'both', days: [weekdays on site], open: [from, to], trip,
           owl, salah, city, asr: 'h' | 's', cong: { F, Z, J, A, I } or null, typed: the day they were typed, walk,
           jum, bf: 'between' | 'first', lunch: 'after' | 'before', short: 'auto' | 'usual' | 'short', adj: { role: { d, len } or { off } } } */
{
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
function times(n, city, asr = 'h', tz = 5) { // minutes from midnight
  const key = n + city + asr; if (memo.has(key)) return memo.get(key); const [lat, lng] = CITY[city], jd = 2461405.5 + n, la = rad(lat);
  const ha = (angle, dec) => deg(Math.acos(Math.max(-1, Math.min(1, (Math.sin(rad(angle)) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec)))))) / 15;
  const solve = (f, t) => { for (let i = 0; i < 4; i++) { const [dec, eq] = sun(jd + (t - tz) / 24); t = f(dec, 12 + tz - lng / 15 - eq); } return t * 60; }, k = asr === 's' ? 1 : 2;
  const r = { F: solve((d, m) => m - ha(-18, d), 5), S: solve((d, m) => m - ha(-.833, d), 6), Z: solve((d, m) => m, 12), A: solve((d, m) => m + ha(deg(Math.atan(1 / (k + Math.tan(Math.abs(la - d))))), d), 15), M: solve((d, m) => m + ha(-.833, d), 18), I: solve((d, m) => m + ha(-18, d), 19) };
  memo.set(key, r); return r;
}
/* a prayer block runs from the adhaan until you're back: the congregation, 15 to 20 minutes, and the walk. It rounds outward to 5 minutes */
function prayers(n, who) {
  const s = times(n, who.city, who.asr), fri = wday(n) === 4 && who.jum !== false, c = who.cong, t0 = who.typed || n, o = {};
  for (const k of ['F', 'Z', 'A', 'M', 'I']) {
    const J = fri && k === 'Z'; let j = s[k] + 15; if (k === 'M') j = s.M + 5; else if (c) j = k === 'Z' ? (J ? c.J : c.Z) : n === t0 ? c[k] : Math.round((s[k] + c[k] - times(t0, who.city, who.asr)[k]) / 5) * 5; // the mosque keeps its gap to the adhaan until you change it
    j = Math.max(j, s[k] + 5); const a = k === 'M' ? s.M : J ? j - 40 : Math.max(s[k], j - 15), len = J ? 30 : LEN[k];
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
  work(until, n, role, max = 1e9) { for (let i = 0, left = max; i < 8; i++) { let t = this.t; for (const f of this.f) if (f[0] <= t && f[1] > t) t = f[1]; const f = this.f.find(q => q[0] >= t && q[1] > q[0]), end = Math.min(until, f ? f[0] : 1e9), l = Math.min(left, f30(end - t)); if (l >= 30) { this.o.push({ a: t, b: t + l, n, k: 'work', role: role + (i || '') }); this.t = t + l; left -= l; } if (left < 30 || !f || f[1] >= until) return this; this.t = Math.max(this.t, f[1]); } return this; }
}
const kindOf = who => (who.owl ? (who.w === 'emp' ? 6 : 5) : who.w === 'emp' ? (who.p === 'home' ? 3 : 4) : who.p === 'home' ? 1 : 2);
const siteOn = (who, n) => who.p === 'site' || who.p === 'both' && (who.days || [0, 2]).includes(wday(n));
const TITLE = { 1: 'Own hours, at home', 2: 'Own hours, on site', 3: 'Fixed hours, at home', 4: 'Fixed hours, on site', 5: 'Night owl, own hours', 6: 'Night owl, fixed hours' };
const MSG = who => who.w === 'biz' ? 'People and messages' : who.w === 'emp' ? 'Messages and meetings' : 'Messages and small tasks';
const wakeOf = who => (who.owl && who.w !== 'emp' ? 630 : who.owl ? who.open[0] - (who.p === 'home' ? 0 : who.trip) - 60 : 0);

/* the evening of a Salah day. On short nights dinner comes before Isha */
function evening(D, P, sw, more) {
  if (P.M.a - D.t >= 15 && D.t < P.M.a) D.put(P.M.a - Math.max(D.t, 0), 'Your own time', 'life', 'own', { until: P.M.a, min: 15 });
  D.to(P.M.b).put(15, 'Evening dhikr', 'life', 'dhikr'); if (sw) D.put(60, 'Dinner with family', 'life', 'dinner', { min: 30 }); more?.();
  if (P.I.a - D.t >= 15) D.put(P.I.a - D.t, 'Family, a lecture or a side project', 'life', 'family', { until: P.I.a, min: 15 }); D.to(P.I.b); if (!sw) D.put(60, 'Dinner with family', 'life', 'dinner');
}
function salahHome(n, who, P) { // routine 1 with Salah: everything hangs on the prayers
  const D = new Fill(), add = (t, l, nm, k, role) => { if (l > 0) D.o.push({ a: t, b: t + l, n: nm, k, role }); return t + Math.max(0, l); }, biz = who.w === 'biz';
  const eve = sw => (sw ? P.I.b : P.I.b + 60) + 30 + 15, room60 = P.I.a - (P.M.b + 15) >= 60, night = sw => P.F.a + 1440 - eve(sw), short = night(false) < 420, sw = room60 && (who.short === 'short' || who.short !== 'usual' && short), nt = night(sw);
  let rest = Math.max(0, c5(420 - nt)); if (rest) rest = Math.min(90, Math.max(20, rest)); let t = add(P.F.b, 30, 'Quran and morning dhikr', 'life', 'quran'); if (who.bf === 'first') t = add(t, 30, 'Breakfast', 'life', 'bf');
  let a = P.Z.b; if (who.lunch !== 'before') a = add(a, 30, 'Lunch', 'life', 'lunch'); if (rest) a = add(a, rest, 'Rest', 'life', 'rest');
  const last = P.A.a - 15 - (who.lunch === 'before' ? 30 : 0), pm = Math.min(120, f30(last - a)); let left = 420 - 90 - pm;
  t = add(t, 90, 'Deep session 1', 'deep', 'd1'); if (P.Z.a - t >= 120) { if (who.bf !== 'first') t = add(t, 30, 'Breakfast', 'life', 'bf'); t = add(t, 90, biz ? MSG(who) : 'Deep session 2', biz ? 'work' : 'deep', 'd2'); left -= 90; }
  let L = Math.min(f30(P.Z.a - t - 15), Math.max(0, left)); if (L >= 30) { const one = Math.min(L, 120); t = add(t, 15, 'Break', 'life', 'brk'); t = add(t, one, MSG(who), 'work', 'msg'); L -= one; if (L >= 30 && P.Z.a - t - 15 >= 30) { t = add(t, 15, 'Break', 'life', 'brk2'); t = add(t, Math.min(L, f30(P.Z.a - t)), 'Other work', 'work', 'oth'); } }
  if (pm) { const two = pm >= 60 ? 30 : 0; a = add(a, pm - two, pm >= 60 ? 'Lighter work' : MSG(who), 'work', 'pm'); if (two) a = add(a, 30, who.w === 'biz' ? MSG(who) : 'Client messages', 'work', 'msg2'); }
  if (who.lunch === 'before') add(last, 30, 'Lunch', 'life', 'lunch'); D.o.push({ a: P.A.a - 15, b: P.A.a, n: 'Close the workday', k: 'life', role: 'close' }); D.t = P.A.b; evening(D, P, sw); D.put(30, 'Plan tomorrow', 'life', 'plan');
  return { o: D.o, sleep: [D.t + 15, P.F.a + 1440], sw, short, rest };
}
/* the other five, and all six without Salah, are filled with the same few moves */
function build(n, who) {
  const r = kindOf(who), S_ = who.salah, P = S_ ? prayers(n, who) : null, site = siteOn(who, n), wk = wday(n) > 4, trip = site ? who.trip : 0, [o0, o1] = who.open, wake = wakeOf(who); let q;
  if (wk) q = { o: [], sleep: null }; else if (r === 1 && S_) q = salahHome(n, who, P); else if (r === 5) q = owlOwn(n, who, P);
  else {
    const fix = S_ ? Object.values(P) : [], D = new Fill(fix), sw = S_ && (who.short === 'short' || who.short !== 'usual' && P.F.a + 1440 - (P.I.b + 105) < 420) && P.I.a - (P.M.b + 15) >= 60; let sleep = null, rest = 0, two = null;
    const own = r === 1, shop = r === 2 || (r === 4 || r === 3 || r === 6) && 0, msg = MSG(who), from = own ? 510 : o0, to_ = own ? 1005 : o1, leave = from - trip;
    if (S_) { D.to(P.F.b).put(30, 'Quran and morning dhikr', 'life', 'quran'); const night = P.F.a + 1440 - ((sw ? P.I.b : P.I.b + 60) + 45), need = Math.max(who.owl ? 60 : 0, c5(420 - night)), gap = leave - D.t - 30 - (r === 2 ? 90 : 0); rest = Math.min(need, 150, Math.floor(gap / 5) * 5); if (who.owl) rest = Math.floor(gap / 5) * 5; if (rest >= 30) D.put(rest, 'Sleep again', 'life', 'rest'); else rest = 0; }
    if (r === 1) { D.to(480).put(30, 'Breakfast', 'life', 'bf').put(90, 'Deep session 1', 'deep', 'd1').put(30, 'Break', 'life', 'brk').put(90, who.w === 'biz' ? msg : 'Deep session 2', who.w === 'biz' ? 'work' : 'deep', 'd2').put(30, msg, 'work', 'msg').put(45, 'Lunch', 'life', 'lunch').put(90, 'Lighter work', 'work', 'pm').put(15, 'Break', 'life', 'brk2').put(60, 'Lighter work', 'work', 'pm2').put(30, who.w === 'biz' ? msg : 'Client messages', 'work', 'msg2').put(15, 'Close the workday', 'life', 'close'); }
    else {
      const early = r === 2; if (!S_) D.to(leave - (early ? 120 : 30)); { let t = D.t; for (const f of D.f) if (f[0] <= t && f[1] > t) t = f[1]; const room = leave - t; D.put(early && room < 90 && room >= 75 ? 15 : 30, 'Breakfast', 'life', 'bf', { until: leave, min: 15 }); } // the part of the day before you leave. A short morning keeps its deep hour
      if (early) D.put(90, 'Deep session 1', 'deep', 'd1', { until: leave, min: 60 }); if (trip) { let g = leave; for (const p of fix) if (p.a < from && p.b > g) g = p.a - trip; D.to(g).put(trip, 'Travel', 'go', 'go1'); } D.to(from);
      const noon = S_ && P.Z.a < o1 - 60 ? Math.max(P.Z.b, from) : Math.min(750, o1 - 120), z0 = S_ && P.Z.a < o1 - 60 ? P.Z.a : noon; const lunch = () => D.to(noon).put(S_ ? 30 : 60, 'Lunch', 'life', 'lunch');
      if (r === 2) { D.work(z0, msg, 'msg'); lunch(); D.put(60, 'Quiet hour', 'deep', 'd2', { until: to_ - 15 }); D.work(to_ - 15, msg, 'pm'); }
      else if (r === 6) { D.work(z0, msg, 'msg'); lunch(); D.work(900, msg, 'pm'); D.to(900).put(90, 'Deep session', 'deep', 'd1', { until: to_ - 15, min: 60 }); D.work(to_ - 15, msg, 'pm2'); }
      else { D.put(90, 'Deep session 1', 'deep', 'd1', { until: z0, min: 60 }).put(15, 'Break', 'life', 'brk', { until: z0 }); D.work(z0, msg, 'msg'); lunch(); D.put(90, 'Deep session 2', 'deep', 'd2', { until: to_ - 15, min: 60 }).put(15, 'Break', 'life', 'brk2', { until: to_ - 45 }); D.work(to_ - 15, msg, 'pm'); }
      D.to(Math.min(to_ - 15, 1e9)).put(15, 'Close the workday', 'life', 'close'); if (trip) D.put(trip, 'Travel', 'go', 'go2'); // it waits when an adhaan would fall during the trip
    }
    if (S_) { const late = P.I.b + 90 <= 22.75 * 60; evening(D, P, sw, () => { if (r === 6 && !late) D.put(60, 'Your own projects', 'deep', 'd2', { until: P.I.a }); }); if (r === 6 && late) D.put(90, 'Your own projects', 'deep', 'd2'); D.put(30, 'Plan tomorrow', 'life', 'plan'); sleep = [D.t + 15, P.F.a + 1440]; }
    else if (r === 6) { D.put(60, 'Dinner', 'life', 'dinner').to(1260).put(90, 'Your own projects', 'deep', 'd2').put(30, 'Plan tomorrow', 'life', 'plan'); sleep = [D.t + 45, wake + 1440]; }
    q = { o: D.o, sleep, sw, rest };
  }
  let o = q.o; if (S_) { if (wk) { o = [{ a: P.F.b, b: P.F.b + 30, n: 'Quran and morning dhikr', k: 'life', role: 'quran' }, { a: P.M.b, b: P.M.b + 15, n: 'Evening dhikr', k: 'life', role: 'dhikr' }]; } const F = r === 5 ? prayers(n + 1, who).F : P.F; if (r === 5 && wk) { o[0].a = F.b + 1440; o[0].b = o[0].a + 30; } o = o.concat(['F', 'Z', 'A', 'M', 'I'].map(k => k === 'F' && r === 5 ? { ...F, a: F.a + 1440, b: F.b + 1440, at: F.at + 1440, k: 'pray', role: 'F' } : { ...P[k], k: 'pray', role: k })); }
  o = tune(o, who.adj || {}).sort((x, y) => x.a - y.a); const sum = f => o.filter(f).reduce((t, x) => t + x.b - x.a, 0);
  return { r, title: TITLE[r], o, P, sleep: q.sleep, sw: !!q.sw, rest: q.rest || 0, night: q.sleep ? q.sleep[1] - q.sleep[0] : 0, deep: sum(x => x.k === 'deep'), work: sum(x => x.k === 'deep' || x.k === 'work') };
}
function owlOwn(n, who, P) {
  if (!P) { const D = new Fill().to(630).put(30, 'Breakfast', 'life', 'bf').to(720).put(60, MSG(who), 'work', 'msg').put(120, 'Lighter work', 'work', 'pm').put(45, 'Lunch', 'life', 'lunch').put(30, 'Lighter work', 'work', 'pm2').put(30, who.w === 'biz' ? MSG(who) : 'Client messages', 'work', 'msg2'); D.put(1170 - D.t, 'Your own time', 'life', 'own').put(60, 'Dinner', 'life', 'dinner').put(90, 'Deep session 1', 'deep', 'd1').put(30, 'Break', 'life', 'brk').put(90, who.w === 'biz' ? 'Other work' : 'Deep session 2', who.w === 'biz' ? 'work' : 'deep', 'd2').put(30, 'Plan tomorrow', 'life', 'plan'); return { o: D.o, sleep: [1530, 630 + 1440] }; }
  const F = prayers(n + 1, who).F, D = new Fill([P.Z, P.A, P.M, P.I]).to(630).put(30, 'Breakfast', 'life', 'bf'); D.work(P.Z.a, MSG(who), 'msg', 120); D.to(P.Z.b).put(30, 'Lunch', 'life', 'lunch'); const pm = Math.min(180, f30(P.A.a - D.t)), two = pm >= 60 ? 30 : 0; D.work(P.A.a, 'Lighter work', 'pm', pm - two); if (two) D.put(30, who.w === 'biz' ? MSG(who) : 'Client messages', 'work', 'msg2', { until: P.A.a }); D.to(P.A.b);
  evening(D, P, P.I.a - (P.M.b + 15) >= 60); if (P.I.a - (P.M.b + 15) < 60) D.o.find(x => x.role === 'dinner').b -= 0;
  D.put(90, 'Deep session 1', 'deep', 'd1').put(30, 'Break', 'life', 'brk').put(90, who.w === 'biz' ? 'Other work' : 'Deep session 2', who.w === 'biz' ? 'work' : 'deep', 'd2').put(30, 'Plan tomorrow', 'life', 'plan');
  const s = D.t + 15, q = F.b + 1440; D.o.push({ a: q, b: q + 30, n: 'Quran and morning dhikr', k: 'life', role: 'quran' }); return { o: D.o, sleep: [s, 630 + 1440], split: [[s, F.a + 1440], [q + 30, 630 + 1440]] };
}
/* "every day like this": a changed box keeps its distance to where the rules would put it, and the rest makes room */
function tune(o, adj) {
  if (!Object.keys(adj).length) return o; const hold = o.filter(x => x.k === 'pray'), hit = (x, l) => l.some(y => x.a < y.b && x.b > y.a), rest = [];
  for (const x of o) { const d = adj[x.role]; if (x.k === 'pray') continue; if (!d) { rest.push(x); continue; } if (d.off) continue; const y = { ...x, a: x.a + (d.d || 0) }; y.b = y.a + (d.len || x.b - x.a); if (hit(y, hold)) { rest.push(x); continue; } hold.push(y); }
  rest.sort((x, y) => x.a - y.a); for (const x of rest) { const w = x.k === 'deep' || x.k === 'work', len = x.b - x.a; let a = x.a, ok = false; for (let i = 0; i < 12; i++) { const c = hold.find(y => a < y.b && a + 5 > y.a); if (c) { a = c.b; continue; } const nx = Math.min(...hold.filter(y => y.a >= a).map(y => y.a), 1e9), l = Math.min(len, w ? f30(nx - a) : nx - a); if (l >= (w ? 30 : Math.min(len, 10))) { hold.push({ ...x, a, b: a + l }); ok = true; } break; } if (!ok) continue; }
  return hold;
}
/* the hour a page begins: midnight, the hour a night owl wakes, or the hour of the year's earliest Fajr */
function pageStart(who) { if (!who) return 0; if (who.owl && who.w !== 'emp') return 10; if (who.salah) { let m = 1e9; for (let n = 1; n < 366; n += 3) m = Math.min(m, times(n, who.city, who.asr).F); return Math.floor(m / 60); } return who.owl ? Math.floor(wakeOf(who) / 60) : 0; }
const fresh = () => ({ w: '', p: '', days: [0, 2], open: [540, 1020], trip: 45, owl: null, salah: null, city: 'Lahore', asr: 'h', cong: null, typed: 0, walk: 5, jum: true, bf: 'between', lunch: 'after', short: 'auto', adj: {} });
globalThis.Routine = { times, prayers, build, kindOf, pageStart, fresh, wday, CITY, NAME, TITLE, siteOn };
}
