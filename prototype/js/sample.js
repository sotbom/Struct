/* ---------- sample data ---------- */
const HUES = { blue: '#1f65a8', plum: '#9a4795', teal: '#0b7270', ochre: '#8a5a00', indigo: '#5f59c2', pink: '#b0346b', green: '#3d6e2c', slate: '#566a7a' };
const TASKS = [
  { id: 'prop', n: 'Client proposal', c: 'blue', deep: 1 }, { id: 'web', n: 'Website plan', c: 'plum', deep: 1 }, { id: 'form', n: 'Order form test', c: 'teal', deep: 0 },
  { id: 'calls', n: 'Client calls', c: 'ochre', deep: 0 }, { id: 'small', n: 'Small tasks', c: 'green', deep: 0 }, { id: 'inv', n: 'Invoices', c: 'pink', deep: 0 }, { id: 'read', n: 'Read a hard book', c: 'indigo', deep: 1 },
  { id: 'lunch', n: 'Lunch', rest: 1 }, { id: 'break', n: 'Break', rest: 1 }];
const task = id => TASKS.find(t => t.id === id), hue = t => t?.c ? HUES[t.c] : 'transparent';
const hueB = b => b.c ? HUES[b.c] : hue(task(b.t)); // a box from a routine has its own color until you give it a task
const kind = b => { if (b.k === 'pray') return 'pray'; if (b.t === 'away') return 'rest'; const t = task(b.t); if (!t && b.role) return b.k === 'life' || b.k === 'go' ? 'rest' : b.deep ? 'deep' : 'shallow'; return !t ? 'none' : t.rest ? 'rest' : b.deep ? 'deep' : 'shallow'; };
let uid = 0;
const box = (s, e, t, deep) => ({ id: 'b' + ++uid, s: r5(s), e: r5(e), t, deep: deep ?? task(t)?.deep ?? 0 });
const sample = () => [box(9, 11, 'prop'), box(11, 11.5, 'break'), box(11.5, 12, 'small'), box(12, 13, 'web'), box(13, 14, 'lunch'), box(14, 15, 'calls'), box(15, 16.5, 'form'), box(16.5, 17, 'inv')];
const FIN = 17.5, WORK = [9, 18];
const HIST = [[9, 11, 'prop'], [11, 11.5, 'break'], [11.5, 12, null, 'Urgent request'], [12, 13, 'web'], [13, 14, 'lunch'], [14, 15, 'calls'], [15, 16, 'form'], [16, 16.5, null, ''], [16.5, 17, 'inv']];
const LINES = { 9: 'Pricing table still needs the shipping cost.', 11.5: 'A client needed a quote today.', 12: 'Page list is settled. The home page text comes next.', 15: 'Works on the phone. Check it on the PC.' };
/* days are numbered through 2027: 1 is 1 January, a Friday, and 365 is 31 December. Every day has its own boxes. S.boxes is the
   day being looked at, and every screen but the page looks at today. S.done holds the deep hours of the days that have passed */
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], M0 = ML.map((_, i) => ML.slice(0, i).reduce((a, b) => a + b, 0));
const doy = (m, d) => M0[m] + d, dm = n => { if (n < 1) return n > -31 ? [n + 31, 11] : n > -61 ? [n + 61, 10] : [n + 92, 9]; let m = 11; while (M0[m] >= n) m--; return [n - M0[m], m]; }, dnum = n => dm(n)[0], dname = n => `${dnum(n)} ${MN[dm(n)[1]]}`, wd = n => ((n + 3) % 7 + 7) % 7, weekOf = n => n - wd(n), weekName = w => `${dm(w)[1] === dm(w + 6)[1] ? dnum(w) : dname(w)} to ${dname(w + 6)}`;
let TODAY = 7; const LATER = doy(4, 27), AHEAD = [[0, 1, 2, 4], [0, 2, 3], [1, 3], [2]];
const early = (i, j) => Object.assign(box(9, 10.5, (i + j) % 2 ? 'web' : 'prop', 1), { ahead: 1 });
const offDay = n => FIXED.some(e => e[5] && n >= doy(e[2], e[3]) && n < doy(e[2], e[3]) + e[4]);
function month() {
  const m = {}, w0 = weekOf(TODAY); for (let d = 1; d <= 365; d++) { const w = wd(d); m[d] = w > 4 || d === 1 || offDay(d) || d > w0 + 6 ? [] : [box(9, 10.5, 'prop'), box(10.5, 11.5, 'web'), box(11.5, 12, 'small'), box(13, 14, 'lunch'), box(14, 15 + w % 2, w % 2 ? 'form' : 'calls'), ...(w % 3 ? [] : [box(16 + 1 / 12, 16 + 7 / 12, 'inv')])]; }
  m[TODAY] = sample(); m[w0 + 5] = [box(10, 11, 'small')]; AHEAD.forEach((a, i) => a.forEach(j => m[w0 + 7 + i * 7 + j].push(early(i, j)))); m[w0 + 8].push(box(14 + 35 / 60, 16 + 5 / 60, 'calls')); m[w0 + 9].push(box(11, 12, 'form')); m[w0 + 25].push(Object.assign(box(9, 10.5, 'read', 1), { ahead: 1 })); return m;
}
function past() { // sample deep hours. The three days before today match the Hours screen
  const o = {}, w0 = weekOf(TODAY), free = offDay; for (let n = 4; n < w0; n++) { if (free(n)) continue; const q = (n * 37 + n % 5 * 3) % 11; if (wd(n) > 4) { if (n % 17 === 0) o[n] = { indigo: 1 }; continue; } if (q > 1) o[n] = { blue: q > 6 ? 1.5 : q > 3 ? 1 : .5, plum: q > 8 ? 1.5 : q > 4 ? .5 : 0, indigo: n % 6 === 0 ? .5 : 0 }; }
  for (let n = -60; n < 1; n++) { const q = (-n * 29 + (-n) % 6 * 5) % 11; if (n === -6 || n > -3 || wd(n) > 4) { if (wd(n) === 5 && -n % 3 === 0) o[n] = { indigo: 1 }; continue; } if (q > 2) o[n] = { blue: q > 6 ? 1.5 : 1, plum: q > 8 ? 1 : q > 4 ? .5 : 0, indigo: n % 7 === 0 ? .5 : 0 }; } // November and December before it, for the comparisons
  Object.assign(o, { [-3]: { blue: 1.5 }, [-2]: { blue: 1.5, plum: .5 }, [-1]: { blue: 1.5, plum: 1 }, 0: { blue: 1, indigo: .5 } }); o[w0] = { blue: 1.5, plum: 1 }; o[w0 + 1] = { blue: 1.5 }; o[w0 + 2] = { blue: 2, plum: 1 }; return o;
}
const S = { day: TODAY, week: 4, mon: 0, sets: { pk: 1, is: 1, in: 1 }, events: [], done: {}, at: null, arm: false, whole: false, plan: {}, threads: false, get boxes() { return this.plan[this.day]; }, set boxes(v) { this.plan[this.day] = v; }, tab: 'today', sub: { today: 'plan', week: 'plan', month: 'plan', stats: 'compare', goals: 'season' }, cmp: 'week', rw: 4, rm: 0, since: -60, now: 14.5, acts: [], lines: { ...LINES }, notes: [], todos: [], show: [1, 0, 0, 0], draft: { n: '', imp: 0, urg: 0 }, tby: 'q', tdone: false, hold: null, nk: null, who: null, mine: {}, tour: -1, share: [3, 2, 1] };
const history = upto => HIST.filter(h => h[0] < upto).map(([s, e, t, n]) => ({ s, e: Math.min(e, upto), t, n, deep: task(t)?.deep || 0 }));
const cur = () => S.boxes.find(b => S.now >= b.s && S.now < b.e), sortB = () => S.boxes.sort((a, b) => a.s - b.s);
const least = b => b?.k === 'life' || b?.k === 'go' ? 1 / 12 : .5; // a break, a meal or a trip that a routine placed can be any 5 minutes long
const free = (s, e, not) => s >= dayFrom() && e <= dayFrom() + 24 && e - s > least(not) - 1e-6 && !S.boxes.some(b => b !== not && s < b.e - 1e-6 && e > b.s + 1e-6);
const total = f => S.boxes.filter(f).reduce((a, b) => a + b.e - b.s, 0);
const nameOf = b => b.n && b.n + (b.part ? ', the rest' : '') || (task(b.t) ? task(b.t).n + (b.part ? ', the rest' : '') : 'No job yet');
