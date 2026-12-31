package com.sotbom.struct.test

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cbrt
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.tan

/**
 * Where the sun and the moon are, and the light of each hour. The same as js/sun.js in the design, number for number, because the bubble has to know it while
 * the page is closed. It asks for no location and no internet. Days are the design's whole numbers: 1 is 1 January 2027. Hours count from midnight of day n on
 * a clock that is tz hours ahead of UTC. A check compares the two files.
 */
object Sun {
    class Place(val lat: Double, val lng: Double)
    class Day(val rise: Double, val set: Double, val noon: Double, val light: Double, val dark: Double, val first: Double, val last: Double, val up: Int)
    /** sun: it's up. f: how much of its way has passed, or of the night. next: when that changes. seenSun, seenMoon: for the bead on the line */
    class At(val sun: Boolean, val f: Double, val next: Double, val up: Int, val seenSun: Double, val seenMoon: Double)
    /** The colors of the hour, in the order of KEYS */
    class Light(val dark: Boolean, private val c: IntArray) { fun of(k: String) = c[KEYS.indexOf(k)] }
    class Glow(val c: Int, val o: Double, val y: Double, val air: Int)
    class Moon(val k: Double, val wax: Boolean, val alt: Double, val turn: Double, val lean: Double) { val dark = k < .01; val full = k > .985 }
    class Shine(val c: Int, val x: Int, val o: Double)

    private fun rad(d: Double) = d * PI / 180
    private fun deg(r: Double) = r * 180 / PI
    private fun mod(a: Double, n: Double) = (a % n + n) % n
    private fun cut(v: Double, a: Double = 0.0, b: Double = 1.0) = min(b, max(a, v))
    private const val JD0 = 2461405.5

    /* ---------- the sun's day ---------- */
    private fun where(jd: Double): Pair<Double, Double> {
        val d = jd - 2451545; val g = rad(mod(357.529 + .98560028 * d, 360.0)); val q = mod(280.459 + .98564736 * d, 360.0)
        val l = rad(mod(q + 1.915 * sin(g) + .02 * sin(2 * g), 360.0)); val e = rad(23.439 - .00000036 * d)
        var eq = q / 15 - mod(deg(atan2(cos(e) * sin(l), cos(l))), 360.0) / 15; if (eq > 12) eq -= 24; if (eq < -12) eq += 24
        return asin(sin(e) * sin(l)) to eq
    }

    fun day(n: Int, p: Place, tz: Double): Day {
        val la = rad(p.lat); var up = 0
        fun solve(a: Double?, side: Int, from: Double): Double {
            var t = from
            repeat(4) {
                val (dec, eq) = where(JD0 + n + (t - tz) / 24); val noon = 12 + tz - p.lng / 15 - eq
                if (a == null) t = noon else {
                    val c = (sin(rad(a)) - sin(la) * sin(dec)) / (cos(la) * cos(dec)); if (a == -.833) up = if (c < -1) 1 else if (c > 1) -1 else 0
                    t = noon + side * deg(acos(cut(c, -1.0, 1.0))) / 15
                }
            }
            return t
        }
        val rise = solve(-.833, -1, 6.0); val set = solve(-.833, 1, 18.0)
        return Day(rise, set, solve(null, 0, 12.0), solve(-4.5, -1, 5.0), solve(-4.5, 1, 19.0), solve(-18.0, -1, 4.0), solve(-18.0, 1, 20.0), up)
    }

    fun at(n: Int, h: Double, p: Place, tz: Double): At {
        val a = day(n - 1, p, tz); val b = day(n, p, tz); val c = day(n + 1, p, tz); val soft = 1 / 6.0
        if (b.up != 0) { val lo = if (b.up > 0) b.rise else b.set - 24; return At(b.up > 0, mod((h - lo) / 24, 1.0), 0.0, b.up, if (b.up > 0) 1.0 else 0.0, if (b.up > 0) 0.0 else 1.0) }
        val (sun, s, e) = if (h < b.rise) (if (h < a.set - 24) Triple(true, a.rise - 24, a.set - 24) else Triple(false, a.set - 24, b.rise))
            else if (h < b.set) Triple(true, b.rise, b.set) else if (h < c.rise + 24) Triple(false, b.set, c.rise + 24) else Triple(true, c.rise + 24, c.set + 24)
        val come = min(1.0, (h - s) / soft); val gone = 1 - come
        return At(sun, (h - s) / (e - s), e, 0, if (sun) come else gone, if (sun) gone else come)
    }

