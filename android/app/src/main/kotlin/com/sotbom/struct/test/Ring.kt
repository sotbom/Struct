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
 * Plays the app's sounds, one at a time. Each has a name. It plays from a choice, which can later be a file of your own, and otherwise from the app's file with that name.
 * The reminder of a Salah plays as an alarm: a silent phone lets it through, and the alarm volume decides how loud it is. The sounds of tasks follow the phone: silent means silent.
 */
object Ring {
    const val SALAH = "salah"
    private val main = Handler(Looper.getMainLooper()); private var now: MediaPlayer? = null; private var ask: AudioFocusRequest? = null; private var loud = false

    /** your own choice first, then the app's own file struct_NAME */
    fun source(c: Context, name: String): Uri? = (if (!Bells.unlocked(c)) null else c.getSharedPreferences("sounds", Context.MODE_PRIVATE).getString(name, null)?.let { Uri.parse(it) }) ?: own(c, name)
    @Suppress("DiscouragedApi") private fun own(c: Context, name: String) = c.resources.getIdentifier("struct_$name", "raw", c.packageName).takeIf { it != 0 }?.let { Uri.parse("android.resource://${c.packageName}/$it") }

    /** why a task sound stays away right now. null: it may play */
    fun why(c: Context): String? {
        val a = c.service<AudioManager>()
        return if (Quiet.holds(c, Store(c))) "it was Salah" else if (a.ringerMode != AudioManager.RINGER_MODE_NORMAL) "your phone was on silent"
            else if (c.service<NotificationManager>().currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) "Do Not Disturb was on"
            else if (a.mode != AudioManager.MODE_NORMAL) "you were in a call" else if (a.activeRecordingConfigurations.isNotEmpty()) "something was recording"
            else if (loud) "a reminder was ringing" else null
    }

    /** null: it plays. Otherwise why it doesn't, for the list of what happened */
    fun task(c: Context, name: String): String? = why(c) ?: play(c, name, AudioAttributes.USAGE_NOTIFICATION, 8_000)
    /** again and again until someone answers. Not even a missing file may keep a wake-up quiet, so the phone's own alarm sound stands behind it */
    fun wake(c: Context): String? {
        val a = c.service<AudioManager>(); if (a.mode == AudioManager.MODE_IN_CALL || a.mode == AudioManager.MODE_IN_COMMUNICATION) return "you were in a call"
        if (a.getStreamVolume(AudioManager.STREAM_ALARM) == 0) return "the alarm volume is at zero"; return play(c, "wake", AudioAttributes.USAGE_ALARM, 0)
    }
    fun alarm(c: Context, name: String): String? {
        val a = c.service<AudioManager>(); if (a.mode == AudioManager.MODE_IN_CALL || a.mode == AudioManager.MODE_IN_COMMUNICATION) return "you were in a call"
        if (a.getStreamVolume(AudioManager.STREAM_ALARM) == 0) return "the alarm volume is at zero"; return play(c, name, AudioAttributes.USAGE_ALARM, 12_000)
    }

    private fun kind(usage: Int) = if (usage == AudioAttributes.USAGE_ALARM) Loud.ALARM else Loud.TASK
    private fun how(usage: Int) = AudioAttributes.Builder().setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
    private fun start(c: Context, u: Uri, usage: Int, v: Float, round: Boolean = false, from: Int = 0) = runCatching { MediaPlayer().apply { setAudioAttributes(how(usage)); setWakeMode(c, PowerManager.PARTIAL_WAKE_LOCK); setOnCompletionListener { if (now === it) stop(c) }; setOnErrorListener { m, _, _ -> if (now === m) stop(c); true }; try { setDataSource(c, u); isLooping = round; prepare(); setVolume(v, v); if (from > 0) seekTo(from); start() } catch (e: Exception) { release(); throw e } } }.getOrNull()
    /** The one place that decides how loud a sound is. Past 100% there is a louder file, and if that is missing or doesn't open, the normal one plays */
    private fun open(c: Context, name: String, usage: Int, round: Boolean = false, from: Int = 0, percent: Int = Loud.percent(c, kind(usage))): MediaPlayer? {
        val q = if (percent > 100 && Loud.ears(c)) 100 else percent; val v = Loud.gain(q); level = q
        Loud.file(c, name, q)?.let { f -> start(c, Uri.fromFile(f), usage, 1f, round, from)?.let { return it } }; level = min(100, q)
        return source(c, name)?.let { start(c, it, usage, v, round, from) } ?: own(c, name)?.let { start(c, it, usage, v, round, from) } // a file of yours that is gone falls back to the app's own
    }
    /** the percent that the last sound really played at. 100 when the louder file was missing */
    var level = 100; private set

