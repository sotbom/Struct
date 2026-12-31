package com.sotbom.struct.test

import android.content.Context
import android.media.MediaPlayer
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.Locale
import kotlin.math.max
import kotlin.math.min

/**
 * What you chose in Settings: a sound for each thing, how loud, and the rules. The page hands it over, and the app keeps it, with a copy of each of your own files, where it
 * can be read before the first unlock. Nothing of it leaves the phone, and it's part of no backup.
 */
object Choice {
    /** k: wood, none or file. at, len: the part that plays, in seconds, 0 is to the end. even: how far a loud file is turned down to match the wood. peak: its highest swing */
    class Pick(val key: String, val k: String, val f: String = "", val at: Double = 0.0, val len: Double = 0.0, val dur: Double = 0.0, val even: Double = 1.0, val peak: Double = 1.0) {
        val file get() = k == "file"
        /** how long the part is, in milliseconds */
        val span get() = ((if (len > 0) min(len, dur - at) else dur - at) * 1000).toLong().coerceAtLeast(100)
        val from get() = (at * 1000).toInt()
        /** the wood sound's name. The two reminders of a Salah share one */
        val wood get() = if (key == "last" || key == "call") Ring.SALAH else key
        fun plain() = Pick(key, "wood")
    }
    private fun safe(c: Context) = c.createDeviceProtectedStorageContext()
    private fun p(c: Context) = safe(c).getSharedPreferences("choice", Context.MODE_PRIVATE)
    private var read: Pair<String, JSONObject>? = null
    private fun all(c: Context): JSONObject { val t = p(c).getString("set", "{}")!!; read?.let { if (it.first == t) return it.second }; val o = runCatching { JSONObject(t) }.getOrElse { JSONObject() }; read = t to o; return o }

    fun pick(c: Context, key: String): Pick {
        val o = all(c).optJSONObject("snd")?.optJSONObject(key) ?: return Pick(key, if (key == "adhaan") "none" else "wood"); val k = o.optString("k", "wood")
        return if (k == "file" && file(c, o.optString("f")).exists()) Pick(key, "file", o.getString("f"), o.optDouble("at", 0.0), o.optDouble("len", 0.0), o.optDouble("dur", 1.0), min(1.0, EVEN / max(.001, o.optDouble("lv", .16))), o.optDouble("peak", 1.0).coerceIn(.05, 1.0))
            else if (k == "none" && key != "wake") Pick(key, "none") else if (key == "adhaan") Pick(key, "none") else Pick(key, "wood")
    }
    /** how loud a file of yours is made at 100%, measured against the wood */
    private const val EVEN = .11

    private fun rule(c: Context, k: String, or: Boolean) = all(c).optJSONObject("rule")?.optBoolean(k, or) ?: or
    private fun rule(c: Context, k: String, or: Int) = all(c).optJSONObject("rule")?.optInt(k, or) ?: or
    /** does the phone go silent during Salah? */
    fun hush(c: Context) = rule(c, "hush", true)
    /** may this sound be heard on a silent phone? A wake-up always */
    fun through(c: Context, key: String) = when (key) { "wake" -> true; "adhaan", "last", "call" -> rule(c, "silSa", true); "ready", "errand", "habit" -> rule(c, "silAl", true); else -> rule(c, "silTa", false) }
    /** the rules that stand in the calculations, too */
    fun rules(c: Context) { Days.near = rule(c, "last", 10).coerceIn(5, 30) * 60_000L; Bell.pause = rule(c, "again", 5).coerceIn(1, 30) }

    fun take(c: Context, t: String) {
        val o = runCatching { JSONObject(t) }.getOrNull() ?: return; val old = all(c).toString(); if (o.toString() != old) p(c).edit().putString("set", o.toString()).commit(); val was = Days.near to Bell.pause; val quiet = hush(c); rules(c)
        val v = o.optJSONObject("vol"); Loud.set(c, v?.optInt("al", 100) ?: 100, v?.optInt("ta", 100) ?: 100); if (o.toString() != old || was != (Days.near to Bell.pause) || quiet != hush(c)) BubbleService.look(c, BubbleService.EDIT)
    }

    /* ---------- copies of your files ---------- */
    private fun dir(c: Context) = File(safe(c).filesDir, "sounds")
    private val ID = Regex("f[a-z0-9]{1,20}")
    fun file(c: Context, id: String) = File(dir(c), if (id.matches(ID)) id else "none")
    fun files(c: Context): String = JSONArray(dir(c).list()?.filter { it.matches(ID) } ?: emptyList<String>()).toString()
    fun drop(c: Context, id: String) { if (id.matches(ID)) file(c, id).delete() }
    /** One piece of a file, in order. "" is fine, "full" when the phone has no room, "bad" when it can't be played */
    fun part(c: Context, id: String, first: Boolean, last: Boolean, data: String): String {
        if (!id.matches(ID)) return "bad"; val d = dir(c).apply { mkdirs() }; val t = File(d, "$id.new"); val b = Base64.decode(data, Base64.DEFAULT)
        if (d.usableSpace < b.size + 20_000_000L || (if (first) 0 else t.length()) + b.size > 64_000_000L) { t.delete(); return "full" }
        val ok = runCatching { FileOutputStream(t, !first).use { it.write(b) } }.isSuccess; if (!ok) { t.delete(); return "full" }; if (!last) return ""
        val plays = runCatching { MediaPlayer().run { try { setDataSource(t.path); prepare(); duration > 0 } finally { release() } } }.getOrDefault(false); if (!plays || !t.renameTo(file(c, id))) { t.delete(); return "bad" }; return ""
    }
    fun name(p: Pick, percent: Int) = "own_${p.f}_${"%.2f".format(Locale.ROOT, p.at)}_${"%.2f".format(Locale.ROOT, p.len)}-$percent"
    val KEYS = mapOf(Loud.ALARM to listOf("adhaan", "last", "call", "errand", "habit", "ready", "wake"), Loud.TASK to listOf("end", "deep", "shallow", "break"))
}
