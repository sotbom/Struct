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
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager

/** Shows the dot when a check-in is due. An exact alarm keeps the time while the phone sleeps, and brings the test back if the phone closes it. */
class DotService : Service() {
    private lateinit var diary: Diary
    private lateinit var overlay: DotOverlay
    private val clock = Handler(Looper.getMainLooper())
    private val tick = Runnable { check() }

    private val screen = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { if (!locked()) diary.change { if (it.optBoolean("locked") && !it.has("seen") && !it.has("answer")) it.put("seen", System.currentTimeMillis()) } }
    }

    override fun onCreate() {
        super.onCreate(); alive = true
        diary = Diary(this)
        overlay = DotOverlay(this, diary, ::answered)
        registerReceiver(screen, IntentFilter().apply { addAction(Intent.ACTION_USER_PRESENT); addAction(Intent.ACTION_SCREEN_ON) })
    }

    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        front()
        val what = intent?.action
        if (what == STOP) {
            if (diary.running) diary.add("stop")
            diary.running = false; diary.open = false; overlay.clear(); quiet()
            stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); changed()
            return START_NOT_STICKY
        }
        if (diary.running && diary.open && fresh) cameBack(what)
        fresh = false
        when (what) {
            START -> { diary.every = intent.getIntExtra("every", 30); diary.running = true; diary.due = now() + diary.every * 60_000L; diary.add("start", "every" to diary.every) }
            SOON -> { if (!diary.running) { diary.running = true; diary.add("start", "every" to diary.every) }; diary.due = now() + 10_000 }
        }
        if (!diary.running) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return START_NOT_STICKY }
        if (!diary.open) { diary.open = true; diary.opened = now() }
        check()
        return START_STICKY
    }

    private fun cameBack(what: String?) {
        when (what) {
            BOOT -> diary.add("boot")
            UPDATE -> diary.add("update")
            else -> {
                val x = runCatching { service<ActivityManager>().getHistoricalProcessExitReasons(packageName, 0, 5) }.getOrNull()
                    ?.firstOrNull { it.processName == packageName && it.timestamp > diary.opened }
                diary.add("killed", "when" to (x?.timestamp ?: now()), "why" to why(x), "opened" to (what == OPENED))
            }
        }
        diary.opened = now()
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

    private fun check() {
        if (!diary.running) return
        if (now() >= diary.due - 200) show()
        schedule(); front(); changed()
    }

    private fun show() {
        val due = diary.due
        diary.due = now() + diary.every * 60_000L
        if (overlay.busy()) return // you're answering the last one
        diary.change { if (!it.has("answer")) it.put("gone", true) }
        val error = overlay.dot()
        diary.add("ask", "due" to due, "locked" to locked(), *(if (error == null) emptyArray() else arrayOf("error" to error)))
    }

    private fun answered(what: String) {
        diary.change { it.put("answer", what).put("answered", now()) }
        diary.due = now() + diary.every * 60_000L
        check()
    }

    private fun locked() = service<KeyguardManager>().isKeyguardLocked || !service<PowerManager>().isInteractive

    private fun alarm() = PendingIntent.getForegroundService(this, 1, Intent(this, DotService::class.java).setAction(DUE), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun schedule() {
        val a = service<AlarmManager>()
        if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, diary.due, alarm())
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, diary.due, alarm())
        clock.removeCallbacks(tick); clock.postDelayed(tick, (diary.due - now()).coerceAtLeast(0))
    }

    private fun quiet() { clock.removeCallbacks(tick); service<AlarmManager>().cancel(alarm()) }

    /** Android asks for a notice while the test runs. It makes no sound. */
    private fun front() {
        service<NotificationManager>().createNotificationChannel(
            NotificationChannel("dot", "Check-ins are on", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
        val open = PendingIntent.getActivity(this, 2, Intent(this, TestsActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getForegroundService(this, 3, Intent(this, DotService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, "dot").setSmallIcon(R.drawable.ic_dot).setColor(0xfff4603f.toInt())
            .setContentTitle("Check-ins are on")
            .setContentText(if (diary.due > now()) "Next dot at ${Diary.clock(diary.due)}" else "A silent dot, over any app")
            .setContentIntent(open).setOngoing(true).setShowWhen(false)
            .setForegroundServiceBehavior31()
            .addAction(Notification.Action.Builder(null, "Stop", stop).build()).build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(1, n)
    }

    private fun Notification.Builder.setForegroundServiceBehavior31() =
        if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) else this

    override fun onTaskRemoved(root: Intent?) { if (diary.running) diary.add("swiped"); changed() }
    override fun onDestroy() { alive = false; runCatching { unregisterReceiver(screen) }; overlay.clear(); clock.removeCallbacks(tick); super.onDestroy() }
    override fun onBind(intent: Intent?): IBinder? = null

    private fun now() = System.currentTimeMillis()

    companion object {
        const val START = "start"; const val STOP = "stop"; const val SOON = "soon"; const val DUE = "due"; const val BOOT = "boot"; const val UPDATE = "update"; const val OPENED = "opened"
        /** true until this process has started the service once */
        private var fresh = true
        private var alive = false
        /** the tests screen listens here while it is open */
        var listener: (() -> Unit)? = null
        private fun changed() { listener?.invoke() }
        /** If the phone closed the test for good, opening the app starts it again */
        fun wake(c: Context) { if (!alive && Diary(c).running) send(c, OPENED) }
        fun send(c: Context, action: String, every: Int = 30) { c.startForegroundService(Intent(c, DotService::class.java).setAction(action).putExtra("every", every)) }
    }
}

/** After the phone restarts or the app is updated, carry on if the test was running. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == Intent.ACTION_MY_PACKAGE_REPLACED) Updates.replaced(c)
        if (!Diary(c).running) return
        when (i.action) {
            Intent.ACTION_BOOT_COMPLETED -> DotService.send(c, DotService.BOOT)
            Intent.ACTION_MY_PACKAGE_REPLACED -> DotService.send(c, DotService.UPDATE)
        }
    }
}
