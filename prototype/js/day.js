/* ---------- a routine becomes boxes: the answers in, four weeks of ready days out ---------- */
/* S.who holds the answers (see Routine.fresh in routine.js), or null when nobody asked for a routine. A box from a routine has a role
   ('d1', 'msg', 'lunch', 'F'…), a kind k ('deep', 'work', 'life', 'go', 'pray'), its own name n and its own color c. Choosing a task for it drops all four */
const ROLEC = { d1: 'blue', d2: 'plum', msg: 'ochre', msg2: 'ochre', pm: 'teal', oth: 'green' };
const roleBox = x => ({ ...box(x.a / 60, x.b / 60, null, x.k === 'deep' ? 1 : 0), n: x.n, role: x.role, k: x.k, ...(x.k === 'deep' || x.k === 'work' ? { c: ROLEC[x.role] || ROLEC[x.role.replace(/\d$/, '')] || 'green' } : {}), ...(x.k === 'pray' ? { fix: 1, at: x.at / 60, key: x.key } : {}) });
const readyDay = (n, who = S.who) => Routine.build(n, who).o.map(roleBox);
/* fills the days from `from` on. A day the person has changed (S.mine[n]) is never written over. Returns a way back */
function useRoutine(who, from = TODAY, days = 28) {
  const was = { who: S.who, plan: { ...S.plan }, mine: { ...S.mine } }; S.who = who; S.mine ??= {};
  for (let n = from; n < Math.min(366, from + days); n++) if (!S.mine[n]) S.plan[n] = readyDay(n, who);
  return () => { S.who = was.who; S.plan = was.plan; S.mine = was.mine; };
}
