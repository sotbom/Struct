/* ---------- alarms: the rules, without any drawing ----------
   A phone's alarm knows one thing, its time. These know four more: what they are for, what they hang on, when it is too late, and whether it's done already.

   An alarm: { id, n, k, on, at: [spot], days: [0..6] or [], date, loud, list: [words], did: { day: [which] }, off: { day: 1 }, put: { i, day, t } }
     k      what it's for: wake (get up), ready (get ready for something), do (an errand), habit
     at     when. One spot, or several for a habit
     days   Monday is 0. Empty means once, on the day `date`
     loud   an errand or a habit that may ring in deep work too
   A spot: { a, t, d, n, e }
     a      clock (t: minutes after midnight), F Z A M I (when that Salah begins), J (the congregation of Jumu'ah), rise, set, third (the last third of the night),
            up (when your day begins), bed (when you go to sleep), box (n: its name, e: 1 for its end), free (your next break after minute t)
     d      minutes before (-) or after (+)      e with a Salah: once its time set aside is over

   Every time here is one number: minutes from the midnight that begins day 0. Days are the app's own. Everything it needs to know about the day comes from a
   context C: { loud: nothing waits for deep work, salah, times(n), jumuah(n), sun(n), boxes(n), sleep(n) }, so the phone can work it out alone, with the app closed */
