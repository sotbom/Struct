package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Shader
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.TextUtils
import android.view.Choreographer
import android.view.Display
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.VelocityTracker
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/** A spring that keeps its place and speed when the goal changes, the same one as in the design's motion.js */
class Spring(var x: Float = 0f) {
    var to = x; var v = 0f; private var k = 420f; private var c = 36f
    fun go(t: Float) { to = t }
    fun set(t: Float) { x = t; to = t; v = 0f }
    fun soft() = apply { k = 260f; c = 32f }
    fun step(dt: Float): Boolean {
        if (x == to && v == 0f) return false
        val n = max(1, (dt / .006f).toInt() + 1); val h = dt / n
        repeat(n) { v += ((to - x) * k - v * c) * h; x += v * h }
        val eps = if (abs(to) > 4 || abs(x) > 4) .3f else .003f
        if (abs(to - x) < eps && abs(v) < eps * 12) { x = to; v = 0f; return false }
        return true
    }
}

/**
 * The bubble: one dark shape at the top of the screen, over any app. It opens from a dot into a cylinder, gets small after a few seconds, grows for the
 * answers and flies up into the notifications when you swipe it. The name, the color and the countdown stay the same three things all the way.
 */
@SuppressLint("ClickableViewAccessibility")
class Island(private val base: Context, private val store: Store, private val acts: Acts) {
    interface Acts {
        fun swiped(); fun said(what: String, t: Task?); fun back()
        /** the checkbox of a Salah. quiet: a question or a reminder got no answer */
        fun tick(row: Boolean = true); fun done(); fun later(); fun going(); fun again(); fun dial(on: Boolean); fun remind(m: Int); fun undo(); fun then(what: String, t: Task?); fun quiet()
        /** an alarm: row, done, later, min, dial, back, skip */
        fun bell(what: String, v: Int = 0)
        /** the habits that stand in this Salah's bubble, and a tick on one of them */
        fun rides(): List<Pair<String, Boolean>>; fun ride(i: Int, on: Boolean)
    }
    enum class Size { SMALL, BIG, ASK, PICK, NEW }

    private var ctx = base
    private lateinit var wm: WindowManager
    private lateinit var look: Look
    private var v: Shape? = null
    private val at = LayoutParams()
    private val hand = Handler(Looper.getMainLooper())
    private val shrink = Runnable { v?.let { if (it.size != Size.SMALL && it.size != Size.NEW) if (now?.phase == Phase.DONE) leave() else small() } }
    /** Small again. A question that nobody answered goes with it */
    private fun small() { v?.grow(Size.SMALL); if (now?.step != null || now?.phase == Phase.CALL && now?.asked == true) acts.quiet() }
    private val tick = object : Runnable { override fun run() { v?.time(); if (v != null && awake) hand.postDelayed(this, 1000 - System.currentTimeMillis() % 1000 + 5) } }
    private var now: Now? = null
    var awake = true; set(on) { field = on; hand.removeCallbacks(tick); if (on) { hand.post(tick); if (v?.size == Size.BIG) rest(8000) } else { hand.removeCallbacks(shrink); v?.let { if (it.size != Size.SMALL && it.size != Size.BIG) small() } } } // with the screen off nothing stays open, the keyboard least of all
    val up get() = v != null
    val size get() = v?.size

    private fun dp(n: Number) = ctx.dp(n)
    private fun rest(ms: Long) { hand.removeCallbacks(shrink); if (awake) hand.postDelayed(shrink, ms) }

    /** Shows this moment. big: a new task or prayer has begun, so the bubble opens. Says why it can't, if it can't */
    fun show(n: Now, big: Boolean): String? {
        if (!Settings.canDrawOverlays(base)) { clear(); return "off" }
        return runCatching {
            val was = v; now = n
            if (was == null) {
                val screen = base.service<DisplayManager>().getDisplay(Display.DEFAULT_DISPLAY)
                ctx = base.createDisplayContext(screen).createWindowContext(LayoutParams.TYPE_APPLICATION_OVERLAY, null); wm = ctx.service(); look = Look(ctx)
                val s = Shape(ctx); at.apply {
                    type = LayoutParams.TYPE_APPLICATION_OVERLAY; format = PixelFormat.TRANSLUCENT; gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; x = 0; y = 0; alpha = 1f
                    flags = LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCH_MODAL or LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or LayoutParams.FLAG_LAYOUT_NO_LIMITS
                    @Suppress("DEPRECATION") run { softInputMode = LayoutParams.SOFT_INPUT_ADJUST_NOTHING }
                }
                s.say(n, false); s.born(if (!big) Size.SMALL else if (n.phase == Phase.CALL || n.phase == Phase.BELL) Size.ASK else Size.BIG); wm.addView(s, at); v = s; s.run(); hand.removeCallbacks(tick); hand.post(tick)
            } else { val q = was.size; was.say(n, big); if (big && q != Size.PICK && q != Size.NEW) was.grow(if (n.phase == Phase.CALL || n.phase == Phase.BELL) Size.ASK else Size.BIG) else if (q == Size.ASK && was.stale()) was.grow(Size.BIG) else was.grow(q) }
            if (big) rest(if (n.phase == Phase.CALL || n.phase == Phase.BELL) 25_000 else if (n.phase == Phase.ADHAAN) 20_000 else if (n.phase == Phase.DONE) 6_000 else if (n.two?.stage != null && n.two.stage != Stage.LATE) 12_000 else 8_000)
            null
        }.getOrElse { it.javaClass.simpleName }
    }

    /** The answers, from the bubble itself or from the notification */
    fun ask(stay: Boolean = false) { val s = v ?: return; if (s.size == Size.ASK && !stay) small() else { s.grow(Size.ASK, true); rest(if (now?.step != null || now?.phase == Phase.CALL || now?.phase == Phase.BELL) 25_000 else 30_000) } }
    /** a tick on a row isn't silence */
    fun touched() = rest(25_000)
    fun grow() { v?.let { it.grow(Size.BIG); rest(8000) } }
    /** the circle fills and the check draws itself. Then what follows */
    fun filled(then: () -> Unit) { val s = v; if (s == null || !awake) return then(); s.fill(); hand.removeCallbacks(shrink); hand.postDelayed({ then() }, 640) }
    fun clear() { hand.removeCallbacksAndMessages(null); v?.let { it.alive = false; runCatching { wm.removeViewImmediate(it) } }; v = null }
    /** Up into the notifications */
    fun leave() { v?.fly() }
    fun again() { val n = now; val s = v?.size; if (n != null && s != null) { clear(); show(n, false); if (s != Size.SMALL) v?.grow(if (s == Size.ASK) Size.ASK else Size.SMALL) } }

