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
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import kotlin.math.max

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
    /** the prayer you ticked a moment ago, which you can still take back, and the question that follows an answer */
    private var undo: Box? = null; private var step: Step? = null
    private val forget = Runnable { undo = null; check(null) }
    private fun look(): Now { val t = time(); val n = store.days().at(t, undo); today = n; step?.let { q -> n.step = q }; val c = call ?: return n; return Now(Phase.BELL, null, rang, c.until, null, null, listOf(n.change, bells[0].end).filter { it > t }.minOrNull() ?: 0, call = c) }
    /** where the day itself stands, also while an alarm lies over it */
    private var today = now

    /* ---------- an alarm on the bubble ----------
       An errand, a habit or getting ready. It keeps the front until it's answered or too late, and a Salah always comes before it */
    private var bells = emptyList<Bell>(); private var call: Call? = null; private var rang = 0L; private val queue = ArrayDeque<List<Bell>>(); private var tucked = false
    private fun ring(l: List<Bell>) { if (l.isNotEmpty()) queue += l.groupBy { it.at / 60_000 }.values; if (call == null) nextBell() }
    private fun nextBell() {
        val l = queue.removeFirstOrNull() ?: return; val t = time(); val live = l.filter { it.end > t }; for (b in l - live.toSet()) Bells.answer(this, b, "miss"); if (live.isEmpty()) return nextBell()
        look(); if (today.salah && store.on) { aside(live, today); return nextBell() }
        val b = live[0]; val many = live.size > 1; val g = b.goal.takeIf { b.k == "ready" && it != null && it.second > t }; tucked = store.swiped && !island.up
        call = Call(b.key + b.at, if (many) "${live.size} things waited" else b.name, if (many) "${b.why?.second ?: "Deep work"} is over" else if (b.why?.first == "after") "Waited until ${b.why.second} was over" else if (b.why != null) "Early, because ${b.why.second} comes next" else if (b.again) "You asked for later" else if (b.k == "habit") "A habit of yours" else "Set for ${Store.clock(b.set)}",
            if (g != null) "${g.first.replaceFirstChar { it.uppercase() }} at ${Store.clock(g.second)}." else if (b.k == "habit" && !many) (if (b.times > 0) "${b.times} time${if (b.times > 1) "s" else ""} so far." else "The first time.") else "", b.color, g?.second ?: b.end, if (g == null) Store.clock(t) else null,
            if (many) live.map { it.name } else b.list, if (many) null else if (b.k == "ready") "I’m on it" else "Done", if (b.k == "habit" || b.id == "") "Not this time" else "Not today"); bells = live; rang = t
    }
    /** a Salah runs or has the front, so an alarm waits until it is over, if it still makes sense then */
    private fun aside(l: List<Bell>, n: Now) { val t = max(n.until, time() + 60_000); for (b in l) if (n.salah && t < b.end) Bells.answer(this, b, "later", t) else if (!n.salah && time() + 300_000 < b.end) Bells.answer(this, b, "later", time() + 300_000) else Bells.answer(this, b, "miss") }
    private fun leaveBell() { Ring.stop(this); service<NotificationManager>().cancel(4); call = null; bells = emptyList(); nextBell(); DesignActivity.changed(); if (call != null) return check(null); store.shown = look().key; if (tucked) { store.swiped = true; island.clear() }; check(null); if (island.up) island.grow() }
    override fun bell(what: String, v: Int) {
        val c = call ?: return; val t = time(); if (c.done) return; if (what != "row") Ring.stop(this)
        when (what) {
            "row" -> { if (!c.on.remove(v)) c.on += v; island.touched(); if (c.on.size == c.rows.size) hand.postDelayed({ if (call === c && c.on.size == c.rows.size) bell("done") }, 620); return }
            "done" -> { for (b in bells) Bells.answer(this, b, "done"); val b = bells[0]; c.done = true; c.over = "Done"; c.about = if (b.k == "habit") "${b.times + 1} time${if (b.times > 0) "s" else ""} so far." else if (b.k == "ready") c.about else "Off your mind."; Buzz.play(this, "14,40,14"); now = look(); island.show(now, false); island.grow(); front(); hand.postDelayed({ if (call === c) leaveBell() }, 1500); return }
            "later" -> c.ask = Call.Ask.LATER; "back" -> c.ask = Call.Ask.MAIN; "dial" -> c.ask = Call.Ask.DIAL
            else -> { bells.forEachIndexed { i, b -> Bells.answer(this, b, if (bells.size > 1 && i in c.on) "done" else if (what == "min") "later" else what, t + v * 60_000L) }; return leaveBell() }
        }
        now = look(); island.show(now, false); island.ask(true)
    }
    override fun rides() = if (store.example != null) emptyList() else today.box?.takeIf { it.salah }?.let { p -> Bells.rides(this, p).map { it.first.name to it.second } } ?: emptyList()
    override fun ride(i: Int, on: Boolean) { val p = today.box?.takeIf { it.salah } ?: return; val b = Bells.rides(this, p).getOrNull(i)?.first ?: return; if (on) Bells.answer(this, b, "done") else Bells.undo(this, b); island.touched() }

    private val screen = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { island.awake = !locked(); if (i.action != Intent.ACTION_SCREEN_OFF) check(null) }
    }

    override fun onCreate() {
        super.onCreate(); me = this; store = Store(this); island = Island(this, store, this); island.awake = !locked()
        registerReceiver(screen, IntentFilter().apply { addAction(Intent.ACTION_USER_PRESENT); addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_SCREEN_OFF); addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED) })
    }

    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        val what = intent?.action; now = look(); front() // Android wants the notice within seconds of every start
        if (store.on && store.open && fresh) cameBack(what)
        fresh = false
        when (what) {
            GONE -> { store.add("pulled", "n" to name()); hand.postDelayed({ if (me === this) front() }, 300) }
            BACK -> back(); BELL -> ring(Bells.due(this, false))
            DONE -> { bell("done"); return START_STICKY }; PUT -> { bell("min", 10); return START_STICKY }
            TICK -> { check(null); if (me != null) tick(false); return START_STICKY }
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
        val old = today; val was = now; now = look(); if (call != null) { val t = time(); if (store.on && (today.salah || today.phase == Phase.CALL && old.phase != Phase.CALL)) { val l = bells; Ring.stop(this); service<NotificationManager>().cancel(4); call = null; bells = emptyList(); aside(l, today); while (queue.isNotEmpty()) aside(queue.removeFirst(), today); now = look() } else if (t >= bells[0].end) { for (b in bells) Bells.answer(this, b, "miss"); return leaveBell() } }
        schedule(this, now); hush(this, today, old)
        if (call == null && (!store.on && store.example == null || now.phase == Phase.NONE)) return end()
        if (!store.open) { store.open = true; store.opened = time() }
        if (step != null) island.show(now, false) // a question is open. What has begun meanwhile comes after it
        else if (now.key != store.shown) {
            // while you change the day on the page, the bubble waits until you leave the page
            if (what == EDIT && DesignActivity.inFront && now.phase != Phase.CALL && now.phase != Phase.BELL) island.clear() else { store.shown = now.key; begin(what) }
        } else if (island.up || !store.swiped) island.show(now, false)
        else if (now.two?.stage == Stage.NEAR && was.two?.stage == Stage.OPEN) { store.swiped = false; island.show(now, false) } // swiped away. Only the last 30 minutes bring it back, small
        if (now.two?.stage == Stage.NEAR && was.two?.stage == Stage.OPEN && was.two?.box?.id == now.two?.box?.id) Buzz.play(this, "20", true)
        front(); hand.removeCallbacks(tick); if (now.change > 0) hand.postDelayed(tick, (now.change - time() + 30).coerceIn(30, 3_600_000)); changed()
    }

    /** Something new begins: the bubble opens. A light buzz for work and for the adhaan, none for a break or your own time */
    private fun begin(what: String?) {
        val e = island.show(now, true); if (now.phase != Phase.CALL) loud(false)
        if (now.phase == Phase.BELL) {
            val b = bells[0]; val mute = Ring.sound(this, if (bells.size > 1) "errand" else b.sound); Buzz.play(this, if (b.k == "ready") "30,80,30,80,60" else "30,90,30", true); for (x in bells) Bells.add(this, "rang", x, "mute" to (mute ?: ""), "locked" to locked()); if (e != null || locked()) told(b); return
        }
        if (now.phase == Phase.CALL) {
            val mute = Ring.sound(this, if (now.asked) "call" else "last"); Buzz.play(this, "30,90,30", true); if (e != null || locked()) loud(true)
            store.add("call", "n" to name(), "late" to (time() - now.from), "last" to (if (now.asked) 0 else 1), "v" to Ring.level, "s" to Ring.what, "mute" to (mute ?: "")); return
        }
        store.add(if (e == null) "show" else "hidden", "n" to name(), "late" to (time() - now.from), "locked" to locked(), *(if (e != null && e != "off") arrayOf("error" to e) else emptyArray()))
        if (now.phase == Phase.SALAH) Ring.leave(this); val call = now.phase == Phase.ADHAAN && (what == null || what == DUE) && time() - now.from < 60_000 && Choice.pick(this, "adhaan").k != "none"
        if (now.phase == Phase.ADHAAN) Buzz.play(this, "60,120,60", true) else if (now.phase == Phase.TASK && now.box!!.work) Buzz.play(this, "24", true)
        if (call) return store.add("sound", "n" to "adhaan", "mute" to (Ring.sound(this, "adhaan") ?: ""), "v" to Ring.level, "s" to Ring.what)
        if (what == null || what == DUE) now.sound(time())?.let { s -> // not for what you change yourself, and not after a restart
            // right after Salah the phone needs a moment to have its sound back
            val key = now.key; val play = Runnable { if (now.key == key) store.add("sound", "n" to s, "mute" to (Ring.sound(this, s) ?: ""), "v" to Ring.level, "s" to Ring.what) }
            if (store.days().boxes.any { it.salah && now.from - it.end in -2_000..60_000 }) hand.postDelayed(play, 1500) else play.run()
        }
    }

    private fun end() {
        island.clear(); loud(false); hand.removeCallbacks(tick); store.open = false; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); changed()
    }

    /* ---------- what you do on the bubble ---------- */
    /** the alarm as a notification of its own, when the bubble can't be seen */
    private fun told(b: Bell) {
        val m = service<NotificationManager>(); val c = call ?: return; m.createNotificationChannel(NotificationChannel("bells", "Alarms", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(false); setShowBadge(false); description = "An errand, a habit or getting ready, when the bubble can’t be seen. The sound follows the alarm volume." })
        fun make() = Notification.Builder(this, "bells").setSmallIcon(R.drawable.ic_dot).setCategory(Notification.CATEGORY_REMINDER).setShowWhen(false).setTimeoutAfter((b.end - time()).coerceAtLeast(60_000))
        m.notify(4, make().setContentTitle(c.name).setContentText(listOf(c.over, c.about).filter { it != "" }.joinToString(". ")).setContentIntent(send(ASK, 2)).setPublicVersion(make().setContentTitle("An alarm").build())
            .apply { if (c.main != null) addAction(Notification.Action.Builder(null, c.main, send(DONE, 8)).build()); if (time() + 600_000 <= b.end) addAction(Notification.Action.Builder(null, "In 10 min", send(PUT, 9)).build()) }.build())
    }
    override fun swiped() {
        if (call != null) { val t = time(); if (!call!!.done) for ((i, b) in bells.withIndex()) if (bells.size > 1 && i in call!!.on) Bells.answer(this, b, "done") else if (b.more > 0 && !b.again && t + b.more * 60_000L < b.end) Bells.answer(this, b, "later", t + b.more * 60_000L) else Bells.answer(this, b, "miss"); tucked = false; hand.postDelayed({ leaveBell() }, 320); return } // swiped away is no answer: an errand comes once more, a habit just goes
        store.swiped = true; store.add("swipe", "n" to name()) }
    override fun said(what: String, t: Task?) {
        if (store.example == null) store.answer(now, what, t) else return
        store.add("said", "n" to name(), "what" to (if (what == "on") "On it" else if (what == "break") "On a break" else "Something else, ${t?.name}")); front(); DesignActivity.answered()
    }
    override fun back() { val b = now.box ?: return; if (!now.salah) return; if (store.days().box) return done(); store.back(b, time()); DesignActivity.back(); check(null) }

    /* ---------- the checkbox of a Salah ---------- */
    private val gone = 4_500L
    private fun after(n: Box) = store.days().after(time(), n.day)?.takeIf { it.day == n.day }
    private fun settle(n: Boolean = false) { DesignActivity.changed(); store.shown = look().key; check(null); if (n) island.grow() }
    private fun ticked(p: Box) { Ring.stop(this); loud(false); store.tick(p, time()); store.add("tick", "n" to p.name); Buzz.play(this, "14,40,14") }
    /** the row at the bottom, and the button in the notification. A second tap takes it back for as long as it's there */
    override fun tick(row: Boolean) {
        if (now.salah && !row) return done(); val two = now.two?.takeIf { it.stage != null && now.phase != Phase.CALL }; val p = two?.box ?: now.box?.takeIf { now.pray } ?: return; hand.removeCallbacks(forget)
        if (two?.stage == Stage.DONE) { undo = null; store.untick(p); store.add("untick", "n" to p.name) } else { ticked(p); undo = p; hand.postDelayed(forget, gone) }
        if (now.phase == Phase.CALL) settle() else { DesignActivity.changed(); store.shown = look().key; check(null) }
    }
    /** "Done with Salah" ends its time and gives the phone its sound back. "I've prayed", later on, only ticks it */
    override fun done() {
        val p = now.box ?: return; val t = time(); if (store.example != null) { store.example = null; return check(null) }
        if (now.phase == Phase.CALL || now.phase == Phase.SOLO) { ticked(p); step = null; undo = p; hand.removeCallbacks(forget); island.filled { hand.postDelayed(forget, gone); settle(true) }; return }
        if (!now.salah) return; val back = store.day to store.ticks; if (p.prayer != "") ticked(p); store.edit(p.day, t) { end(p.id) }
        val z = after(p); if (z != null && z.start - t < 180_000 || p.extra) { island.filled { settle(true) }; hush(this, look(), now); return } // under three minutes there is nothing to ask
        step = Step(Step.How.DONE, p, t, back, null, z); hush(this, store.days().at(t), now); island.filled { DesignActivity.changed(); store.shown = look().key; check(null); island.ask(true) }
    }
    override fun later() {
        val p = now.box ?: return; val t = time(); if (!now.salah) return; if (store.example != null) { store.example = null; return check(null) }
        val back = store.day to store.ticks; store.putOff(p, t); val goes = store.edit(p.day, t) { gone -> end(p.id)?.let { goOn(p.id, it, gone) } }; store.add("later", "n" to p.name)
        if (Later.most(p, t) < 5 || p.extra) { settle(true); return }; step = Step(Step.How.LATER, p, t, back, goes, after(p)); settle(); island.ask(true)
    }
    override fun going() {
        val p = now.box ?: return; val t = time(); Ring.stop(this); loud(false); if (store.example != null) { store.example = null; return check(null) }; store.remind(p, null)
        store.edit(p.day, t) { going(p.name, p.prayer, store.length(p), Days.minutes(java.time.LocalDate.parse(p.day), p.over)) }; step = null; settle(true)
    }
    override fun again() { val p = now.box ?: return; Ring.stop(this); store.remind(p, null); step = Step(Step.How.AGAIN, p, time(), null, null, null); settle(); island.ask(true) }
    override fun dial(on: Boolean) { val q = step ?: return; step = Step(if (on) Step.How.DIAL else if (q.back != null) Step.How.LATER else Step.How.AGAIN, q.p, q.from, q.back, q.goes, q.next); now = look(); island.show(now, false); island.ask(true) }
    override fun remind(m: Int) { val q = step ?: return; val t = time() + m * 60_000L; store.remind(q.p, t); store.add("remind", "n" to q.p.name, "for" to t); Buzz.play(this, "14,40,14"); step = null; settle(true) }
    override fun undo() { val q = step ?: return; step = null; q.back?.let { store.put(it) }; settle(); island.ask(true) }
    override fun then(what: String, t: Task?) {
        val q = step ?: return; step = null
        when (what) { "next" -> store.edit(q.p.day, time()) { early(it) }; "rest" -> store.edit(q.p.day, time()) { fill(it, null) }; "other" -> store.edit(q.p.day, time()) { fill(it, t) } }
        settle(what != "free")
    }
    /** nobody answered: the task has the front again, and the circle stays */
    override fun quiet() { val call = now.phase == Phase.CALL && now.asked; if (step == null && !call) return; if (step == null) now.box?.let { store.remind(it, null) }; step = null; settle() }

    /** with the screen off nobody sees the bubble, so the reminder is a notification of its own as well. Its sound comes from Ring */
    private fun loud(on: Boolean) {
        val m = service<NotificationManager>(); if (!on) return m.cancel(2); val p = now.box ?: return
        m.createNotificationChannel(NotificationChannel("salah", "Salah reminders", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); setShowBadge(false); description = "When a Salah you haven’t ticked is nearly over. The sound follows the alarm volume." })
        fun make() = Notification.Builder(this, "salah").setSmallIcon(R.drawable.ic_dot).setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setShowWhen(false).setTimeoutAfter((p.over - time()).coerceAtLeast(60_000))
        m.notify(2, make().setContentTitle(p.name).setContentText(if (now.asked) "You asked me to remind you. Until ${Store.clock(p.over)}." else "There’s still time to pray, until ${Store.clock(p.over)}.").setContentIntent(send(ASK, 2)).setPublicVersion(make().setContentTitle("A reminder").build())
            .addAction(Notification.Action.Builder(null, "I’ve prayed", send(TICK, 6)).build()).build())
    }

    private fun name() = now.call?.name ?: now.box?.name ?: now.ended?.let { "After ${it.name}" } ?: "Free time"
    private fun locked() = service<KeyguardManager>().isKeyguardLocked || !service<PowerManager>().isInteractive
    private fun time() = System.currentTimeMillis()

    /* ---------- the notification ---------- */
    private fun front() {
        service<NotificationManager>().createNotificationChannel(NotificationChannel("task", "The running task", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false); description = "Its name and the time that is left. It makes no sound." })
        val n = now; val b = n.box; val said = store.said(n).takeIf { n.phase == Phase.TASK || n.phase == Phase.FREE }; val what = said?.optString("what")
        var title = when (n.phase) { Phase.FREE -> "Free time"; Phase.DONE -> "${n.ended?.name} has ended"; Phase.NONE -> "Struct"; Phase.BELL -> n.call!!.name; else -> b!!.name }
        val about = when (n.phase) {
            Phase.TASK -> "${long(b!!.end - b.start)}, until ${Store.clock(b.end)}"; Phase.FREE -> "Until ${Store.clock(n.until)}"; Phase.DONE -> "Nothing more is planned today"; Phase.NONE -> "Getting your day"; Phase.BELL -> n.call!!.about.ifEmpty { n.call.over }
            Phase.CALL, Phase.SOLO -> "Until ${endWord(b!!)}"
            Phase.ADHAAN -> "Time for wudu"; Phase.SALAH -> if (Quiet.holds(this, store)) "Silent until ${Store.clock(b!!.end)}" else "Until ${Store.clock(b!!.end)}"
        }.let { if (what == "else" || what == "break") "Until ${Store.clock(n.until)}" else it } // short, because the countdown needs the room
        if (what == "else") title = said.optString("n"); if (what == "break") title = "On a break"
        val then = if (n.phase == Phase.ADHAAN) "Congregation at ${Store.clock(b!!.stand)}" else second(n) ?: n.next?.takeIf { n.phase != Phase.DONE && n.phase != Phase.NONE && n.phase != Phase.SOLO }?.let { "Next: ${it.name} at ${Store.clock(it.start)}" }
        val kind = if (what == "else") (if (said.optInt("d") == 1) "deep" else "shallow") else if (what == "break") "rest" else b?.kind ?: "rest"
        val hue = if (what == "else") store.tasks().firstOrNull { it.name == title }?.color ?: Days.color("slate") else if (n.pray) Island.of(b!!)[1] else n.call?.color ?: b?.color ?: 0
        val color = if (hue == 0) 0xff7a8a88.toInt() else if (Look(this).isDark) Island.mix(hue, -1, .42f) else hue; val counts = n.call?.let { it.clock == null && !it.done } ?: true && n.phase != Phase.DONE && n.phase != Phase.NONE && !(n.phase == Phase.SOLO && n.two?.stage != Stage.NEAR)
        fun view(tall: Boolean) = RemoteViews(packageName, R.layout.running).apply {
            setImageViewResource(R.id.mark, if (n.pray || kind == "deep") R.drawable.mark_deep else if (kind == "shallow" || kind == "none") R.drawable.mark_shallow else R.drawable.mark_rest); setInt(R.id.mark, "setColorFilter", color)
            setTextViewText(R.id.name, title); setTextViewText(R.id.about, about); setTextViewText(R.id.then, then); setViewVisibility(R.id.then, if (tall && then != null) View.VISIBLE else View.GONE)
            setChronometer(R.id.left, SystemClock.elapsedRealtime() + n.until - time(), null, counts); setChronometerCountDown(R.id.left, true); setViewVisibility(R.id.left, if (counts) View.VISIBLE else View.GONE)
        }
        val sky = Sky.at(store, time()); fun shape(tall: Boolean) = if (sky != null && counts) sky(sky, tall, n, kind, hue, title, about, then) else view(tall)
        val over = android.provider.Settings.canDrawOverlays(this)
        val tap = if (over) send(ASK, 2) else PendingIntent.getActivity(this, 3, Intent(this, DesignActivity::class.java).setAction("now"), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        fun make() = Notification.Builder(this, "task").setSmallIcon(R.drawable.ic_dot).setColor(color).setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setCategory(Notification.CATEGORY_PROGRESS)
            .apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }
        val pub = make().setContentTitle("A task is running").apply { if (counts) setShowWhen(true).setWhen(n.until).setUsesChronometer(true).setChronometerCountDown(true) }.build()
        val note = make().setContentTitle(title).setContentText(about).setStyle(Notification.DecoratedCustomViewStyle()).setCustomContentView(shape(false)).setCustomBigContentView(shape(true))
            .setContentIntent(tap).setDeleteIntent(send(GONE, 4)).setPublicVersion(pub).apply { act(n)?.let { addAction(Notification.Action.Builder(null, it, send(if (n.salah) BACK else TICK, 5)).build()) } }.build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(1, note)
        // the light and the passed part are a picture, so it's drawn anew now and then while the screen is on, more often while the sun rises or sets
        hand.removeCallbacks(paint); if (sky != null && counts && island.awake) hand.postDelayed(paint, if (sky.soon) 180_000 else 600_000)
    }
    private val paint = Runnable { if (me === this) front() }
    /** the second thing in the notification: the prayer that waits, or the task that runs beside it */
    private fun second(n: Now): String? { val q = n.two ?: return null; val b = q.box; if (n.phase == Phase.SOLO) return null
        return when (q.stage) { null -> "${b.name} until ${Store.clock(b.end)}"; Stage.DONE -> "${b.name} is ticked"; Stage.LATE -> null; else -> store.days().ticks.remind?.takeIf { store.days().ticks.slot(b) == it.first }?.let { "${b.name}: reminder at ${Store.clock(it.second)}" } ?: "${b.name} until ${endWord(b)}" } }
    private fun act(n: Now): String? = if (n.salah) (if (store.days().box) "Done with Salah" else "I’m back") else if (n.phase == Phase.CALL) "I’ve prayed" else n.two?.takeIf { it.stage != null && it.stage != Stage.LATE }?.let { if (it.stage == Stage.DONE) "Undo ${it.box.name}" else "I’ve prayed ${it.box.name}" }
    private fun endWord(b: Box) = Island.ends(b)

    /** The bubble again, resting in the panel: the same ground, light and moon, with Android's own countdown on it */
    private fun sky(s: Sky, tall: Boolean, n: Now, kind: String, hue: Int, title: String, about: String, then: String?) = RemoteViews(packageName, if (tall) R.layout.running_sky_tall else R.layout.running_sky).apply {
        val h = if (tall) 136f else 41f; val prayer = n.box?.takeIf { n.pray && n.phase != Phase.SOLO || n.two?.stage == Stage.NEAR && n.phase == Phase.SOLO }?.let { Island.of(it) }; val day = s.day && prayer == null; val ink = if (day) s.ink else -1; val small = if (day) s.small else 0xffeef3f2.toInt(); val m = resources.displayMetrics
        val done = ((time() - n.from).toFloat() / (n.until - n.from).coerceAtLeast(1)).coerceIn(0f, 1f)
        setImageViewBitmap(R.id.ground, Painter.sheet(this@BubbleService, 300f, h) { c, r, d ->
            if (prayer != null) c.drawRect(r, Paint().apply { shader = LinearGradient(0f, 0f, r.right, r.bottom, prayer, null, Shader.TileMode.CLAMP) }) else ground(c, r, s, 1f)
            val (gone, end) = if (prayer != null) 0x24ffffff to 0 else s.passed(kind, hue); val x = r.width() * done; c.drawRect(0f, 0f, x, r.bottom, Paint().apply { color = gone }); if (done > 0 && done < 1) edge(c, x, r, r.bottom, end, 1f); if (prayer == null) glow(c, r, s, 1f)
        })
        // the countdown gets a fixed width for its digits, so that the moon behind it knows where it is. Android writes 03:45 where the bubble says 3:45
        val size = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, if (tall) 24f else 18f, m); val wide = Paint().apply { textSize = size; typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL); fontFeatureSettings = "tnum" }.measureText(left(n.until - time()).map { if (it == ':') ':' else '0' }.joinToString("").padStart(5, '0')) / m.density + 4
        if (Build.VERSION.SDK_INT >= 31) setViewLayoutWidth(R.id.left, wide, TypedValue.COMPLEX_UNIT_DIP)
        val mid = 18 + wide / 2; val r = if (tall) 46f else 18.5f; val long = tall && Paint().apply { textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 15f, m) }.let { maxOf(it.measureText(about), it.measureText(then ?: "")) } / m.density + 18 > 260 - mid - r
        if (s.seen > 0) setImageViewBitmap(R.id.moon, Painter.sheet(this@BubbleService, mid + r + 31, h) { c, q, d -> moon(c, q.right - mid * d, if (tall) 53 * d else q.bottom / 2, r * d, s, 1f, if (tall) -.52f else 0f, if (tall) .3f else .36f, long, prayer != null) })
        else setViewVisibility(R.id.moon, View.GONE)
        if (day) setInt(R.id.ring, "setColorFilter", s.ring) else setViewVisibility(R.id.ring, View.GONE)
        if (s.line) { setViewVisibility(R.id.line, View.VISIBLE); setViewPadding(R.id.all, 0, (7 * m.density).toInt(), 0, 0); setImageViewBitmap(R.id.line, Painter.sheet(this@BubbleService, 300f, h) { c, q, d -> line(c, q, (if (tall) 26f else 20.5f) * d, s, 1f, .8f, prayer != null) }) }
        if (prayer != null) setViewVisibility(R.id.mark, View.GONE) else { setImageViewResource(R.id.mark, if (kind == "deep") R.drawable.mark_deep else if (kind == "shallow" || kind == "none") R.drawable.mark_shallow else R.drawable.mark_rest); setInt(R.id.mark, "setColorFilter", if (hue == 0) small else s.mark(hue)) }
        setTextViewText(R.id.name, title); setTextColor(R.id.name, ink); setTextColor(R.id.left, ink); setChronometer(R.id.left, SystemClock.elapsedRealtime() + n.until - time(), null, true); setChronometerCountDown(R.id.left, true)
        if (tall) {
            setTextViewText(R.id.about, about); setTextColor(R.id.about, ink); setTextViewText(R.id.then, then); setTextColor(R.id.then, small); if (then == null) setViewVisibility(R.id.then, View.GONE)
            if (s.turnsAt > 0) { setTextViewText(R.id.sun, "${if (s.at.sun) "Daylight" else "Night"} until ${Store.clock(s.turnsAt)}"); setTextColor(R.id.sun, small) } else setViewVisibility(R.id.sun, View.GONE)
        }
    }
    private fun send(action: String, code: Int) = PendingIntent.getForegroundService(this, code, Intent(this, BubbleService::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    override fun onConfigurationChanged(c: Configuration) { island.again(); front() }
    override fun onTaskRemoved(root: Intent?) { store.add("swiped") }
    override fun onDestroy() { me = null; runCatching { unregisterReceiver(screen) }; island.clear(); hand.removeCallbacksAndMessages(null); super.onDestroy() }
    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val DUE = "due"; const val ASK = "ask"; const val GONE = "gone"; const val BACK = "back"; const val EDIT = "edit"; const val BOOT = "boot"; const val UPDATE = "update"; const val TICK = "tick"; const val BELL = "bell"; const val DONE = "done"; const val PUT = "put"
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
            if (n.phase == Phase.SALAH && (s.on || s.example != null) && Choice.hush(c)) {
                val new = was?.key != n.key; if (old && !new) return
                if (Quiet.set(c, true)) { if (!old) s.add("quiet", "n" to n.box!!.name) } else if (new && !start) s.add("noquiet")
            } else if (old || start && s.rule != null) { Quiet.set(c, false); if (old) s.add("loud") }
        }

        /** Something may have changed: the day, the clock, a switch. Starts the service only if there is something to show */
        fun bells(c: Context) { val l = Bells.due(c, false); if (l.isEmpty() && (me == null)) return; me?.let { it.ring(l); it.check(null); return }; runCatching { c.startForegroundService(Intent(c, BubbleService::class.java).setAction(BELL)) } }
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
        if (i.action == Intent.ACTION_MY_PACKAGE_REPLACED) { Updates.replaced(c); Store(c).moveIn(); Loud.ready(c) /* louder than 100%: the new version can bring other sounds */ }
        Bells.plan(c); if (!Bells.unlocked(c)) return
        BubbleService.look(c, when (i.action) { Intent.ACTION_BOOT_COMPLETED -> BubbleService.BOOT; Intent.ACTION_MY_PACKAGE_REPLACED -> BubbleService.UPDATE; else -> BubbleService.DUE })
    }
}
