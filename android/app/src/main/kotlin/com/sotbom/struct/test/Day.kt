package com.sotbom.struct.test

import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

/** One box of the day. The page writes its times as minutes from midnight, so they follow the phone's own clock and time zone. */
class Box(val day: String, val name: String, val kind: String, val color: Int, val start: Long, val end: Long, val leave: Long, val stand: Long,
    /** the page's own name for it, and of a prayer which one it is (F, Z, A, M, I, or I0 for last night's Isha) and when its time ends */
    val id: String = "", val prayer: String = "", val over: Long = 0, val extra: Boolean = false) {
    val salah get() = kind == "pray"
    val work get() = kind == "deep" || kind == "shallow" || kind == "none"
    /** Stays the same while a box only gets longer or shorter */
    val key get() = "$day $start $name"
}

class Task(val id: String?, val name: String, val color: Int, val deep: Boolean)

/** CALL: a prayer you haven't ticked has the front, because you asked for it or because its time is nearly over. SOLO: nothing is planned, and it is still open */
enum class Phase { NONE, TASK, FREE, DONE, ADHAAN, SALAH, CALL, SOLO, BELL }

/** An alarm on the bubble: what it says, what there is to tick, and which answers are open. clock: a standing time. null: it counts down to until */
class Call(val key: String, var name: String, var over: String, var about: String, val color: Int, val until: Long, val clock: String?, val rows: List<String>, val main: String?, val skip: String) {
    enum class Ask { MAIN, LATER, DIAL }
    var ask = Ask.MAIN; val on = java.util.TreeSet<Int>(); var done = false
    /** the answers that are open belong to this */
    val face get() = "$key $ask $done"
}

/** Where the day stands at one moment: what runs, what it counts down to, what has just ended and what comes next */
class Now(val phase: Phase, val box: Box?, val from: Long, val until: Long, val ended: Box?, val next: Box?, val change: Long, val two: Two? = null, val asked: Boolean = false, val call: Call? = null) {
    /** the question after "Done with Salah" or "I'll pray later" lies over the moment until it's answered */
    var step: Step? = null
    /** the day's last task, once only an open prayer is left */
    var last: Box? = null
    val key = when (phase) { Phase.NONE -> ""; Phase.BELL -> "BELL ${call?.key}"; Phase.CALL -> "CALL ${box?.key} ${if (asked) from else 0}"; Phase.FREE, Phase.DONE -> "$phase ${ended?.key}"; else -> "$phase ${box?.key}" }
    val salah get() = phase == Phase.ADHAAN || phase == Phase.SALAH
    /** The sound of this moment, by name: what ended, what begins, or both in one file. A late one would lie, so after a minute there is none. Never for the adhaan itself or during Salah */
    fun sound(t: Long): String? {
        val m = if (phase == Phase.SOLO) last?.end ?: return null else from; if (t - m > 60_000) return null; val e = (last ?: ended)?.takeIf { m - it.end in -2_000..2_000 && !it.salah } != null
        return when (phase) {
            Phase.TASK -> (if (box!!.kind == "deep") "deep" else if (box.work) "shallow" else "break").let { if (e) "end_$it" else it }
            Phase.FREE, Phase.DONE, Phase.SOLO, Phase.ADHAAN -> if (e) "end" else null
            else -> null
        }
    }
    /** a prayer has the front, in its own time or later */
    val pray get() = salah || phase == Phase.CALL || phase == Phase.SOLO
}

/** The second thing on the bubble: a prayer that isn't ticked, or the running task while a prayer has the front */
class Two(val box: Box, val stage: Stage?)

