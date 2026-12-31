package com.sotbom.struct.test

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.time.LocalDate
import java.util.Date
import java.util.Locale

/** What the bubble keeps on the phone: a copy of the coming days, which it needs once Struct is closed, what you answered today, and a list of what happened. */
class Store(c: Context) {
    private val p = c.getSharedPreferences("bubble", Context.MODE_PRIVATE)
    private val dot = c.getSharedPreferences("dot", Context.MODE_PRIVATE)

    var on: Boolean get() = p.getBoolean("on", false); set(v) = p.edit().putBoolean("on", v).apply()
    /** the page has shown the bubble's switches once */
    var asked: Boolean get() = p.getBoolean("asked", false); set(v) = p.edit().putBoolean("asked", v).apply()
    var day: String? get() = p.getString("day", null); set(v) = p.edit().putString("day", v).commit().let { }
    /** day and night, as the page last told it: on or off, the line, and the place that the sun is worked out for */
    var sky: String? get() = p.getString("sky", null); set(v) = p.edit().putString("sky", v).commit().let { }
    /** the box that the bubble has opened for, and whether you swiped it into the notifications */
    var shown: String get() = p.getString("shown", "")!!; set(v) = p.edit().putString("shown", v).putBoolean("swiped", false).apply()
    var swiped: Boolean get() = p.getBoolean("swiped", false); set(v) = p.edit().putBoolean("swiped", v).apply()
    var rule: String? get() = p.getString("rule", null); set(v) = p.edit().putString("rule", v).apply()
    var quiet: Boolean get() = p.getBoolean("quiet", false); set(v) = p.edit().putBoolean("quiet", v).commit().let { }
    var example: Pair<String, Long>?
        get() = p.getString("example", null)?.split(' ')?.let { it[0] to it[1].toLong() }?.takeIf { System.currentTimeMillis() - it.second in 0..180_000 }
        set(v) = p.edit().putString("example", v?.let { "${it.first} ${it.second}" }).apply()
    /** true while the service is up. Still true when it starts again means the phone had stopped it */
    var open: Boolean get() = p.getBoolean("open", false); set(v) = p.edit().putBoolean("open", v).commit().let { }
    var opened: Long get() = p.getLong("opened", 0); set(v) = p.edit().putLong("opened", v).apply()

    /** The first start after the 30-minute dot: whoever used that keeps the bubble on. The dot's own list and settings go */
    fun moveIn() {
        if (dot.all.isEmpty()) return
        if (dot.getBoolean("running", false)) on = true
        for (o in runCatching { JSONArray(dot.getString("tasks", "[]")) }.getOrElse { JSONArray() }.objects()) addTask(o.getString("n"), o.optBoolean("d"))
        dot.edit().clear().apply()
    }

    /** the sounds when a task ends or begins */
    var sounds: Boolean get() = p.getBoolean("sounds", true); set(v) = p.edit().putBoolean("sounds", v).apply()

    private fun json(t: String?) = t?.let { runCatching { JSONObject(it) }.getOrNull() }
    fun days(): Days = example?.let { Days.example(it.first, it.second) } ?: Days.read(json(day), ticks = json(ticks))

    /* ---------- the checkbox of each Salah ---------- */
    /** ticks, what was put off and one reminder, for one day. They go at the next Fajr */
    var ticks: String? get() = p.getString("ticks", null); set(v) = p.edit().putString("ticks", v).commit().let { }
    /** counts every change that the bubble made, so that the page knows when to look, and an older copy of the day can't undo it */
    var turn: Int get() = p.getInt("turn", 0); set(v) = p.edit().putInt("turn", v).commit().let { }
    /** does the reminder of a Salah make a sound? */
    val chimes get() = json(day)?.optInt("chime", 1) != 0

    /** A new copy of the days from the page. Last night's Isha stays with it until Fajr, also when the page was closed over night */
    fun take(t: String) {
        val o = json(t) ?: return; if (o.has("turn") && o.getInt("turn") != turn) return; val days = o.optJSONObject("days") ?: return; val first = days.keys().asSequence().minOrNull() ?: return; val a = days.getJSONArray(first)
        if (o.optInt("box") == 1 && a.objects().none { it.optString("q") == "I0" }) json(day)?.optJSONObject("days")?.let { old ->
            val y = LocalDate.parse(first).minusDays(1).toString(); val b = old.optJSONArray(y)?.objects()?.firstOrNull { it.optString("q") == "I" && it.optInt("x") == 0 }?.let { JSONObject(it.toString()).apply { for (k in listOf("s", "e", "a", "o")) if (has(k)) put(k, getDouble(k) - 1440) } } ?: old.optJSONArray(first)?.objects()?.firstOrNull { it.optString("q") == "I0" }
            if (b != null) a.put(b.put("q", "I0").put("i", "night"))
        }
        day = o.toString()
    }
    /** What the page has ticked. A copy from an older day than ours changes nothing */
    fun takeTicks(t: String) { val o = json(t) ?: return; val d = o.optString("day"); if (o.optInt("turn", turn) != turn || d == "" || d < (json(ticks)?.optString("day") ?: "")) return; o.remove("turn"); ticks = o.toString() }

