package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.app.Activity
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
import android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
import android.view.WindowManager
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import com.sotbom.struct.test.Bells.place
import java.time.Instant
import java.time.ZoneId
import java.time.format.TextStyle
import java.util.Locale

/**
 * Rings a wake-up until someone answers. The sound comes from here and never waits for the screen. It rests after about four minutes and knocks again five
 * minutes later, for as long as the wake-up still makes sense.
 */
class WakeService : Service() {
    private val hand = Handler(Looper.getMainLooper()); private val rest = Runnable { nobody() }; private var lock: PowerManager.WakeLock? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        front(null); val b = Bells.due(this, true).lastOrNull() ?: if (now == null) Bells.broken(this) else null
        if (b != null) ring(b) else if (now == null) end() else front(now); return START_STICKY
    }

    private fun ring(b: Bell) {
        now?.let { if (it.key != b.key) Bells.answer(this, it, "miss") }; me = this; now = b; Bells.ringing(this, b); front(b)
        @SuppressLint("WakelockTimeout") if (lock == null) lock = service<PowerManager>().newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "struct:wake").apply { acquire(6 * 60_000L) }
        val mute = Ring.sound(this, "wake"); shake(true); Bells.add(this, "rang", b, "mute" to (mute ?: ""), "s" to Ring.what, "locked" to service<KeyguardManager>().isKeyguardLocked)
        if (Settings.canDrawOverlays(this)) runCatching { startActivity(Intent(this, WakeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } // while you use the phone, Android would only show the notification
        hand.removeCallbacks(rest); hand.postDelayed(rest, 250_000); listener?.invoke()
    }
    /** nobody answered. It comes again in five minutes, or it's too late */
    private fun nobody() { val b = now ?: return; val t = System.currentTimeMillis() + b.more * 60_000L; if (t < b.end) answer("later", t) else { answer("miss") } }

    private fun answer(how: String, t: Long = 0) { val b = now ?: return; now = null; Bells.answer(this, b, how, t); quiet(); listener?.invoke(); end() }
    private fun quiet() { Ring.stop(this); shake(false); hand.removeCallbacks(rest); lock?.let { runCatching { it.release() } }; lock = null }
    private fun end() {
        quiet(); me = null; now = null; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf()
        if (Bells.unlocked(this)) BubbleService.bells(this) // what waited for the same minute
    }
    override fun onDestroy() { if (me === this) { quiet(); me = null }; super.onDestroy() }

    @Suppress("DEPRECATION") private fun shake(on: Boolean) {
        val v = if (Build.VERSION.SDK_INT >= 31) service<VibratorManager>().defaultVibrator else service<android.os.Vibrator>(); if (!on) return v.cancel()
        val e = VibrationEffect.createWaveform(longArrayOf(0, 60, 340, 60, 1540), 0); if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM)) else v.vibrate(e, android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build())
    }

    private fun front(b: Bell?) {
        val m = service<NotificationManager>(); m.createNotificationChannel(NotificationChannel("wake", "Waking up", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(false); setShowBadge(false); lockscreenVisibility = Notification.VISIBILITY_PUBLIC; setBypassDnd(true); description = "It opens over the lock screen. The sound follows the alarm volume." })
        val open = PendingIntent.getActivity(this, 9, Intent(this, WakeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = Notification.Builder(this, "wake").setSmallIcon(R.drawable.ic_dot).setCategory(Notification.CATEGORY_ALARM).setOngoing(true).setVisibility(Notification.VISIBILITY_PUBLIC).setContentTitle(b?.name ?: "Alarm").setContentText(b?.say ?: "").setContentIntent(open)
            .apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE); if (b != null) setFullScreenIntent(open, true) }.build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(5, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(5, n)
    }
    override fun onBind(i: Intent?) = null

    companion object {
        var now: Bell? = null; private set
        private var me: WakeService? = null
        var listener: (() -> Unit)? = null
        fun later(m: Int) { me?.answer("later", System.currentTimeMillis() + m * 60_000L) }
        fun up() { me?.answer("done") }
    }
}

/**
 * A wake-up, over the lock screen too: the sky of this very minute, tonight's real moon while it's dark, and a dawn that comes up slowly from below. Up is a
 * button that you hold, so a sleeping thumb can't do it. Drawn here and not by the page, because a page that fails to load would be a missed Fajr.
 */
