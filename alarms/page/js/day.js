/* ---------- a routine becomes boxes: the answers in, four weeks of ready days out ---------- */
/* S.who holds the answers (see Routine.fresh in routine.js), or null when nobody asked for a routine. A box from a routine has a role
   ('d1', 'msg', 'lunch', 'F'…), a kind k ('deep', 'work', 'life', 'go', 'pray'), its own name n and its own color c. Choosing a task for it drops all four */
const colorOf = x => x.k === 'deep' ? (x.role === 'd2' ? 'plum' : 'blue') : /essages/.test(x.n) ? 'ochre' : x.n === 'Other work' ? 'green' : 'teal'; // one name, one color
const roleBox = x => ({ ...box(x.a / 60, x.b / 60, null, x.k === 'deep' ? 1 : 0), n: x.n, role: x.role, k: x.k, ...(x.k === 'deep' || x.k === 'work' ? { c: colorOf(x) } : {}), ...(x.k === 'pray' ? { fix: 1, at: x.at / 60, key: x.key } : {}) });
const unrole = b => { for (const k of ['n', 'role', 'k', 'c']) delete b[k]; };
const readyDay = (n, who = S.who) => Routine.build(n, who).o.map(roleBox);
/* One day anew. A box that stays keeps its id, so on the page it glides to its new place. What the person put there stays: a deep block booked
   ahead takes the place of the nearest session, and the rest finds room around it */
function dayAnew(n, who = S.who) {
  const was = S.plan[n], own = was.filter(b => !b.role), ids = new Map(was.filter(b => b.role).map(b => [b.role, b.id])); let o = Routine.build(n, who).o;
  if (own.length) { const kept = own.map(b => ({ a: Math.round(b.s * 60), b: Math.round(b.e * 60) })); for (const b of own) if (b.deep) { const d = o.filter(x => x.k === 'deep').sort((x, y) => Math.abs(x.a - b.s * 60) - Math.abs(y.a - b.s * 60))[0]; o = o.filter(x => x !== d); } o = Routine.tune(o.filter(x => x.k !== 'pray' || !kept.some(y => x.a < y.b && x.b > y.a)), {}, kept).sort((x, y) => x.a - y.a); }
  S.plan[n] = [...own, ...o.map(x => { const b = roleBox(x); if (ids.has(x.role)) b.id = ids.get(x.role); return b; })];
}
/* a day the person planned: its own boxes, and not only deep blocks booked ahead */
const dayPlanned = n => !!S.mine[n] || S.plan[n].some(b => !b.role && !b.ahead && b.k !== 'pray') && !S.plan[n].some(b => b.role);
/* fills the days from `from` on. A day the person has changed (S.mine[n]) is never written over. With keep, a day that already has a plan
   stays too. Returns a way back */
function useRoutine(who, from = TODAY, days = 28, keep) {
  const was = { who: S.who, plan: { ...S.plan }, mine: { ...S.mine } }; if (!keep) delete who.ask; if (S.who && Routine.kindOf(S.who) !== Routine.kindOf(who)) who.adj = {}; /* new answers make a new suggestion, and changes belong to the routine they were made in */ S.who = who; S.mine ??= {};
  for (let n = from; n < from + days; n++) if (keep ? !dayPlanned(n) : !S.mine[n]) keep ? dayAnew(n, who) : S.plan[n] = readyDay(n, who);
  globalThis.routineSeen?.(); return () => { S.who = was.who; S.plan = was.plan; S.mine = was.mine; globalThis.routineSeen?.(); };
}
