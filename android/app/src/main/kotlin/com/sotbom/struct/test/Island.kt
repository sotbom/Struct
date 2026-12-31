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
    interface Acts { fun swiped(); fun said(what: String, t: Task?); fun back() }
    enum class Size { SMALL, BIG, ASK, PICK, NEW }

    private var ctx = base
    private lateinit var wm: WindowManager
    private lateinit var look: Look
    private var v: Shape? = null
    private val at = LayoutParams()
    private val hand = Handler(Looper.getMainLooper())
    private val shrink = Runnable { v?.let { if (it.size != Size.SMALL && it.size != Size.NEW) if (now?.phase == Phase.DONE) leave() else it.grow(Size.SMALL) } }
    private val tick = object : Runnable { override fun run() { v?.time(); if (v != null && awake) hand.postDelayed(this, 1000 - System.currentTimeMillis() % 1000 + 5) } }
    private var now: Now? = null
    var awake = true; set(on) { field = on; hand.removeCallbacks(tick); if (on) { hand.post(tick); if (v?.size == Size.BIG) rest(8000) } else { hand.removeCallbacks(shrink); v?.let { if (it.size != Size.SMALL && it.size != Size.BIG) it.grow(Size.SMALL) } } } // with the screen off nothing stays open, the keyboard least of all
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
                s.say(n, false); s.born(if (big) Size.BIG else Size.SMALL); wm.addView(s, at); v = s; s.run(); hand.removeCallbacks(tick); hand.post(tick)
            } else { was.say(n, big); if (big && was.size != Size.PICK && was.size != Size.NEW) was.grow(Size.BIG) else was.grow(was.size) }
            if (big) rest(if (n.phase == Phase.ADHAAN) 20_000 else if (n.phase == Phase.DONE) 6_000 else 8_000)
            null
        }.getOrElse { it.javaClass.simpleName }
    }

    /** The answers, from the bubble itself or from the notification */
    fun ask() { v?.let { it.grow(if (it.size == Size.ASK) Size.SMALL else Size.ASK); rest(30_000) } }
    fun clear() { hand.removeCallbacksAndMessages(null); v?.let { it.alive = false; runCatching { wm.removeViewImmediate(it) } }; v = null }
    /** Up into the notifications */
    fun leave() { v?.fly() }
    fun again() { val n = now; val s = v?.size; if (n != null && s != null) { clear(); show(n, false); if (s != Size.SMALL) v?.grow(if (s == Size.ASK) Size.ASK else Size.SMALL) } }

    private inner class Shape(c: Context) : FrameLayout(c) {
        var size = Size.SMALL; var alive = true
        private val w = Spring(dp(26).toFloat()); private val h = Spring(dp(26).toFloat()); private val r = Spring(dp(13).toFloat()); private val ink = Spring(0f) // ink: 0 is the orange dot, 1 the dark bubble
        private val tx = Spring(); private val ty = Spring(); private val tk = Spring(1f); private val cx = Spring(); private val cy = Spring(); private val ck = Spring(1f); private val mx = Spring(); private val my = Spring()
        private val head = Spring(0f); private val words = Spring(0f); private val keys = Spring(0f); private val card = Spring(0f)
        private val all = listOf(w, h, r, ink, tx, ty, tk, cx, cy, ck, mx, my, head, words, keys, card)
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
        private val top = text(13, soft, 500); private val sub = text(15, white, 500); private val next = text(14, soft, 500)
        private val answers = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }
        private val sheet = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }
        private val scroll = ScrollView(c).apply { isVerticalScrollBarEnabled = false; addView(sheet) }
        private var hue = 0; private var kind = ""; private var edge = 0
        private var need = 0f to 0f
        private val fill = Paint(Paint.ANTI_ALIAS_FLAG); private val part = Paint(Paint.ANTI_ALIAS_FLAG); private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }; private val glow = Paint(Paint.ANTI_ALIAS_FLAG)
        private val shape = RectF(); private val clip = Path(); private var sheen = -1f

        init {
            setWillNotDraw(false); clipChildren = false
            for (q in listOf(title, clock, top, sub, next)) addView(q, LayoutParams(WRAP, WRAP))
            addView(answers, LayoutParams(WRAP, WRAP)); addView(scroll, LayoutParams(WRAP, WRAP)); scroll.visibility = GONE; answers.visibility = GONE
        }
        private fun text(s: Int, color: Int, weight: Int) = ctx.words("", s, color, weight).apply { includeFontPadding = false }

        /* ---------- what it says ---------- */
        fun say(n: Now, roll: Boolean) {
            val b = n.box; val said = store.said(n); val what = said?.optString("what"); val e = n.ended
            kind = b?.kind ?: "rest"; hue = b?.color ?: 0; sky = if (n.salah) SKY[b!!.name] ?: SKY["Zuhr"] else null; edge = if (look.isDark) 0x2effffff else 0; ink()
            var name = b?.name ?: ""; var over = e?.let { if (it.salah) "After ${it.name}" else "${it.name} has ended" } ?: ""
            var about = ""; var then = n.next?.let { x -> "Next: ${x.name}" + if (b == null || x.start - b.end > 60_000 || n.next.salah) " at ${Store.clock(x.start)}" else "" } ?: "Nothing after this today"
            when (n.phase) {
                Phase.TASK -> about = "${long(b!!.end - b.start)}, until ${Store.clock(b.end)}"
                Phase.FREE -> { name = "Free time"; about = "${long(n.until - n.from)}, until ${Store.clock(n.until)}" }
                Phase.DONE -> { name = "${e!!.name} has ended"; over = ""; about = "Nothing more is planned today."; then = "" }
                Phase.ADHAAN -> { over = if (e != null) "${e.name} pauses here" else "Adhaan, ${Store.clock(b!!.start)}"; about = "Close your laptop and make wudu."; then = "Congregation at ${Store.clock(b!!.stand)}" }
                Phase.SALAH -> { over = "Congregation at ${Store.clock(b!!.stand)}"; about = if (Quiet.holds(base, store)) "Your phone is silent until ${Store.clock(b.end)}." else "Until ${Store.clock(b.end)}. Your phone isn’t on silent." }
                Phase.NONE -> {}
            }
            if (n.phase == Phase.TASK || n.phase == Phase.FREE) when (what) {
                "else" -> { over = "Instead of $name"; name = said.optString("n"); kind = if (said.optInt("d") == 1) "deep" else "shallow"; hue = store.tasks().firstOrNull { it.name == name }?.color ?: Days.color("slate") }
                "break" -> { over = "Instead of $name"; name = "On a break"; kind = "rest"; hue = 0 }
            }
            fun put(q: TextView, t: String) { if (q.text.toString() != t) { q.text = t; if (roll && q === title) fresh = .1f } }
            put(title, name); put(top, over); put(sub, about); put(next, then)
            contentDescription = "$name. $about $then"
            if (roll && n.salah) { sheen = 0f; }
            time()
        }
        /** the words in the colors of the hour */
        private fun ink() { title.setTextColor(white); clock.setTextColor(white); sub.setTextColor(white); top.setTextColor(soft); next.setTextColor(soft) }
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
            val n = now ?: return; val t = System.currentTimeMillis(); sun(t); val s = if (n.phase == Phase.DONE || n.phase == Phase.NONE) "" else left(n.until - t); val was = clock.text.length
            if (clock.text.toString() != s) clock.text = s
            if (was != s.length && alive && isAttachedToWindow) grow(size); veil(); invalidate()
        }

        /* ---------- where everything stands in each size ---------- */
        private fun measure(q: View, max: Int): Pair<Int, Int> { q.measure(MeasureSpec.makeMeasureSpec(max, MeasureSpec.AT_MOST), MeasureSpec.UNSPECIFIED); return q.measuredWidth to q.measuredHeight }
        private fun screen(): Pair<Int, Int> = wm.currentWindowMetrics.let { m -> val i = m.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); (m.bounds.width() - i.left - i.right) to (m.bounds.height() - i.top - i.bottom) }

        fun born(s: Size) { grow(s); val w1 = w.to; val h1 = h.to
            for (q in all) q.set(q.to); w.set(dp(26).toFloat()); h.set(dp(26).toFloat()); r.set(dp(13).toFloat()); ink.set(0f); for (q in listOf(head, words, keys, card)) { val t = q.to; q.set(0f); q.go(t) }
            hold = .22f; w.go(w1); h.go(h1); r.go(if (s == Size.SMALL) h1 / 2 else dp(34).toFloat().coerceAtMost(h1 / 2)); ink.go(1f) }
        private var hold = 0f; private var fresh = 1f // a new name comes up softly

        /** Not named "to": inside a list being built, Kotlin would take its own function of that name and do nothing */
        fun grow(s: Size) {
            val (sw, sh) = screen(); val full = min(sw - dp(16), dp(440)); val was = size; size = s; val P = dp(22); val salah = sky != null
            if (s == Size.ASK && was != Size.ASK) fillAnswers(); if (s == Size.PICK && was != Size.PICK) pick(); if (s == Size.NEW && was != Size.NEW) blank()
            val (cw, ch) = measure(clock, full); title.maxWidth = Int.MAX_VALUE; val mark = if (salah) 0 else dp(22)
            val W: Int; val H: Int
            if (s == Size.SMALL) {
                val k = .8f; val ks = .54f; val (tw0, th) = measure(title, (dp(150) / k).toInt()); H = dp(44); W = (dp(18) + mark * .9f + tw0 * k + (if (cw > 0) dp(12) + cw * ks else 0f) + dp(18)).toInt()
                mx.go(dp(18).toFloat()); my.go((H - dp(14)) / 2f); tx.go(dp(18) + mark * .9f); ty.go((H - th * k) / 2f); tk.go(k); cx.go(W - dp(18) - cw * ks); cy.go((H - ch * ks) / 2f); ck.go(ks); r.go(H / 2f)
                head.go(1f); words.go(0f); keys.go(0f); card.go(0f)
            } else if (s == Size.BIG || s == Size.ASK) {
                val k = if (salah) 1.35f else 1f; val kc = if (clock.text.length > 5) .8f else 1f /* hours need room beside a long name */; val (_, th) = measure(title, ((full - 2 * P - mark - (if (cw > 0) cw * kc + dp(12) else 0f)) / k).toInt()); var y = dp(16).toFloat(); W = full
                val (_, oh) = measure(top, full - 2 * P); top.x = P.toFloat(); topY = y; if (top.text.isNotEmpty()) y += oh + dp(5)
                mx.go(P.toFloat()); my.go(y + (th * k - dp(14)) / 2 + dp(1)); tx.go((P + mark).toFloat()); ty.go(y); tk.go(k); cx.go(W - P - cw * kc); cy.go(y + (th * k - ch * kc) / 2); ck.go(kc); y += th * k + dp(6)
                subY = y; val (_, uh) = measure(sub, full - 2 * P); if (sub.text.isNotEmpty()) y += uh + dp(4); nextY = y; val (_, nh) = measure(next, full - 2 * P); if (next.text.isNotEmpty()) y += nh; y += dp(16)
                if (s == Size.ASK) { answers.measure(MeasureSpec.makeMeasureSpec(full - 2 * dp(14), MeasureSpec.EXACTLY), MeasureSpec.UNSPECIFIED); keysY = y; y += answers.measuredHeight + dp(14) }
                H = y.toInt(); r.go(min(H / 2f, dp(34).toFloat())); head.go(1f); words.go(1f); keys.go(if (s == Size.ASK) 1f else 0f); card.go(0f)
            } else {
                scroll.measure(MeasureSpec.makeMeasureSpec(full, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec((sh * (if (s == Size.NEW) .5f else .72f)).toInt(), MeasureSpec.AT_MOST)); W = full; H = scroll.measuredHeight
                r.go(dp(30).toFloat()); head.go(0f); words.go(0f); keys.go(0f); card.go(1f)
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
        private fun still() { if (size != Size.ASK) answers.visibility = GONE; if (size != Size.PICK && size != Size.NEW) { scroll.visibility = GONE }; fit() }

        private fun place() {
            val x0 = (width - w.x) / 2; val y0 = M.toFloat(); fun p(q: View, x: Float, y: Float, a: Float) { q.translationX = x0 + x; q.translationY = y0 + y; q.alpha = a.coerceIn(0f, 1f) }
            val a = head.x * ((ink.x - .55f) / .4f).coerceIn(0f, 1f)
            title.scaleX = tk.x; title.scaleY = tk.x; p(title, tx.x, ty.x, a * fresh); clock.scaleX = ck.x; clock.scaleY = ck.x; p(clock, cx.x + (w.x - w.to), cy.x, a)
            val b = ((words.x - .35f) / .6f) * a; p(top, dp(22).toFloat(), topY, b); p(sub, dp(22).toFloat(), subY, b); p(next, dp(22).toFloat(), nextY, b)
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
            now?.let { n -> val all = n.until - n.from; if (all > 0 && n.phase != Phase.DONE && k > .5f) {
                val q = ((System.currentTimeMillis() - n.from).toFloat() / all).coerceIn(0f, 1f); val (gone, end) = if (sky != null) 0x24ffffff to 0 else s?.passed(kind, hue) ?: ((if (hue == 0 || kind == "none") 0x1fffffff else if (kind == "deep") hue else hue and 0xffffff or 0x73000000) to 0); part.color = gone
                val high = if (size == Size.ASK || size == Size.PICK || size == Size.NEW || keys.x > .01f) max(min(h.x, keysY.takeIf { it > 0 && card.x < .5f } ?: h.x), 0f) else h.x; part.alpha = (part.color.ushr(24) * (1 - card.x.coerceIn(0f, 1f)) * ((k - .5f) * 2)).toInt(); c.drawRect(shape.left, shape.top, shape.left + w.x * q, shape.top + high, part); if (q > 0 && q < 1) painter.edge(c, shape.left + w.x * q, shape, shape.top + high, end, (1 - card.x.coerceIn(0f, 1f)) * ((k - .5f) * 2)) } }
            if (s != null && k > .5f) { val a = (k - .5f) * 2; if (sky == null) painter.glow(c, shape, s, a * (1 - .6f * card.x.coerceIn(0f, 1f))); moon(c, s, a) }
            if (sheen in 0f..2f) { val p = sheen % 1f; val x = shape.left - w.x * .4f + p * w.x * 1.8f; glow.shader = LinearGradient(x - w.x * .3f, 0f, x + w.x * .3f, h.x * .4f, intArrayOf(0, 0x40ffffff, 0), null, Shader.TileMode.CLAMP); c.drawRect(shape, glow) }
            super.dispatchDraw(c)
            if (sky == null && head.x > .01f) { // the task's color, as on the page: solid is deep, an outline is shallow, dots are a break
                val s = dp(14).toFloat(); val x = shape.left + mx.x; val y = shape.top + my.x; val q = RectF(x, y, x + s, y + s); val a = (255 * head.x.coerceIn(0f, 1f) * ((k - .55f) / .4f).coerceIn(0f, 1f)).toInt(); val tone = if (hue == 0) soft else light?.takeIf { day }?.mark(hue) ?: mix(hue, -1, .45f)
                if (kind == "deep") { part.color = tone; part.alpha = a; c.drawRoundRect(q, dp(5).toFloat(), dp(5).toFloat(), part) } else { line.color = tone; line.alpha = a; line.strokeWidth = dp(2).toFloat(); q.inset(dp(1).toFloat(), dp(1).toFloat()); line.pathEffect = if (kind == "shallow") null else android.graphics.DashPathEffect(floatArrayOf(dp(2).toFloat(), dp(2.6).toFloat()), 0f); c.drawRoundRect(q, dp(4).toFloat(), dp(4).toFloat(), line); line.pathEffect = null }
            }
            c.restore()
            if (day) { line.color = s!!.ring; line.alpha = (255 * k).toInt(); line.strokeWidth = dp(1).toFloat(); val q = dp(1) / 2f; shape.inset(q, q); c.drawRoundRect(shape, rr - q, rr - q, line); shape.inset(-q, -q) }
            else if (edge != 0) { line.color = edge; line.strokeWidth = dp(1).toFloat(); shape.inset(.5f, .5f); c.drawRoundRect(shape, rr, rr, line); shape.inset(-.5f, -.5f) }
            if (s != null && s.line) painter.line(c, shape, rr, s, ((w.x - dp(60)) / dp(60)).coerceIn(0f, 1f) * k, min(1f, .86f + (h.x / dp(1) - 44) / 500), sky != null)
            if (fade > 0) veil?.let { c.drawBitmap(it, 0f, 0f, Paint().apply { alpha = (255 * fade * fade * (3 - 2 * fade)).toInt() }) }
        }
        /** right behind the countdown, small or large as the bubble is, so it grows with it and needs no spring of its own */
        private fun moon(c: Canvas, s: Sky, a: Float) {
            if (s.seen <= 0 || clock.text.isEmpty()) return
            val e = ((h.x - dp(44)) / dp(70)).coerceIn(0f, 1f); fun at(p: Float, q: Float) = p + (q - p) * e
            val x = clock.translationX + clock.measuredWidth * ck.x / 2; val mid = clock.translationY + clock.measuredHeight * ck.x / 2 - shape.top
            val r = at(dp(19.5).toFloat(), dp(48).toFloat()); val y = at(mid, max(dp(53).toFloat(), mid)); val far = shape.left + dp(22) + max(sub.measuredWidth, next.measuredWidth)
            painter.moon(c, x, shape.top + y, r, s, a * head.x.coerceIn(0f, 1f), (mid - y) / r, at(.33f, .27f), e > .2f && far > x - r, sky != null)
        }

        /* ---------- the finger: a tap opens the answers, a swipe up or to a side sends it into the notifications ---------- */
        private var x0 = 0f; private var y0 = 0f; private var moved = false; private var vel: VelocityTracker? = null
        override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { x0 = e.rawX; y0 = e.rawY; moved = false; if (size == Size.PICK) rest(60_000) }
            return (size == Size.SMALL || size == Size.BIG || size == Size.ASK) && (e.actionMasked == MotionEvent.ACTION_MOVE && hypot(e.rawX - x0, e.rawY - y0) > dp(9))
        }
        override fun onTouchEvent(e: MotionEvent): Boolean {
            when (e.actionMasked) {
                MotionEvent.ACTION_OUTSIDE -> if (size == Size.ASK || size == Size.PICK || size == Size.NEW) grow(Size.SMALL)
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
            if (n.salah) { full("I’m back") { acts.back() }; return@run }
            if (n.phase == Phase.TASK) full("On it") { reply("on", null) }
            addView(LinearLayout(ctx).apply { addView(key("Something else", false) { grow(Size.PICK) }, LinearLayout.LayoutParams(0, dp(50), 1.25f).apply { rightMargin = dp(8) }); addView(key("On a break", false) { reply("break", null) }, LinearLayout.LayoutParams(0, dp(50), 1f)) }, LinearLayout.LayoutParams(MATCH, WRAP).apply { if (n.phase == Phase.TASK) topMargin = dp(8) })
        }
        private fun reply(what: String, t: Task?) { acts.said(what, t); now?.let { say(it, true) }; grow(Size.BIG); this@Island.rest(2500) }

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

    companion object {
        fun mix(a: Int, b: Int, k: Float): Int { fun m(s: Int): Int { val p = a ushr s and 255; val q = b ushr s and 255; return (p + (q - p) * k).toInt() shl s }; return 0xff000000.toInt() or m(16) or m(8) or m(0) }
        private fun two(a: Long, b: Long) = intArrayOf(a.toInt(), b.toInt())
        /** Each prayer has the light of its hour: dawn, noon, afternoon, sunset and night. White words stay readable on all of them */
        val SKY = mapOf("Fajr" to two(0xff16234a, 0xff7a4a6a), "Zuhr" to two(0xff0e4a7a, 0xff17719f), "Jumu’ah" to two(0xff0e4a7a, 0xff17719f), "Asr" to two(0xff6b4a12, 0xffa3611a), "Maghrib" to two(0xff4a2352, 0xffb0432e), "Isha" to two(0xff0d1533, 0xff2f3470))
    }
}
