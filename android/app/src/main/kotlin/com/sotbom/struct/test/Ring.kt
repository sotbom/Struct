package com.sotbom.struct.test

import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import kotlin.math.min

/**
 * Plays the sounds, one at a time, by what you chose in Settings: the app's own wood, a part of a file of yours, or nothing. A file that is gone or doesn't open gives way to
 * the wood, and a wake-up is never silent. Whether a silent phone lets a sound through is a rule in Settings, too: then it plays as an alarm, on the alarm volume.
 */
object Ring {
    const val SALAH = "salah"
    /** what plays now. start and span: the part of the file, in milliseconds. v: its full strength */
    private class Voice(val p: MediaPlayer, val pick: Choice.Pick, val usage: Int, val start: Int, val span: Long, var v: Float, val round: Boolean, val rise: Boolean, val part: Boolean) { val since = System.nanoTime() }
    private val main = Handler(Looper.getMainLooper()); private var now: Voice? = null; private var rest = emptyList<Pair<Choice.Pick, String>>(); private var ask: AudioFocusRequest? = null; private var loud = false; private var count = 0; private var kindNow = Loud.TASK
    /** the percent that the last sound really played at. 100 when the louder file was missing */
    var level = 100; private set
    /** what played last: the name of the wood sound, or "own" */
    var what = ""; private set

    @Suppress("DiscouragedApi") private fun wood(c: Context, name: String) = c.resources.getIdentifier("struct_$name", "raw", c.packageName).takeIf { it != 0 }?.let { Uri.parse("android.resource://${c.packageName}/$it") }
    private fun talking(a: AudioManager) = a.mode == AudioManager.MODE_IN_CALL || a.mode == AudioManager.MODE_IN_COMMUNICATION
    private fun usage(alarm: Boolean) = if (alarm) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_NOTIFICATION

    /** why a sound that follows the phone stays away right now. null: it may play */
    private fun why(c: Context): String? {
        val a = c.service<AudioManager>()
        return if (Quiet.holds(c, Store(c))) "it was Salah" else if (a.ringerMode != AudioManager.RINGER_MODE_NORMAL) "your phone was on silent"
            else if (c.service<NotificationManager>().currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) "Do Not Disturb was on" else if (a.mode != AudioManager.MODE_NORMAL) "you were in a call" else busy(c)
    }
    private fun busy(c: Context) = if (c.service<AudioManager>().activeRecordingConfigurations.isNotEmpty()) "something was recording" else if (loud) "a reminder was ringing" else null

    /**
     * key: wake, ready, errand, habit, adhaan, last, call, end, deep, shallow, break, or end_deep and the like for a task that ends as the next begins.
     * null: it plays. Otherwise why it doesn't, for the list of what happened
     */
    fun sound(c: Context, key: String): String? {
        val task = key.substringBefore('_') in Choice.KEYS[Loud.TASK]!!; val a = c.service<AudioManager>(); val l = parts(c, key); if (l.isEmpty()) return "you switched it off"; val through = Choice.through(c, key)
        val no = if (!through) why(c) else if (talking(a)) "you were in a call" else if (a.getStreamVolume(AudioManager.STREAM_ALARM) == 0) "the alarm volume is at zero" else if (task) (if (Quiet.holds(c, Store(c))) "it was Salah" else busy(c)) else null
        if (no != null) return no; val kind = if (task) Loud.TASK else Loud.ALARM; if (Loud.percent(c, kind) == 0) return "you turned them down to zero"
        stop(c); hold(c, usage(through)); rest = l; kindNow = kind; val round = key == "wake"; if (!next(c, usage(through), round) && !(round && bare(c))) { stop(c); return "the sound didn’t open" }
        loud = !task; val v = now; val turn = ++count
        // a file that opens but never begins: after two seconds the wood takes over
        if (round) main.postDelayed({ if (now === v && runCatching { v?.p?.isPlaying }.getOrNull() != true) { rest = listOf(Choice.pick(c, "wake").plain() to "wake"); if (!next(c, usage(true), true)) bare(c) } }, 2_000)
        else main.postDelayed({ if (count == turn) stop(c) }, l.sumOf { if (it.first.file) it.first.span else 8_000L } + 6_000)
        return null
    }
    /** The end of one task and the start of the next come as one file, made to meet. As soon as one of the two isn't wood, they come one after the other */
    private fun parts(c: Context, key: String): List<Pair<Choice.Pick, String>> {
        if (key.startsWith("end_")) { val a = Choice.pick(c, "end"); val b = Choice.pick(c, key.removePrefix("end_")); if (a.k == "wood" && b.k == "wood") return listOf(a to key); return listOf(a, b).filter { it.k != "none" }.map { it to it.wood } }
        val q = Choice.pick(c, key); return if (q.k == "none") emptyList() else listOf(q to q.wood)
    }
    private fun next(c: Context, usage: Int, round: Boolean): Boolean {
        now?.let { drop(it) }; now = null; main.removeCallbacks(beat)
        while (rest.isNotEmpty()) { val (q, name) = rest[0]; rest = rest.drop(1); val v = open(c, q, name, usage, Loud.percent(c, kindNow), round, 0, round && q.file) ?: continue; now = v; if (v.part) main.post(beat); return true }; return false
    }
    /** the phone's own alarm sound, when nothing else opens */
    private fun bare(c: Context): Boolean { val u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: return false; now = start(c, u, usage(true), 1f, 0, true)?.let { Voice(it, Choice.Pick("wake", "wood"), usage(true), 0, 0, 1f, true, false, false) }; return now != null }