    /* ---------- the light ---------- */
    private val KEYS = listOf("sky", "sky2", "bg", "raise", "soft", "line", "ink", "mute", "k1", "k2", "edge")
    /** Eleven looks of the day. Each color is lightness, chroma and hue */
    private val LOOK = mapOf(
        "early" to doubleArrayOf(0.885, 0.04, 300.0, 0.945, 0.024, 330.0, 0.984, 0.007, 320.0, 0.996, 0.003, 320.0, 0.95, 0.011, 310.0, 0.895, 0.015, 305.0, 0.24, 0.025, 295.0, 0.46, 0.028, 300.0, 0.33, 0.045, 300.0, 0.25, 0.03, 290.0, 0.88, 0.05, 60.0),
        "dawn" to doubleArrayOf(0.895, 0.05, 5.0, 0.955, 0.034, 50.0, 0.987, 0.009, 40.0, 0.998, 0.003, 40.0, 0.954, 0.013, 30.0, 0.9, 0.017, 25.0, 0.24, 0.022, 340.0, 0.47, 0.024, 345.0, 0.345, 0.045, 350.0, 0.255, 0.028, 330.0, 0.88, 0.095, 75.0),
        "morning" to doubleArrayOf(0.905, 0.05, 232.0, 0.963, 0.02, 225.0, 0.994, 0.003, 220.0, 1.0, 0.0, 0.0, 0.957, 0.008, 225.0, 0.9, 0.013, 225.0, 0.24, 0.02, 225.0, 0.47, 0.022, 225.0, 0.345, 0.055, 238.0, 0.25, 0.035, 235.0, 0.89, 0.105, 85.0),
        "noon" to doubleArrayOf(0.865, 0.075, 236.0, 0.95, 0.032, 232.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.955, 0.009, 225.0, 0.898, 0.014, 222.0, 0.235, 0.018, 215.0, 0.465, 0.022, 220.0, 0.335, 0.05, 234.0, 0.245, 0.034, 234.0, 0.9, 0.12, 88.0),
        "clear" to doubleArrayOf(0.882, 0.062, 237.0, 0.96, 0.02, 228.0, 0.996, 0.003, 70.0, 1.0, 0.0, 0.0, 0.956, 0.008, 65.0, 0.897, 0.011, 60.0, 0.24, 0.016, 50.0, 0.467, 0.02, 50.0, 0.33, 0.022, 340.0, 0.247, 0.016, 340.0, 0.89, 0.125, 85.0),
        "afternoon" to doubleArrayOf(0.893, 0.046, 242.0, 0.966, 0.024, 78.0, 0.989, 0.012, 86.0, 0.998, 0.004, 86.0, 0.953, 0.018, 84.0, 0.895, 0.026, 82.0, 0.245, 0.02, 70.0, 0.47, 0.028, 72.0, 0.34, 0.042, 52.0, 0.252, 0.027, 45.0, 0.88, 0.125, 82.0),
        "sunset" to doubleArrayOf(0.82, 0.08, 352.0, 0.91, 0.064, 62.0, 0.983, 0.014, 58.0, 0.994, 0.006, 55.0, 0.936, 0.024, 45.0, 0.875, 0.031, 38.0, 0.235, 0.035, 350.0, 0.415, 0.045, 350.0, 0.35, 0.075, 350.0, 0.25, 0.045, 330.0, 0.86, 0.125, 78.0),
        "dusk" to doubleArrayOf(0.36, 0.085, 325.0, 0.275, 0.055, 312.0, 0.212, 0.024, 305.0, 0.253, 0.028, 305.0, 0.285, 0.029, 305.0, 0.355, 0.031, 305.0, 0.94, 0.012, 320.0, 0.765, 0.028, 315.0, 0.31, 0.06, 322.0, 0.225, 0.038, 305.0, 0.82, 0.045, 290.0),
        "night" to doubleArrayOf(0.29, 0.06, 268.0, 0.233, 0.036, 262.0, 0.198, 0.017, 245.0, 0.236, 0.019, 245.0, 0.266, 0.021, 245.0, 0.333, 0.024, 245.0, 0.93, 0.009, 230.0, 0.75, 0.02, 238.0, 0.275, 0.05, 268.0, 0.205, 0.03, 262.0, 0.82, 0.04, 260.0),
        "deep" to doubleArrayOf(0.205, 0.034, 266.0, 0.177, 0.021, 262.0, 0.156, 0.011, 252.0, 0.194, 0.013, 250.0, 0.226, 0.015, 250.0, 0.294, 0.018, 250.0, 0.875, 0.009, 230.0, 0.7, 0.017, 238.0, 0.225, 0.034, 268.0, 0.17, 0.02, 262.0, 0.76, 0.035, 258.0),
        "before" to doubleArrayOf(0.345, 0.068, 262.0, 0.275, 0.048, 282.0, 0.21, 0.021, 268.0, 0.25, 0.024, 268.0, 0.281, 0.025, 268.0, 0.35, 0.028, 268.0, 0.935, 0.011, 262.0, 0.76, 0.024, 265.0, 0.31, 0.055, 266.0, 0.225, 0.035, 268.0, 0.83, 0.045, 275.0)
    )
    private val DARK = setOf("dusk", "night", "deep", "before")
    private fun lab(l: Double, c: Double, h: Double) = doubleArrayOf(l, c * cos(rad(h)), c * sin(rad(h)))
    private fun rgb(q: DoubleArray): Int {
        val (L, a, b) = q
        val l = (L + .3963377774 * a + .2158037573 * b).pow(3); val m = (L - .1055613458 * a - .0638541728 * b).pow(3); val s = (L - .0894841775 * a - 1.291485548 * b).pow(3)
        fun g(x: Double) = (255 * cut(if (x <= .0031308) 12.92 * x else 1.055 * x.pow(1 / 2.4) - .055)).roundToInt()
        return 0xff000000.toInt() or (g(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s) shl 16) or (g(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s) shl 8) or g(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)
    }
    private fun lab(c: Int): DoubleArray {
        fun lin(s: Int): Double { val v = (c ushr s and 255) / 255.0; return if (v <= .04045) v / 12.92 else ((v + .055) / 1.055).pow(2.4) }
        val r = lin(16); val g = lin(8); val b = lin(0); val l = cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b); val m = cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b); val s = cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
        return doubleArrayOf(.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s)
    }
    private fun step(a: DoubleArray, b: DoubleArray, t: Double) = DoubleArray(3) { a[it] + (b[it] - a[it]) * t }
    /** Two colors mixed the way the design's CSS does it (in oklab). k is the share of b */
    fun mix(a: Int, b: Int, k: Double) = rgb(step(lab(a), lab(b), k))

    private fun marks(n: Int, p: Place, tz: Double): List<Pair<Double, String>> {
        val l = ArrayList<Pair<Double, String>>()
        for (k in -1..1) {
            val y = day(n + k - 1, p, tz); val d = day(n + k, p, tz); val o = 24.0 * k; val mid = (y.set - 24 + d.rise) / 2
            if (d.up > 0) { l += o + d.noon - 11 to "morning"; l += o + d.noon to "noon"; l += o + d.noon + 7 to "afternoon"; continue }
            if (d.up < 0) { l += o + d.noon - 11 to "deep"; l += o + d.noon to "before"; l += o + d.noon + 6 to "night"; continue }
            l += o + mid to "deep"; l += o + max(mid, d.first - .7) to "deep"; l += o + max(mid, d.first + (d.light - d.first) * .6) to "before"; l += o + d.light to "before"; l += o + d.light to "early"; l += o + d.rise + .2 to "dawn"
            l += o + d.rise + (d.noon - d.rise) * .4 to "morning"; l += o + d.noon to "noon"; l += o + d.noon + (d.set - d.noon) * .32 to "clear"; l += o + d.noon + (d.set - d.noon) * .64 to "afternoon"; l += o + d.set - .25 to "sunset"
            l += o + d.dark to "sunset"; l += o + d.dark to "dusk"; l += o + min(d.last, d.dark + 1.5) to "night"
        }
        for (i in 1 until l.size) l[i] = max(l[i].first, l[i - 1].first) to l[i].second
        return l
    }
    fun light(n: Int, h: Double, p: Place, tz: Double): Light {
        val l = marks(n, p, tz); var i = 0; while (i < l.size - 2 && l[i + 1].first <= h) i++
        val (a, x) = l[i]; val (b, y) = l[i + 1]; val t = if (b > a) cut((h - a) / (b - a)) else 0.0; val q = LOOK[x]!!; val r = LOOK[y]!!
        return Light(x in DARK, IntArray(KEYS.size) { j -> rgb(step(lab(q[3 * j], q[3 * j + 1], q[3 * j + 2]), lab(r[3 * j], r[3 * j + 1], r[3 * j + 2]), t)) })
    }

    /** How high the sun stands, in degrees. Below 0 it has set */
    fun high(n: Int, h: Double, p: Place, tz: Double): Double {
        val (dec, eq) = where(JD0 + n + (h - tz) / 24); val la = rad(p.lat); val hour = rad((h - (12 + tz - p.lng / 15 - eq)) * 15)
        return deg(asin(sin(la) * sin(dec) + cos(la) * cos(dec) * cos(hour)))
    }

    /* ---------- the sun's own light. See sun.js for where these numbers come from ---------- */
    private val RAY = arrayOf(doubleArrayOf(-7.0, 0.56, 0.1, 315.0), doubleArrayOf(-4.5, 0.72, 0.1, 335.0), doubleArrayOf(-2.0, 0.77, 0.125, 5.0), doubleArrayOf(-0.8, 0.765, 0.15, 42.0), doubleArrayOf(1.0, 0.723, 0.189, 50.0), doubleArrayOf(2.0, 0.766, 0.17, 60.0), doubleArrayOf(3.0, 0.8, 0.157, 68.0), doubleArrayOf(4.0, 0.827, 0.146, 73.0), doubleArrayOf(6.0, 0.864, 0.125, 78.0), doubleArrayOf(8.0, 0.888, 0.109, 81.0), doubleArrayOf(10.0, 0.906, 0.095, 83.0), doubleArrayOf(15.0, 0.933, 0.072, 85.0), doubleArrayOf(20.0, 0.948, 0.058, 87.0), doubleArrayOf(30.0, 0.963, 0.043, 88.0), doubleArrayOf(41.0, 0.972, 0.033, 88.0), doubleArrayOf(60.0, 0.978, 0.025, 87.0), doubleArrayOf(90.0, 0.98, 0.022, 87.0))
    private val AIR = arrayOf(doubleArrayOf(-6.0, 0.83, 0.055, 310.0), doubleArrayOf(0.0, 0.865, 0.048, 300.0), doubleArrayOf(4.0, 0.88, 0.045, 262.0), doubleArrayOf(12.0, 0.885, 0.055, 236.0), doubleArrayOf(50.0, 0.872, 0.066, 236.0))
    private fun between(l: Array<DoubleArray>, a: Double): Int {
        var i = 0; while (i < l.size - 2 && l[i + 1][0] <= a) i++; val p = l[i]; val q = l[i + 1]
        return rgb(step(lab(p[1], p[2], p[3]), lab(q[1], q[2], q[3]), cut((a - p[0]) / (q[0] - p[0]))))
    }
    /** What glows in from the right: its color, how strong, how far down it stands (0 is the top), and the open sky behind it. On the bubble it's gone at 7 degrees below the horizon */
    fun glow(a: Double) = Glow(between(RAY, a), cut((a + 7) / 7), .9 - .75 * cut(a / 50), between(AIR, a))

    /* ---------- the moon's real face ---------- */
    private fun moonAt(jd: Double, p: Place): Moon {
        val d = jd - 2451545
        fun s(x: Double) = sin(rad(x))
        val D = 297.8501921 + 12.19074912 * d; val M = 357.5291092 + .98560028 * d; val A = 134.9633964 + 13.06499295 * d; val F = 93.272095 + 13.22935024 * d
        val l = 218.3164477 + 13.17639648 * d + 6.289 * s(A) + 1.274 * s(2 * D - A) + .658 * s(2 * D) + .214 * s(2 * A) - .185 * s(M) - .114 * s(2 * F) + .059 * s(2 * D - 2 * A) + .057 * s(2 * D - M - A) + .053 * s(2 * D + A) + .046 * s(2 * D - M) - .041 * s(M - A) - .035 * s(D) - .03 * s(M + A)
        val b = 5.128 * s(F) + .281 * s(A + F) + .278 * s(A - F) + .173 * s(2 * D - F) + .055 * s(2 * D - A + F) + .046 * s(2 * D - A - F) + .033 * s(2 * D + F); val L = 280.459 + .98564736 * d + 1.915 * s(M) + .02 * s(2 * M); val e = rad(23.439 - .00000036 * d)
        fun eqa(x: Double, y: Double): Pair<Double, Double> { val X = rad(x); val Y = rad(y); return atan2(sin(X) * cos(e) - tan(Y) * sin(e), cos(X)) to asin(sin(Y) * cos(e) + cos(Y) * sin(e) * sin(X)) }
        val (ra, de) = eqa(l, b); val (rs, ds) = eqa(L, 0.0); val far = cos(rad(b)) * cos(rad(l - L)); val limb = atan2(cos(ds) * sin(rs - ra), sin(ds) * cos(de) - cos(ds) * sin(de) * cos(rs - ra))
        val h = rad(280.46061837 + 360.98564736629 * d + p.lng) - ra; val la = rad(p.lat); val q = atan2(sin(h), tan(la) * cos(de) - sin(de) * cos(h))
        return Moon((1 - far) / 2, s(l - L) > 0, deg(asin(sin(la) * sin(de) + cos(la) * cos(de) * cos(h))), -deg(limb - q) - 90, deg(q))
    }
    /** Tonight's face. night: the day its evening belongs to */
    fun moon(night: Int, p: Place, tz: Double): Moon { fun jd(n: Int, h: Double) = JD0 + n + (h - tz) / 24
        val a = moonAt(jd(night, day(night, p, tz).set + 2 / 3.0), p); return if (a.wax) a else moonAt(jd(night + 1, day(night + 1, p, tz).rise - 2 / 3.0), p) }
    fun moonUp(n: Int, h: Double, p: Place, tz: Double) = cut(moonAt(JD0 + n + (h - tz) / 24, p).alt / 8)
    fun nightOf(n: Int, h: Double, p: Place, tz: Double) = if (h < day(n, p, tz).noon) n - 1 else n
    /** How much of the moon is seen while the sun goes from 3 to 7 degrees below the horizon */
    fun seen(high: Double) = cut((-3 - high) / 4)
    fun shine(up: Double, k: Double) = Shine(rgb(step(lab(.435, .03, 268.0), lab(.525, .03, 262.0), up)), rgb(step(lab(.7, .026, 268.0), lab(.84, .022, 262.0), up)), up * k)
    /** How wide the half ellipse is that closes the lit part, in radii, and whether it bulges to the dark side. A thin crescent never gets thinner than fine */
    fun lit(m: Moon, r: Double, fine: Double): Pair<Double, Boolean> { val k = max(m.k, fine / 2 / r); return abs(1 - 2 * k) to (k >= .5) }
}
