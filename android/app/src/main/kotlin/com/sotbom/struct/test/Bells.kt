package com.sotbom.struct.test

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import android.os.UserManager
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import kotlin.math.max
import kotlin.math.min

/**
 * One moment at which an alarm calls. The page works them all out for 120 days ahead, by the rules it shows, and the app only keeps and rings them.
 * k: wake, ready, do or habit. n, i: the page's own day and which of the alarm's times it is, for the answer. end: after this it's too late.
 */
class Bell(val id: String, val n: Int, val i: Int, val k: String, val name: String, val list: List<String>, val times: Int, val day: String, val at: Long, val set: Long, val end: Long,
    /** the Salah whose bubble it stands in. Then it doesn't ring */ val ride: String? = null, /** after or before what it calls, instead of at its own time */ val why: Pair<String, String>? = null,
    /** what you get ready for, and when that is */ val goal: Pair<String, Long>? = null, /** the line under a wake-up */ val say: String = "", val again: Boolean = false) {
    val key get() = "$id $n $i"; val wake get() = k == "wake"
    fun later(t: Long) = Bell(id, n, i, k, name, list, times, day, t, t, end, null, null, goal, say, true)

    /** when it may come again: a wake-up leaves the time that it's for */
    fun most(t: Long) = min(180, max(0, ((end - t) / 60_000).toInt()))
    fun choices(t: Long) = (if (wake) listOf(5, 10, 15) else listOf(5, 10, 15, 20, 30)).filter { t + it * 60_000L <= end - if (wake) 5 * 60_000L else 0 }
    /** minutes until it calls once more when nobody answers. 0: it leaves it at that */
    val more get() = when (k) { "wake" -> pause; "ready" -> 3; "do" -> 10; else -> 0 }
    /** the sound's name, without its struct_ */
    val sound get() = if (k == "do") "errand" else k
    companion object { /** a rule in Settings: 5 or 10 minutes */ @Volatile var pause = 5 }
    val color get() = Days.color(when (k) { "wake" -> "indigo"; "ready" -> "ochre"; "do" -> "teal"; else -> "green" })
}

/**
 * Keeps the alarms and sets them with Android. All of it lies in the part of the phone's storage that is open before the first unlock, so a wake-up rings
 * even if the phone restarted by itself at night. Nothing here opens anything else unless the phone is unlocked.
 */
object Bells {
    const val TEST = "test"
    private fun p(c: Context) = c.createDeviceProtectedStorageContext().getSharedPreferences("bells", Context.MODE_PRIVATE)
    fun unlocked(c: Context) = c.service<UserManager>().isUserUnlocked
    private fun json(t: String?) = t?.let { runCatching { JSONObject(it) }.getOrNull() }
    private fun list(c: Context, k: String) = runCatching { JSONArray(p(c).getString(k, "[]")) }.getOrElse { JSONArray() }.objects()
    private fun put(c: Context, k: String, l: List<JSONObject>) { p(c).edit().putString(k, JSONArray(l).toString()).commit() }

    /** every moment that is still to come or waits for an answer. What was answered since the page last looked is already taken into account */
    fun all(c: Context): List<Bell> {
        Choice.rules(c); val o = json(p(c).getString("hand", null)); val out = ArrayList<Bell>(); val said = list(c, "said").groupBy { "${it.getString("id")} ${it.getInt("n")} ${it.getInt("i")}" }
        if (o != null) { val a = o.getJSONArray("alarms").objects().associateBy { it.getString("id") }
            for (m in o.getJSONArray("moments").objects()) runCatching {
                val x = a[m.getString("id")] ?: return@runCatching; val d = LocalDate.parse(m.getString("d"))
                fun ms(v: Double) = Days.ms(d, v)
                val l = x.optJSONArray("list") ?: JSONArray()
                val b = Bell(m.getString("id"), m.getInt("n"), m.getInt("i"), x.getString("k"), x.getString("n"), (0 until l.length()).map { l.getString(it) }, x.optInt("times"), m.getString("d"), ms(m.getDouble("t")), ms(m.getDouble("t0")), ms(m.getDouble("end")),
                    m.optString("ride").takeIf { it != "" }, m.optJSONArray("why")?.let { it.getString(0) to it.getString(1) }, m.optJSONArray("g")?.let { it.getString(0) to ms(it.getDouble(1)) }, m.optString("say"), m.optInt("put") == 1)
                val q = said[b.key]?.last(); if (q == null) out += b else if (q.getString("how") == "later") out += b.later(ms(q.getDouble("t")))
            } }
        p(c).getLong(TEST, 0).takeIf { it > 0 }?.let { out += test(it) }; return out.sortedBy { it.at }
    }
    private fun test(t: Long) = Bell(TEST, 0, 0, "wake", "A test", emptyList(), 0, "", t, t, t + 600_000, say = "This is how a wake-up comes. Hold the button.")

