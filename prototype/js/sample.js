/* ---------- sample data ---------- */
const HUES = { blue: '#1f65a8', plum: '#9a4795', teal: '#0b7270', ochre: '#8a5a00', indigo: '#5f59c2', pink: '#b0346b', green: '#3d6e2c', navy: '#25477d', wine: '#82204a', violet: '#6f3796', brown: '#6b4424', slate: '#566a7a' }; // white words read on every one, and none comes near the orange of now
/* The app comes with general tasks only: two kinds of work, a meal and a break. Everything else is the person's own. The sample has made-up work of
   its own, and it is on the screen only while you look at the sample or an example */
const GENERAL = () => [{ id: 'small', n: 'Small tasks', c: 'green', deep: 0 }, { id: 'read', n: 'Read a hard book', c: 'indigo', deep: 1 }], RESTS = () => [{ id: 'lunch', n: 'Lunch', rest: 1 }, { id: 'dinner', n: 'Dinner', rest: 1 }, { id: 'break', n: 'Break', rest: 1 }];
const sampleTasks = () => { const [small, read] = GENERAL(); return [{ id: 'prop', n: 'Client proposal', c: 'blue', deep: 1 }, { id: 'web', n: 'Website plan', c: 'plum', deep: 1 }, { id: 'form', n: 'Order form test', c: 'teal', deep: 0 }, { id: 'calls', n: 'Client calls', c: 'ochre', deep: 0 }, small, { id: 'inv', n: 'Invoices', c: 'pink', deep: 0 }, read, ...RESTS()]; };
const sampleGoals = () => [{ n: 'Two steady clients', t: 'prop', why: 'Income I don’t have to chase every month', ms: ['Write the proposal', 'Send it to three firms', 'Hold two calls', 'Agree on terms', 'Sign one client'], done: 2 },
  { n: 'New website live', t: 'web', why: 'People can find me and see the work', ms: ['Plan the pages', 'Write the text', 'Build it', 'Put it online'], done: 1 },
  { n: 'Read six hard books', t: 'read', why: 'My focus gets stronger', ms: ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5', 'Book 6'], done: 1 }];
let TASKS = sampleTasks(), GOALS = sampleGoals(), ACT = [], HOLD = []; // ACT and HOLD: the projects that are active, and the ones that wait. Each is a name and the task that counts toward it
const sampleWork = () => { TASKS = sampleTasks(); GOALS = sampleGoals(); ACT = [['Client proposal', 'prop'], ['Website plan', 'web'], ['Order form', 'form']]; HOLD = [['Price list as a PDF', 'calls'], ['Reading notes', 'read'], ['Portfolio photos', 'inv']]; S.share = [3, 2, 1]; S.habits = ['Read 20 pages', 'Walk for 30 minutes', 'Phone out of the bedroom']; };
/* a person's own list starts with the general tasks alone, and what they add stays while the app is open. Nothing of the plan is saved yet */
const ownWork = () => { TASKS = [...GENERAL(), ...RESTS()]; GOALS = []; ACT = []; HOLD = []; S.share = []; S.habits = []; };
const addTask = (n, c, deep = 0) => { const t = { id: 't' + ++uid, n, c: c || freeHue(), deep, mine: 1 }; TASKS.splice(TASKS.findIndex(q => q.rest), 0, t); return t; };
const freeHue = () => { const uses = k => TASKS.filter(t => t.c === k).length, l = Object.keys(HUES), few = Math.min(...l.map(uses)), o = l.filter(k => uses(k) === few); return o.find(k => !S.who?.w || !['blue', 'plum', 'teal', 'ochre'].includes(k)) || o[0]; }; // the routine's own boxes have four colors, so those come last
/* a meal goes by the hour a box starts: Lunch by day, Dinner from 17:00 on and through the night */
const mealAt = s => { const h = (s % 24 + 24) % 24; return h >= 17 || h < 4 ? 'dinner' : 'lunch'; }, tasksAt = s => TASKS.filter(t => !['lunch', 'dinner', 'bf'].includes(t.id) || t.id === mealAt(s) || t.id === 'bf' && s < 12);
const task = id => TASKS.find(t => t.id === id), hue = t => t?.c ? HUES[t.c] : 'transparent';
const taskOf = b => task(b.t) || b.role && TASKS.find(t => t.n === b.n), hueB = b => { const t = taskOf(b), c = !t && (S.tint[b.n] || b.c); return c ? HUES[c] : hue(t); }; // a box from a routine has its own color, or the one you gave its name, until you give it a task. One that is called the same as a task goes with that task
const kind = b => { if (b.k === 'pray') return 'pray'; if (b.t === 'away') return 'rest'; const t = task(b.t); if (!t && b.role) return b.k === 'life' || b.k === 'go' ? 'rest' : b.deep ? 'deep' : 'shallow'; return !t ? 'none' : t.rest ? 'rest' : b.deep ? 'deep' : 'shallow'; };
let uid = 0;
const box = (s, e, t, deep) => ({ id: 'b' + ++uid, s: r5(s), e: r5(e), t, deep: deep ?? task(t)?.deep ?? 0 });
const sample = () => [box(9, 11, 'prop'), box(11, 11.5, 'break'), box(11.5, 12, 'small'), box(12, 13, 'web'), box(13, 14, 'lunch'), box(14, 15, 'calls'), box(15, 16.5, 'form'), box(16.5, 17, 'inv')];
const FIN = 17.5, WORK = [9, 18];
/* "Fill my day": the routine's boxes, or deep work first and then the rest, out of the person's own tasks. Hours that have passed stay empty */
const fillPlan = n => {
  if (!own) return sample(); if (S.who?.w && !S.who.self) return readyDay(n, S.who).filter(b => b.k !== 'pray' && (n !== TODAY || b.s >= S.now - 1e-6));
  const l = TASKS.filter(t => t.mine), d = l.filter(t => t.deep).map(t => t.id), s = l.filter(t => !t.deep).map(t => t.id), day = [box(9, 10.5, d[0] || 'read'), box(10.5, 11, 'break'), ...(d.length ? [box(11, 12.5, d[1] || d[0])] : []), box(12.5, 13.5, 'lunch'), box(13.5, 14.5, s[0] || 'small'), ...(s[1] ? [box(14.5, 15.5, s[1])] : [])];
  return day.filter(b => n !== TODAY || b.s >= S.now - 1e-6);
};
const HIST = [[9, 11, 'prop'], [11, 11.5, 'break'], [11.5, 12, null, 'Urgent request'], [12, 13, 'web'], [13, 14, 'lunch'], [14, 15, 'calls'], [15, 16, 'form'], [16, 16.5, null, ''], [16.5, 17, 'inv']];
const LINES = { 9: 'Pricing table still needs the shipping cost.', 11.5: 'A client needed a quote today.', 12: 'Page list is settled. The home page text comes next.', 15: 'Works on the phone. Check it on the PC.' };
/* Every day has its own boxes. S.boxes is the day being looked at, and every screen but the page looks at today. S.done holds the deep hours of the
   days that have passed, by task. The sample is laid around whatever today is: the week it falls in, two months before it, and four weeks after */
let TODAY = deviceDay()[0]; const AHEAD = [[0, 1, 2, 4], [0, 2, 3], [1, 3], [2]];
const early = (i, j) => Object.assign(box(9, 10.5, (i + j) % 2 ? 'web' : 'prop', 1), { ahead: 1 });
const offDay = n => fixedOn(n).some(e => e.off);
const sinceOf = long => TODAY - (long ? 177 : 67); // the first day of the sample's records. An example shows six months of them
function month(long) {
  const m = {}, w0 = weekOf(TODAY), add = (n, b) => (m[n] ??= []).push(b); for (let d = weekOf(sinceOf(long)); d <= w0 + 6; d++) { const w = wd(d); m[d] = w > 4 || dm(d)[0] === 1 && dm(d)[1] === 0 || offDay(d) ? [] : [box(9, 10.5, 'prop'), box(10.5, 11.5, 'web'), box(11.5, 12, 'small'), box(13, 14, 'lunch'), box(14, 15 + w % 2, w % 2 ? 'form' : 'calls'), ...(w % 3 ? [] : [box(16 + 1 / 12, 16 + 7 / 12, 'inv')])]; }
  if (TODAY !== w0 + 5) m[w0 + 5] = [box(10, 11, 'small')]; m[TODAY] = sample(); AHEAD.forEach((a, i) => a.forEach(j => add(w0 + 7 + i * 7 + j, early(i, j)))); add(w0 + 8, box(14 + 35 / 60, 16 + 5 / 60, 'calls')); add(w0 + 9, box(11, 12, 'form')); add(w0 + 25, Object.assign(box(9, 10.5, 'read', 1), { ahead: 1 })); return m;
}
function past(long) { // sample deep hours, worked out for a week that began on day 4 (or 116 for the long one) and moved to the week we are in
  const o = {}, w0 = long ? 116 : 4, k = weekOf(TODAY) - w0, free = n => offDay(n + k); for (let n = 4; n < w0; n++) { if (free(n)) continue; const q = (n * 37 + n % 5 * 3) % 11; if (wd(n) > 4) { if (n % 17 === 0) o[n] = { read: 1 }; continue; } if (q > 1) o[n] = { prop: q > 6 ? 1.5 : q > 3 ? 1 : .5, web: q > 8 ? 1.5 : q > 4 ? .5 : 0, read: n % 6 === 0 ? .5 : 0 }; }
  for (let n = -60; n < 1; n++) { const q = (-n * 29 + (-n) % 6 * 5) % 11; if (n > -3 || free(n) || wd(n) > 4) { if (wd(n) === 5 && -n % 3 === 0) o[n] = { read: 1 }; continue; } if (q > 2) o[n] = { prop: q > 6 ? 1.5 : 1, web: q > 8 ? 1 : q > 4 ? .5 : 0, read: n % 7 === 0 ? .5 : 0 }; }
  Object.assign(o, { [-3]: { prop: 1.5 }, [-2]: { prop: 1.5, web: .5 }, [-1]: { prop: 1.5, web: 1 }, 0: { prop: 1, read: .5 } }); o[w0] = { prop: 1.5, web: 1 }; o[w0 + 1] = { prop: 1.5 }; o[w0 + 2] = { prop: 2, web: 1 }; return Object.fromEntries(Object.entries(o).map(([n, v]) => [+n + k, v]).filter(([n]) => n < TODAY));
}
const S = { day: TODAY, week: weekOf(TODAY), mon: 0, sets: { pk: 1, is: 1, in: 1 }, events: [], hol: {}, done: {}, log: {}, at: null, arm: false, whole: false, get plan() { return this.plan_; }, set plan(v) { this.plan_ = plansOf(v); }, threads: false, get boxes() { return this.plan[this.day]; }, set boxes(v) { this.plan[this.day] = v; }, tab: 'today', sub: { today: 'plan', week: 'plan', month: 'plan', stats: 'compare', goals: 'season' }, cmp: 'week', rw: 4, rm: 0, since: -60, now: 14.5, acts: [], lines: { ...LINES }, notes: [], todos: [], show: [1, 0, 0, 0], draft: { n: '', imp: 0, urg: 0 }, tby: 'q', tdone: false, hold: null, nk: null, who: null, mine: {}, tint: {}, tour: -1, share: [3, 2, 1] };
S.plan = {};
const history = upto => HIST.filter(h => h[0] < upto).map(([s, e, t, n]) => ({ s, e: Math.min(e, upto), t, n, deep: task(t)?.deep || 0 }));
const cur = () => S.boxes.find(b => S.now >= b.s && S.now < b.e), sortB = () => S.boxes.sort((a, b) => a.s - b.s);
const least = b => b?.k === 'life' || b?.k === 'go' ? 1 / 12 : .5; // a break, a meal or a trip that a routine placed can be any 5 minutes long
const free = (s, e, not) => s >= dayFrom() && e <= dayFrom() + 24 && e - s > least(not) - 1e-6 && !S.boxes.some(b => b !== not && s < b.e - 1e-6 && e > b.s + 1e-6);
const total = f => S.boxes.filter(f).reduce((a, b) => a + b.e - b.s, 0);
const nameOf = b => b.n && b.n + (b.part ? ', the rest' : '') || (task(b.t) ? task(b.t).n + (b.part ? ', the rest' : '') : 'No job yet');