/** The days as the page last told them. No drawing and nothing from Android's screen here, so the rules stand alone. */
class Days(val boxes: List<Box>, val prayers: List<Box> = emptyList(), val ticks: Ticks = Ticks(), val box: Boolean = false) {
    /** where one prayer stands at a moment */
    fun stage(p: Box, t: Long): Stage {
        if (ticks.done(p)) return Stage.DONE; if (t < p.start) return Stage.NONE; if (t >= p.over) return Stage.LATE
        if (block(t)?.let { it.prayer == p.prayer && it.day == p.day } == true) return Stage.BLOCK
        return if (p.over - t <= last(p)) Stage.LAST else if (p.over - t <= NEAR_END) Stage.NEAR else Stage.OPEN
    }
    /** the time set aside for a prayer, while it runs */
    private fun block(t: Long) = boxes.lastOrNull { it.salah && t >= it.start && t < it.end && (!box || !ticks.done(it) && !ticks.later(it)) }
    fun open(t: Long) = if (!box) null else prayers.firstOrNull { stage(it, t).let { s -> s == Stage.OPEN || s == Stage.NEAR || s == Stage.LAST } }
    /** its time ended without a tick. It stays in reach until the next one has been prayed, because whoever missed it makes it up */
    private fun late(t: Long): Box? { if (!box) return null; val i = prayers.indexOfLast { stage(it, t) == Stage.LATE }; return prayers.getOrNull(i)?.takeIf { t < (prayers.getOrNull(i + 1)?.end ?: Long.MAX_VALUE) && t - it.over < 12 * 3_600_000L } }
    /** what is planned after this moment on the same day, without prayers that are done or put off */
    fun after(t: Long, day: String?) = boxes.filter { it.start >= t && (day == null || it.day == day) && !(box && it.salah && (ticks.done(it) || ticks.later(it))) }.minByOrNull { it.start }

    /** undo: the prayer you ticked a moment ago. It stays in sight for a few seconds, so that you can take it back */
    fun at(t: Long, undo: Box? = null): Now {
        val pr = block(t); val live = boxes.filter { t >= it.start && t < it.end && !it.salah }
        val cur = pr ?: live.maxByOrNull { it.start } // boxes never overlap on the page. If they ever do, a prayer comes first, then the one that began last
        val ended = boxes.filter { it.end <= t && it !== cur }.maxByOrNull { it.end }; val next = after(t + 1, null).takeIf { it !== cur }
        val o = open(t); val st = o?.let { stage(it, t) }; val l = late(t); val ask = ticks.remind?.takeIf { r -> o != null && ticks.slot(o) == r.first && t >= r.second }?.second
        val times = ArrayList<Long>(); for (b in boxes) for (x in listOf(b.start, b.end, b.leave)) times += x
        if (box) { for (p in prayers) if (!ticks.done(p)) for (x in listOf(p.over - NEAR_END, p.over - last(p), p.over)) times += x; ticks.remind?.let { times += it.second } }
        fun change(extra: Long = 0) = (times + extra).filter { it > t }.minOrNull() ?: 0L
        val second = undo?.let { Two(it, Stage.DONE) } ?: o?.let { Two(it, st) } ?: l?.let { Two(it, Stage.LATE) }; val just = ended?.takeIf { cur != null && cur.start - it.end < NEAR }
        if (cur != null && cur.salah) { val w = undo?.takeIf { it.id != cur.id }?.let { Two(it, Stage.DONE) } ?: l?.let { Two(it, Stage.LATE) }; return if (t < cur.leave) Now(Phase.ADHAAN, cur, cur.start, cur.stand, just, next, change(), w) else Now(Phase.SALAH, cur, cur.leave, cur.end, null, next, change(), w) }
        val task = cur?.let { Two(it, null) }
        if (ask != null) return Now(Phase.CALL, o, ask, o!!.over, null, next, change(), task, true)
        if (st == Stage.LAST) return Now(Phase.CALL, o, o!!.over - last(o), o.over, null, next, change(), task)
        if (cur != null) return Now(Phase.TASK, cur, cur.start, cur.end, just, next, change(), second)
        // between two boxes of one day the time is free. Before the first and after the last there is nothing to tell, unless a prayer is still open
        if (ended != null && next != null && next.day == ended.day) return Now(Phase.FREE, null, ended.end, next.start, ended, next, change(), second)
        if (undo != null) return Now(Phase.SOLO, undo, t, t, null, null, change(), Two(undo, Stage.DONE))
        if (o != null) return Now(Phase.SOLO, o, if (st == Stage.NEAR) o.over - NEAR_END else o.end, o.over, null, null, change(), Two(o, st)).also { it.last = ended }
        if (ended != null && t - ended.end < BYE) return Now(Phase.DONE, null, ended.end, ended.end + BYE, ended, null, change(ended.end + BYE))
        return Now(Phase.NONE, null, t, t, null, next, change())
    }