    /** Takes the page's alarms. If the page lost its own copy, ours stays, and the page gets it back */
    fun take(c: Context, t: String) {
        val o = json(t) ?: return; if (!o.optBoolean("known") && full(c) != "") return; val seen = o.optInt("seen"); put(c, "said", list(c, "said").filter { it.getInt("seq") > seen }); o.remove("known"); o.remove("seen")
        p(c).edit().putString("hand", o.toString()).commit(); plan(c)
    }
    /** the alarms as the page wrote them, for a page that has lost them */
    fun full(c: Context): String = json(p(c).getString("hand", null))?.optJSONArray("full")?.takeIf { it.length() > 0 }?.toString() ?: ""
    fun said(c: Context): String = JSONArray(list(c, "said")).toString()

    /** how: done, later (t: when it comes again), skip or miss */
    fun answer(c: Context, b: Bell, how: String, t: Long = 0) {
        stop(c, b); val now = System.currentTimeMillis(); add(c, how, b, "at2" to t)
        if (b.id == TEST) { val e = p(c).edit(); if (how == "later") e.putLong(TEST, t) else e.remove(TEST); e.commit() }
        else { val d = LocalDate.parse(b.day); val seq = p(c).getInt("seq", 0) + 1; p(c).edit().putInt("seq", seq).commit()
            fun m(x: Long) = Math.round(Days.minutes(d, x)).toInt()
            put(c, "said", (list(c, "said") + JSONObject().put("seq", seq).put("id", b.id).put("n", b.n).put("i", b.i).put("how", how).put("at", m(now)).put("t", m(t))).takeLast(200)) }
        plan(c); if (unlocked(c)) DesignActivity.changed()
    }
    /** a tick in the adhaan's bubble, taken back */
    fun undo(c: Context, b: Bell) { put(c, "said", list(c, "said").filterNot { "${it.getString("id")} ${it.getInt("n")} ${it.getInt("i")}" == b.key }); if (unlocked(c)) DesignActivity.changed() }
    /** the habits that stand in this Salah's bubble, and which of them are done */
    fun rides(c: Context, p: Box): List<Pair<Bell, Boolean>> {
        val o = json(p(c).getString("hand", null)) ?: return emptyList(); if (!o.toString().contains("\"ride\"")) return emptyList(); val done = list(c, "said").filter { it.getString("how") == "done" }.map { "${it.getString("id")} ${it.getInt("n")} ${it.getInt("i")}" }.toSet()
        val a = o.getJSONArray("alarms").objects().associateBy { it.getString("id") }
        return o.getJSONArray("moments").objects().filter { it.optString("ride") == p.prayer.take(1) && it.getString("d") == p.day }.mapNotNull { m -> a[m.getString("id")]?.let { x -> Bell(m.getString("id"), m.getInt("n"), m.getInt("i"), x.getString("k"), x.getString("n"), emptyList(), 0, p.day, p.start, p.start, p.end, ride = p.prayer) } }.map { it to (it.key in done) }
    }

    /* ---------- called, and too late ---------- */
    private fun called(c: Context) = p(c).getString("called", "")!!.split('\n').filter { it != "" }
    private fun stop(c: Context, b: Bell) { val r = p(c).getString("ringing", null); if (r == b.key) p(c).edit().remove("ringing").commit() }
    private fun mark(c: Context, l: List<Bell>) { p(c).edit().putString("called", (called(c) + l.map { "${it.key} ${it.at}" }).takeLast(80).joinToString("\n")).commit() }
    /** what has to call right now. Each moment comes once. Whatever is past its end is told in a notification instead */
    fun due(c: Context, wake: Boolean): List<Bell> {
        val t = System.currentTimeMillis(); val was = called(c).toSet(); val l = all(c).filter { it.ride == null && it.wake == wake && it.at <= t + 500 && "${it.key} ${it.at}" !in was }; mark(c, l); val (live, late) = l.partition { it.end > t }
        for (b in late) { add(c, "missed", b); if (b.k != "habit") missed(c, b) }; return live
    }
    private fun waits(c: Context, wake: Boolean): Boolean { val t = System.currentTimeMillis(); val was = called(c).toSet(); return all(c).any { it.ride == null && it.wake == wake && it.at <= t && "${it.key} ${it.at}" !in was } }

    /* ---------- set with Android ---------- */
    private const val WAKES = 6; private const val SOFT = 6
    private fun intent(c: Context, wake: Boolean) = if (wake) Intent(c, WakeService::class.java) else Intent(c, BubbleService::class.java).setAction(BubbleService.BELL)
    private fun wire(c: Context, wake: Boolean, slot: Int, how: Int) = PendingIntent.getForegroundService(c, (if (wake) 200 else 300) + slot, intent(c, wake).setIdentifier("$wake $slot"), PendingIntent.FLAG_IMMUTABLE or how)

