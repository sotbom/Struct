package com.sotbom.struct.test

import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

/** One box of the day. The page writes its times as minutes from midnight, so they follow the phone's own clock and time zone. */
class Box(val day: String, val name: String, val kind: String, val color: Int, val start: Long, val end: Long, val leave: Long, val stand: Long) {
    val salah get() = kind == "pray"
    val work get() = kind == "deep" || kind == "shallow" || kind == "none"
    /** Stays the same while a box only gets longer or shorter */
    val key get() = "$day $start $name"
}

class Task(val id: String?, val name: String, val color: Int, val deep: Boolean)

enum class Phase { NONE, TASK, FREE, DONE, ADHAAN, SALAH }

/** Where the day stands at one moment: what runs, what it counts down to, what has just ended and what comes next */
class Now(val phase: Phase, val box: Box?, val from: Long, val until: Long, val ended: Box?, val next: Box?, val change: Long) {
    val key = when (phase) { Phase.NONE -> ""; Phase.FREE, Phase.DONE -> "$phase ${ended?.key}"; else -> "$phase ${box?.key}" }
    val salah get() = phase == Phase.ADHAAN || phase == Phase.SALAH
}

/** The days as the page last told them. No drawing and nothing from Android's screen here, so the rules stand alone. */
class Days(val boxes: List<Box>) {
    fun at(t: Long): Now {
        val live = boxes.filter { t >= it.start && t < it.end }
        val cur = live.lastOrNull { it.salah } ?: live.maxByOrNull { it.start } // boxes never overlap on the page. If they ever do, a prayer comes first, then the one that began last
        val ended = boxes.filter { it.end <= t && it !== cur }.maxByOrNull { it.end }
        val next = boxes.filter { it.start > t && it !== cur }.minByOrNull { it.start }
        val times = ArrayList<Long>(); for (b in boxes) for (x in listOf(b.start, b.end, b.leave)) if (x > t) times += x
        val change = { extra: Long -> (times + extra).filter { it > t }.minOrNull() ?: 0L }
        if (cur != null && cur.salah) return if (t < cur.leave) Now(Phase.ADHAAN, cur, cur.start, cur.stand, ended?.takeIf { cur.start - it.end < NEAR }, next, change(0))
            else Now(Phase.SALAH, cur, cur.leave, cur.end, null, next, change(0))
        if (cur != null) return Now(Phase.TASK, cur, cur.start, cur.end, ended?.takeIf { cur.start - it.end < NEAR }, next, change(0))
        // between two boxes of one day the time is free. Before the first and after the last there is nothing to tell
        if (ended != null && next != null && next.day == ended.day) return Now(Phase.FREE, null, ended.end, next.start, ended, next, change(0))
        if (ended != null && t - ended.end < BYE) return Now(Phase.DONE, null, ended.end, ended.end + BYE, ended, null, change(ended.end + BYE))
        return Now(Phase.NONE, null, t, t, null, next, change(0))
    }

    companion object {
        const val NEAR = 10 * 60_000L; const val BYE = 60_000L
        private val HUES = mapOf("blue" to 0xff1f65a8, "plum" to 0xff9a4795, "teal" to 0xff0b7270, "ochre" to 0xff8a5a00, "indigo" to 0xff5f59c2, "pink" to 0xffb0346b, "green" to 0xff3d6e2c, "slate" to 0xff566a7a)
        fun color(c: String?): Int = HUES[c]?.toInt() ?: runCatching { Color.parseColor(c) }.getOrDefault(0)

        fun read(o: JSONObject?, zone: ZoneId = ZoneId.systemDefault()): Days {
            val days = o?.optJSONObject("days") ?: return Days(emptyList()); val l = ArrayList<Box>()
            for (d in days.keys()) {
                val date = runCatching { LocalDate.parse(d) }.getOrNull() ?: continue; val a = days.getJSONArray(d)
                fun ms(m: Double): Long { val s = Math.round(m * 60); return date.plusDays(Math.floorDiv(s, 86400L)).atTime(0, 0).plusSeconds(Math.floorMod(s, 86400L)).atZone(zone).toInstant().toEpochMilli() }
                for (i in 0 until a.length()) a.getJSONObject(i).let { b ->
                    val s = ms(b.getDouble("s")); val e = ms(b.getDouble("e")); val stand = if (b.has("a")) ms(b.getDouble("a")) else s
                    // you leave for the mosque as long before the congregation as your walk takes. Maghrib stands right after its adhaan
                    val leave = if (b.has("a")) ms(b.getDouble("a") - b.optDouble("w", 0.0)).let { if (it > s) it else stand } else s
                    if (e > s) l += Box(d, b.getString("n"), b.getString("k"), color(b.optString("c")), s, e, leave, stand)
                }
            }
            return Days(l.sortedBy { it.start })
        }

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
