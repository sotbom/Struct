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

    fun days(): Days = example?.let { Days.example(it.first, it.second) } ?: Days.read(day?.let { runCatching { JSONObject(it) }.getOrNull() })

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

    /** "I'm back" before the time: the prayer ends now, and what comes right after it starts now */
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
