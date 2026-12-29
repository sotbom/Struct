package com.sotbom.struct.test

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.hardware.display.DisplayManager
import android.provider.Settings
import android.view.Display
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import kotlin.math.hypot

/** The dot, its three answers and the card for "Something else", drawn over whatever app is open. It never makes a sound or a buzz. */
@SuppressLint("ClickableViewAccessibility", "ViewConstructor")
class DotOverlay(private val base: Context, private val diary: Diary, private val answered: (String) -> Unit) {
    private var ctx: Context = base
    private lateinit var wm: WindowManager
    private lateinit var look: Look
    private var dot: DotView? = null
    private var fan: LinearLayout? = null
    private var card: Card? = null
    private val at = LayoutParams()

    fun busy() = card != null

    /** Shows the dot, or says why it can't */
    fun dot(): String? {
        if (!Settings.canDrawOverlays(base)) return "“Display over other apps” is off"
        return runCatching {
            clear()
            val screen = base.service<DisplayManager>().getDisplay(Display.DEFAULT_DISPLAY)
            ctx = base.createDisplayContext(screen).createWindowContext(LayoutParams.TYPE_APPLICATION_OVERLAY, null)
            wm = ctx.service<WindowManager>(); look = Look(ctx)
            val v = DotView(ctx); val a = area()
            window(at, dp(DOT), dp(DOT), LayoutParams.FLAG_NOT_FOCUSABLE)
            at.x = if (diary.right) a.width() - dp(DOT) else 0
            at.y = (diary.height * a.height()).toInt().coerceIn(0, a.height() - dp(DOT))
            drag(v); v.alpha = 0f
            wm.addView(v, at); dot = v
            v.animate().alpha(1f).setDuration(1400).start()
        }.exceptionOrNull()?.let { it.javaClass.simpleName }
    }

    fun clear() { shut(card); shut(fan); shut(dot); card = null; fan = null; dot = null }
    private fun shut(v: View?) { if (v != null) runCatching { v.animate().cancel(); wm.removeViewImmediate(v) } }