    companion object {
        const val NEAR = 10 * 60_000L; const val BYE = 60_000L; const val NEAR_END = 30 * 60_000L
        /** how long before its end the last reminder comes. Isha's comes 30 minutes before Fajr, for whoever is asleep */
        fun last(p: Box) = if (p.prayer.startsWith("I")) NEAR_END else near
        /** a rule in Settings: 10, 15, 20 or 30 minutes */
        @Volatile var near = NEAR
        private val HUES = mapOf("blue" to 0xff1f65a8, "plum" to 0xff9a4795, "teal" to 0xff0b7270, "ochre" to 0xff8a5a00, "indigo" to 0xff5f59c2, "pink" to 0xffb0346b, "green" to 0xff3d6e2c, "slate" to 0xff566a7a)
        fun color(c: String?): Int = HUES[c]?.toInt() ?: runCatching { Color.parseColor(c!!) }.getOrDefault(0)

        fun read(o: JSONObject?, zone: ZoneId = ZoneId.systemDefault(), ticks: JSONObject? = null): Days {
            val days = o?.optJSONObject("days") ?: return Days(emptyList()); val l = ArrayList<Box>(); val all = ArrayList<Box>()
            for (d in days.keys()) {
                val date = runCatching { LocalDate.parse(d) }.getOrNull() ?: continue; val a = days.getJSONArray(d)
                fun ms(m: Double) = Days.ms(date, m, zone)
                for (i in 0 until a.length()) a.getJSONObject(i).let { b ->
                    val s = ms(b.getDouble("s")); val e = ms(b.getDouble("e")); val stand = if (b.has("a")) ms(b.getDouble("a")) else s
                    // you leave for the mosque as long before the congregation as your walk takes. Maghrib stands right after its adhaan
                    val leave = if (b.has("a")) ms(b.getDouble("a") - b.optDouble("w", 0.0)).let { if (it > s) it else stand } else s
                    val x = Box(d, b.getString("n"), b.getString("k"), color(b.optString("c")), s, e, leave, stand, b.optString("i"), b.optString("q"), if (b.has("o")) ms(b.getDouble("o")) else 0, b.optInt("x") == 1)
                    if (e > s && x.prayer != "I0") l += x; if (x.prayer != "" && !x.extra && x.over > 0) all += x
                }
            }
            // last night's Isha comes twice when both days are still there
            return Days(l.sortedBy { it.start }, all.sortedBy { it.start }.distinctBy { it.start }, Ticks.read(ticks, zone), o.optInt("box") == 1)
        }

        /** minutes from a day's midnight, by the phone's own clock */
        fun ms(date: LocalDate, m: Double, zone: ZoneId = ZoneId.systemDefault()): Long { val s = Math.round(m * 60); return date.plusDays(Math.floorDiv(s, 86400L)).atTime(0, 0).plusSeconds(Math.floorMod(s, 86400L)).atZone(zone).toInstant().toEpochMilli() }
        fun minutes(date: LocalDate, t: Long, zone: ZoneId = ZoneId.systemDefault()): Double = java.time.Instant.ofEpochMilli(t).atZone(zone).let { java.time.temporal.ChronoUnit.DAYS.between(date, it.toLocalDate()) * 1440.0 + it.toLocalTime().toSecondOfDay() / 60.0 }

        /** Two short examples, so nobody has to wait for the next box or the next adhaan to see the bubble */
        fun example(kind: String, t: Long): Days {
            fun b(n: String, k: String, c: Int, s: Int, e: Int, leave: Int = s, stand: Int = s) = Box("example", n, k, c, t + s * 1000L, t + e * 1000L, t + leave * 1000L, t + stand * 1000L)
            return Days(if (kind == "salah") listOf(b("Example task", "deep", color("indigo"), -600, 0), b("Zuhr", "pray", 0, 0, 90, 30, 45), b("Lunch", "rest", 0, 90, 120))
                else listOf(b("Breakfast", "rest", 0, -600, 0), b("Example task", "deep", color("indigo"), 0, 90), b("Break", "rest", 0, 90, 120)))
        }
    }
}

fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }

fun long(ms: Long): String { val m = Math.round(ms / 60_000.0); val h = m / 60; return if (h > 0) "${h}hr" + (if (m % 60 > 0) " ${m % 60}min" else "") else if (m == 0L) "${ms / 1000}sec" else "${m}min" }
fun left(ms: Long): String { val s = (ms.coerceAtLeast(0) + 999) / 1000; return if (s >= 3600) "%d:%02d:%02d".format(java.util.Locale.ENGLISH, s / 3600, s / 60 % 60, s % 60) else "%d:%02d".format(java.util.Locale.ENGLISH, s / 60, s % 60) }
