import com.sotbom.struct.test.Sun

/** Prints the light of many moments, for sun.mjs to compare with the design's sun.js */
fun main() {
    for ((lat, lng, tz) in listOf(Triple(24.8607, 67.0011, 5.0), Triple(59.9, 10.75, 1.0), Triple(-33.9, 151.2, 10.0), Triple(69.6, 18.9, 1.0))) { val p = Sun.Place(lat, lng)
        for (n in listOf(-1, 0, 3, 20, 80, 172, 266, 355, 400)) for (i in 0 until 48) { val h = i / 2.0 + .13
            val l = Sun.light(n, h, p, tz); val a = Sun.high(n, h, p, tz); val g = Sun.glow(a); val s = Sun.at(n, h, p, tz); val m = Sun.moon(Sun.nightOf(n, h, p, tz), p, tz); val x = Sun.shine(Sun.moonUp(n, h, p, tz), m.k); fun c(v: Int) = "%06x".format(v and 0xffffff)
            println(listOf(l.dark, listOf("sky", "bg", "raise", "ink", "mute", "k1", "k2").joinToString("") { c(l.of(it)) }, a, if (a > -7) c(g.c) else "", if (a > -7) g.o else 0.0, c(g.air), s.sun, s.f, s.seenSun, s.seenMoon, m.k, m.wax, m.turn, m.lean, c(x.c), c(x.x), x.o, Sun.seen(a)).joinToString("|"))
        }
    }
}
