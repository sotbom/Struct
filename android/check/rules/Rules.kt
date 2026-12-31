import com.sotbom.struct.test.*
import org.json.JSONObject
import java.io.File
import java.time.LocalDate
import java.time.ZoneId

/** Works out the same minutes and the same answers as page.js, with the app's own rules, and says where the two differ */
fun main(a: Array<String>) {
    val o = JSONObject(File(a[0]).readText()); val zone = ZoneId.of("Asia/Karachi"); var n = 0; var bad = 0; fun no(page: String, app: String) { if (bad++ < 6) println("page: $page\napp:  $app\n") }
    val m = o.getJSONArray("minutes")
    for (i in 0 until m.length()) { val x = m.getJSONObject(i); val d = LocalDate.parse(x.getJSONObject("ticks").getString("day")); val days = Days.read(x.getJSONObject("day"), zone, x.getJSONObject("ticks")); val l = x.getJSONArray("L")
        for (k in 0 until l.length()) { val want = l.getString(k); val at = want.substringBefore(' '); val s = days.at(Days.ms(d, at.toDouble(), zone) + 1); val name = if (s.pray) s.box!!.name else ""; val until = Math.round(Days.minutes(d, s.until, zone))
            val two = s.two?.takeIf { s.phase != Phase.SOLO }?.let { val g = it.stage; " + " + if (g == null) "task ${it.box.name}" else "${g.name.lowercase()} ${it.box.name}" } ?: ""
            val got = if (s.phase == Phase.NONE || s.phase == Phase.DONE) "$at -" else "$at ${if (s.phase == Phase.CALL) "LAST" else s.phase.name} $name $until$two"; n++; if (got != want) no(want, got) } }
    val r = o.getJSONArray("answers")
    for (i in 0 until r.length()) { val x = r.getJSONObject(i); val days = x.getJSONObject("d").getJSONObject("days"); val first = days.keys().asSequence().map { it.toString() }.sorted().first(); val key = x.getString("key"); val gone = { b: JSONObject -> b.optString("q") == key && b.optInt("x") == 0 }; var id = 0
        val e = DayEdit(days.getJSONArray(first), x.getInt("m") + 6e-5) { "n${++id}" }; val what = x.getString("what")
        if (what == "going") e.going(x.getString("n"), key, x.getDouble("len"), x.getDouble("over")) else { val was = e.end(x.getString("id"))!!; when (what) { "later" -> e.goOn(x.getString("id"), was, gone); "next" -> e.early(gone); "rest" -> e.fill(gone, null); else -> e.fill(gone, Task("read", "Read a hard book", 0, true)) } }
        val got = e.out().objects().filter { it.getDouble("e") > it.getDouble("s") + .01 && it.optString("q") != "I0" }.joinToString("|") { "${Math.round(it.getDouble("s"))} ${Math.round(it.getDouble("e"))} ${it.getString("n")} ${it.getString("k")}" }; n++; if (got != x.getString("after")) no("$what $key ${x.getInt("m")} " + x.getString("after"), got) }
    // which sound plays: every change of a day, by hand
    val d = LocalDate.parse("2026-12-31"); fun b(s: Int, e: Int, n: String, k: String) = """{"s":$s,"e":$e,"n":"$n","k":"$k","c":""${if (k == "pray") ",\"a\":${s + 10},\"w\":2" else ""}}"""
    val day = Days.read(JSONObject("""{"days":{"$d":[${listOf(b(600, 660, "Deep", "deep"), b(660, 690, "Small", "shallow"), b(690, 700, "Break", "rest"), b(720, 780, "Deep 2", "deep"), b(780, 800, "Zuhr", "pray"), b(800, 830, "Small 2", "shallow")).joinToString(",")}]}}"""), zone)
    for ((at, want) in listOf(600 to "deep", 660 to "end_shallow", 690 to "end_break", 700 to "end", 720 to "deep", 780 to "end", 800 to "shallow", 830 to "end")) { val t = Days.ms(d, at.toDouble(), zone); n++; val got = day.at(t).sound(t + 500); if (got != want) no("sound at $at $want", "$got"); if (day.at(t).sound(t + 61_000) != null) no("no sound at $at after a minute", "it plays") }
    println("$n moments and answers, $bad differ"); if (bad > 0 || n < 4900) kotlin.system.exitProcess(1)
}
