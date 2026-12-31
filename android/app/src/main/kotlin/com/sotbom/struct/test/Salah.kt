package com.sotbom.struct.test

import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** none: before the adhaan. block: the time you set aside. Then open, near (30 minutes left), last, and late once its time has ended */
enum class Stage { NONE, BLOCK, OPEN, NEAR, LAST, LATE, DONE }

/** What is ticked today, what was put off, and the one reminder you asked for. It counts for one day and goes at the next Fajr: no history, no score */
class Ticks(val day: String = "", private val done: Set<String> = emptySet(), private val later: Set<String> = emptySet(), val remind: Pair<String, Long>? = null) {
    /** how this day calls a prayer. Last night's Isha is I0 for the day after */
    fun slot(p: Box): String? = slot(p.day, p.prayer, day)
    fun done(p: Box) = slot(p)?.let { it in done } == true
    fun later(p: Box) = slot(p)?.let { it in later } == true

    companion object {
        fun slot(boxDay: String, key: String, day: String): String? {
            if (key == "" || day == "") return null; if (boxDay == day) return key; val d = runCatching { LocalDate.parse(day) }.getOrNull() ?: return null
            return if (key == "I" && boxDay == d.minusDays(1).toString()) "I0" else if (key == "I0" && boxDay == d.plusDays(1).toString()) "I" else null
        }
        fun read(o: JSONObject?, zone: ZoneId = ZoneId.systemDefault()): Ticks {
            val day = o?.optString("day")?.takeIf { it != "" } ?: return Ticks(); val date = runCatching { LocalDate.parse(day) }.getOrNull() ?: return Ticks()
            fun keys(k: String) = o.optJSONObject(k)?.keys()?.asSequence()?.toSet() ?: emptySet()
            return Ticks(day, keys("ticks"), keys("later"), o.optJSONObject("remind")?.let { it.getString("key") to Days.ms(date, it.getDouble("at"), zone) })
        }
        /** the same day's list, or a new one when a new day has begun. Only Isha is carried over, until Fajr */
        fun of(o: JSONObject?, day: String): JSONObject {
            if (o != null && o.optString("day") == day) return o; val n = JSONObject().put("day", day).put("ticks", JSONObject()).put("later", JSONObject()); if (o == null) return n
            if (o.optString("day") != LocalDate.parse(day).minusDays(1).toString()) return n
            for (k in listOf("ticks", "later")) o.optJSONObject(k)?.takeIf { it.has("I") }?.let { n.getJSONObject(k).put("I0", it.getDouble("I") - 1440) }
            o.optJSONObject("remind")?.takeIf { it.getString("key") == "I" }?.let { n.put("remind", JSONObject().put("key", "I0").put("at", it.getDouble("at") - 1440)) }; return n
        }
    }
}

/** The question that follows an answer. how: DONE, what now. LATER and AGAIN, when to remind. DIAL, the same by hand */
class Step(val how: How, val p: Box, val from: Long, val back: Pair<String?, String?>?, val goes: String?, val next: Box?) {
    enum class How { DONE, LATER, AGAIN, DIAL }
    val done get() = how == How.DONE
}

/** When a reminder may still come: before the last one, which comes by itself. Once that has rung, before the time ends */
object Later {
    fun most(p: Box, t: Long): Int { val l = p.over - Days.last(p); return floor(((if (t < l) l else p.over) - t) / 60_000.0 - 1 + 1e-6).toInt() }
    fun choices(p: Box, t: Long) = most(p, t).let { m -> listOf(5, 10, 15, 20, 30).filter { it <= m } }
}

private const val REST = ", the rest" // as nameOf() on the page says it

/** What an answer on the bubble does to the boxes of one day, by the same rules as ticks.js on the page. a: that day's boxes, m: this moment, both in minutes from midnight */
class DayEdit(a: JSONArray, private val m: Double, private val name: () -> String) {
    val l = a.objects().toMutableList()
    private fun s(b: JSONObject) = b.getDouble("s"); private fun e(b: JSONObject) = b.getDouble("e"); private fun pray(b: JSONObject) = b.getString("k") == "pray"
    private fun fixed(b: JSONObject) = b.optInt("f") == 1 || pray(b); private fun r5(x: Double) = Math.round(x / 5) * 5.0
    private fun box(s: Double, e: Double, n: String, k: String) = JSONObject().put("s", s).put("e", e).put("n", n).put("k", k).put("i", name())
    private fun like(b: JSONObject, s: Double, e: Double, part: Boolean) = box(s, e, b.getString("n").let { it.removeSuffix(REST) + if (part) REST else "" }, b.getString("k")).put("c", b.optString("c")).put("from", b.optString("i")).put("p", if (part) 1 else 0)
    /** the next box from now on. gone: prayers that are ticked or put off */
    fun next(gone: (JSONObject) -> Boolean, t: Double = m) = l.filter { s(it) >= t - 1e-6 && e(it) > t && !(pray(it) && gone(it)) }.minByOrNull { s(it) }

