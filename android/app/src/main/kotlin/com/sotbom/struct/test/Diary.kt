package com.sotbom.struct.test

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class Task(val name: String, val color: Int, val deep: Boolean)

/** What the dot test knows and what happened to it. It stays in the app's own storage on the phone. */
class Diary(c: Context) {
    private val p = c.getSharedPreferences("dot", Context.MODE_PRIVATE)

    var running: Boolean get() = p.getBoolean("running", false); set(v) = p.edit().putBoolean("running", v).apply()
    var every: Int get() = p.getInt("every", 30); set(v) = p.edit().putInt("every", v).apply()
    var due: Long get() = p.getLong("due", 0); set(v) = p.edit().putLong("due", v).apply()
    /** true while the service is up. Still true when it starts again means the phone had stopped it */
    var open: Boolean get() = p.getBoolean("open", false); set(v) = p.edit().putBoolean("open", v).commit().let { }
    var opened: Long get() = p.getLong("opened", 0); set(v) = p.edit().putLong("opened", v).apply()
    var right: Boolean get() = p.getBoolean("right", true); set(v) = p.edit().putBoolean("right", v).apply()
    var height: Float get() = p.getFloat("height", .36f); set(v) = p.edit().putFloat("height", v).apply()

    private fun list(key: String) = runCatching { JSONArray(p.getString(key, "[]")) }.getOrElse { JSONArray() }
    private fun save(a: List<JSONObject>) = p.edit().putString("log", JSONArray(a).toString()).commit()

    fun log(): List<JSONObject> = list("log").let { a -> (0 until a.length()).map { a.getJSONObject(it) } }
    fun add(what: String, vararg more: Pair<String, Any>) =
        save((log() + JSONObject().put("k", what).put("at", System.currentTimeMillis()).apply { more.forEach { put(it.first, it.second) } }).takeLast(300))
    fun lastAsk() = log().lastOrNull { it.getString("k") == "ask" }
    fun change(ask: (JSONObject) -> Unit) { val l = log(); l.lastOrNull { it.getString("k") == "ask" }?.let { ask(it); save(l) } }
    fun clear() { save(emptyList()) }

    /** The prototype's sample tasks, then the ones you added */
    fun tasks(): List<Task> = SAMPLE + list("tasks").let { a -> (0 until a.length()).map { a.getJSONObject(it) } }
        .mapIndexed { i, o -> Task(o.getString("n"), ADDED[i % ADDED.size], o.getBoolean("d")) }
    fun addTask(name: String, deep: Boolean) = p.edit().putString("tasks", list("tasks").put(JSONObject().put("n", name).put("d", deep)).toString()).apply()

    companion object {
        private fun c(v: Long) = v.toInt()
        private val SAMPLE = listOf(
            Task("Website plan", c(0xff9a4795), true), Task("Order form test", c(0xff0b7270), false),
            Task("Client calls", c(0xff8a5a00), false), Task("Small tasks", c(0xff3d6e2c), false))
        private val ADDED = listOf(c(0xff5f59c2), c(0xffb0346b), c(0xff566a7a), c(0xff1f65a8))

        fun clock(ms: Long, seconds: Boolean = false): String = SimpleDateFormat(if (seconds) "H:mm:ss" else "H:mm", Locale.ENGLISH).format(Date(ms))
        fun late(ms: Long): String { val s = ms / 1000; return if (s < 60) "on time" else if (s < 3600) "${s / 60} min late" else "${s / 3600} hr ${s % 3600 / 60} min late" }

        /** One line of the list: a heading and what happened */
        fun tell(o: JSONObject): Pair<String, String> {
            val at = o.getLong("at")
            return when (o.getString("k")) {
                "ask" -> {
                    val due = o.getLong("due")
                    val said = mutableListOf(if (o.has("error")) "couldn’t show: ${o.getString("error")}" else late(at - due))
                    if (o.optBoolean("locked")) said += if (o.has("seen")) "screen was off, you unlocked at ${clock(o.getLong("seen"))}" else "screen was off"
                    if (o.has("answer")) said += "${o.getString("answer")} at ${clock(o.getLong("answered"))}"
                    else if (o.optBoolean("gone")) said += "no answer"
                    "Check-in, ${clock(due)}" to said.joinToString(", ").replaceFirstChar { it.uppercase() }
                }
                "start" -> "Started, ${clock(at)}" to every(o.getInt("every"))
                "stop" -> "Stopped, ${clock(at)}" to "You stopped it."
                "swiped" -> "Swiped away, ${clock(at)}" to "You closed the app in recent apps. The test was still running."
                "killed" -> "Closed by the phone, ${clock(o.getLong("when"))}" to "${o.getString("why")} ${if (o.optBoolean("opened")) "It only came back when you opened the app" else "It came back by itself"} at ${clock(at)}."
                "boot" -> "Phone restarted" to "The test came back by itself at ${clock(at)}."
                "update" -> "App updated, ${clock(at)}" to "The test carried on."
                else -> clock(at) to o.getString("k")
            }
        }
        fun every(min: Int) = if (min == 1) "Every minute" else "Every $min minutes"
    }
}
