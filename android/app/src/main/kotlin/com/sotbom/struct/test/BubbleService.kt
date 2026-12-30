package com.sotbom.struct.test

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.ApplicationExitInfo
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.widget.RemoteViews

/**
 * Follows the day. It wakes only when something begins or ends: an exact alarm does that, also while the phone sleeps, and it brings the bubble back if the
 * phone closes it. In between, the bubble counts by itself while the screen is on, and Android counts in the notification.
 */
class BubbleService : Service(), Island.Acts {
    private lateinit var store: Store
    private lateinit var island: Island
    private val hand = Handler(Looper.getMainLooper())
    private val tick = Runnable { check(null) }
    private var now = Days(emptyList()).at(0)

    private val screen = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { island.awake = !locked(); if (i.action != Intent.ACTION_SCREEN_OFF) check(null) }
    }

    override fun onCreate() {
        super.onCreate(); me = this; store = Store(this); island = Island(this, store, this); island.awake = !locked()
        registerReceiver(screen, IntentFilter().apply { addAction(Intent.ACTION_USER_PRESENT); addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_SCREEN_OFF); addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED) })
    }

    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        val what = intent?.action; now = store.days().at(time()); front() // Android wants the notice within seconds of every start
        if (store.on && store.open && fresh) cameBack(what)
        fresh = false
        when (what) {
            GONE -> { store.add("pulled", "n" to name()); hand.postDelayed({ if (me === this) front() }, 300) }
            BACK -> back()
        }
        check(what)
        if (what == ASK && me != null) { if (!island.up) island.show(now, false); island.ask() }
        return START_STICKY
    }

    private fun cameBack(what: String?) {
        when (what) {
            BOOT -> store.add("boot")
            UPDATE -> store.add("update")
            else -> { val x = runCatching { service<ActivityManager>().getHistoricalProcessExitReasons(packageName, 0, 5) }.getOrNull()?.firstOrNull { it.processName == packageName && it.timestamp > store.opened }
                store.add("killed", "when" to (x?.timestamp ?: time()), "why" to why(x)) }
        }
    }

    private fun why(x: ApplicationExitInfo?) = when (x?.reason) {
        ApplicationExitInfo.REASON_LOW_MEMORY -> "Memory was short."
        ApplicationExitInfo.REASON_USER_REQUESTED -> "It was swiped away or force stopped."
        ApplicationExitInfo.REASON_CRASH, ApplicationExitInfo.REASON_CRASH_NATIVE, ApplicationExitInfo.REASON_ANR -> "The app itself failed."
        ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "The phone said it used too much power."
        ApplicationExitInfo.REASON_SIGNALED, ApplicationExitInfo.REASON_FREEZER, ApplicationExitInfo.REASON_OTHER -> "The phone’s system ended it."
        null -> "The phone gave no reason."
        else -> "Reason code ${x.reason}."
    }

    /** Looks at the clock and the day, and puts everything right: the bubble, the notification, the sound and the next alarm */
    fun check(what: String?) {
        val was = now; now = store.days().at(time()); schedule(this, now)
        hush(this, now, was)
        if (!store.on && store.example == null || now.phase == Phase.NONE) return end()
        if (!store.open) { store.open = true; store.opened = time() }
        if (now.key != store.shown) {
            // while you change the day on the page, the bubble waits until you leave the page
            if (what == EDIT && DesignActivity.inFront) island.clear() else { store.shown = now.key; begin() }
        } else if (island.up || !store.swiped) island.show(now, false)
        front(); hand.removeCallbacks(tick); if (now.change > 0) hand.postDelayed(tick, (now.change - time() + 30).coerceIn(30, 3_600_000)); changed()
    }

    /** Something new begins: the bubble opens. A light buzz for work and for the adhaan, none for a break or your own time */
    private fun begin() {
        val e = island.show(now, true)
        store.add(if (e == null) "show" else "hidden", "n" to name(), "late" to (time() - now.from), "locked" to locked(), *(if (e != null && e != "off") arrayOf("error" to e) else emptyArray()))
        if (now.phase == Phase.ADHAAN) Buzz.play(this, "60,120,60", true) else if (now.phase == Phase.TASK && now.box!!.work) Buzz.play(this, "24", true)
    }

    private fun end() {
        island.clear(); hand.removeCallbacks(tick); store.open = false; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); changed()
    }

    /* ---------- what you do on the bubble ---------- */
    override fun swiped() { store.swiped = true; store.add("swipe", "n" to name()) }
    override fun said(what: String, t: Task?) {
        if (store.example == null) store.answer(now, what, t) else return
        store.add("said", "n" to name(), "what" to (if (what == "on") "On it" else if (what == "break") "On a break" else "Something else, ${t?.name}")); front(); DesignActivity.answered()
    }
    override fun back() { val b = now.box ?: return; if (!now.salah) return; store.back(b, time()); DesignActivity.back(); check(null) }

    private fun name() = now.box?.name ?: now.ended?.let { "After ${it.name}" } ?: "Free time"
    private fun locked() = service<KeyguardManager>().isKeyguardLocked || !service<PowerManager>().isInteractive
    private fun time() = System.currentTimeMillis()

    /* ---------- the notification ---------- */
    private fun front() {
        service<NotificationManager>().createNotificationChannel(NotificationChannel("task", "The running task", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false); description = "Its name and the time that is left. It makes no sound." })
        val n = now; val b = n.box; val said = store.said(n).takeIf { n.phase == Phase.TASK || n.phase == Phase.FREE }; val what = said?.optString("what")
        var title = when (n.phase) { Phase.FREE -> "Free time"; Phase.DONE -> "${n.ended?.name} has ended"; Phase.NONE -> "Struct"; else -> b!!.name }
        val about = when (n.phase) {
            Phase.TASK -> "${long(b!!.end - b.start)}, until ${Store.clock(b.end)}"; Phase.FREE -> "Until ${Store.clock(n.until)}"; Phase.DONE -> "Nothing more is planned today"; Phase.NONE -> "Getting your day"
            Phase.ADHAAN -> "Time for wudu"; Phase.SALAH -> if (Quiet.holds(this, store)) "Silent until ${Store.clock(b!!.end)}" else "Until ${Store.clock(b!!.end)}"
        }.let { if (what == "else" || what == "break") "Until ${Store.clock(n.until)}" else it } // short, because the countdown needs the room
        if (what == "else") title = said.optString("n"); if (what == "break") title = "On a break"
        val then = if (n.phase == Phase.ADHAAN) "Congregation at ${Store.clock(b!!.stand)}" else n.next?.takeIf { n.phase != Phase.DONE && n.phase != Phase.NONE }?.let { "Next: ${it.name} at ${Store.clock(it.start)}" }
        val kind = if (what == "else") (if (said.optInt("d") == 1) "deep" else "shallow") else if (what == "break") "rest" else b?.kind ?: "rest"
        val hue = if (what == "else") store.tasks().firstOrNull { it.name == title }?.color ?: Days.color("slate") else if (n.salah) Island.SKY[b!!.name]?.get(1) ?: 0 else b?.color ?: 0
        val color = if (hue == 0 || kind == "rest") 0xff7a8a88.toInt() else if (Look(this).isDark) Island.mix(hue, -1, .42f) else hue; val counts = n.phase != Phase.DONE && n.phase != Phase.NONE
        fun view(tall: Boolean) = RemoteViews(packageName, R.layout.running).apply {
            setImageViewResource(R.id.mark, if (n.salah || kind == "deep") R.drawable.mark_deep else if (kind == "shallow" || kind == "none") R.drawable.mark_shallow else R.drawable.mark_rest); setInt(R.id.mark, "setColorFilter", color)
            setTextViewText(R.id.name, title); setTextViewText(R.id.about, about); setTextViewText(R.id.then, then); setViewVisibility(R.id.then, if (tall && then != null) android.view.View.VISIBLE else android.view.View.GONE)
            setChronometer(R.id.left, SystemClock.elapsedRealtime() + n.until - time(), null, counts); setChronometerCountDown(R.id.left, true); setViewVisibility(R.id.left, if (counts) android.view.View.VISIBLE else android.view.View.GONE)
        }
        val over = android.provider.Settings.canDrawOverlays(this)
        val tap = if (over) send(ASK, 2) else PendingIntent.getActivity(this, 3, Intent(this, DesignActivity::class.java).setAction("now"), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        fun make() = Notification.Builder(this, "task").setSmallIcon(R.drawable.ic_dot).setColor(color).setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setCategory(Notification.CATEGORY_PROGRESS)
            .apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }
        val pub = make().setContentTitle("A task is running").apply { if (counts) setShowWhen(true).setWhen(n.until).setUsesChronometer(true).setChronometerCountDown(true) }.build()
        val note = make().setContentTitle(title).setContentText(about).setStyle(Notification.DecoratedCustomViewStyle()).setCustomContentView(view(false)).setCustomBigContentView(view(true))
            .setContentIntent(tap).setDeleteIntent(send(GONE, 4)).setPublicVersion(pub).apply { if (n.salah) addAction(Notification.Action.Builder(null, "I’m back", send(BACK, 5)).build()) }.build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(1, note)
    }
    private fun send(action: String, code: Int) = PendingIntent.getForegroundService(this, code, Intent(this, BubbleService::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    override fun onConfigurationChanged(c: Configuration) { island.again(); front() }
    override fun onTaskRemoved(root: Intent?) { store.add("swiped") }
    override fun onDestroy() { me = null; runCatching { unregisterReceiver(screen) }; island.clear(); hand.removeCallbacksAndMessages(null); super.onDestroy() }
    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val DUE = "due"; const val ASK = "ask"; const val GONE = "gone"; const val BACK = "back"; const val EDIT = "edit"; const val BOOT = "boot"; const val UPDATE = "update"
        /** true until this process has started the service once */
        private var fresh = true
        private var me: BubbleService? = null
        /** the tests screen listens here while it is open */
        var listener: (() -> Unit)? = null
        private fun changed() { listener?.invoke() }

        private fun alarm(c: Context) = PendingIntent.getForegroundService(c, 1, Intent(c, BubbleService::class.java).setAction(DUE), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        private fun schedule(c: Context, n: Now) {
            val a = c.service<AlarmManager>(); if (!Store(c).let { it.on || it.example != null } || n.change <= 0) return a.cancel(alarm(c))
            if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.change, alarm(c)) else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.change, alarm(c))
        }

        /** Silent while a prayer runs, and at no other time. Also right after the phone or Struct was closed in the middle of one */
        private fun hush(c: Context, n: Now, was: Now? = null) {
            val s = Store(c); val old = s.quiet; val start = was == null
            if (n.phase == Phase.SALAH && (s.on || s.example != null)) {
                val new = was?.key != n.key; if (old && !new) return
                if (Quiet.set(c, true)) { if (!old) s.add("quiet", "n" to n.box!!.name) } else if (new && !start) s.add("noquiet")
            } else if (old || start && s.rule != null) { Quiet.set(c, false); if (old) s.add("loud") }
        }

        /** Something may have changed: the day, the clock, a switch. Starts the service only if there is something to show */
        fun look(c: Context, what: String = DUE) {
            me?.let { return it.check(what) }
            val s = Store(c); val n = s.days().at(System.currentTimeMillis()); schedule(c, n); hush(c, n)
            if ((s.on || s.example != null) && n.phase != Phase.NONE) runCatching { c.startForegroundService(Intent(c, BubbleService::class.java).setAction(what)) }.onFailure { s.add("start: ${it.javaClass.simpleName}") }
            else changed()
        }
        fun switch(c: Context, on: Boolean) { val s = Store(c); if (s.on != on) { s.on = on; s.add(if (on) "on" else "off") }; s.example = null; if (on) s.shown = ""; look(c) }
        fun example(c: Context, kind: String) { val s = Store(c); s.example = kind to System.currentTimeMillis(); s.shown = ""; look(c) }
    }
}

/** After the phone restarts, the app is updated, or the clock or the time zone changes, look at the day again. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == Intent.ACTION_MY_PACKAGE_REPLACED) { Updates.replaced(c); Store(c).moveIn() }
        BubbleService.look(c, when (i.action) { Intent.ACTION_BOOT_COMPLETED -> BubbleService.BOOT; Intent.ACTION_MY_PACKAGE_REPLACED -> BubbleService.UPDATE; else -> BubbleService.DUE })
    }
}
