package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.view.Choreographer
import android.view.Gravity
import android.view.MotionEvent
import android.view.VelocityTracker
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.math.sign
import kotlin.math.sin

/**
 * A dial for minutes, the same as dial.js on the page. One turn is an hour and it keeps turning for more. Hold it anywhere and turn, or tap a place on it.
 * Let go in a turn and it rolls on, then rests on a whole step. At either end it gives way and springs back. It knows nothing of Salah, so the alarms can use it.
 */
@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class Dial(c: Context, start: Int, private val max: Int, private val ink: Int, private val paper: Int, private val min: Int = 1) : View(c) {
    var value = start.coerceIn(min, max); private set
    /** the line under the number */
    var at: (Int) -> String = { "at ${Store.clock(System.currentTimeMillis() + it * 60_000L)}" }
    var held = false; private set
    private val q = Spring(value.toFloat()); private var roll = 0f; private var going = false; private var last = 0L; private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    init { isFocusable = true; words() }

    private fun words() { contentDescription = "${long(value * 60_000L)}, ${at(value)}" }
    fun has(x: Float, y: Float): Boolean { val l = IntArray(2); getLocationOnScreen(l); return x >= l[0] && x < l[0] + width && y >= l[1] && y < l[1] + height }

    override fun onDraw(c: Canvas) {
        val u = width / 200f; c.save(); c.translate(width / 2f, height / 2f); val m = q.x.coerceAtLeast(0f); val turn = (m / 60 + 1e-6).toInt(); val rest = m - turn * 60; p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND; p.color = ink
        for (i in 0 until 60) { val a = i * PI / 30; val big = i % 5 == 0; val r0 = if (big) 74 else 78; val lit = (if (turn > 0) 1 else 0) + if (i > 0 && i <= rest + .02 || i == 0 && m > .5) 1 else 0
            p.alpha = when (lit) { 0 -> 66; 1 -> if (turn > 0) 158 else 255; else -> 255 }; p.strokeWidth = u * (if (lit == 2) 3.4f else if (big) 2.8f else 1.8f); c.drawLine((sin(a) * r0 * u).toFloat(), (-cos(a) * r0 * u).toFloat(), (sin(a) * 87 * u).toFloat(), (-cos(a) * 87 * u).toFloat(), p) }
        val a = q.x * PI / 30; val kx = (sin(a) * 80 * u).toFloat(); val ky = (-cos(a) * 80 * u).toFloat(); p.style = Paint.Style.FILL; p.alpha = 255; c.drawCircle(kx, ky, (if (held) 15 else 13) * u, p); p.color = paper; c.drawCircle(kx, ky, 4 * u, p)
        p.color = ink; p.textAlign = Paint.Align.CENTER; p.typeface = context.figtree(600); p.fontFeatureSettings = "tnum"; p.textSize = 46 * u; c.drawText(if (value < 60) "$value" else "%d:%02d".format(java.util.Locale.ENGLISH, value / 60, value % 60), 0f, 8 * u, p)
        p.typeface = context.figtree(500); p.textSize = 15 * u; p.alpha = 210; c.drawText(if (value < 60) "min" else if (value == 60) "hour" else "hours", 0f, 27 * u, p); c.drawText(at(value), 0f, 47 * u, p); c.restore()
    }

    /** which step it is on now. Each one buzzes lightly, every fifth a little more */
    private fun look() { val v = q.x.roundToInt().coerceIn(min, max); if (v == value) return; value = v; words(); Buzz.play(context, if (v == min || v == max) "18,30,18" else if (v % 5 == 0) "14" else "5") }
    private val frame = object : Choreographer.FrameCallback {
        override fun doFrame(t: Long) {
            if (!isAttachedToWindow) { going = false; return }; val dt = if (last == 0L) .016f else ((t - last) / 1e9f).coerceIn(.001f, .034f); last = t; var more = held
            if (!held) if (abs(roll) > 9) { roll *= exp(-dt * 3.4f); q.x += roll * dt; more = true; if (q.x < min || q.x > max) { q.v = roll * .5f; roll = 0f; q.go((if (q.x < min) min else max).toFloat()) } else q.to = q.x }
                else { if (roll != 0f) { q.v = roll; roll = 0f; q.go(q.x.roundToInt().coerceIn(min, max).toFloat()) }; more = q.step(dt) }
            look(); invalidate(); if (more) Choreographer.getInstance().postFrameCallback(this) else { going = false; last = 0 }
        }
    }
    private fun run() { if (!going) { going = true; last = 0; Choreographer.getInstance().postFrameCallback(frame) } }
    fun set(v: Int) { roll = 0f; q.go(v.coerceIn(min, max).toFloat()); run() }

    private var a0 = 0f; private var raw = 0f; private var moved = false; private var x0 = 0f; private var y0 = 0f; private var vel: VelocityTracker? = null; private val path = ArrayDeque<Pair<Long, Float>>()
    private fun angle(e: MotionEvent) = (atan2(e.x - width / 2f, -(e.y - height / 2f)) / PI * 30).toFloat()
    override fun onTouchEvent(e: MotionEvent): Boolean {
        val far = hypot(e.x - width / 2f, e.y - height / 2f) / (width / 2f)
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> { parent?.requestDisallowInterceptTouchEvent(true); a0 = angle(e); raw = q.x; x0 = e.x; y0 = e.y; moved = false; roll = 0f; q.set(q.x); held = true; path.clear(); run() }
            MotionEvent.ACTION_MOVE -> { if (!moved && hypot(e.x - x0, e.y - y0) < 5 * resources.displayMetrics.density) return true; moved = true; val a = angle(e); if (far < .16f) { a0 = a; return true } // at the very middle a finger has no direction
                var d = a - a0; if (d > 30) d -= 60; if (d < -30) d += 60; a0 = a; raw += d; val over = if (raw < min) raw - min else if (raw > max) raw - max else 0f; if (abs(over) > 12) raw -= over - sign(over) * 12; q.x = if (over != 0f) raw - over + over / 4 else raw; q.to = q.x; path.addLast(e.eventTime to raw); if (path.size > 5) path.removeFirst() }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { held = false
                if (!moved) { if (far > .55f) { val base = value / 60 * 60; val w = (angle(e) + 60) % 60; set(listOf(-60, 0, 60).map { base + it + w }.minByOrNull { abs(it - value) }!!.roundToInt()) } else set(value) }
                else { val a = path.firstOrNull(); val z = path.lastOrNull(); roll = if (a != null && z != null && z.first > a.first && e.eventTime - z.first < 60) ((z.second - a.second) / (z.first - a.first) * 1000).coerceIn(-150f, 150f) else 0f; if (abs(roll) <= 9 || q.x < min || q.x > max) { roll = 0f; q.go(q.x.roundToInt().coerceIn(min, max).toFloat()) }; run() } }
        }
        return true
    }
    /** screen readers turn it a minute at a time */
    override fun onInitializeAccessibilityNodeInfo(i: AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(i); i.className = "android.widget.SeekBar"; i.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SCROLL_FORWARD); i.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SCROLL_BACKWARD) }
    override fun performAccessibilityAction(a: Int, b: android.os.Bundle?): Boolean = when (a) { AccessibilityNodeInfo.ACTION_SCROLL_FORWARD -> { set(value + 1); true } AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD -> { set(value - 1); true } else -> super.performAccessibilityAction(a, b) }
}