class WakeActivity : Activity() {
    private var b: Bell? = null; private lateinit var sky: Heaven; private lateinit var words: LinearLayout; private lateinit var keys: LinearLayout; private lateinit var clock: TextView; private val hand = Handler(Looper.getMainLooper()); private var done = false
    private val tick = object : Runnable { override fun run() { if (!done) clock.text = Store.clock(System.currentTimeMillis()); hand.postDelayed(this, 1000) } }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state); setShowWhenLocked(true); setTurnScreenOn(true); window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); window.setDecorFitsSystemWindows(false); show()
    }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); if (!done && WakeService.now?.key == b?.key) return; show() }
    override fun onStart() { super.onStart(); hand.post(tick); WakeService.listener = { if (!done && WakeService.now == null) finish() else if (WakeService.now != null && WakeService.now !== b) show() }; if (!done && WakeService.now == null) finish() }
    override fun onStop() { hand.removeCallbacks(tick); WakeService.listener = null; if (done) finish(); super.onStop() }
    @Deprecated("The alarm isn't left by going back") override fun onBackPressed() { if (done) finish() }

    /** Whatever goes wrong with the picture, the time and a button to stop it are there. An error here would take the sound down with it */
    private fun show() { runCatching { draw() }.onFailure { e -> android.util.Log.w("Struct", "The wake-up shows plainly", e); val q = WakeService.now ?: return finish(); b = q; done = false; clock = TextView(this).apply { textSize = 64f; setTextColor(-1); gravity = Gravity.CENTER }
        setContentView(LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(0xff0d1428.toInt()); addView(clock, MATCH, WRAP); addView(TextView(context).apply { text = q.name; textSize = 24f; setTextColor(-1); gravity = Gravity.CENTER }, MATCH, WRAP)
            addView(android.widget.Button(context).apply { text = "I’m up"; textSize = 22f; setOnClickListener { done = true; WakeService.up(); finish() } }, LinearLayout.LayoutParams(dp(240), dp(90)).apply { topMargin = dp(40) }) }) } }

    private fun draw() {
        val q = WakeService.now ?: return finish(); b = q; done = false; val t = System.currentTimeMillis(); sky = Heaven(this, Sky.hour(place, t), t); val ink = sky.ink; val mute = sky.mute; val now = Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault())
        words = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(dp(24), 0, dp(24), 0) }; keys = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(dp(18), 0, dp(18), 0) }
        words.addView(line(now.dayOfWeek.getDisplayName(TextStyle.FULL, Locale.ENGLISH), 16, mute, 500)); clock = line(Store.clock(t), 84, ink, 300).apply { letterSpacing = -.04f; includeFontPadding = false }; words.addView(clock, top(6)); words.addView(line(q.name, 28, ink, 600), top(10)); if (q.say != "") words.addView(line(q.say, 17, mute, 400), top(8))
        val l = q.choices(t); if (l.isNotEmpty()) keys.addView(LinearLayout(this).apply { l.forEachIndexed { i, m -> addView(key("$m more min") { said(m) }, LinearLayout.LayoutParams(0, dp(54), 1f).apply { if (i > 0) leftMargin = dp(8) }) } }, LinearLayout.LayoutParams(MATCH, WRAP))
        keys.addView(line(if (l.isEmpty()) "There’s no time left for later." else "The last one is at ${Store.clock(q.end - 5 * 60_000)}.", 14, mute, 400), top(8)); keys.addView(Hold(this, ink, if (sky.night) 0xff111733.toInt() else sky.low) { up() }, LinearLayout.LayoutParams(dp(150), dp(150)).apply { topMargin = dp(14) })
        val all = FrameLayout(this).apply { addView(sky, FrameLayout.LayoutParams(MATCH, MATCH)); addView(words, FrameLayout.LayoutParams(MATCH, WRAP, Gravity.TOP)); addView(keys, FrameLayout.LayoutParams(MATCH, WRAP, Gravity.BOTTOM))
            setOnApplyWindowInsetsListener { _, i -> val e = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); words.setPadding(dp(24), e.top + dp(64), dp(24), 0); keys.setPadding(dp(18), 0, dp(18), e.bottom + dp(22)); i } }
        setContentView(all)
        window.insetsController?.setSystemBarsAppearance(if (sky.night) 0 else APPEARANCE_LIGHT_STATUS_BARS or APPEARANCE_LIGHT_NAVIGATION_BARS, APPEARANCE_LIGHT_STATUS_BARS or APPEARANCE_LIGHT_NAVIGATION_BARS) // only now: before there is something to show, Android has no bars to color
        words.alpha = 0f; words.translationY = dp(14).toFloat(); words.animate().alpha(1f).translationY(0f).setDuration(700).setInterpolator(SETTLE).setStartDelay(120)
    }
    private fun line(t: String, size: Int, color: Int, weight: Int) = words(t, size, color, weight).apply { gravity = Gravity.CENTER }
    private fun top(m: Int) = LinearLayout.LayoutParams(MATCH, WRAP).apply { topMargin = dp(m) }
    private fun key(t: String, main: Boolean = false, tap: () -> Unit) = words(t, 15, if (main) (if (sky.night) 0xff111733.toInt() else sky.low) else sky.ink, 600).apply { gravity = Gravity.CENTER; background = pressable(rounded(if (main) sky.ink else sky.ink and 0xffffff or 0x26000000, dp(20)), if (main) sky.low else sky.ink); setOnClickListener { tap() } }

    /** later: it says when, and leaves */
    private fun said(m: Int) { val t = System.currentTimeMillis() + m * 60_000L; done = true; Buzz.play(this, "12"); WakeService.later(m); clock.text = Store.clock(t); (words.getChildAt(3) as? TextView)?.text = "It knocks again at ${Store.clock(t)}."; keys.animate().alpha(0f).setDuration(200); hand.postDelayed({ finish() }, 1700) }

    /** up: the light is there, and what comes first */
    private fun up() {
        val q = b ?: return; done = true; Buzz.play(this, "20,40,30"); WakeService.up(); sky.morning(); hand.postDelayed({ if (done) finish() }, 120_000); val t = System.currentTimeMillis()
        val locked = service<KeyguardManager>().isKeyguardLocked; val today = Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault()).toLocalDate().toString()
        val next = if (locked || !Bells.unlocked(this) || q.id == Bells.TEST) emptyList() else Store(this).days().boxes.filter { it.day == today && it.end > t + 5 * 60_000 }.take(3) // your day stays behind the lock
        val rang = Bells.log(this).lastOrNull { it.optString("k") == "rang" }; val late = rang?.let { it.getLong("at") - it.getLong("due") } ?: 0; val proof = "It rang " + (if (late < 5000) "on time" else "${late / 1000} seconds late") + (if (rang?.optBoolean("locked") == true) ", with your phone locked." else ". Try it once more with your phone locked.")
        words.animate().alpha(0f).setDuration(200).setStartDelay(0).withEndAction {
            while (words.childCount > 2) words.removeViewAt(2); clock.text = Store.clock(t); words.addView(line(if (q.id == Bells.TEST) "It rings" else "Good morning", 28, sky.ink, 600), top(10)); if (q.id == Bells.TEST) words.addView(line(proof, 17, sky.mute, 400), top(8))
            for (x in next) words.addView(line("${Store.clock(x.start)}  ${x.name}", 17, sky.ink, 500), top(8)); words.animate().alpha(1f).setDuration(300) }
        keys.animate().alpha(0f).setDuration(200).withEndAction { keys.removeAllViews(); keys.addView(key("Done", true) { finish() }, LinearLayout.LayoutParams(MATCH, dp(54))); keys.animate().alpha(1f).setDuration(300) }
    }

    /** the button that you hold. A ring runs round it, and letting go early runs it back */
    @SuppressLint("ClickableViewAccessibility", "ViewConstructor")
    private class Hold(c: Context, private val ink: Int, private val paper: Int, private val done: () -> Unit) : View(c) {
        private val p = Paint(Paint.ANTI_ALIAS_FLAG); private var k = 0f; private var run: android.animation.ValueAnimator? = null; private var said = arrayOf("Hold", "I’m up"); private val back = Runnable { said = arrayOf("Hold", "I’m up"); invalidate() }
        init { contentDescription = "Hold to say that you’re up"; isFocusable = true; isClickable = true; isLongClickable = true; accessibilityDelegate = object : AccessibilityDelegate() { override fun performAccessibilityAction(h: View, a: Int, x: Bundle?): Boolean { if (a == android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK || a == android.view.accessibility.AccessibilityNodeInfo.ACTION_LONG_CLICK) { done(); return true }; return super.performAccessibilityAction(h, a, x) } } }
        private fun go(to: Float, ms: Long, end: (() -> Unit)?) { run?.cancel(); run = android.animation.ValueAnimator.ofFloat(k, to).apply { duration = ms; interpolator = if (end != null) LinearInterpolator() else SETTLE; addUpdateListener { k = it.animatedValue as Float; invalidate(); if (end != null && k >= to) { run = null; end() } }; start() } }
        override fun onTouchEvent(e: MotionEvent): Boolean {
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { parent.requestDisallowInterceptTouchEvent(true); Buzz.play(context, "10"); animate().scaleX(1.08f).scaleY(1.08f).setDuration(200); go(1f, 1100) { isEnabled = false; animate().scaleX(1f).scaleY(1f); done() } }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { animate().scaleX(1f).scaleY(1f).setDuration(200); if (isEnabled) { go(0f, 300, null); said = arrayOf("Keep", "holding"); removeCallbacks(back); postDelayed(back, 1400) } }
            }
            return true
        }
        override fun onDraw(c: Canvas) {
            val x = width / 2f; val y = height / 2f; val r = width / 2f - context.dp(13); p.style = Paint.Style.FILL; p.color = ink; c.drawCircle(x, y, r, p); p.style = Paint.Style.STROKE; p.strokeWidth = context.dp(4).toFloat(); p.color = ink and 0xffffff or 0x42000000; val q = r + context.dp(8); c.drawCircle(x, y, q, p)
            p.color = ink; p.strokeWidth = context.dp(5).toFloat(); if (k > 0) c.drawArc(RectF(x - q, y - q, x + q, y + q), -90f, 360 * k, false, p); p.style = Paint.Style.FILL; p.color = paper; p.typeface = context.figtree(600); p.textAlign = Paint.Align.CENTER; p.textSize = android.util.TypedValue.applyDimension(android.util.TypedValue.COMPLEX_UNIT_SP, 18f, resources.displayMetrics)
            c.drawText(said[0], x, y - context.dp(3), p); c.drawText(said[1], x, y + p.textSize * 1.15f - context.dp(3), p)
        }
    }

    /** the sky behind it: dark at first, so it doesn't blind you, and then the light comes up */
    @SuppressLint("ViewConstructor")
    private class Heaven(c: Context, private val s: Sky?, t: Long) : View(c) {
        private val h = Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault()).hour; val night = s == null || s.high < -.8; private val dawn = night && (s == null || s.high > -20) && h < 12
        val ink = if (night) -1 else s!!.words; val mute = if (night) 0xffced6ec.toInt() else s!!.mute; val low = if (night) 0xff0d1428.toInt() else s!!.page; private val top = s?.top ?: 0xff141a33.toInt()
        private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val still = s?.still == true || Settings.Global.getFloat(c.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f; private var up = if (still) .6f else 0f; private var veil = if (still) 0f else .55f; private val born = android.os.SystemClock.uptimeMillis(); private var morn = 0L; private val painter = Painter(c.resources.displayMetrics.density)
        fun morning() { morn = android.os.SystemClock.uptimeMillis(); invalidate() }
        override fun onDraw(c: Canvas) {
            val w = width.toFloat(); val hh = height.toFloat(); val z = android.os.SystemClock.uptimeMillis(); if (!still) { up = ((z - born) / 34_000f).coerceIn(0f, 1f) * .8f; veil = .55f * (1 - ((z - born) / 14_000f).coerceIn(0f, 1f)) }
            p.shader = if (night) LinearGradient(0f, 0f, 0f, hh, intArrayOf(0xff070a16.toInt(), 0xff0d1428.toInt(), top), floatArrayOf(0f, .45f, 1f), Shader.TileMode.CLAMP) else LinearGradient(0f, 0f, 0f, hh, s!!.page, top, Shader.TileMode.CLAMP); c.drawRect(0f, 0f, w, hh, p)
            val m = if (morn > 0) ((z - morn) / 1600f).coerceIn(0f, 1f).let { it * it * (3 - 2 * it) } else 0f; val a = if (dawn) up + (1 - up) * m else 0f
            if (a > 0) { val r = w * .8f * (1 + .2f * m); val y = hh * (1.12f - .12f * a); p.shader = RadialGradient(w / 2, y, r, intArrayOf(0xfff3b98a.toInt(), 0xffd9849a.toInt(), 0xff7a5aa0.toInt(), 0x007a5aa0), floatArrayOf(0f, .34f, .62f, 1f), Shader.TileMode.CLAMP); p.alpha = (255 * a).toInt(); c.drawRect(0f, 0f, w, hh, p); p.alpha = 255 }
            p.shader = null; if (night && s != null && (!dawn || s.shine.o > .2)) painter.moon(c, w / 2, context.dp(128).toFloat(), context.dp(90).toFloat(), s, .5f, 0f, .4f, true, false)
            if (veil > 0) { p.color = 0; p.alpha = (255 * veil * (1 - m)).toInt(); c.drawRect(0f, 0f, w, hh, p); p.alpha = 255 }
            if (!still && z - born < 34_000 || morn > 0 && z - morn < 1600) postInvalidateDelayed(if (morn > 0) 16 else 50)
        }
    }
}