    private fun play(c: Context, name: String, usage: Int, most: Long): String? {
        stop(c); if (Loud.percent(c, kind(usage)) == 0) return "you turned them down to zero"; hold(c, usage)
        val p = open(c, name, usage, most == 0L) ?: (if (most == 0L) RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)?.let { start(c, it, usage, 1f, true) } else null); if (p == null) { stop(c); return "the sound didn’t open" }
        now = p; loud = usage == AudioAttributes.USAGE_ALARM; if (most > 0) main.postDelayed({ if (now === p) stop(c) }, most); return null
    }
    private fun hold(c: Context, usage: Int) { ask = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(how(usage)).build().also { c.service<AudioManager>().requestAudioFocus(it) } } // refused? It plays anyway
    fun stop(c: Context) { pull = null; now?.let { runCatching { it.release() } }; now = null; loud = false; ask?.let { c.service<AudioManager>().abandonAudioFocusRequest(it) }; ask = null }

    /* ---------- while you pull the slider ---------- */
    private class Pull(val kind: String) { var percent = 0; var at = 0; var left = false }
    private var pull: Pull? = null
    /** Plays the real sound on its real volume, again and again, as loud as the slider stands. Answers with what to know about it, or nothing */
    fun pull(c: Context, k: String, percent: Int): String {
        val a = c.service<AudioManager>(); val task = k == Loud.TASK; val s = if (task) AudioManager.STREAM_NOTIFICATION else AudioManager.STREAM_ALARM
        val no = if (a.mode == AudioManager.MODE_IN_CALL || a.mode == AudioManager.MODE_IN_COMMUNICATION) "call" else if (task && a.ringerMode != AudioManager.RINGER_MODE_NORMAL) "silent"
            else if (task && c.service<NotificationManager>().currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) "dnd" else if (a.getStreamVolume(s) == 0) "zero" else null
        if (no != null || percent == 0) { main.post { stop(c) }; return no ?: "" }
        main.post { heard(c, k, percent) }
        return if (percent > 100 && Loud.ears(c)) "ears" else if (a.getStreamVolume(s) * 3 < a.getStreamMaxVolume(s) * 2) "low" else ""
    }
    private fun heard(c: Context, k: String, percent: Int) {
        val q = if (percent > 100 && Loud.ears(c)) 100 else percent; val old = pull; val w = old?.takeIf { it.kind == k && now != null } ?: run { stop(c); hold(c, if (k == Loud.TASK) AudioAttributes.USAGE_NOTIFICATION else AudioAttributes.USAGE_ALARM); Pull(k).also { pull = it } }
        w.percent = q; if (w.left) { w.left = false; runCatching { now?.isLooping = true } }; val n = Loud.sample(k)
        if (q > 100 && Loud.file(c, n, q) == null) return Loud.work.execute { if (w.percent == q) { Loud.make(c, n, q); main.post { if (pull === w && w.percent == q) swap(c, w, n) } } }
        if (q <= 100 && w.at in 1..100) { val v = Loud.gain(q); w.at = q; runCatching { now?.setVolume(v, v) } } else swap(c, w, n)
    }
    /** the new one takes over where the old one is */
    private fun swap(c: Context, w: Pull, name: String) {
        if (w.at == w.percent) return; val old = now; val from = runCatching { old?.currentPosition }.getOrNull() ?: 0; val p = open(c, name, if (w.kind == Loud.TASK) AudioAttributes.USAGE_NOTIFICATION else AudioAttributes.USAGE_ALARM, true, from, w.percent) ?: return
        now = p; if (w.left) runCatching { p.isLooping = false }; w.at = w.percent; old?.let { runCatching { it.release() } }
    }
    /** you let go: it plays to its end, and that's it */
    fun pulled(c: Context) { main.post { val w = pull ?: return@post; w.left = true; runCatching { now?.isLooping = false }; main.postDelayed({ if (pull === w && w.left) stop(c) }, 4_000) } }
}
