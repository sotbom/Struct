package com.sotbom.struct.test

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PathMeasure
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

fun alpha(c: Int, a: Double) = c and 0xffffff or ((255 * a.coerceIn(0.0, 1.0)).toInt() shl 24)

/** Day and night on the bubble and the notification, for one minute. Null when the switch in Struct's menu is off */
class Sky private constructor(val line: Boolean, val still: Boolean, val high: Double, private val l: Sun.Light, val glow: Sun.Glow, val face: Sun.Moon, val shine: Sun.Shine, val at: Sun.At, val turnsAt: Long, val soon: Boolean, val faceKey: String) {
    val dark = l.dark; val day = !dark; val seen = Sun.seen(high)
    val raise = l.of("raise"); val ink = if (day) l.of("ink") else -1; val mute = l.of("mute")
    /** the smaller words */
    val small = if (day) Sun.mix(mute, l.of("ink"), .65) else 0xffeef3f2.toInt()
    val ring = Sun.mix(raise, mute, .7)
    val ground = if (day) intArrayOf(raise, Sun.mix(raise, glow.air, .85)) else intArrayOf(l.of("k1"), l.of("k2"))
    val top = l.of("sky"); val page = l.of("bg"); val soft = l.of("soft"); val words = l.of("ink")

    /** The part of a task that has passed, and the color of its edge: solid for deep work, pale for shallow, a breath of its color for a break */
    fun passed(kind: String, hue: Int): Pair<Int, Int> {
        if (hue == 0 || kind == "none") return (if (day) 0x12000000 else 0x1fffffff) to 0
        val c = if (day) Sun.mix(raise, hue, if (kind == "deep") .42 else if (kind == "rest") .14 else .17) else if (kind == "deep") hue else if (kind == "rest") alpha(hue, .45) else Sun.mix(0xff20282a.toInt(), hue, .62)
        return c to if (kind == "rest") 0 else if (day) hue else Sun.mix(hue, -1, .4)
    }
    fun mark(hue: Int) = if (day) hue else Island.mix(hue, -1, .45f)

    companion object {
        private var last: Sky? = null; private var key = ""
        private val DAY0 = LocalDate.of(2026, 12, 31).toEpochDay()
        fun at(store: Store, t: Long): Sky? {
            val s = store.sky ?: return null; val zone = ZoneId.systemDefault(); val k = "$s ${t / 60_000} $zone"; if (k == key) return last
            val o = runCatching { JSONObject(s) }.getOrNull(); val sky = if (o == null || !o.optBoolean("on")) null else of(o, t, zone); last = sky; key = k; return sky
        }
        /** the light of one minute at a place, whether the switch is on or not. A wake-up always has it */
        fun hour(place: String?, t: Long): Sky? = place?.let { runCatching { of(JSONObject(it), t, ZoneId.systemDefault()) }.getOrNull() }
        private fun of(o: JSONObject, t: Long, zone: ZoneId): Sky {
            val p = Sun.Place(o.getDouble("lat"), o.getDouble("lng")); val now = Instant.ofEpochMilli(t).atZone(zone); val date = now.toLocalDate(); val n = (date.toEpochDay() - DAY0).toInt()
            val tz = date.atTime(12, 0).atZone(zone).offset.totalSeconds / 3600.0; val h = now.hour + now.minute / 60.0; val high = Sun.high(n, h, p, tz); val night = Sun.nightOf(n, h, p, tz); val face = Sun.moon(night, p, tz); val at = Sun.at(n, h, p, tz)
            return Sky(o.optBoolean("line"), o.optBoolean("still"), high, Sun.light(n, h, p, tz), Sun.glow(high), face, Sun.shine(Sun.moonUp(n, h, p, tz), face.k), at, if (at.up != 0) 0 else t + ((at.next - h) * 3_600_000).toLong(), high > -9 && high < 9, "$night ${p.lat} ${p.lng}")
        }
    }
}