    private fun mark(b: Box, change: JSONObject.(String) -> Unit) { // b's own day, unless the list has moved on to the next one
        val old = json(ticks); val o = old?.takeIf { Ticks.slot(b.day, b.prayer, it.optString("day")) != null && it.optString("day") >= b.day } ?: Ticks.of(old, b.day); val k = Ticks.slot(b.day, b.prayer, o.getString("day")) ?: return
        o.change(k); ticks = o.toString(); turn++
    }
    private fun JSONObject.part(k: String) = optJSONObject(k) ?: JSONObject().also { put(k, it) }
    private fun JSONObject.at(t: Long) = Days.minutes(LocalDate.parse(getString("day")), t)
    /** as it was before an answer */
    fun put(back: Pair<String?, String?>) { day = back.first; ticks = back.second; turn++ }
    /** how long you usually pray it, in minutes */
    fun length(b: Box): Double = json(day)?.optJSONObject("days")?.optJSONArray(b.day)?.objects()?.firstOrNull { it.optString("q") == b.prayer && it.optDouble("l", 0.0) > 0 }?.getDouble("l") ?: 20.0
    fun tick(b: Box, t: Long) = mark(b) { k -> part("ticks").put(k, at(t)); if (optJSONObject("remind")?.optString("key") == k) remove("remind") }
    fun untick(b: Box) = mark(b) { k -> part("ticks").remove(k) }
    fun putOff(b: Box, t: Long) = mark(b) { k -> part("later").put(k, at(t)) }
    fun remind(b: Box, t: Long?) = mark(b) { k -> if (t == null) remove("remind") else put("remind", JSONObject().put("key", k).put("at", at(t))) }

    /** Changes the boxes of one day by the page's rules, and says what came out of it */
    fun <T> edit(d: String, t: Long, what: DayEdit.((JSONObject) -> Boolean) -> T): T? {
        if (example != null) return null; val o = json(day) ?: return null; val a = o.optJSONObject("days")?.optJSONArray(d) ?: return null; val k = json(ticks)
        val gone = { b: JSONObject -> Ticks.slot(d, b.optString("q"), k?.optString("day") ?: "")?.let { q -> b.optInt("x") == 0 && (k?.optJSONObject("ticks")?.has(q) == true || k?.optJSONObject("later")?.has(q) == true) } == true }
        val e = DayEdit(a, Days.minutes(LocalDate.parse(d), t)) { val n = p.getInt("names", 0) + 1; p.edit().putInt("names", n).commit(); "n$n" }; val r = e.what(gone); o.getJSONObject("days").put(d, e.out()); day = o.toString(); turn++; return r
    }

    /* ---------- tasks for "Something else": the design's general ones and your own ---------- */
    private fun list(key: String) = runCatching { JSONArray(p.getString(key, "[]")) }.getOrElse { JSONArray() }.objects()
    private fun put(key: String, l: List<JSONObject>) = p.edit().putString(key, JSONArray(l).toString()).commit().let { }
    fun addTask(name: String, deep: Boolean) = put("added", (listOf(JSONObject().put("n", name).put("d", deep)) + list("added").filter { it.getString("n") != name }).take(12))
    fun tasks(): List<Task> {
        val page = (day?.let { runCatching { JSONObject(it).optJSONArray("tasks") }.getOrNull() } ?: JSONArray()).objects().map { Task(it.optString("id"), it.getString("n"), Days.color(it.optString("c")), it.optInt("d") == 1) to (it.optInt("m") == 1) }
        val spare = listOf("pink", "slate", "blue", "teal", "plum", "ochre"); val names = page.map { it.first.name }
        val added = list("added").filter { it.getString("n") !in names }.mapIndexed { i, o -> Task(null, o.getString("n"), Days.color(spare[i % spare.size]), o.optBoolean("d")) }
        return page.filter { it.second }.map { it.first }.reversed() + added + page.filter { !it.second }.map { it.first }
    }

    /* ---------- answers ---------- */
    fun answers() = list("answers").filter { it.optString("day") >= LocalDate.now().minusDays(1).toString() }
    /** what: on, else or break. It counts from this moment until the box ends or you answer again */
    fun answer(now: Now, what: String, t: Task?) = put("answers", (answers() + JSONObject().put("day", now.box?.day ?: now.ended?.day ?: "").put("key", now.key).put("at", System.currentTimeMillis())
        .put("s", now.from).put("e", now.until).put("box", now.box?.name ?: "").put("what", what).put("n", t?.name ?: "").put("id", t?.id ?: "").put("d", if (t?.deep == true) 1 else 0)).takeLast(60))
    fun said(now: Now) = answers().lastOrNull { it.optString("key") == now.key }