    private fun dp(v: Number) = ctx.dp(v)
    private fun window(p: LayoutParams, w: Int, h: Int, flags: Int) = p.apply {
        type = LayoutParams.TYPE_APPLICATION_OVERLAY; format = PixelFormat.TRANSLUCENT; width = w; height = h; this.flags = flags; gravity = Gravity.TOP or Gravity.LEFT
    }
    /** the part of the screen between the bars, where window positions are counted from */
    private fun area(): Rect = wm.currentWindowMetrics.let { m ->
        val i = m.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars()); Rect(m.bounds).apply { left += i.left; top += i.top; right -= i.right; bottom -= i.bottom }
    }

    private inner class DotView(c: Context) : View(c) {
        private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = -1; setShadowLayer(dp(5).toFloat(), 0f, dp(2).toFloat(), 0x59000000) }
        private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = look.now }
        init { contentDescription = "Check-in. What are you doing?"; setLayerType(LAYER_TYPE_SOFTWARE, null) }
        override fun onDraw(c: Canvas) { val m = width / 2f; c.drawCircle(m, m, dp(15.5f).toFloat(), ring); c.drawCircle(m, m, dp(13).toFloat(), fill) }
        override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) { systemGestureExclusionRects = listOf(Rect(0, 0, width, height)) }
        override fun performClick(): Boolean { super.performClick(); if (fan == null) openFan() else closeFan(); return true }
    }

    private fun drag(v: DotView) {
        var x0 = 0f; var y0 = 0f; var ox = 0; var oy = 0; var moved = false
        v.setOnTouchListener { _, e ->
            val a = area(); val w = a.width() - dp(DOT); val h = a.height() - dp(DOT)
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { x0 = e.rawX; y0 = e.rawY; ox = at.x; oy = at.y; moved = false }
                MotionEvent.ACTION_MOVE -> {
                    val x = e.rawX - x0; val y = e.rawY - y0
                    if (moved || hypot(x, y) > dp(8)) { if (!moved) closeFan(); moved = true; at.x = (ox + x).toInt().coerceIn(0, w); at.y = (oy + y).toInt().coerceIn(0, h); wm.updateViewLayout(v, at) }
                }
                MotionEvent.ACTION_UP -> if (!moved) v.performClick() else settle(v, w, h)
                MotionEvent.ACTION_CANCEL -> if (moved) settle(v, w, h)
            }
            true
        }
    }

    private fun settle(v: View, w: Int, h: Int) {
        diary.right = at.x > w / 2; diary.height = at.y.toFloat() / (h + dp(DOT))
        ValueAnimator.ofInt(at.x, if (diary.right) w else 0).apply {
            duration = 470; interpolator = SETTLE
            addUpdateListener { if (v.isAttachedToWindow) { at.x = it.animatedValue as Int; wm.updateViewLayout(v, at) } }
        }.start()
    }

    /* ---------- the three answers ---------- */
    private fun openFan() {
        val right = at.x > area().width() / 2
        val f = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL; gravity = if (right) Gravity.END else Gravity.START; clipToPadding = false; clipChildren = false; setPadding(dp(20), 0, dp(20), 0) }
        listOf("On it", "Something else", "On a break").forEachIndexed { i, t ->
            val b = ctx.words(t, 17, look.bg, 600).apply {
                gravity = Gravity.CENTER; setPadding(dp(20), 0, dp(20), 0); background = pressable(rounded(look.ink, dp(26)), look.bg); isClickable = true
                setOnClickListener { if (i == 1) openCard() else reply(t) }
                alpha = 0f; translationX = dp(if (right) 20 else -20).toFloat()
                animate().alpha(1f).translationX(0f).setStartDelay(i * 40L).setDuration(380).setInterpolator(SETTLE).start()
            }
            f.addView(b, LinearLayout.LayoutParams(WRAP, dp(52)).apply { if (i > 0) topMargin = dp(8) })
        }
        f.setOnTouchListener { _, e -> if (e.actionMasked == MotionEvent.ACTION_OUTSIDE && !onDot(e)) closeFan(); false }
        f.measure(View.MeasureSpec.UNSPECIFIED, View.MeasureSpec.UNSPECIFIED)
        val p = window(LayoutParams(), f.measuredWidth, f.measuredHeight, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH)
        p.x = if (right) at.x - f.measuredWidth + dp(14) else at.x + dp(DOT) - dp(14)
        p.y = (at.y - dp(58)).coerceIn(dp(8), area().height() - f.measuredHeight - dp(8))
        wm.addView(f, p); fan = f
    }

    /** Android hides where an outside touch in another app landed, but tells it for the app's own dot, which closes the answers itself */
    private fun onDot(e: MotionEvent): Boolean {
        val d = dot ?: return false; val o = IntArray(2); d.getLocationOnScreen(o)
        return Rect(o[0], o[1], o[0] + d.width, o[1] + d.height).contains(e.rawX.toInt(), e.rawY.toInt())
    }

    private fun closeFan() { val f = fan ?: return; fan = null; f.animate().alpha(0f).setDuration(140).withEndAction { shut(f) }.start() }

    private fun reply(t: String) {
        closeFan()
        val d = dot; dot = null
        d?.animate()?.alpha(0f)?.setDuration(220)?.withEndAction { shut(d) }?.start()
        answered(t)
    }

    /* ---------- something else ---------- */
    private inner class Card(c: Context) : FrameLayout(c) {
        val sheet = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(20), dp(18), dp(20)); background = rounded(look.raise, dp(24)); isClickable = true }
        private val dim = View(c).apply { setBackgroundColor(0x80041012.toInt()); alpha = 0f; setOnClickListener { closeCard() } }
        init {
            addView(dim, LayoutParams(MATCH, MATCH))
            addView(ScrollView(c).apply { isVerticalScrollBarEnabled = false; addView(sheet) }, LayoutParams(MATCH, WRAP, Gravity.BOTTOM).apply { setMargins(dp(8), dp(24), dp(8), dp(8)) })
            // above the navigation bar, and above the keyboard while you type a new task
            setOnApplyWindowInsetsListener { _, all ->
                val i = all.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
                (getChildAt(1).layoutParams as LayoutParams).setMargins(i.left + dp(8), i.top + dp(24), i.right + dp(8), i.bottom + dp(8)); requestLayout(); WindowInsets.CONSUMED
            }
        }
        fun rise() { dim.animate().alpha(1f).setDuration(300).start(); getChildAt(1).apply { translationY = dp(500).toFloat(); animate().translationY(0f).setDuration(470).setInterpolator(SETTLE).start() } }
        fun sink(then: () -> Unit) { dim.animate().alpha(0f).setDuration(240).start(); getChildAt(1).animate().translationY(height.toFloat()).setDuration(260).withEndAction(then).start() }
        override fun dispatchKeyEvent(e: KeyEvent) = if (e.keyCode == KeyEvent.KEYCODE_BACK) { if (e.action == KeyEvent.ACTION_UP) closeCard(); true } else super.dispatchKeyEvent(e)
    }

    private fun openCard() {
        closeFan()
        val c = Card(ctx); card = c; pick(c)
        val p = window(LayoutParams(), MATCH, MATCH, LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        p.fitInsetsTypes = 0; p.layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
        @Suppress("DEPRECATION") run { p.softInputMode = LayoutParams.SOFT_INPUT_ADJUST_RESIZE }
        wm.addView(c, p); c.rise()
    }

    /** Closing without an answer leaves the dot where it was */
    private fun closeCard(then: () -> Unit = {}) { val c = card ?: return; card = null; c.sink { shut(c); then() } }

    private fun pick(c: Card) { c.sheet.apply {
        removeAllViews()
        addView(ctx.words("What instead?", 23, look.ink, 600), gap(0, 14))
        diary.tasks().takeLast(6).forEach { t -> addView(option(t.name, t.color, t.deep) { closeCard(); reply("Something else: ${t.name}") }, gap()) }
        addView(option("Add new", null, false) { fresh(c) }, gap())
        addView(link("Not now") { closeCard() })
    } }

    private fun fresh(c: Card) { c.sheet.apply {
        removeAllViews()
        addView(ctx.words("Add new", 23, look.ink, 600), gap(0, 14))
        val name = EditText(ctx).apply {
            hint = "Name of the task"; setHintTextColor(look.mute); setTextColor(look.ink); textSize = 17f; typeface = ctx.figtree(400); isSingleLine = true
            background = rounded(look.soft, dp(14)); setPadding(dp(16), 0, dp(16), 0)
        }
        addView(name, LinearLayout.LayoutParams(MATCH, dp(54)).apply { bottomMargin = dp(12) })
        addView(LinearLayout(ctx).apply {
            isBaselineAligned = false
            fun save(deep: Boolean) { val n = name.text.toString().trim(); if (n.isEmpty()) { name.requestFocus(); return }; diary.addTask(n, deep); closeCard(); reply("Something else: $n") }
            addView(ctx.button("Shallow", look.ink, look.soft) { save(false) }, LinearLayout.LayoutParams(0, dp(52), 1f).apply { rightMargin = dp(8) })
            addView(ctx.button("Deep", look.bg, look.ink) { save(true) }, LinearLayout.LayoutParams(0, dp(52), 1f))
        }, gap(0, 0))
        addView(link("Back") { pick(c) })
        name.requestFocus()
        name.postDelayed({ if (name.isAttachedToWindow) name.windowInsetsController?.show(WindowInsets.Type.ime()) }, 120)
    } }

    private fun gap(top: Int = 0, bottom: Int = 8) = LinearLayout.LayoutParams(MATCH, WRAP).apply { topMargin = dp(top); bottomMargin = dp(bottom) }
    private fun link(t: String, tap: () -> Unit) = ctx.words(t, 16, look.mute, 600).apply { gravity = Gravity.CENTER; minHeight = dp(48); background = pressable(rounded(0, dp(14)), look.ink); setOnClickListener { tap() } }

    /** Deep is solid and shallow is an outline, as in the design */
    private fun option(t: String, color: Int?, deep: Boolean, tap: () -> Unit) = ctx.words(t, 17, if (color != null && deep) -1 else look.ink, 600).apply {
        gravity = if (color == null) Gravity.CENTER else Gravity.CENTER_VERTICAL; minHeight = dp(54); setPadding(dp(16), 0, dp(16), 0)
        background = pressable(when { color == null -> rounded(look.soft, dp(14)); deep -> rounded(color, dp(14)); else -> rounded(look.raise, dp(14), color, dp(2)) }, look.ink)
        setOnClickListener { tap() }
    }

    private companion object { const val DOT = 56 }
}

fun Context.button(t: String, ink: Int, fill: Int, tap: () -> Unit) = words(t, 16, ink, 600).apply {
    gravity = Gravity.CENTER; background = pressable(rounded(fill, dp(16)), ink); setPadding(dp(16), 0, dp(16), 0); minHeight = dp(48); setOnClickListener { tap() }
}