/** Draws what lies between the ground and the words: the light from the right, the moon behind the countdown and the line with the sun. For the bubble and the notification alike. d: pixels in a dp */
class Painter(private val d: Float) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val m = Matrix(); private val wide = Path(); private val part = Path(); private val way = PathMeasure()

    fun ground(c: Canvas, r: RectF, s: Sky, a: Float) {
        p.shader = if (s.day) LinearGradient(r.left, 0f, r.right, 0f, s.ground, null, Shader.TileMode.CLAMP) else LinearGradient(0f, r.top, 0f, r.bottom, s.ground, null, Shader.TileMode.CLAMP); p.alpha = (255 * a).toInt(); c.drawRect(r, p); clean()
    }
    /** a fine edge where the passed part ends, so that every task's color stays apart from every sky */
    fun edge(c: Canvas, x: Float, r: RectF, bottom: Float, color: Int, a: Float) { if (color == 0 || a <= 0) return; p.color = color; p.alpha = (255 * a).toInt(); c.drawRect(x - d, r.top, x, bottom, p); clean() }

    /** light from the right in the color the sun has now: strong at the edge, gone a little past the middle */
    fun glow(c: Canvas, r: RectF, s: Sky, a: Float) {
        val g = s.glow; val o = g.o * (if (s.dark && g.y > .5) .34 else 1.0) * a; if (o < .004) return; val core = pale(g.c, if (s.dark) .1 else .5); val far = pale(g.c, if (s.dark) 0.0 else .6)
        p.shader = RadialGradient(0f, 0f, 1f, intArrayOf(alpha(core, .95), alpha(g.c, .9), alpha(far, .5), alpha(far, 0.0)), floatArrayOf(0f, .24f, .6f, 1f), Shader.TileMode.CLAMP).apply { m.setScale(r.width() * .56f, r.height() * 1.5f); m.postTranslate(r.left + r.width() * 1.03f, r.top + r.height() * g.y.toFloat()); setLocalMatrix(m) }
        p.alpha = (255 * o).toInt(); c.drawRect(r, p); clean()
    }

    /**
     * Tonight's moon around the middle x, y. num, tall: where the numbers on it are, off the middle and in height, both in radii. Behind them the lit part is dim
     * enough to read them, and toward the rim it's as bright as a moon. flat: words lie there too, so it stays dim
     */
    fun moon(c: Canvas, x: Float, y: Float, r: Float, s: Sky, a: Float, num: Float, tall: Float, flat: Boolean, salah: Boolean) {
        val o = (s.seen * a).toFloat(); if (o < .01f || r < 1f) return; val f = face(s); val light = s.day && !salah
        if (!salah && !light && s.shine.o > .01) { // light spreads around it while it's up
            val out = r + 31 * d; val stops = FloatArray(9) { (r + (out - r) * it / 8) / out }
            p.shader = RadialGradient(x, y, out, IntArray(9) { val q = (it / 8.0 * 31 - 5) / 13; alpha(0xff96a8e0.toInt(), .3 * s.shine.o * o * (.5 - .5 * tanh(q * 1.15))) }, stops, Shader.TileMode.CLAMP)
            ring.reset(); ring.fillType = Path.FillType.EVEN_ODD; ring.addCircle(x, y, out, Path.Direction.CW); ring.addCircle(x, y, r, Path.Direction.CW); c.drawPath(ring, p); clean()
        }
        c.save(); c.translate(x, y); c.scale(r / 50, r / 50)
        // the dark side, with a fine rim
        val (off, offA) = if (salah) 0 to .24 else if (light) 0x3a3f78 to .16 else if (s.face.dark) 0x0a0e28 to .75 else 0x0c1130 to .55; val (rim, rimA) = if (salah) 0xffffff to .2 else if (light) 0x5b629a to .4 else 0x8f9ac4 to if (s.face.dark) .7 else .42
        p.color = alpha(off, offA * o); c.drawCircle(0f, 0f, 49.5f, p); p.style = Paint.Style.STROKE; p.strokeWidth = max(1f, 50 * d * .5f / r); p.color = alpha(rim, rimA * o); c.drawCircle(0f, 0f, 49.5f, p); clean()
        if (!s.face.dark) {
            val (near, far) = if (salah) alpha(-1, .13) to alpha(-1, if (flat) .13 else .34) else if (light) alpha(-1, .85) to alpha(-1, .85) else s.shine.c to if (flat) s.shine.c else s.shine.x
            val w = tall + .46f; val q = .23f / w; p.shader = LinearGradient(0f, (num - w) * 50, 0f, (num + w) * 50, intArrayOf(far, near, near, far), floatArrayOf(0f, q, 1 - q, 1f), Shader.TileMode.CLAMP); p.alpha = (255 * o).toInt()
            c.saveLayer(BOX, null); c.drawCircle(0f, 0f, 49.9f, p); clean(); p.isFilterBitmap = true; p.xfermode = CUT; c.drawBitmap(f.lit, null, BOX, p); p.xfermode = null; c.restore(); clean() // color first, then cut to its shape. A shape that only holds alpha would come out plain in a picture for the notification, and as a mask it cuts nothing. The color is a circle too, or its corners leave a fine line beside the moon
             if (!salah) { p.isFilterBitmap = true; p.color = alpha(0x1b2145, .17 * o); c.drawBitmap(f.sea, null, BOX, p); clean() }
        }
        c.restore()
    }
    private val ring = Path()
    private fun tanh(v: Double) = kotlin.math.tanh(v)

    /** the lit part and the soft patches on it, as shapes without a color. Made once a night */
    private class Face(val key: String, val lit: Bitmap, val sea: Bitmap)
    private var made: Face? = null
    private fun face(s: Sky): Face {
        made?.let { if (it.key == s.faceKey) return it }; val n = (100 * d).toInt().coerceIn(100, 400); val k = n / 100f; val q = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = -1 }; val cut = Paint(Paint.ANTI_ALIAS_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN) }
        fun sheet(f: (Canvas) -> Unit) = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888).also { val c = Canvas(it); c.scale(k, k); c.translate(50f, 50f); f(c) }
        val round = sheet { it.drawCircle(0f, 0f, 50f, q) }
        val lit = sheet { c -> c.save(); c.rotate(s.face.turn.toFloat()); val path = Path()
            if (s.face.full) path.addCircle(0f, 0f, 52f, Path.Direction.CW) else { val (e, more) = Sun.lit(s.face, 50.0, 4.0); val x = max(.01f, (50 * e).toFloat()); path.arcTo(RectF(-50f, -50f, 50f, 50f), -90f, 180f, true); path.arcTo(RectF(-x, -50f, x, 50f), 90f, if (more) 180f else -180f, false); path.close() }
            q.maskFilter = BlurMaskFilter(max(.2f, (.75f * k - .5f) / .577f) / k * 1f, BlurMaskFilter.Blur.NORMAL); c.drawPath(path, q); q.maskFilter = null; c.restore(); c.drawBitmap(round, null, BOX, cut) }
        val sea = sheet { c -> c.save(); c.rotate(s.face.lean.toFloat()); for ((x, y, a, b) in SEA) c.drawOval(x - a, y - b, x + a, y + b, q); c.restore(); c.drawBitmap(lit, null, BOX, cut) }
        return Face(s.faceKey, lit, sea.extractAlpha()).also { made = it }
    }

    /** the way of the sun along the upper edge: in at the left corner, over the top, out at the right corner. At night a small bead shows how much of it has passed */
    fun line(c: Canvas, r: RectF, round: Float, s: Sky, a: Float, k: Float, salah: Boolean) {
        if (!s.line || a <= 0) return; val f = s.at.f.coerceIn(0.0, 1.0); val st = s.at
        if (!salah) {
            val q = round - d; wide.reset(); wide.arcTo(RectF(r.left + d, r.top + d, r.left + d + 2 * q, r.top + d + 2 * q), 180f, 90f, true); wide.arcTo(RectF(r.right - d - 2 * q, r.top + d, r.right - d, r.top + d + 2 * q), 270f, 90f, false); way.setPath(wide, false); part.reset(); way.getSegment((way.length * f).toFloat(), way.length, part, true)
            val past = if (s.day) s.words else -1; val left = if (s.dark) 0xffb9c4ee.toInt() else if (st.sun) 0xffb87608.toInt() else 0xff5f65ab.toInt()
            p.style = Paint.Style.STROKE; p.strokeWidth = 2 * d; fun fade(color: Int) = LinearGradient(0f, r.top + round * .45f, 0f, r.top + round * .98f, color, color and 0xffffff, Shader.TileMode.CLAMP) // toward both ends it sinks out of sight, like a horizon
            p.shader = fade(alpha(past, .2 * a)); c.drawPath(wide, p); p.shader = fade(alpha(left, a.toDouble())); c.drawPath(part, p); clean()
        }
        fun bead(v: Double, o: Double, set: Int, big: Float, color: Int, small: Float) { if (o * a < .01) return; val (x, y) = along(v, r, round); p.color = alpha(set, o * a); c.drawCircle(x, y, big * d * k, p); p.color = alpha(color, o * a); c.drawCircle(x, y, small * d * k, p); clean() }
        bead(if (st.sun) f else 1.0, st.seenSun, if (s.day) s.ring else s.ground[1], 7.4f, s.glow.c, 5.2f); bead(if (st.sun) (if (st.seenMoon > 0) 1.0 else 0.0) else f, st.seenMoon, 0xff161b36.toInt(), 6.4f, 0xfff0f2f8.toInt(), 4.4f)
    }
    private fun along(f: Double, r: RectF, q: Float): Pair<Float, Float> {
        val e = q * PI / 2; val w = r.width(); val all = 2 * e + max(0f, w - 2 * q); val s = f * all
        val (x, y) = if (s < e) (q - q * cos(s / q)) to (q - q * sin(s / q)) else if (s > all - e) ((all - s) / q).let { (w - q + q * cos(it)) to (q - q * sin(it)) } else (q + s - e) to 0.0
        return (r.left + x.toFloat()) to (r.top + y.toFloat())
    }
    private fun clean() { p.shader = null; p.style = Paint.Style.FILL; p.alpha = 255; p.color = -1; p.isFilterBitmap = false }

    companion object {
        private val CUT = PorterDuffXfermode(PorterDuff.Mode.DST_IN)
        private val BOX = RectF(-50f, -50f, 50f, 50f)
        private val SEA = listOf(floatArrayOf(-14f, -20f, 15f, 12f), floatArrayOf(13f, -14f, 11f, 9f), floatArrayOf(21f, 1f, 10f, 8f), floatArrayOf(-27f, 4f, 10f, 17f), floatArrayOf(-12f, 21f, 9f, 7f), floatArrayOf(36f, -12f, 5.5f, 5.5f))
        fun pale(c: Int, k: Double): Int { fun m(s: Int): Int { val v = c ushr s and 255; return (v + (255 - v) * k).toInt() shl s }; return 0xff000000.toInt() or m(16) or m(8) or m(0) }

        /** A picture for the notification, w by h dp */
        fun sheet(c: Context, w: Float, h: Float, draw: Painter.(Canvas, RectF, Float) -> Unit): Bitmap {
            val d = c.resources.displayMetrics.density; val b = Bitmap.createBitmap((w * d).toInt(), (h * d).toInt(), Bitmap.Config.ARGB_8888); b.density = c.resources.displayMetrics.densityDpi; Painter(d).draw(Canvas(b), RectF(0f, 0f, b.width.toFloat(), b.height.toFloat()), d); return b
        }
    }
}