    private fun how(usage: Int) = AudioAttributes.Builder().setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
    private fun start(c: Context, u: Uri, usage: Int, v: Float, from: Int, round: Boolean) = runCatching { MediaPlayer().apply {
        setAudioAttributes(how(usage)); setWakeMode(c, PowerManager.PARTIAL_WAKE_LOCK); setOnCompletionListener { m -> now?.let { if (it.p === m) over(c, it) } }; setOnErrorListener { m, _, _ -> now?.let { if (it.p === m) broken(c, it) }; true }
        try { setDataSource(c, u); isLooping = round; prepare(); setVolume(v, v); if (from > 0) seekTo(from.toLong(), MediaPlayer.SEEK_CLOSEST); start() } catch (e: Exception) { release(); throw e } } }.getOrNull()

    /** The one place that decides how loud a sound is and what plays. from: where in the part it begins */
    private fun open(c: Context, q: Choice.Pick, name: String, usage: Int, percent: Int, round: Boolean, from: Int, rise: Boolean): Voice? {
        val p = if (percent > 100 && Loud.ears(c)) 100 else percent; level = p; what = name
        if (q.file) {
            val g = Loud.own(q, p); val f = if (g > 1) Loud.file(c, Choice.name(q, p), p) else null; val v = min(1.0, g).toFloat(); val soft = if (rise) v * .12f else v
            val m = if (f != null) start(c, Uri.fromFile(f), usage, soft, from, false) else start(c, Uri.fromFile(Choice.file(c, q.f)), usage, soft, q.from + from, false)
            if (m != null) { what = "own"; return Voice(m, q, usage, if (f != null) 0 else q.from, q.span, v, round, rise, true) }
        }
        val x = Loud.file(c, name, p)?.let { start(c, Uri.fromFile(it), usage, 1f, from, round) }; if (x != null) return Voice(x, q, usage, 0, 0, 1f, round, false, false)
        level = min(100, p); val v = Loud.gain(p); return wood(c, name)?.let { start(c, it, usage, v, from, round) }?.let { Voice(it, q, usage, 0, 0, v, round, false, false) }
    }
    /** follows the part of your file: louder at first where it should be, softer at its end, and round again for a wake-up */
    private val beat = object : Runnable { override fun run() {
        val v = now?.takeIf { it.part } ?: return; val c = held ?: return; val t = (runCatching { v.p.currentPosition }.getOrNull() ?: return) - v.start; val left = v.span - t
        if (left < 40) over(c, v) else { val g = v.v * (if (v.rise) min(1f, .12f + .88f * ((System.nanoTime() - v.since) / 3e10f)) else 1f) * min(1f, left / 600f); runCatching { v.p.setVolume(g, g) } }
        if (now === v) main.postDelayed(this, 50)
    } }
    private fun over(c: Context, v: Voice) { if (v.round && v.part && pull?.left != true) runCatching { v.p.seekTo(v.start.toLong(), MediaPlayer.SEEK_CLOSEST); if (!v.p.isPlaying) v.p.start() } else if (!next(c, v.usage, v.round)) stop(c) }
    /** a file that broke while it played */
    private fun broken(c: Context, v: Voice) { if (v.pick.file && v.part) rest = listOf(v.pick.plain() to v.pick.wood) + rest; if (!next(c, v.usage, v.round) && !(v.pick.key == "wake" && bare(c))) stop(c) }
    private fun drop(v: Voice) { runCatching { v.p.release() } }
    private var held: Context? = null
    private fun hold(c: Context, usage: Int) { held = c.applicationContext; ask = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(how(usage)).build().also { c.service<AudioManager>().requestAudioFocus(it) } } // refused? It plays anyway
    fun stop(c: Context) { count++; pull = null; rest = emptyList(); main.removeCallbacks(beat); now?.let { drop(it) }; now = null; loud = false; ask?.let { c.service<AudioManager>().abandonAudioFocusRequest(it) }; ask = null }
    /** the sound at the adhaan ends when you leave for Salah */
    fun leave(c: Context) { if (now?.pick?.key == "adhaan") stop(c) }