    /**
     * Sets the next ones. A wake-up and getting ready are set as real alarm clocks: Android never moves those and shows its alarm sign for them. Each has a
     * place of its own, so one that is changed can't take another along. An errand and a habit may come a little later while the phone sleeps deeply.
     */
    fun plan(c: Context) {
        val a = c.service<AlarmManager>(); val t = System.currentTimeMillis(); val l = all(c).filter { it.ride == null && it.at > t }; val show = PendingIntent.getActivity(c, 7, Intent(c, DesignActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        for (wake in listOf(true, false)) { if (!wake && !unlocked(c)) continue; val q = l.filter { it.wake == wake }.distinctBy { it.at }.take(if (wake) WAKES else SOFT)
            for (s in 0 until if (wake) WAKES else SOFT) { val b = q.getOrNull(s)
                if (b == null) { wire(c, wake, s, PendingIntent.FLAG_NO_CREATE)?.let { a.cancel(it); it.cancel() }; continue }
                val w = wire(c, wake, s, PendingIntent.FLAG_UPDATE_CURRENT)!!
                if (Build.VERSION.SDK_INT >= 31 && !a.canScheduleExactAlarms()) a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b.at, w) else if (wake || b.k == "ready") a.setAlarmClock(AlarmManager.AlarmClockInfo(b.at, show), w) else a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b.at, w) } }
        for (wake in listOf(true, false)) if ((wake || unlocked(c)) && waits(c, wake)) runCatching { c.startForegroundService(intent(c, wake)) }.onFailure { add(c, "start: ${it.javaClass.simpleName}", null) } // the phone was off, or Struct was stopped
        ends(c)
    }
    /** the page hands over 120 days. Whoever doesn't open Struct for months hears that they end */
    private fun ends(c: Context) {
        val last = json(p(c).getString("hand", null))?.optString("to")?.let { runCatching { LocalDate.parse(it) }.getOrNull() } ?: return; if (!LocalDate.now().isAfter(last.minusDays(14)) || p(c).getString("told", "") == "$last") return; if (all(c).none { LocalDate.parse(it.day.ifEmpty { "2026-01-01" }).isAfter(last.minusDays(16)) }) return
        p(c).edit().putString("told", "$last").apply(); say(c, 6, "Open Struct to keep your alarms", "They are set until ${last.dayOfMonth} ${last.month.name.lowercase().replaceFirstChar { it.uppercase() }}.")
    }
    private fun missed(c: Context, b: Bell) = say(c, 7, "${b.name} at ${Store.clock(b.at)} couldn’t ring", "Struct wasn’t running then. Tap to see what your phone needs.")
    private fun say(c: Context, id: Int, t: String, s: String) {
        val m = c.service<NotificationManager>(); m.createNotificationChannel(NotificationChannel("bells", "Alarms", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(false); setShowBadge(false); description = "An errand, a habit or getting ready, when the bubble can’t be seen. The sound follows the alarm volume." })
        m.notify(id, Notification.Builder(c, "bells").setSmallIcon(R.drawable.ic_dot).setContentTitle(t).setContentText(s).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(c, 8, Intent(c, DesignActivity::class.java).setAction("trust"), PendingIntent.FLAG_IMMUTABLE)).build())
    }

    /* ---------- can it be trusted? ---------- */
    fun next(c: Context) = System.currentTimeMillis().let { t -> all(c).firstOrNull { it.ride == null && it.at > t } }
    fun ringing(c: Context, b: Bell?) { p(c).edit().putString("ringing", b?.key).commit() }
    /** the one that rang when the phone closed Struct */
    fun broken(c: Context): Bell? { val k = p(c).getString("ringing", null) ?: return null; val t = System.currentTimeMillis(); return all(c).firstOrNull { it.key == k && it.at <= t && it.end > t } }
    fun test(c: Context) { p(c).edit().putLong(TEST, System.currentTimeMillis() + 60_000).commit(); plan(c) }
    /** the place that the light is worked out for, kept where a wake-up can read it before the first unlock */
    var Context.place: String?; get() = p(this).getString("place", null); set(v) { p(this).edit().putString("place", v).apply() }
    fun mute(c: Context) = c.service<AudioManager>().getStreamVolume(AudioManager.STREAM_ALARM) == 0

    /** when each one was due and when it rang */
    fun add(c: Context, what: String, b: Bell?, vararg more: Pair<String, Any>) = put(c, "log", (list(c, "log") + JSONObject().put("k", what).put("at", System.currentTimeMillis()).put("n", b?.name ?: "").put("due", b?.at ?: 0).put("id", b?.id ?: "").apply { more.forEach { put(it.first, it.second) } }).takeLast(120))
    fun log(c: Context) = list(c, "log")
    fun tell(o: JSONObject): Pair<String, String> {
        val at = Store.clock(o.getLong("at"), true); val late = o.getLong("at") - o.optLong("due"); val n = o.optString("n")
        return "$at, $n" to when (o.getString("k")) {
            "rang" -> "It rang" + (if (late > 90_000) ", ${long(late)} late" else if (late > 5_000) ", ${late / 1000} seconds late" else " on time") + (if (o.optBoolean("locked")) ", with the phone locked" else "") + (o.optString("mute").let { if (it == "") "." else ". Without a sound: $it." })
            "done" -> "Done."; "later" -> "Later, at ${Store.clock(o.optLong("at2"))}."; "skip" -> "Not this time."; "miss" -> "Nobody answered."
            "missed" -> "It was due at ${Store.clock(o.optLong("due"))}, but Struct wasn’t running."; else -> o.getString("k")
        }
    }
}