    private inner class Shape(c: Context) : FrameLayout(c) {
        var size = Size.SMALL; var alive = true
        private val w = Spring(dp(26).toFloat()); private val h = Spring(dp(26).toFloat()); private val r = Spring(dp(13).toFloat()); private val ink = Spring(0f) // ink: 0 is the orange dot, 1 the dark bubble
        private val tx = Spring(); private val ty = Spring(); private val tk = Spring(1f); private val cx = Spring(); private val cy = Spring(); private val ck = Spring(1f); private val mx = Spring(); private val my = Spring()
        private val head = Spring(0f); private val words = Spring(0f); private val keys = Spring(0f); private val card = Spring(0f)
        // the circle, what it lies on (a row at the bottom, or a pill on the end), its name and its time. full: ticked
        private val rx = Spring(); private val ry = Spring(); private val rk = Spring(1f); private val ro = Spring(0f); private val sx = Spring(); private val sy = Spring(); private val sw = Spring(dp(34).toFloat()); private val sh = Spring(dp(34).toFloat()); private val so = Spring(0f)
        private val vx = Spring(); private val vy = Spring(); private val vo = Spring(0f); private val ux = Spring(); private val uy = Spring(); private val uo = Spring(0f); private val full = Spring(0f)
        private val all = listOf(w, h, r, ink, tx, ty, tk, cx, cy, ck, mx, my, head, words, keys, card, rx, ry, rk, ro, sx, sy, sw, sh, so, vx, vy, vo, ux, uy, uo, full)
        private val M = dp(12) // room for the shadow

        /** the light of the hour, or null while day and night is off. Then the bubble is dark at any time, and at Salah it always has the light of that prayer */
        private var light: Sky? = Sky.at(store, System.currentTimeMillis())
        private val day get() = light?.day == true && sky == null
        private var sky: IntArray? = null
        private val white get() = if (day) light!!.ink else Color.WHITE; private val soft get() = light?.let { if (day) it.small else 0xffeef3f2.toInt() } ?: 0xffc4d0ce.toInt()
        private val paper get() = if (day) light!!.raise else if (look.isDark) 0xff16211f.toInt() else look.ink
        private val painter = Painter(ctx.resources.displayMetrics.density)
        private val title = text(20, white, 600).apply { isSingleLine = true; ellipsize = TextUtils.TruncateAt.END; pivotX = 0f; pivotY = 0f }
        private val clock = text(30, white, 500).apply { isSingleLine = true; fontFeatureSettings = "tnum"; pivotX = 0f; pivotY = 0f }
        private val mate = text(16, white, 600).apply { isSingleLine = true }; private val till = text(16, white, 500).apply { isSingleLine = true; fontFeatureSettings = "tnum" }
        /** the row at the bottom, which ticks with a tap anywhere on it */
        private val row = View(c).apply { isClickable = true; setOnClickListener { acts.tick() } }
        private var two: Two? = null; private var ring = false; private var turn: Dial? = null
        private val top = text(13, soft, 500); private val sub = text(15, white, 500); private val next = text(14, soft, 500)
        private val answers = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }; private val habits = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }; private var ridden = ""; private var habitsY = 0f
        private val sheet = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }
        private val scroll = ScrollView(c).apply { isVerticalScrollBarEnabled = false; addView(sheet) }
        private var hue = 0; private var kind = ""; private var edge = 0
        private var need = 0f to 0f
        private val fill = Paint(Paint.ANTI_ALIAS_FLAG); private val part = Paint(Paint.ANTI_ALIAS_FLAG); private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }; private val glow = Paint(Paint.ANTI_ALIAS_FLAG)
        private val shape = RectF(); private val clip = Path(); private var sheen = -1f

        init {
            setWillNotDraw(false); clipChildren = false
            for (q in listOf(title, clock, top, sub, next, mate, till)) addView(q, LayoutParams(WRAP, WRAP)); addView(row, LayoutParams(1, 1)); row.visibility = GONE
            addView(habits, LayoutParams(WRAP, WRAP)); habits.visibility = GONE; addView(answers, LayoutParams(WRAP, WRAP)); addView(scroll, LayoutParams(WRAP, WRAP)); scroll.visibility = GONE; answers.visibility = GONE
        }
        private fun text(s: Int, color: Int, weight: Int) = ctx.words("", s, color, weight).apply { includeFontPadding = false }

        /* ---------- what it says ---------- */
        fun say(n: Now, roll: Boolean) {
            val b = n.box; val said = store.said(n); val what = said?.optString("what"); val e = n.ended; val days = store.days(); val step = n.step; two = n.two; ring = days.box && (n.pray || step != null)
            kind = b?.kind ?: "rest"; hue = b?.color ?: 0; sky = if (step != null) of(step.p) else if (n.pray && (n.phase != Phase.SOLO || n.two?.stage == Stage.NEAR)) of(b!!) else null; edge = if (look.isDark) 0x2effffff else 0; ink()
            var name = b?.name ?: ""; var over = e?.let { if (it.salah) (if (days.ticks.later(it) && !days.ticks.done(it)) "" else "After ${it.name}") else "${it.name} has ended" } ?: ""; val task = n.two?.takeIf { it.stage == null }?.box
            var about = ""; var then = n.next?.let { x -> "Next: ${x.name}" + if (b == null || x.start - b.end > 60_000 || n.next.salah) " at ${Store.clock(x.start)}" else "" } ?: "Nothing after this today"
            when (n.phase) {
                Phase.TASK -> about = "${long(b!!.end - b.start)}, until ${Store.clock(b.end)}"
                Phase.FREE -> { name = "Free time"; about = "${long(n.until - n.from)}, until ${Store.clock(n.until)}" }
                Phase.DONE -> { name = "${e!!.name} has ended"; over = ""; about = "Nothing more is planned today."; then = "" }
                Phase.ADHAAN -> { over = if (e != null) "${e.name} pauses here" else "Adhaan, ${Store.clock(b!!.start)}"; about = "Close your laptop and make wudu."; then = "Congregation at ${Store.clock(b!!.stand)}" }
                Phase.SALAH -> { over = if (b!!.extra) "" else "Congregation at ${Store.clock(b.stand)}"; about = if (Quiet.holds(base, store)) "Your phone is silent until ${Store.clock(b.end)}." else "Until ${Store.clock(b.end)}. Your phone isn’t on silent." }
                Phase.CALL -> { over = task?.let { "${it.name} is running" } ?: ""; about = if (n.asked) "You asked me to remind you." else "There’s still time to pray $name."; then = if (n.asked) "You have until ${ends(b!!)}." else "Its time ends at ${ends(b!!)}." }
                Phase.SOLO -> { over = if (n.two?.stage == Stage.DONE) "" else "Nothing else is planned today"; about = if (n.two?.stage == Stage.DONE) "Ticked." else "You have until ${ends(b!!)}."; then = "" }
                Phase.BELL -> n.call?.let { name = it.name; over = it.over; about = it.about; then = ""; kind = "deep"; hue = it.color }
                Phase.NONE -> {}
            }
            if (step != null) { val p = step.p; val z = step.next; val t = System.currentTimeMillis(); name = p.name
                if (step.done) { over = "Ticked"; about = if (z != null) "You have ${long(z.start - t)} until ${Store.clock(z.start)}." else "Nothing else is planned today."; then = "What would you like to do?" }
                else { over = step.goes?.let { "$it goes on" } ?: z?.takeIf { step.back != null }?.let { "Free until ${Store.clock(it.start)}" } ?: ""; about = if (step.how == Step.How.DIAL) "Turn it to when I should remind you." else "When should I remind you?"; val l = p.over - Days.last(p); then = if (step.how == Step.How.DIAL) "" else if (t < l) "The last reminder comes at ${Store.clock(l)} by itself." else "You have until ${ends(p)}." }
            }
            fun put(q: TextView, t: String) { if (q.text.toString() != t) { q.text = t; if (roll && q === title) fresh = .1f } }
            two?.box?.let { put(mate, it.name) }; full.go(if (step?.done == true || !ring && two?.stage == Stage.DONE || n.phase == Phase.SOLO && two?.stage == Stage.DONE) 1f else 0f)
            if (step == null && (n.phase == Phase.TASK || n.phase == Phase.FREE)) when (what) {
                "else" -> { over = "Instead of $name"; name = said.optString("n"); kind = if (said.optInt("d") == 1) "deep" else "shallow"; hue = store.tasks().firstOrNull { it.name == name }?.color ?: Days.color("slate") }
                "break" -> { over = "Instead of $name"; name = "On a break"; kind = "rest"; hue = 0 }
            }
            ride(n); put(title, name); put(top, over); put(sub, about); put(next, then)
            contentDescription = "$name. $about $then"
            if (n.call?.done == true) { keys.go(0f) }; row.contentDescription = two?.takeIf { it.stage != null }?.let { "${it.box.name}, prayed" }; if (roll && (n.salah || n.phase == Phase.CALL)) { sheen = 0f; }
            time()
        }
        /** the words in the colors of the hour */
        private fun ink() { title.setTextColor(white); clock.setTextColor(white); sub.setTextColor(white); top.setTextColor(soft); next.setTextColor(soft); val on = if (two?.stage == Stage.NEAR || two != null && two?.stage == null) Color.WHITE else white; mate.setTextColor(on); till.setTextColor(on) } // a pill has a dark ground of its own
        /* Between light and dark the whole bubble goes over in one slow breath, never color by color, because half way nothing could be read. The bubble as it
           was lies over the new one and fades. Its countdown goes on */
        private var was: Sky? = null; private var veil: Bitmap? = null; private var fade = 0f
        private fun sun(t: Long) {
            val l = Sky.at(store, t); if (l === light) return; if (size == Size.PICK || size == Size.NEW) return // a list or a name being typed keeps its colors until it closes
            val old = light; val turns = (old?.day == true) != (l?.day == true); light = l; ink(); if (!turns) return; if (size == Size.ASK) fillAnswers()
            if (alive && isAttachedToWindow && width > 0 && sky == null && l?.still != true) { was = old; fade = 1f; run() }
        }
        private fun veil() {
            if (fade <= 0f || width <= 0) return; val l = light; val b = veil?.takeIf { it.width == width && it.height == height } ?: Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888); b.eraseColor(0)
            light = was; ink(); val f = fade; fade = 0f; dispatchDraw(Canvas(b)); fade = f; light = l; ink(); veil = b
        }
        fun time() {
            val n = now ?: return; val t = System.currentTimeMillis(); sun(t); val s = said(n, t); val was = clock.text.length; val q = beside(t); val had = till.text.length
            if (clock.text.toString() != s) clock.text = s; if (till.text.toString() != q) till.text = q
            if ((was != s.length || had != q.length) && alive && isAttachedToWindow) grow(size); veil(); invalidate()
        }

        /** the countdown. A question counts nothing down, and a prayer that waits quietly says only until when */
        private fun said(n: Now, t: Long): String { val z = n.step?.next
            n.call?.let { return if (it.done) "" else it.clock ?: left(it.until - t) }
            return if (n.step != null) (if (n.step!!.done && z != null) left(z.start - t) else "") else if (n.phase == Phase.DONE || n.phase == Phase.NONE || n.phase == Phase.CALL && n.asked && n.until - t > 3_600_000) "" else if (n.phase == Phase.SOLO && n.two?.stage != Stage.NEAR) (if (size == Size.SMALL && n.two?.stage != Stage.DONE) "until ${Store.clock(n.until)}" else "") else left(n.until - t) }
        /** the second time: of the prayer that waits, or of the task beside a prayer */
        private fun beside(t: Long): String { val q = two ?: return ""; val b = q.box; val small = size == Size.SMALL; if (now?.step != null || now?.phase == Phase.SOLO) return ""
            return when (q.stage) { null -> left(b.end - t); Stage.DONE -> if (small) "" else "Undo"; Stage.NEAR -> left(b.over - t); Stage.LATE -> if (small) "" else "time ended ${Store.clock(b.over)}"
                else -> if (small) "" else store.days().ticks.let { k -> k.remind?.takeIf { it.first == k.slot(b) }?.let { "reminder ${Store.clock(it.second)}" } } ?: "until ${Store.clock(b.over)}" } }
        /** the habits that go with this Salah: a row each, without a sound */
        private fun ride(n: Now) {
            val l = if (n.salah && step0(n)) acts.rides() else emptyList(); val k = l.joinToString { "${it.first} ${it.second}" }; if (k == ridden) return; ridden = k; habits.removeAllViews()
            l.forEachIndexed { i, (t, on) -> habits.addView(tick(t, on, i > 0) { acts.ride(i, it) }, LinearLayout.LayoutParams(MATCH, dp(46))) }
        }
        private fun step0(n: Now) = n.step == null
        /** a line that you tick, and can take back */
        private fun tick(t: String, on: Boolean, line: Boolean, tap: (Boolean) -> Unit) = LinearLayout(ctx).apply {
            var is_ = on; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(8), 0, dp(8), 0); val ring = Check(ctx, white, paper, on); addView(ring, LinearLayout.LayoutParams(dp(25), dp(25)).apply { rightMargin = dp(12) }); val w = ctx.words(t, 16, white, 500).apply { isSingleLine = true; ellipsize = TextUtils.TruncateAt.END; alpha = if (on) .7f else 1f }; addView(w)
            background = pressable(rounded(0, dp(12)), white); isClickable = true; contentDescription = t; setOnClickListener { is_ = !is_; ring.turn(is_); w.alpha = if (is_) .7f else 1f; Buzz.play(ctx, if (is_) "14" else "6"); tap(is_) }; if (line) foreground = object : android.graphics.drawable.Drawable() { private val p = Paint().apply { color = white and 0xffffff or 0x29000000 }; override fun draw(c: Canvas) = c.drawRect(0f, 0f, bounds.width().toFloat(), dp(1).toFloat(), p); override fun setAlpha(a: Int) {}; override fun setColorFilter(f: android.graphics.ColorFilter?) {}; @Deprecated("") override fun getOpacity() = PixelFormat.TRANSLUCENT }
        }
        fun fill() { full.go(1f); run() }
        /** the answers that are open belong to a moment that is over */
        fun stale() = now?.let { it.call?.face ?: it.step?.how?.name ?: "${it.phase} ${it.box?.id}" } != asked

        /* ---------- where everything stands in each size ---------- */
        private fun measure(q: View, max: Int): Pair<Int, Int> { q.measure(MeasureSpec.makeMeasureSpec(max, MeasureSpec.AT_MOST), MeasureSpec.UNSPECIFIED); return q.measuredWidth to q.measuredHeight }
        private fun screen(): Pair<Int, Int> = wm.currentWindowMetrics.let { m -> val i = m.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); (m.bounds.width() - i.left - i.right) to (m.bounds.height() - i.top - i.bottom) }

        fun born(s: Size) { grow(s); val w1 = w.to; val h1 = h.to
            for (q in all) q.set(q.to); w.set(dp(26).toFloat()); h.set(dp(26).toFloat()); r.set(dp(13).toFloat()); ink.set(0f); for (q in listOf(head, words, keys, card)) { val t = q.to; q.set(0f); q.go(t) }
            hold = .22f; w.go(w1); h.go(h1); r.go(if (s == Size.SMALL) h1 / 2 else dp(34).toFloat().coerceAtMost(h1 / 2)); ink.go(1f) }
        private var hold = 0f; private var fresh = 1f // a new name comes up softly

        /** Not named "to": inside a list being built, Kotlin would take its own function of that name and do nothing */
        fun grow(s: Size, anew: Boolean = false) {
            val (wide, tall) = screen(); val full = min(wide - dp(16), dp(440)); val was = size; size = s; val P = dp(22); val solo = now?.phase == Phase.SOLO; val salah = sky != null || solo; val task = two?.takeIf { it.stage == null }?.box; val st = two?.stage?.takeIf { now?.step == null && !solo }
            if (now?.step?.how == Step.How.DIAL) keep(true) else keep(false)
            if (s == Size.ASK && (was != Size.ASK || anew || stale())) fillAnswers(); if (s == Size.PICK && was != Size.PICK) pick(); if (s == Size.NEW && was != Size.NEW) blank()
            now?.let { val t = System.currentTimeMillis(); clock.text = said(it, t); till.text = beside(t) } // both say less while the bubble is small
            val (cw, ch) = measure(clock, full); title.maxWidth = Int.MAX_VALUE; val mark = if (ring) dp(34) else if (salah) 0 else dp(22); val (lw, lh) = measure(till, full); val (nw, nh0) = measure(mate, full); val busy = task != null && now?.step == null
            val W: Int; val H: Int
            if (s == Size.SMALL) {
                // on the end: a circle while the prayer's time runs, a pill with a countdown in its last 30 minutes, and the task's own pill while the prayer has the front
                val k = .8f; val ks = .54f; val x0 = if (ring) dp(42).toFloat() else if (salah) dp(18).toFloat() else dp(18) + mark * .9f; val (_, th) = measure(title, (dp(150) / k).toInt()); val cs = cw * ks; val gap = if (cw > 0) dp(12) + cs else 0f; val pill = busy || st == Stage.NEAR; val sign = if (busy) dp(14) else dp(18)
                val tail0 = if (pill) dp(10) + dp(9) + sign + dp(7) + lw + dp(18) else if (st == Stage.OPEN || st == Stage.LAST || st == Stage.DONE) dp(46) else dp(18); val named = !busy && st == Stage.NEAR && x0 + min(title.measuredWidth * k, dp(68).toFloat()) + gap + tail0 + nw + dp(8) <= full; val tail = tail0 + if (named) nw + dp(8) else 0
                val (tw0, _) = measure(title, min(dp(188).toFloat(), (full - x0 - gap - tail) / k).toInt().coerceAtLeast(dp(40))); val x1 = x0 + tw0 * k + gap; H = dp(44); W = (x1 + tail).toInt()
                mx.go(dp(18).toFloat()); my.go((H - dp(14)) / 2f); tx.go(x0); ty.go((H - th * k) / 2f); tk.go(k); cx.go(x1 - cs); cy.go((H - ch * ks) / 2f); ck.go(ks); r.go(H / 2f)
                val px = if (pill) x1 + dp(10) else (W - dp(39)).toFloat(); sx.go(px); sy.go(dp(5).toFloat()); sw.go(if (pill) W - dp(5) - px else dp(34).toFloat()); sh.go(dp(34).toFloat()); so.go(if (pill) 1f else 0f); val ix = if (pill) px + dp(9) else (W - dp(34)).toFloat()
                if (ring) { rx.go(dp(14).toFloat()); ry.go(dp(12).toFloat()); rk.go(1f); ro.go(1f) } else { rx.go(ix); ry.go(dp(if (pill) 13 else 12).toFloat()); rk.go(if (pill) .9f else 1f); ro.go(if (st != null && st != Stage.LATE) 1f else 0f) }
                if (busy) { mx.go(ix); my.go(dp(15).toFloat()) }; vx.go(ix + sign + dp(7)); vy.go((H - nh0) / 2f); vo.go(if (named) 1f else 0f); ux.go(ix + sign + dp(7) + if (named) nw + dp(8) else 0); uy.go((H - lh) / 2f); uo.go(if (pill) 1f else 0f); row.visibility = GONE
                head.go(1f); words.go(0f); keys.go(0f); card.go(0f)
            } else if (s == Size.BIG || s == Size.ASK) {
                val k = if (salah) 1.35f else 1f; val kc = if (clock.text.length > 5) .8f else 1f /* hours need room beside a long name */; val (_, th) = measure(title, ((full - 2 * P - mark - (if (cw > 0) cw * kc + dp(12) else 0f)) / k).toInt()); var y = dp(16).toFloat(); W = full
                val (_, oh) = measure(top, full - 2 * P); top.x = P.toFloat(); topY = y; if (top.text.isNotEmpty()) y += oh + dp(5)
                mx.go(P.toFloat()); my.go(y + (th * k - dp(14)) / 2 + dp(1)); tx.go((P + mark).toFloat()); ty.go(y); tk.go(k); cx.go(W - P - cw * kc); cy.go(y + (th * k - ch * kc) / 2); ck.go(kc); y += th * k + dp(6)
                subY = y; val (_, uh) = measure(sub, full - 2 * P); if (sub.text.isNotEmpty()) y += uh + dp(4); nextY = y; val (_, nh) = measure(next, full - 2 * P); if (next.text.isNotEmpty()) y += nh; y += dp(16)
                if (habits.childCount > 0) { habits.measure(MeasureSpec.makeMeasureSpec(full - 2 * dp(14), MeasureSpec.EXACTLY), MeasureSpec.UNSPECIFIED); habits.visibility = VISIBLE; y -= dp(6); habitsY = y; y += habits.measuredHeight + dp(8) } else habits.visibility = GONE
                if (s == Size.ASK) { answers.measure(MeasureSpec.makeMeasureSpec(full - 2 * dp(14), MeasureSpec.EXACTLY), MeasureSpec.UNSPECIFIED); keysY = y; y += answers.measuredHeight + dp(14) }
                // the prayer that waits has a row at the bottom. The whole row ticks
                if (ring) { rx.go(P.toFloat()); ry.go(ty.to + (th * k - dp(24)) / 2); rk.go(1.2f); ro.go(1f) } else { rx.go(P.toFloat()); ry.go(y - dp(6) + dp(14)); rk.go(1.1f); ro.go(if (st != null) 1f else 0f) }
                sx.go(dp(8).toFloat()); sy.go(y - dp(6)); sw.go((W - dp(16)).toFloat()); sh.go(dp(50).toFloat()); so.go(if (st != null) 1f else 0f); vx.go(dp(56).toFloat()); vy.go(y - dp(6) + (dp(50) - nh0) / 2f); vo.go(if (st != null) 1f else 0f); ux.go((W - dp(26) - lw).toFloat()); uy.go(y - dp(6) + (dp(50) - lh) / 2f); uo.go(if (st != null) 1f else 0f)
                if (st != null) { row.visibility = VISIBLE; row.measure(MeasureSpec.makeMeasureSpec(W - dp(16), MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(dp(50), MeasureSpec.EXACTLY)); y += dp(52) } else row.visibility = GONE
                H = y.toInt(); r.go(min(H / 2f, dp(34).toFloat())); head.go(1f); words.go(1f); keys.go(if (s == Size.ASK) 1f else 0f); card.go(0f)
            } else {
                scroll.measure(MeasureSpec.makeMeasureSpec(full, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec((tall * (if (s == Size.NEW) .5f else .72f)).toInt(), MeasureSpec.AT_MOST)); W = full; H = scroll.measuredHeight
                r.go(dp(30).toFloat()); head.go(0f); words.go(0f); keys.go(0f); card.go(1f); for (q in listOf(ro, so, vo, uo)) q.go(0f); row.visibility = GONE
            }
            answers.visibility = if (s == Size.ASK) VISIBLE else answers.visibility; if (s == Size.PICK || s == Size.NEW) scroll.visibility = VISIBLE
            w.go(W.toFloat()); h.go(H.toFloat()); need = W.toFloat() to H.toFloat(); focus(s == Size.NEW); fit(); requestLayout(); run()
        }
        private var topY = 0f; private var subY = 0f; private var nextY = 0f; private var keysY = 0f

        override fun onMeasure(a: Int, b: Int) { for (i in 0 until childCount) { /* measured in grow() */ }; setMeasuredDimension(MeasureSpec.getSize(a), MeasureSpec.getSize(b)) }
        override fun onLayout(c: Boolean, l: Int, t: Int, r: Int, b: Int) { for (i in 0 until childCount) getChildAt(i).let { it.layout(0, 0, it.measuredWidth, it.measuredHeight) }; place() }

        /** The window is as large as the bubble and no larger, because Android gives no touch to an app under another app's window. While it grows or shrinks it takes the larger of the two */
        private fun fit() {
            val W = max(w.x, need.first).toInt() + 2 * M; val H = max(h.x, need.second).toInt() + 2 * M; val y = dp(6) - M
            if (at.width == W && at.height == H && at.y == y) return; at.width = W; at.height = H; at.y = y; if (isAttachedToWindow) wm.updateViewLayout(this, at)
        }
        /** A tap in the notifications opens the answers before the window is there, so it takes its size again once it is */
        override fun onAttachedToWindow() { super.onAttachedToWindow(); post { if (alive && isAttachedToWindow) wm.updateViewLayout(this, at) } }
        private fun focus(on: Boolean) {
            val no = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE; val f = if (on) at.flags and no.inv() else at.flags or no; if (f == at.flags) return; at.flags = f; if (isAttachedToWindow) wm.updateViewLayout(this, at)
        }

        /* ---------- movement ---------- */
        /** what the open answers were made for */
        private var asked = ""
        private fun keep(on: Boolean) { if (!on) turn = null }
        private var going = false; private var last = 0L
        private val frame = object : Choreographer.FrameCallback {
            override fun doFrame(t: Long) {
                if (!alive) return; val dt = if (last == 0L) .016f else ((t - last) / 1e9f).coerceIn(.001f, .034f); last = t; var m = false
                if (hold > 0) { hold -= dt; m = true } else for (q in all) m = q.step(dt) || m
                if (fresh < 1f) { fresh = min(1f, fresh + dt * 5); m = true }; if (fade > 0) { fade = max(0f, fade - dt / 3); m = true; if (fade == 0f) { veil = null; was = null } }; if (sheen >= 0) { sheen += dt / 1.7f; if (sheen > 2f) sheen = -1f else m = true }
                place(); invalidate(); if (m) Choreographer.getInstance().postFrameCallback(this) else { going = false; last = 0; still() }
            }
        }
        fun run() { if (!going) { going = true; last = 0; Choreographer.getInstance().postFrameCallback(frame) } }
        private fun still() { if (size != Size.ASK) answers.visibility = GONE; if (size != Size.ASK && size != Size.BIG) habits.visibility = GONE; if (size != Size.PICK && size != Size.NEW) { scroll.visibility = GONE }; fit() }

        private fun place() {
            val x0 = (width - w.x) / 2; val y0 = M.toFloat(); fun p(q: View, x: Float, y: Float, a: Float) { q.translationX = x0 + x; q.translationY = y0 + y; q.alpha = a.coerceIn(0f, 1f) }
            val a = head.x * ((ink.x - .55f) / .4f).coerceIn(0f, 1f)
            title.scaleX = tk.x; title.scaleY = tk.x; p(title, tx.x, ty.x, a * fresh); clock.scaleX = ck.x; clock.scaleY = ck.x; p(clock, cx.x + (w.x - w.to), cy.x, a)
            val b = ((words.x - .35f) / .6f) * a; p(top, dp(22).toFloat(), topY, b); p(sub, dp(22).toFloat(), subY, b); p(next, dp(22).toFloat(), nextY, b); p(habits, dp(14).toFloat(), habitsY, b)
            val up = min(1f, 1 - card.x.coerceIn(0f, 1f)); p(mate, vx.x, vy.x, vo.x * a * up); p(till, ux.x, uy.x, uo.x * a * up); row.translationX = x0 + sx.to; row.translationY = y0 + sy.to
            p(answers, dp(14).toFloat(), keysY + (1 - keys.x) * dp(-14), ((keys.x - .3f) / .6f) * a); p(scroll, 0f, (1 - card.x) * dp(-10), (card.x - .3f) / .6f)
        }

        override fun dispatchDraw(c: Canvas) {
            val x0 = (width - w.x) / 2; shape.set(x0, M.toFloat(), x0 + w.x, M + h.x); val rr = min(r.x, min(w.x, h.x) / 2); val k = ink.x.coerceIn(0f, 1f)
            val s = light; val dark = if (day) s!!.raise else s?.ground?.get(1) ?: if (look.isDark) 0xff243135.toInt() else look.ink
            fill.shader = null; fill.color = mix(look.now, dark, k)
            if (day && s!!.glow.o > 0) { fill.setShadowLayer(dp(9).toFloat(), dp(5).toFloat(), dp(1).toFloat(), alpha(s.glow.c, .8 * s.glow.o * k)); c.drawRoundRect(shape, rr, rr, fill) } // a breath of the sun past its right end
            fill.setShadowLayer(dp(7).toFloat(), 0f, dp(3).toFloat(), if (day) 0x47101c28 else 0x55000000); c.drawRoundRect(shape, rr, rr, fill); fill.clearShadowLayer()
            clip.reset(); clip.addRoundRect(shape, rr, rr, Path.Direction.CW); c.save(); c.clipPath(clip)
            sky?.let { fill.shader = LinearGradient(shape.left, shape.top, shape.right, shape.bottom, it, null, Shader.TileMode.CLAMP); fill.alpha = (255 * k).toInt(); c.drawRect(shape, fill); fill.shader = null; fill.alpha = 255 }
            if (sky == null && s != null) painter.ground(c, shape, s, k)
            // the part that has passed, in the task's own color: solid for deep work, pale for shallow, grey for a break. The answers and the list leave it aside
            now?.let { n -> val all = n.until - n.from; if (all > 0 && n.call?.let { it.clock != null || it.done } != true && n.phase != Phase.DONE && n.step == null && !(n.phase == Phase.SOLO && n.two?.stage != Stage.NEAR) && k > .5f) {
                val q = ((System.currentTimeMillis() - n.from).toFloat() / all).coerceIn(0f, 1f); val (gone, end) = if (sky != null) 0x24ffffff to 0 else s?.passed(kind, hue) ?: ((if (hue == 0 || kind == "none") 0x1fffffff else if (kind == "deep") hue else hue and 0xffffff or 0x73000000) to 0); part.color = gone
                val high = if (size == Size.ASK || size == Size.PICK || size == Size.NEW || keys.x > .01f) max(min(h.x, keysY.takeIf { it > 0 && card.x < .5f } ?: h.x), 0f) else if (size == Size.BIG && row.visibility == VISIBLE) min(h.x, sy.x) else h.x; part.alpha = (part.color.ushr(24) * (1 - card.x.coerceIn(0f, 1f)) * ((k - .5f) * 2)).toInt(); c.drawRect(shape.left, shape.top, shape.left + w.x * q, shape.top + high, part); if (q > 0 && q < 1) painter.edge(c, shape.left + w.x * q, shape, shape.top + high, end, (1 - card.x.coerceIn(0f, 1f)) * ((k - .5f) * 2)) } }
            if (s != null && k > .5f) { val a = (k - .5f) * 2; if (sky == null) painter.glow(c, shape, s, a * (1 - .6f * card.x.coerceIn(0f, 1f))); moon(c, s, a) }
            if (sheen in 0f..2f) { val p = sheen % 1f; val x = shape.left - w.x * .4f + p * w.x * 1.8f; glow.shader = LinearGradient(x - w.x * .3f, 0f, x + w.x * .3f, h.x * .4f, intArrayOf(0, 0x40ffffff, 0), null, Shader.TileMode.CLAMP); c.drawRect(shape, glow) }
            val lit_ = head.x.coerceIn(0f, 1f) * ((k - .55f) / .4f).coerceIn(0f, 1f); under(c, lit_); super.dispatchDraw(c); if (ro.x > .01f) circle(c, lit_ * ro.x.coerceIn(0f, 1f))
            val beside = two?.takeIf { it.stage == null && now?.step == null && size == Size.SMALL }?.box; if ((sky == null && now?.phase != Phase.SOLO || beside != null) && head.x > .01f) {
                val hue = beside?.color ?: hue; val kind = beside?.kind ?: kind // the task's color, as on the page: solid is deep, an outline is shallow, dots are a break
                val s = dp(14).toFloat(); val x = shape.left + mx.x; val y = shape.top + my.x; val q = RectF(x, y, x + s, y + s); val a = (255 * head.x.coerceIn(0f, 1f) * ((k - .55f) / .4f).coerceIn(0f, 1f)).toInt(); val tone = if (hue == 0) soft else light?.takeIf { day }?.mark(hue) ?: mix(hue, -1, .45f)
                if (kind == "deep") { val m = if (now?.phase == Phase.BELL) s / 2 else dp(5).toFloat() /* an alarm is round */; part.color = tone; part.alpha = a; c.drawRoundRect(q, m, m, part) } else { line.color = tone; line.alpha = a; line.strokeWidth = dp(2).toFloat(); q.inset(dp(1).toFloat(), dp(1).toFloat()); line.pathEffect = if (kind == "shallow") null else android.graphics.DashPathEffect(floatArrayOf(dp(2).toFloat(), dp(2.6).toFloat()), 0f); c.drawRoundRect(q, dp(4).toFloat(), dp(4).toFloat(), line); line.pathEffect = null }
            }
            c.restore()
            if (day) { line.color = s!!.ring; line.alpha = (255 * k).toInt(); line.strokeWidth = dp(1).toFloat(); val q = dp(1) / 2f; shape.inset(q, q); c.drawRoundRect(shape, rr - q, rr - q, line); shape.inset(-q, -q) }
            else if (edge != 0) { line.color = edge; line.strokeWidth = dp(1).toFloat(); shape.inset(.5f, .5f); c.drawRoundRect(shape, rr, rr, line); shape.inset(-.5f, -.5f) }
            if (s != null && s.line) painter.line(c, shape, rr, s, ((w.x - dp(60)) / dp(60)).coerceIn(0f, 1f) * k, min(1f, .86f + (h.x / dp(1) - 44) / 500), sky != null)
            if (fade > 0) veil?.let { c.drawBitmap(it, 0f, 0f, Paint().apply { alpha = (255 * fade * fade * (3 - 2 * fade)).toInt() }) }
        }
        /** what the second thing lies on: the prayer's own colors in its last 30 minutes, dark for a task beside a prayer, and otherwise a breath of the ink */
        private fun under(c: Canvas, a: Float) {
            if (so.x < .01f || a <= 0) return; val q = RectF(shape.left + sx.x, shape.top + sy.x, shape.left + sx.x + sw.x, shape.top + sy.x + sh.x); val rr = min(q.height() / 2, dp(26).toFloat()); val b = two?.box; part.alpha = 255
            if (two?.stage == Stage.NEAR && b != null) { part.shader = LinearGradient(q.left, q.top, q.right, q.bottom, of(b), null, Shader.TileMode.CLAMP); part.alpha = (255 * a * so.x.coerceIn(0f, 1f)).toInt() } else { part.color = if (two?.stage == null) 0x9910191a.toInt() else white and 0xffffff or 0x1c000000; part.alpha = (part.alpha * a * so.x.coerceIn(0f, 1f)).toInt() }
            c.drawRoundRect(q, rr, rr, part); part.shader = null; part.alpha = 255
        }
        /** the checkbox. Around it runs what is left of the last 30 minutes, or of the last reminder. Ticked, it fills and the check draws itself */
        private fun circle(c: Canvas, a: Float) {
            if (a <= 0) return; val s = dp(20) * rk.x; val x = shape.left + rx.x + s / 2; val y = shape.top + ry.x + s / 2; val r = s * .42f; val near = !ring && two?.stage == Stage.NEAR; val color = if (near) Color.WHITE else white; val n = now; val b = if (ring) n?.step?.p ?: n?.box else two?.box; val f = full.x.coerceIn(0f, 1f)
            line.color = color; line.strokeWidth = s * .11f; line.strokeCap = Paint.Cap.ROUND; line.alpha = (90 * a).toInt(); c.drawCircle(x, y, r, line)
            val span = if (near || n?.phase == Phase.SOLO && two?.stage == Stage.NEAR) Days.NEAR_END else if (n?.phase == Phase.CALL && !n.asked && b != null) Days.last(b) else 0L; val part_ = if (span > 0 && b != null) ((b.over - System.currentTimeMillis()).toFloat() / span).coerceIn(0f, 1f) else 1f
            line.alpha = (255 * a).toInt(); if (part_ >= 1f) c.drawCircle(x, y, r, line) else c.drawArc(RectF(x - r, y - r, x + r, y + r), -90f, 360 * part_, false, line)
            if (f > 0) { part.color = color; part.alpha = (255 * a).toInt(); c.drawCircle(x, y, s * .46f * f, part); part.alpha = 255; val g = ((f - .35f) / .65f).coerceIn(0f, 1f); if (g > 0) { line.color = if (near) 0xff16211f.toInt() else paper; line.alpha = (255 * a).toInt(); line.strokeWidth = s * .125f; val u = s / 24; val way = Path().apply { moveTo(x - 4.8f * u, y + .4f * u); lineTo(x - 1.5f * u, y + 3.7f * u); lineTo(x + 4.8f * u, y - 3.3f * u) }; val m = android.graphics.PathMeasure(way, false); val d = Path(); m.getSegment(0f, m.length * g, d, true); c.drawPath(d, line) } }
            // while a prayer has the big circle, one from before that you haven't ticked has its own in the row
            if (ring && size != Size.SMALL && so.x > .01f && two?.stage != null) { val z = dp(22).toFloat(); val x1 = shape.left + dp(33); val y1 = shape.top + sy.x + dp(25); line.color = white; line.alpha = (255 * a * so.x.coerceIn(0f, 1f)).toInt(); line.strokeWidth = z * .11f; c.drawCircle(x1, y1, z * .42f, line)
                if (two?.stage == Stage.DONE) { part.color = white; part.alpha = line.alpha; c.drawCircle(x1, y1, z * .3f, part); part.alpha = 255 } }
            line.strokeCap = Paint.Cap.BUTT; line.alpha = 255
        }
        /** right behind the countdown, small or large as the bubble is, so it grows with it and needs no spring of its own */
        private fun moon(c: Canvas, s: Sky, a: Float) {
            if (s.seen <= 0 || clock.text.isEmpty() || now?.step != null) return
            val e = ((h.x - dp(44)) / dp(70)).coerceIn(0f, 1f); fun at(p: Float, q: Float) = p + (q - p) * e
            val x = clock.translationX + clock.measuredWidth * ck.x / 2; val mid = clock.translationY + clock.measuredHeight * ck.x / 2 - shape.top
            val r = at(dp(19.5).toFloat(), dp(48).toFloat()); val y = at(mid, max(dp(53).toFloat(), mid)); val far = shape.left + dp(22) + max(sub.measuredWidth, next.measuredWidth)
            painter.moon(c, x, shape.top + y, r, s, a * head.x.coerceIn(0f, 1f), (mid - y) / r, at(.33f, .27f), e > .2f && far > x - r, sky != null)
        }

        /* ---------- the finger: a tap opens the answers, a swipe up or to a side sends it into the notifications ---------- */
        private var x0 = 0f; private var y0 = 0f; private var moved = false; private var vel: VelocityTracker? = null
        override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { x0 = e.rawX; y0 = e.rawY; moved = false; if (size == Size.PICK) rest(60_000) }
            turn?.let { if (size == Size.ASK && it.has(e.rawX, e.rawY) || it.held) return false } // the dial has the finger
            return (size == Size.SMALL || size == Size.BIG || size == Size.ASK) && (e.actionMasked == MotionEvent.ACTION_MOVE && hypot(e.rawX - x0, e.rawY - y0) > dp(9))
        }
        override fun onTouchEvent(e: MotionEvent): Boolean {
            when (e.actionMasked) {
                MotionEvent.ACTION_OUTSIDE -> if (size == Size.ASK) small() else if (size == Size.PICK || size == Size.NEW) { if (now?.step != null) small() else grow(Size.SMALL) }
                MotionEvent.ACTION_DOWN -> { x0 = e.rawX; y0 = e.rawY; moved = false; vel = VelocityTracker.obtain().also { it.addMovement(raw(e)) }; hand.removeCallbacks(shrink) }
                MotionEvent.ACTION_MOVE -> { val dx = e.rawX - x0; val dy = e.rawY - y0; if (vel == null) vel = VelocityTracker.obtain(); vel?.addMovement(raw(e))
                    if (size == Size.PICK || size == Size.NEW) return true; if (moved || hypot(dx, dy) > dp(9)) { moved = true; at.x = dx.toInt(); at.y = dp(6) - M + (if (dy < 0) dy else dy / 5).toInt(); wm.updateViewLayout(this, at) } }
                MotionEvent.ACTION_UP -> { val dx = e.rawX - x0; val dy = e.rawY - y0; vel?.computeCurrentVelocity(1000); val vx = vel?.xVelocity ?: 0f; val vy = vel?.yVelocity ?: 0f; vel?.recycle(); vel = null
                    if (!moved) { if (size == Size.SMALL || size == Size.BIG || size == Size.ASK) { performClick(); this@Island.ask() } }
                    else if (dy < -dp(22) || vy < -dp(500) || abs(dx) > dp(70) || abs(vx) > dp(700)) fly() else { home(); rest(4000) } }
                MotionEvent.ACTION_CANCEL -> if (moved) { home(); rest(4000) }
            }
            return true
        }
        private fun raw(e: MotionEvent) = MotionEvent.obtain(e).apply { setLocation(e.rawX, e.rawY) }
        private fun home() { val a = at.x; val b = at.y; val to = dp(6) - M; android.animation.ValueAnimator.ofFloat(1f, 0f).apply { duration = 420; interpolator = SETTLE; addUpdateListener { if (alive && isAttachedToWindow) { val q = it.animatedValue as Float; at.x = (a * q).toInt(); at.y = (to + (b - to) * q).toInt(); wm.updateViewLayout(this@Shape, at) } } }.start() }

        fun fly() {
            if (!alive) return; alive = false; v = null; hand.removeCallbacksAndMessages(null); acts.swiped(); val a = at.x; val b = at.y; val up = -(h.x + dp(60)); Choreographer.getInstance().removeFrameCallback(frame)
            android.animation.ValueAnimator.ofFloat(0f, 1f).apply { duration = 300; addUpdateListener { if (isAttachedToWindow) { val q = it.animatedFraction; at.x = (a * (1 + q * .4f)).toInt(); at.y = (b + (up - b) * q * q).toInt(); at.alpha = 1 - q * q; wm.updateViewLayout(this@Shape, at) } }
                addListener(object : android.animation.AnimatorListenerAdapter() { override fun onAnimationEnd(x: android.animation.Animator) { runCatching { wm.removeViewImmediate(this@Shape) } } }) }.start()
        }
        override fun performClick(): Boolean { super.performClick(); return true }
        override fun dispatchKeyEvent(e: KeyEvent) = if (e.keyCode == KeyEvent.KEYCODE_BACK) { if (e.action == KeyEvent.ACTION_UP) grow(Size.PICK); true } else super.dispatchKeyEvent(e)

        /* ---------- the answers ---------- */
        private fun key(t: String, main: Boolean, tap: () -> Unit) = ctx.words(t, 16, if (main) paper else white, 600).apply { gravity = Gravity.CENTER; background = pressable(if (main) rounded(white, dp(22)) else plate(22), if (main) paper else white); isClickable = true; setOnClickListener { tap() } }
        /** what a second button, a task in the list and the name being typed lie on */
        private fun plate(r: Int) = if (day) rounded(alpha(light!!.raise, .62), dp(r), 0x1f000000, dp(1)) else rounded(if (r == 22) 0x29ffffff else 0x1fffffff, dp(r))
        private fun fillAnswers() = answers.run {
            removeAllViews(); val n = now ?: return@run; fun full(t: String, f: () -> Unit) = addView(key(t, true, f), LinearLayout.LayoutParams(MATCH, dp(50)))
            asked = n.call?.face ?: n.step?.how?.name ?: "${n.phase} ${n.box?.id}"; turn = null
            fun soft(t: String, f: () -> Unit) = addView(key(t, false, f), LinearLayout.LayoutParams(MATCH, dp(50)).apply { topMargin = dp(8) })
            fun plain(t: String, f: () -> Unit) = addView(link(t, f))
            fun line(l: List<Pair<String, () -> Unit>>, first: Boolean = false) = addView(LinearLayout(ctx).apply { l.forEachIndexed { i, (t, f) -> addView(key(t, false, f), LinearLayout.LayoutParams(0, dp(50), 1f).apply { if (i > 0) leftMargin = dp(8) }) } }, LinearLayout.LayoutParams(MATCH, WRAP).apply { if (!first) topMargin = dp(8) })
            n.call?.let { q -> if (q.done) return@run; val t = System.currentTimeMillis(); when (q.ask) {
                Call.Ask.MAIN -> { q.rows.forEachIndexed { i, r -> addView(tick(r, i in q.on, i > 0) { acts.bell("row", i) }, LinearLayout.LayoutParams(MATCH, dp(46)).apply { if (i == q.rows.size - 1) bottomMargin = dp(8) }) }; if (q.main != null) full(q.main) { acts.bell("done") }; soft("Later") { acts.bell("later") } }
                Call.Ask.LATER -> { val m = min(180, ((q.until - t) / 60_000).toInt()); val l = listOf(5, 10, 15, 20, 30).filter { it <= m }.map { v -> "$v min" to { acts.bell("min", v) } } + if (m > 5) listOf("Other" to { acts.bell("dial") }) else emptyList(); l.chunked(3).forEachIndexed { i, x -> line(x, i == 0) }; line(listOf("Back" to { acts.bell("back") }, q.skip to { acts.bell("skip") }), l.isEmpty()) }
                Call.Ask.DIAL -> { val m = min(180, ((q.until - t) / 60_000).toInt()).coerceAtLeast(1); addView(Dial(ctx, min(25, m), m, white, paper).also { turn = it }, LinearLayout.LayoutParams(dp(210), dp(210)).apply { gravity = Gravity.CENTER_HORIZONTAL; bottomMargin = dp(8) }); full("Remind me") { acts.bell("min", turn?.value ?: min(25, m)) }; plain("Back") { acts.bell("later") } }
            }; return@run }
            n.step?.let { q -> val z = q.next; val t = System.currentTimeMillis(); when (q.how) {
                Step.How.DONE -> { if (z != null && !z.salah) full("Start ${z.name} now") { acts.then("next", null) }; line(listOf("Free time" to { acts.then("free", null) }, "A break" to { acts.then("rest", null) }), z == null || z.salah); line(listOf("Something else" to { this@Shape.grow(Size.PICK) }, "Undo" to { acts.undo() })) }
                Step.How.DIAL -> { val most = Later.most(q.p, t); addView(Dial(ctx, min(25, most), most, white, paper).also { turn = it }, LinearLayout.LayoutParams(dp(210), dp(210)).apply { gravity = Gravity.CENTER_HORIZONTAL; bottomMargin = dp(8) }); full("Remind me") { acts.remind(turn?.value ?: min(25, most)) }; plain("Back") { acts.dial(false) } }
                else -> { val l = Later.choices(q.p, t).map { m -> "$m min" to { acts.remind(m) } } + if (Later.most(q.p, t) > 5) listOf("Other" to { acts.dial(true) }) else emptyList(); l.chunked(3).forEachIndexed { i, x -> line(x, i == 0) }; if (q.back != null) plain("Undo") { acts.undo() } }
            }; return@run }
            if (n.phase == Phase.CALL || n.phase == Phase.SOLO) { if (two?.stage == Stage.DONE) { full("Undo") { acts.tick() }; return@run }; full("I’ve prayed") { acts.done() }; soft("I’m going now") { acts.going() }; if (n.phase == Phase.CALL && Later.choices(n.box!!, System.currentTimeMillis()).isNotEmpty()) plain("Remind me again") { acts.again() }; return@run }
            if (n.salah) { if (!ring) full("I’m back") { acts.back() } else { full("Done with Salah") { acts.done() }; if (n.box?.extra != true) soft("I’ll pray later") { acts.later() } }; return@run }
            if (n.phase == Phase.TASK) full("On it") { reply("on", null) }
            addView(LinearLayout(ctx).apply { addView(key("Something else", false) { grow(Size.PICK) }, LinearLayout.LayoutParams(0, dp(50), 1.25f).apply { rightMargin = dp(8) }); addView(key("On a break", false) { reply("break", null) }, LinearLayout.LayoutParams(0, dp(50), 1f)) }, LinearLayout.LayoutParams(MATCH, WRAP).apply { if (n.phase == Phase.TASK) topMargin = dp(8) })
        }
        private fun reply(what: String, t: Task?) { if (now?.step != null) return acts.then("other", t); acts.said(what, t); now?.let { say(it, true) }; grow(Size.BIG); this@Island.rest(2500) }

        private fun pick() = sheet.run {
            removeAllViews(); setPadding(dp(14), dp(20), dp(14), dp(14)); scroll.scrollTo(0, 0); this@Island.rest(60_000)
            addView(ctx.words("What instead?", 20, white, 600), gap(dp(8), 12)); val run = now?.box?.name
            val l = store.tasks().filter { it.name != run }; for (two in l.chunked(2)) addView(LinearLayout(ctx).apply { two.forEachIndexed { i, t -> addView(option(t), LinearLayout.LayoutParams(0, if (two.size == 2) MATCH else WRAP, 1f).apply { if (i == 0) rightMargin = dp(8) }) }; if (two.size == 1) addView(View(ctx), LinearLayout.LayoutParams(0, 1, 1f)) }, gap(0, 8))
            addView(key("Add new", false) { grow(Size.NEW) }, LinearLayout.LayoutParams(MATCH, dp(50))); addView(link("Back") { grow(Size.ASK) })
        }
        private fun option(t: Task) = LinearLayout(ctx).apply { gravity = Gravity.CENTER_VERTICAL; minimumHeight = dp(54); setPadding(dp(14), dp(8), dp(10), dp(8)); background = pressable(plate(18), white); isClickable = true
            addView(View(ctx).apply { val c = if (day) t.color else mix(t.color, -1, .45f); background = if (t.deep) rounded(c, dp(5)) else rounded(0, dp(5), c, dp(2)) }, LinearLayout.LayoutParams(dp(14), dp(14)).apply { rightMargin = dp(10) }); addView(ctx.words(t.name, 16, white, 600)); setOnClickListener { reply("else", t) } }

        private fun blank() = sheet.run {
            removeAllViews(); setPadding(dp(14), dp(20), dp(14), dp(14)); addView(ctx.words("Add new", 20, white, 600), gap(dp(8), 12))
            val name = EditText(ctx).apply { hint = "Name of the task"; setHintTextColor(soft); setTextColor(white); textSize = 17f; typeface = ctx.figtree(400); isSingleLine = true; background = plate(16); setPadding(dp(16), 0, dp(16), 0) }
            addView(name, LinearLayout.LayoutParams(MATCH, dp(54)).apply { bottomMargin = dp(10) })
            fun save(deep: Boolean) { val n = name.text.toString().trim(); if (n.isEmpty()) { name.requestFocus(); return }; store.addTask(n, deep); reply("else", store.tasks().firstOrNull { it.name == n } ?: Task(null, n, Days.color("slate"), deep)) }
            addView(LinearLayout(ctx).apply { addView(key("Shallow", false) { save(false) }, LinearLayout.LayoutParams(0, dp(50), 1f).apply { rightMargin = dp(8) }); addView(key("Deep", true) { save(true) }, LinearLayout.LayoutParams(0, dp(50), 1f)) })
            addView(link("Back") { grow(Size.PICK) }); name.requestFocus(); name.postDelayed({ if (name.isAttachedToWindow) name.windowInsetsController?.show(WindowInsets.Type.ime()) }, 200)
        }
        private fun gap(left: Int, bottom: Int) = LinearLayout.LayoutParams(MATCH, WRAP).apply { leftMargin = left; bottomMargin = dp(bottom) }
        private fun link(t: String, tap: () -> Unit) = ctx.words(t, 16, soft, 600).apply { gravity = Gravity.CENTER; minHeight = dp(46); background = pressable(rounded(0, dp(16)), white); setOnClickListener { tap() } }
    }

    /** a small circle that fills when it's ticked */
    private class Check(c: Context, private val ink: Int, private val paper: Int, on: Boolean) : View(c) {
        private var k = if (on) 1f else 0f; private val p = Paint(Paint.ANTI_ALIAS_FLAG)
        fun turn(on: Boolean) { android.animation.ValueAnimator.ofFloat(k, if (on) 1f else 0f).apply { duration = 240; addUpdateListener { k = it.animatedValue as Float; invalidate() } }.start() }
        override fun onDraw(c: Canvas) {
            val x = width / 2f; val r = width * .46f; val d = context.dp(2).toFloat(); p.color = ink; p.style = Paint.Style.STROKE; p.strokeWidth = d; c.drawCircle(x, x, r - d / 2, p); if (k <= 0) return; p.style = Paint.Style.FILL; c.drawCircle(x, x, r * k, p)
            val g = ((k - .35f) / .65f).coerceIn(0f, 1f); if (g <= 0) return; val u = width / 24f; val way = Path().apply { moveTo(x - 4.8f * u, x + .4f * u); lineTo(x - 1.5f * u, x + 3.7f * u); lineTo(x + 4.8f * u, x - 3.3f * u) }; val m = android.graphics.PathMeasure(way, false); val q = Path(); m.getSegment(0f, m.length * g, q, true); p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND; p.color = paper; p.strokeWidth = 3 * u; c.drawPath(q, p); p.strokeCap = Paint.Cap.BUTT
        }
    }

    companion object {
        fun mix(a: Int, b: Int, k: Float): Int { fun m(s: Int): Int { val p = a ushr s and 255; val q = b ushr s and 255; return (p + (q - p) * k).toInt() shl s }; return 0xff000000.toInt() or m(16) or m(8) or m(0) }
        private fun two(a: Long, b: Long) = intArrayOf(a.toInt(), b.toInt())
        /** Each prayer has the light of its hour: dawn, noon, afternoon, sunset and night. White words stay readable on all of them */
        fun of(b: Box): IntArray = SKY[b.name] ?: SKY[mapOf("F" to "Fajr", "Z" to "Zuhr", "A" to "Asr", "M" to "Maghrib", "I" to "Isha")[b.prayer.take(1)] ?: "Zuhr"]!!
        /** when a prayer's time ends, in words */
        fun ends(b: Box) = (mapOf("F" to "sunrise, ", "A" to "sunset, ", "I" to "Fajr, ", "I0" to "Fajr, ")[b.prayer] ?: "") + Store.clock(b.over)
        val SKY = mapOf("Fajr" to two(0xff16234a, 0xff7a4a6a), "Zuhr" to two(0xff0e4a7a, 0xff17719f), "Jumu’ah" to two(0xff0e4a7a, 0xff17719f), "Asr" to two(0xff6b4a12, 0xffa3611a), "Maghrib" to two(0xff4a2352, 0xffb0432e), "Isha" to two(0xff0d1533, 0xff2f3470))
    }
}