    /* ---------- what happened ---------- */
    fun log() = list("log")
    fun add(what: String, vararg more: Pair<String, Any>) = put("log", (log() + JSONObject().put("k", what).put("at", System.currentTimeMillis()).apply { more.forEach { put(it.first, it.second) } }).takeLast(200))
    fun clear() = put("log", emptyList())

    /** "I'm back" before the time, while the checkboxes are off: the prayer ends now, and what comes right after it starts now */
    fun back(b: Box, t: Long) {
        if (example != null) { example = null; return }
        val o = JSONObject(day ?: return); val a = o.getJSONObject("days").optJSONArray(b.day) ?: return; val l = a.objects().sortedBy { it.getDouble("s") }
        val i = l.indexOfFirst { it.getString("k") == "pray" && it.getString("n") == b.name }; if (i < 0) return
        val was = l[i].getDouble("e"); val now = was - (b.end - t) / 60_000.0; l[i].put("e", now)
        l.getOrNull(i + 1)?.let { n -> val s = n.getDouble("s"); if (n.getString("k") != "pray" && s - was < 5 - 1e-6) { n.put("e", minOf(now + n.getDouble("e") - s, l.getOrNull(i + 2)?.getDouble("s") ?: 1e9)); n.put("s", now) } }
        day = o.toString()
    }

    companion object {
        fun clock(ms: Long, seconds: Boolean = false): String = SimpleDateFormat(if (seconds) "H:mm:ss" else "H:mm", Locale.ENGLISH).format(Date(ms))

        /** One line of the list: a heading and what happened */
        fun tell(o: JSONObject): Pair<String, String> {
            val at = clock(o.getLong("at"), true); val n = o.optString("n")
            return when (o.getString("k")) {
                "show" -> "$at, $n" to "The bubble opened" + (if (o.optLong("late") > 90_000) ", ${long(o.getLong("late"))} after the start" else if (o.optLong("late") > 5000) ", ${o.getLong("late") / 1000} seconds late" else " on time") + (if (o.optBoolean("locked")) ", with the screen off." else ".")
                "hidden" -> "$at, $n" to "Only the notification. “Show over other apps” is off."
                "swipe" -> "$at, $n" to "You swiped it into the notifications."
                "pulled" -> "$at, $n" to "The notification was swiped away, so it came back."
                "said" -> "$at, $n" to "You answered: ${o.optString("what")}."
                "tick" -> "$at, $n" to "You ticked it."
                "untick" -> "$at, $n" to "You took the tick back."
                "later" -> "$at, $n" to "You put it off."
                "remind" -> "$at, $n" to "A reminder is set for ${clock(o.optLong("for"))}."
                "call" -> "$at, $n" to (if (o.optInt("last") == 1) "The last reminder came" else "The reminder you asked for came") + (if (o.optLong("late") > 5000) ", ${o.getLong("late") / 1000} seconds late" else " on time") + (o.optString("mute").let { if (it == "") ", with its sound." else ", without a sound: $it." })
                "sound" -> "$at, sound" to (mapOf("end" to "A task ended", "end_deep" to "A task ended, deep work began", "end_shallow" to "A task ended, a light one began", "end_break" to "A task ended, a break began", "deep" to "Deep work began", "shallow" to "A light task began", "break" to "A break began")[n] ?: n) + (o.optString("mute").let { if (it == "") "." else ". Without a sound: $it." })
                "quiet" -> "$at, silent" to "For $n. Alarms still ring."
                "loud" -> "$at, sound is back" to "As the phone had it before."
                "noquiet" -> "$at, not silent" to "Do Not Disturb isn’t allowed for Struct."
                "on" -> "$at, switched on" to ""
                "off" -> "$at, switched off" to ""
                "swiped" -> "$at, Struct closed" to "You closed it in recent apps. The bubble carried on."
                "killed" -> "$at, back again" to "The phone closed the bubble at ${clock(o.getLong("when"))}. ${o.getString("why")}"
                "boot" -> "$at, phone restarted" to "The bubble came back by itself."
                "update" -> "$at, app updated" to "The bubble carried on."
                "pages" -> "$at, new design" to "Pages 0.1.${o.optLong("v")} opened. Nothing was installed."
                "badpages" -> "$at, design put back" to "Pages 0.1.${o.optLong("v")} didn’t open, so the ones before are back. ${o.optString("why")}"
                "pagesno" -> "$at, new design refused" to o.optString("why")
                else -> at to o.getString("k")
            }
        }
    }
}