    /* ---------- while you pull the slider ---------- */
    private class Pull(val kind: String) { var percent = 0; var at = 0; var left = false }
    private var pull: Pull? = null
    /** what you hear then: the softest of each kind on a small speaker, or the next one that isn't switched off */
    private fun sample(c: Context, k: String) = (if (k == Loud.ALARM) listOf("last", "errand", "wake") else listOf("deep", "end", "shallow", "break")).map { Choice.pick(c, it) }.firstOrNull { it.k != "none" }
    /** Plays the real sound on its real volume, again and again, as loud as the slider stands. Answers with what to know about it, or nothing */
    fun pull(c: Context, k: String, percent: Int): String {
        val a = c.service<AudioManager>(); val q = sample(c, k); val alarm = q != null && Choice.through(c, q.key); val s = if (alarm) AudioManager.STREAM_ALARM else AudioManager.STREAM_NOTIFICATION
        val no = if (talking(a)) "call" else if (!alarm && a.ringerMode != AudioManager.RINGER_MODE_NORMAL) "silent" else if (!alarm && c.service<NotificationManager>().currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) "dnd" else if (a.getStreamVolume(s) == 0) "zero" else null
        if (no != null || percent == 0 || q == null) { main.post { stop(c) }; return no ?: "" }
        main.post { heard(c, k, q, usage(alarm), percent) }
        return if (percent > 100 && Loud.ears(c)) "ears" else if (a.getStreamVolume(s) * 3 < a.getStreamMaxVolume(s) * 2) "low" else ""
    }
    private fun heard(c: Context, k: String, q: Choice.Pick, usage: Int, percent: Int) {
        val p = if (percent > 100 && Loud.ears(c)) 100 else percent; val w = pull?.takeIf { it.kind == k && now != null } ?: run { stop(c); hold(c, usage); Pull(k).also { pull = it } }
        w.percent = p; if (w.left) { w.left = false; if (now?.part == false) runCatching { now?.p?.isLooping = true } }
        val need = p > 100 && (if (q.file) Loud.own(q, p) > 1 && Loud.file(c, Choice.name(q, p), p) == null else Loud.file(c, q.wood, p) == null)
        if (need) return Loud.work.execute { if (w.percent == p) { if (q.file) Loud.makeOwn(c, q, p) else Loud.make(c, q.wood, p); main.post { if (pull === w && w.percent == p) swap(c, w, q, usage) } } }
        val v = now; val same = v != null && w.at > 0 && (if (q.file) Loud.own(q, p) <= 1 && v.start == q.from else p <= 100 && w.at <= 100)
        if (same) { v!!.v = if (q.file) Loud.own(q, p).toFloat() else Loud.gain(p); w.at = p; level = p; if (!v.part) runCatching { v.p.setVolume(v.v, v.v) } } else swap(c, w, q, usage)
    }
    /** the new one takes over where the old one is */
    private fun swap(c: Context, w: Pull, q: Choice.Pick, usage: Int) {
        if (w.at == w.percent) return; val old = now; val from = old?.let { runCatching { it.p.currentPosition - it.start }.getOrNull() }?.coerceAtLeast(0) ?: 0; val v = open(c, q, q.wood, usage, w.percent, true, from, false) ?: return
        now = v; if (w.left && !v.part) runCatching { v.p.isLooping = false }; w.at = w.percent; old?.let { drop(it) }; main.removeCallbacks(beat); if (v.part) main.post(beat)
    }
    /** you let go: it plays to its end, and that's it */
    fun pulled(c: Context) { main.post { val w = pull ?: return@post; w.left = true; if (now?.part == false) runCatching { now?.p?.isLooping = false }; main.postDelayed({ if (pull === w && w.left) stop(c) }, 5_000) } }
}
