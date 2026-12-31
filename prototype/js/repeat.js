/* ---------- days that come back ----------
   S.rep = { days: [0 to 6, Monday first], from, until: null or the last day, boxes: [{ s, e, t, deep, n, k, role }] }
   A day that repeats gets its boxes the moment somebody looks at it, and the prayers stand around them as on any other day. A day the person planned or
   changed is theirs: nothing here writes over it. It is kept on the phone together with the tasks it needs, because a schedule that is forgotten is none */
S.rep = null;
const Repeat = globalThis.Repeat = (() => {
const on = (n, r = S.rep) => !!r && typeof own !== 'undefined' && own && n >= Math.max(TODAY, r.from) && (r.until == null || n <= r.until) && r.days.includes(wd(n));
const boxes = r => r.boxes.map(({ s, e, t, deep, n, k, role, c }) => ({ ...box(s, e, t, deep), ...(role ? { n, k, role } : {}), ...(c ? { c } : {}) }));
const day = (n, r = S.rep, who = S.who) => around(on(n, r) ? boxes(r) : [], n, who); // the whole day, prayers included
const plain = l => l.filter(b => b.k !== 'pray'), sig = l => plain(l).map(b => [b.s.toFixed(2), b.e.toFixed(2), b.t || b.n, +!!b.deep].join()).sort().join('|');
const mine_ = (n, r = S.rep) => { const l = plain(S.plan[n]); return l.length > 0 && !(on(n, r) && sig(l) === sig(day(n, r))); }; // planned or changed by the person
/* what a day has, as it was before the prayers moved it */
const take = n => around(S.plan[n], n, null).filter(b => b.t || b.role).map(b => ({ s: b.s, e: b.e, t: b.t, deep: +!!b.deep, ...(b.role ? { n: b.n, k: b.k, role: b.role } : {}), ...(b.c ? { c: b.c } : {}) }));
/* a new schedule, or none. Days that only had the old one get the new one. The others stay, and so does the day it was made from. Returns the way back, with how many days kept their own plan */
function set(r, from) {
  const old = S.rep, was = { ...S.plan }, l = daysFrom(TODAY).filter(n => n !== from && n !== old?.from), theirs = new Set(l.filter(n => mine_(n, old))); S.rep = r; let kept = 0;
  for (const n of l) theirs.has(n) ? on(n) && kept++ : S.plan[n] = day(n); keep(); const back = () => { S.rep = old; S.plan = was; keep(); }; back.kept = kept; return back;
}
function keep() {
  if (typeof own === 'undefined' || !own || !live) return; const r = S.rep; if (!r) return store('dw-rep', ''); const ids = new Set(r.boxes.map(b => b.t)); store('dw-rep', JSON.stringify({ ...r, tasks: TASKS.filter(t => ids.has(t.id)) }));
}
/* read back when the app opens, before anything is drawn */
function read() {
  S.rep = null; let q = null; try { q = JSON.parse(store('dw-rep') || 'null'); } catch {} if (!q?.boxes?.length || !q.days?.length || q.until != null && q.until < TODAY) return; const { tasks = [], ...r } = q;
  for (const t of tasks) { const m = /^t(\d+)$/.exec(t.id); if (m) uid = Math.max(uid, +m[1]); if (!task(t.id)) t.rest ? TASKS.splice(TASKS.findIndex(x => x.rest), 0, t) : TASKS.splice(TASKS.findIndex(x => x.rest && !x.mine), 0, t); } S.rep = r; for (const n of daysFrom(TODAY)) if (!plain(S.plan[n]).length) S.plan[n] = day(n);
}
addEventListener('pagehide', () => { if (S.rep && typeof stash !== 'undefined' && !stash && !Story.on) keep(); }); // a task's color or name may have changed since
const words = (r = S.rep) => !r ? 'None yet' : r.days.length === 7 ? 'Every day' : r.days.join('') === '01234' ? 'Every workday' : r.days.map(d => DN[d]).join(', ');
return { on, day, set, take, read, keep, mine: mine_, words };
})();