const Alarms = (() => {
const DAY = 1440, wd_ = n => ((n + 3) % 7 + 7) % 7, KEYS = ['F', 'Z', 'A', 'M', 'I'], NAMES = { F: 'Fajr', Z: 'Zuhr', A: 'Asr', M: 'Maghrib', I: 'Isha' };
const up1 = m => Math.ceil(m - 1e-6);

/* ---------- when ---------- */
/* one spot on day n, as a moment. null when that day doesn't have it: no Jumu'ah on a Monday, no box with that name */
function place(s, n, C) {
  const T = C.salah ? C.times(n) : null, d = s.d || 0, o = n * DAY; let m = null;
  if (s.a === 'clock') m = s.t; else if (KEYS.includes(s.a)) { const b = s.e && C.boxes(n).find(b => b.key === s.a); m = b ? b.e - o : T && up1(T[s.a]) + (s.e ? 20 : 0); } else if (s.a === 'J') m = C.salah && wd_(n) === 4 ? C.jumuah(n) : null; else if (s.a === 'rise' || s.a === 'set') m = up1(C.sun(n)[s.a]);
  else if (s.a === 'third') { const S = C.sun(n - 1), e = C.salah ? T.F : C.sun(n).rise - 90, b = S.set - DAY; m = up1(e - (e - b) / 3); } // the night runs from sunset to Fajr
  else if (s.a === 'up' || s.a === 'bed') m = C.sleep(n)[s.a]; else if (s.a === 'box') { const b = C.boxes(n).find(b => b.n === s.n); m = b ? (s.e ? b.e : b.s) - o : null; }
  else if (s.a === 'free') { const b = C.boxes(n).find(b => b.rest && b.e - o > s.t + 5 && b.k !== 'pray'); m = b ? Math.max(b.s - o, s.t) : null; }
  return m === null || m === undefined ? null : o + Math.round(m) + d;
}
const daily = a => a.days.length === 7, onDay = (a, n) => a.days.length ? a.days.includes(wd_(n)) : a.date === n;
/* a habit that goes with a Salah doesn't ring. It stands in the bubble that comes at the adhaan anyway */
const rides = (a, s, C) => a.k === 'habit' && C.salah && KEYS.includes(s.a) && !s.d && !s.e;

/* ---------- too late ----------
   Everything has a last useful minute. Later is only offered up to it, and nothing rings after it */
function limit(a, i, n, C) {
  const s = a.at[i], t = place(s, n, C), T = C.salah && C.times(n), o = n * DAY, Z = C.sleep(n); let e = null;
  if (a.k === 'wake') {
    if (s.a === 'third' || C.salah && t < o + T.F) e = o + (C.salah ? T.F : C.sun(n).rise - 90); else if (C.salah && t < o + T.S - 10) e = o + T.S - 10; // for tahajjud until Fajr. For Fajr, ten minutes before sunrise: time for wudu and to pray
    else { const b = C.boxes(n).find(b => b.s > t && b.k !== 'pray'); e = b && b.s - t < 180 ? b.s : t + 60; }
  } else if (a.k === 'ready') { const f = goal(a, i, n, C); e = f ? f.t : t + 60; }
  else if (a.k === 'habit') { const l = a.at.map(q => place(q, n, C)).filter(q => q !== null && q > t); e = Math.min(...l, o + Z.bed + 30); if (e < t) e = t + 60; if (rides(a, s, C)) { const b = C.boxes(n).find(b => b.key === s.a); if (b) e = b.e; } }
  else e = Math.max(o + Z.bed, t + 60); return Math.floor(e);
}
/* what you get ready for: the congregation, the box, or the moment the alarm counts back from */
function goal(a, i, n, C) {
  const s = a.at[i], o = n * DAY, back = (s.d || 0) < 0, t = place({ ...s, d: 0 }, n, C); if (t === null) return null; if (s.a === 'J') return { n: 'the congregation', t };
  if (/jum/i.test(a.n) && C.salah && wd_(n) === 4) return { n: 'the congregation', t: o + C.jumuah(n) }; if (!back) return null;
  if (KEYS.includes(s.a)) return { n: NAMES[s.a], t }; if (s.a === 'rise' || s.a === 'set') return { n: s.a === 'rise' ? 'sunrise' : 'sunset', t }; if (s.a === 'box') return { n: s.n, t }; return s.a === 'clock' ? { n: a.n.replace(/ prep$/i, ''), t } : null;
}

/* ---------- the right moment ----------
   A wake-up and getting ready ring at their time, whatever runs. An errand and a habit wait for the end of deep work. Salah is never interrupted, by anything.
   When waiting would make it too late, it comes just before instead. One that you set to ring anyway only waits for Salah */
function moment(a, i, n, C) {
  const t0 = place(a.at[i], n, C); if (t0 === null) return null; const end = limit(a, i, n, C), hard = a.k === 'wake' || a.k === 'ready' || a.loud || C.loud; let t = t0, why = null;
  if (rides(a, a.at[i], C)) { const b = C.boxes(n).find(b => b.key === a.at[i].a && b.k === 'pray'); return { t: b ? b.s : t0, t0, end, ride: a.at[i].a, why: null }; }
  if (a.k !== 'wake') { const all = [...C.boxes(n), ...C.boxes(n + 1)].filter(b => b.k === 'pray' || !hard && b.k === 'deep').sort((x, y) => x.s - y.s);
    for (let z = 0; z < 6; z++) { const b = all.find(b => b.s <= t && b.e > t); if (!b) break; if (b.e <= end - 5) { t = b.e; why = { how: 'after', n: b.n, pray: b.k === 'pray' }; continue; } if (z === 0 || b.s > t0 - 180) { t = Math.min(t0, b.s - 5); why = { how: 'before', n: b.n, pray: b.k === 'pray' }; } break; } }
  return { t, t0, end, ride: null, why };
}
/* everything that comes from now on, each alarm at its next moment. What is done, or switched off, isn't there */
const isDone = (a, n, i) => !!a.did?.[n]?.some(q => q[0] === i);
function next(a, now, C, days = 8) {
  if (!a.on) return null; let best = null; const n0 = Math.floor(now / DAY);
  if (a.put && a.put.t >= now) best = { a, i: a.put.i, n: a.put.n, t: a.put.t, t0: a.put.t, end: limit(a, a.put.i, a.put.n, C), why: null, put: 1 };
  for (const n of a.days.length ? Array.from({ length: days + 2 }, (_, i) => n0 - 1 + i) : [a.date]) {
    if (!onDay(a, n) || a.off?.[n]) continue; a.at.forEach((_, i) => { if (isDone(a, n, i) || a.put?.n === n && a.put.i === i) return; const m = moment(a, i, n, C); if (m && m.t >= now && (!best || m.t < best.t)) best = { a, i, n, ...m }; }); if (best && best.t < (n + 1) * DAY) break;
  }
  return best;
}
const coming = (l, now, C) => l.map(a => next(a, now, C)).filter(Boolean).sort((x, y) => x.t - y.t);

/* ---------- how it calls ---------- */
/* full: over the whole screen. bubble: in Struct's own bubble. sound: which one. again: minutes until it calls once more when nobody answers, and how often */
const CALL = { wake: { full: 1, sound: 'wake', again: 5, times: 99 }, ready: { sound: 'ready', again: 3, times: 1 }, do: { sound: 'errand', again: 10, times: 1 }, habit: { sound: 'habit', again: 0, times: 0 } };
/* later, only as far as it still makes sense. A wake-up leaves the time it is for, so it offers short ones */
const later = (a, now, end) => (a.k === 'wake' ? [5, 10, 15] : [5, 10, 15, 20, 30]).filter(m => now + m <= end - (a.k === 'wake' ? 5 : 0)), most = (now, end) => Math.max(0, Math.min(180, Math.floor(end - now)));

/* ---------- seen over time ----------
   A number that only grows, and the last five weeks. No run of days that can break */
const times = a => Object.values(a.did || {}).reduce((t, l) => t + l.length, 0);
/* done before it called, on the last seven days it was due: it may go quiet. A missed day only starts the count again */
function knows(a, n) { let k = 0; for (let d = n; d > n - 40 && k < 7; d--) { if (!onDay(a, d)) continue; const l = a.did?.[d]; if (!l?.length) { if (d === n) continue; return false; } if (l.some(q => q[2] !== 1)) return false; k++; } return k >= 7; }

/* ---------- typed in one line ----------
   A fixed list of words, no guessing beyond it. What it doesn't know stays part of the name */
const SAL = 'fajr|fajar|zuhr|dhuhr|zohar|zuhur|asr|asar|maghrib|magrib|isha|esha', KEY = w => ({ f: 'F', z: 'Z', d: 'Z', a: 'A', m: 'M', i: 'I', e: 'I' }[w[0].toLowerCase()]), JUM = 'jum+[uae]?[’\'‘]?a?h?', TAH = 'tah+[aj]+u?d', DN_ = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const HABIT = /\b(brush|teeth|miswak|siwak|water|walk|read|quran|qur’an|dhikr|zikr|stretch|exercise|gym|vitamins?|floss|journal|breathe|posture)\b/i, READY = /\b(get ready|prep|prepare|leave|pack|ghusl)\b/i, WAKE = /\b(wake|get up|wake-up)\b/i;
function read(text, n, now) { // n: today, now: minutes after midnight
  let s = ' ' + text.replace(/\s+/g, ' ').trim() + ' ', list = []; const a = { n: '', k: null, on: true, at: [], days: [], date: n, list }, take = (re, f) => { const m = s.match(re); if (!m) return null; if (f(m) === false) return null; s = s.replace(m[0], ' '); return m; };
  const wake = WAKE.test(s), readying = READY.test(s), colon = s.match(/:\s+(?=\D)/); if (colon) s = s.replace(colon[0], ' ‖ '); // what stands after a colon is a list
  let set = false, off = null; const amt = (q, u) => (q === 'half an' ? 30 : /^an?$/i.test(q) ? (/^h/.test(u) ? 60 : 1) : +q * (/^h/.test(u) ? 60 : 1));
  take(/\b(\d+|an?|half an) ?(min(?:ute)?s?|m|hours?|hrs?|h) (before|after)\b/i, m => { off = amt(m[1].toLowerCase(), m[2].toLowerCase()) * (/b/i.test(m[3][0]) ? -1 : 1); });
  take(/\b(?:every ?day|daily|each day|roz)\b/i, () => { a.days = [0, 1, 2, 3, 4, 5, 6]; }); take(/\b(?:on )?(?:every )?week ?days\b/i, () => { a.days = [0, 1, 2, 3, 4]; }); take(/\b(?:on )?(?:every |the )?weekends?\b/i, () => { a.days = [5, 6]; });
  let every = false; const D_ = new RegExp(`\\b(?:on )?(every |each )?(${DN_.join('|')})(?:day|sday|nesday|rsday|urday)?(s)?\\b(?:,| and)?`, 'i'); for (let z = 0; z < 7; z++) if (!take(D_, m => { const d = DN_.indexOf(m[2].toLowerCase()); if (m[1] || m[3]) every = true; if (!a.days.includes(d)) a.days.push(d); })) break;
  if (a.days.length && a.days.length < 5 && !every) { if (a.days.length === 1) { a.date = n + ((a.days[0] - wd_(n)) + 7) % 7; a.days = []; } } a.days.sort((x, y) => x - y);
  let tomorrow = false; take(/\b(?:tomorrow|kal)\b/i, () => { a.date = n + 1; tomorrow = true; }); take(/\b(?:today|aaj)\b/i, () => { a.date = n; }); take(/\btonight\b/i, () => { a.date = n; });
  take(/\b(?:with|at|before|after|for) (?:every|each|all) (?:salah|salat|namaz|prayers?)\b|\bevery (?:salah|salat|namaz|prayer)\b|\b(?:with|before|after) (?:the )?(?:5|five) (?:prayers|namaz|salah)\b/i, m => { a.at = KEYS.map(k => ({ a: k, d: off || 0 })); set = true; if (!a.days.length) a.days = [0, 1, 2, 3, 4, 5, 6]; });
  const count = (re, l) => take(re, () => { if (!set) a.at = l; set = true; if (!a.days.length) a.days = [0, 1, 2, 3, 4, 5, 6]; }); count(/\b(?:twice|two times|2 times|2x)(?: a day| daily)?\b/i, [{ a: 'up', d: 0 }, { a: 'bed', d: -15 }]); count(/\b(?:thrice|three times|3 times|3x)(?: a day| daily)?\b/i, [{ a: 'up', d: 0 }, { a: 'clock', t: 840 }, { a: 'bed', d: -15 }]);
  if (!set) take(/\bin (\d+|an?|half an) ?(min(?:ute)?s?|hours?|hrs?)\b/i, m => { const t = now + amt(m[1].toLowerCase(), m[2].toLowerCase()); a.at = [{ a: 'clock', t: t % DAY }]; a.date = n + Math.floor(t / DAY); set = true; });
  const clock_ = l => { for (const re of [/\b(?:at |@ ?|by )?(\d{1,2})[:.](\d\d) ?(am|pm)?\b/i, /\b(?:at |@ ?|by )?(\d{1,2}) ?()(am|pm)\b/i, /\b(?:at|@|by) ?(\d{1,2})()()\b(?! ?min)/i]) if (take(re, m => { let h = +m[1]; const q = +(m[2] || 0), p = (m[3] || '').toLowerCase(); if (h > 24 || q > 59) return false; if (p === 'pm' && h < 12) h += 12; if (p === 'am' && h === 12) h = 0; if (!p && !m[2] && h < 7 && !wake) h += 12; l.push({ a: 'clock', t: (h * 60 + q) % DAY }); })) return true; return false; };
  if (!set) { const l = []; while (l.length < 6 && clock_(l)) take(/^\s*(?:and|,)\b/i, () => {}); if (l.length) { a.at = l.sort((x, y) => x.t - y.t); set = true; if (l.length > 1 && !a.days.length) a.days = [0, 1, 2, 3, 4, 5, 6]; } }
  let name = ''; const word = (re, f) => { if (set) return; const m = s.match(re); if (!m) return; f(m); set = true; };
  word(new RegExp(`\\b(?:for |at )?${TAH}\\b`, 'i'), m => { a.at = [{ a: 'third', d: off || 0 }]; a.k = 'wake'; name = 'Tahajjud'; if (!a.days.length && a.date === n) a.date = tomorrow ? n + 1 : n; s = s.replace(m[0], ' '); });
  word(new RegExp(`\\b(before |after |for |at |with )?(?:the )?${JUM}\\b`, 'i'), m => { const w = (m[1] || '').trim().toLowerCase(); a.at = [{ a: 'J', d: off ?? (w === 'after' ? 45 : -75) }]; if (!a.days.length) a.days = [4]; if (/after/.test(w)) s = s.replace(m[0], ' '); else { a.k = 'ready'; name = /prep|ghusl|ready/i.test(s) || !s.replace(m[0], '').trim() ? 'Jumu’ah prep' : ''; s = s.replace(new RegExp(`\\b(?:for )?${JUM}\\b`, 'ig'), ' '); if (/^\s*leave\s*$/i.test(s)) name = 'Leave for Jumu’ah'; } });
  word(new RegExp(`\\b(before |after |for |at |with |when )?(${SAL})( begins| starts| time)?\\b`, 'i'), m => { const w = (m[1] || '').trim().toLowerCase(), k = KEY(m[2]); a.at = [{ a: k, d: off ?? (w === 'before' ? -15 : 0), ...(w === 'after' && off === null ? { e: 1 } : {}) }]; s = s.replace(m[0], ' '); if (wake || !s.replace(/\b(alarm|reminder|remind me|of|for|to)\b/ig, '').trim()) name = NAMES[k]; });
  word(/\b(before |after |at |around )?(?:the )?(sunrise|sunset|dawn)\b/i, m => { const w = (m[1] || '').trim().toLowerCase(); a.at = [{ a: /rise|dawn/i.test(m[2]) ? 'rise' : 'set', d: off ?? (w === 'before' ? -15 : w === 'after' ? 15 : 0) }]; s = s.replace(m[0], ' '); });
  word(/\b(?:before|at|by) (?:bed(?: ?time)?|sleep(?:ing)?)\b/i, m => { a.at = [{ a: 'bed', d: off ?? -30 }]; s = s.replace(m[0], ' '); }); word(/\b(?:in|at) (?:my |the )?next (?:break|free (?:time|moment))\b|\bwhen (?:i[’']?m )?free\b/i, m => { a.at = [{ a: 'free', t: now }]; s = s.replace(m[0], ' '); });
  { const [head, tail] = s.split('‖'); if (tail) { list.push(...tail.replace(/\b(?:at|on|by|every)\s*$/i, '').split(/,|\band\b/).map(q => q.replace(/\s+/g, ' ').trim()).filter(Boolean)); s = head; } }
  if (off && a.at.length === 1 && a.at[0].a === 'clock') a.at[0].d = off;
  a.k ??= wake ? 'wake' : readying ? 'ready' : a.at.length > 1 || HABIT.test(s) && a.days.length !== 0 || /\b(teeth|miswak|siwak)\b/i.test(s) ? 'habit' : 'do'; if (a.k === 'habit' && !a.days.length) a.days = [0, 1, 2, 3, 4, 5, 6];
  if (a.k === 'wake' && !a.days.length && a.date === n && !tomorrow && /\bevery\b/i.test(text)) a.days = [0, 1, 2, 3, 4, 5, 6];
  s = s.replace(/\b(?:remind me (?:to|of|about)?|wake me(?: up)?(?: for)?|wake ?-?up(?: for)?|get up(?: for)?|set an? alarm(?: for)?|alarm(?: for)?|reminder(?: for| to)?|don[’']?t forget (?:to)?)\b/ig, ' ').replace(/^[\s,.-]*(?:for|at|to|and|on|every)\b/i, ' ').replace(/\b(?:for|at|to|and|on|with|every|by|the)\s*$/i, ' ').replace(/\s+/g, ' ').replace(/^[\s,.;-]+|[\s,.;-]+$/g, '');
  a.n = name || (s ? s[0].toUpperCase() + s.slice(1) : a.k === 'wake' ? 'Wake up' : ''); a.set = set; return a;
}
return { DAY, KEYS, NAMES, CALL, place, limit, goal, moment, next, coming, onDay, daily, isDone, rides, later, most, times, knows, read, wd: wd_ };
})();
if (typeof module === 'object') module.exports = Alarms;