    /** the time set aside for a prayer ends here */
    fun end(id: String): Double? { val b = l.firstOrNull { it.optString("i") == id && pray(it) } ?: return null; val was = e(b); b.put("e", max(s(b), floor(m + 1e-6))); return was }

    /** "I'll pray later": you go on with what you were doing just before. Its other half starts now and keeps its end. Without one it goes on until the next box */
    fun goOn(id: String, was: Double, gone: (JSONObject) -> Boolean): String? {
        val p = l.firstOrNull { it.optString("i") == id } ?: return null; val prev = l.filter { !pray(it) && e(it) <= s(p) + 1e-6 && s(p) - e(it) < 10.01 }.maxByOrNull { e(it) } ?: return null; val t = max(floor(m + 1e-6), e(p))
        val rest = l.firstOrNull { it !== prev && !pray(it) && abs(s(it) - was) < 1 && (it.optString("from") == prev.optString("i") || it.getString("n") == prev.getString("n")) }
        if (rest != null) { rest.put("s", t).put("p", 0).put("n", prev.getString("n").removeSuffix(REST)); return rest.getString("n") }
        val z = next(gone); val e = z?.let { s(it) } ?: was; if (e - t < 3) return null; l += like(prev, t, e, false); return l.last().getString("n")
    }

    /** "I'm going now": the running box pauses, a silent box for the prayer begins, and the rest of the box follows. What is fixed stays where it is */
    fun going(p: String, key: String, len: Double, over: Double) {
        val t = floor(m + 1e-6); val e = min(ceil((t + len) / 5 - 1e-6) * 5, max(t + 1, over)); val b = l.filter { !pray(it) && s(it) <= m && e(it) > m }.maxByOrNull { s(it) }; val left = if (b != null) r5(e(b) - t) else 0.0; b?.put("e", t)
        l += box(t, e, p, "pray").put("a", t).put("w", 0).put("q", key).put("o", over).put("x", 1).put("f", 1); pack(if (left > 3 && b!!.getString("k") != "rest") like(b, r5(e), r5(e + left), true) else null, e)
    }
    private fun pack(first: JSONObject?, from: Double) {
        val f = l.filter { fixed(it) }.sortedBy { s(it) }; val q = listOfNotNull(first) + l.filter { !(s(it) < from - 1e-6 && (e(it) <= from + 1e-6 || fixed(it))) && !fixed(it) }.sortedBy { s(it) }; var t = from
        for (b in q) { val n = e(b) - s(b); var x = max(s(b), t); for (z in f) if (x < e(z) - 1e-6 && x + n > s(z) + 1e-6) x = e(z); b.put("s", r5(x)).put("e", r5(x + n)); t = e(b) }
        first?.let { l += it }
    }

    /** after a prayer: the next box starts now and keeps its length, and what comes after it makes room */
    fun early(gone: (JSONObject) -> Boolean) {
        val z = next(gone) ?: return; val t = floor(m + 1e-6); val n = e(z) - s(z); l.remove(z); pack(z.put("s", t).put("e", t + n), t)
        l.filter { !pray(it) && e(it) > t + 1e-6 && abs(s(it) - t) < 5 }.minByOrNull { s(it) }?.put("s", t)
    }
    /** or the time until then becomes a break or another task */
    fun fill(gone: (JSONObject) -> Boolean, task: Task?) { val t = floor(m + 1e-6); val e = next(gone)?.let { s(it) } ?: r5(m + 60); if (e <= t) return
        l += if (task == null) box(t, e, "Break", "rest").put("t", "break") else box(t, e, task.name, if (task.deep) "deep" else "shallow").put("t", task.id ?: "").put("c", "#%06x".format(task.color and 0xffffff)) }
    fun out() = JSONArray(l.sortedBy { s(it) })
}
