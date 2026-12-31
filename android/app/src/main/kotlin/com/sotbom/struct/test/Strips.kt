package com.sotbom.struct.test

import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.drawable.Drawable
import android.os.SystemClock
import org.json.JSONArray
import org.json.JSONObject

/** What lies behind the page, seen above and below it: the same sky and the same light from the right as on the page, so nothing shows where the page begins */
class Strips : Drawable() {
    /** g, gc, gw, o, y: the light, as in sky.css. w and h: the size of the page's sky, in the page's own pixels. ms: how long the page takes to turn */
    class Look(val top: Int, val low: Int, val g: Int = 0, val gc: Int = 0, val gw: Int = 0, val o: Float = 0f, val y: Float = 0f, val w: Float = 1f, val h: Float = 1f, val ms: Long = 0)
    /** how far a sheet is open: above it the sky gets as dark as the page, and below it the strip takes the sheet's own color */
    var dim = 0f; set(v) { field = v; invalidateSelf() }
    var sheet = 0
    var bar = 0; set(v) { field = v; invalidateSelf() }
    private var now: Look? = null; private var was: Look? = null; private var t0 = 0L; private val p = Paint(); private val m = Matrix()

    fun go(l: Look) { was = if (l.ms > 0) now else null; now = l; t0 = SystemClock.uptimeMillis(); invalidateSelf() }
    override fun draw(c: Canvas) {
        light(c); if (dim <= 0f) return; val b = bounds; val W = b.width().toFloat(); p.shader = null; p.color = 0xff041012.toInt(); p.alpha = (102 * dim).toInt(); c.drawRect(0f, 0f, W, b.height() / 2f, p); p.color = sheet; p.alpha = (255 * dim).toInt(); c.drawRect(0f, b.height() / 2f, W, b.height().toFloat(), p)
    }
    private fun light(c: Canvas) {
        val n = now ?: return; val old = was; paint(c, n, 1f); if (old == null) return
        val q = (SystemClock.uptimeMillis() - t0) / n.ms.toFloat(); if (q >= 1) { was = null; return }; paint(c, old, 1 - q * q * (3 - 2 * q)); invalidateSelf()
    }
    private fun paint(c: Canvas, l: Look, a: Float) {
        val b = bounds; val W = b.width().toFloat(); p.shader = null; p.color = l.low; p.alpha = (255 * a).toInt(); c.drawRect(0f, b.height() / 2f, W, b.height().toFloat(), p); p.color = l.top; p.alpha = (255 * a).toInt(); c.drawRect(0f, 0f, W, b.height() / 2f, p)
        if (l.o <= 0) return; val k = W / l.w
        p.shader = RadialGradient(0f, 0f, 1f, intArrayOf(alpha(l.gc, .9), alpha(l.g, .78), alpha(l.gw, .2), alpha(l.gw, 0.0)), floatArrayOf(0f, .2f, .56f, 1f), Shader.TileMode.CLAMP).apply { m.setScale(W * .64f, l.h * k * .86f); m.postTranslate(W * 1.04f, bar + l.h * k * l.y * .62f); setLocalMatrix(m) }
        p.alpha = (255 * a * l.o).toInt(); c.drawRect(0f, 0f, W, bar.toFloat(), p)
    }
    override fun setAlpha(a: Int) {}
    override fun setColorFilter(f: ColorFilter?) {}
    @Deprecated("Deprecated in Java") override fun getOpacity() = PixelFormat.OPAQUE

    companion object {
        fun read(json: String): Look? = runCatching {
            val o = JSONObject(json); fun c(k: String): Int { val a: JSONArray = o.optJSONArray(k) ?: return 0; return 0xff000000.toInt() or (a.getInt(0) shl 16) or (a.getInt(1) shl 8) or a.getInt(2) }
            Look(c("top"), c("low"), c("g"), c("gc"), c("gw"), o.optDouble("o", 0.0).toFloat(), o.optDouble("y", 0.0).toFloat(), o.optDouble("w", 1.0).toFloat().coerceAtLeast(1f), o.optDouble("h", 1.0).toFloat(), o.optLong("ms"))
        }.getOrNull()
    }
}
