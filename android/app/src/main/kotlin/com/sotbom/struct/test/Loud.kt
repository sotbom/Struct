package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * How loud the sounds are: 0 to 200% for alarms and Salah, and the same for tasks. Up to 100% a sound is only turned down. Past that the player has no room left, so the
 * app makes louder files of its own, once, when you let go of the slider. They lie where they can be read before the first unlock. If one is missing or doesn't open,
 * the normal file plays. The sums are those of the page's js/loud.js.
 */
object Loud {
    const val ALARM = "al"; const val TASK = "ta"
    val work = Executors.newSingleThreadExecutor()!!
    private fun safe(c: Context) = c.createDeviceProtectedStorageContext()
    private fun p(c: Context) = safe(c).getSharedPreferences("loud", Context.MODE_PRIVATE)

    fun percent(c: Context, k: String) = p(c).getInt(k, 100)
    fun gain(p: Int) = if (p <= 0) 0f else (min(100, p) / 100.0).pow(1.661).toFloat()
    fun set(c: Context, al: Int, ta: Int) { val a = al.coerceIn(10, 200); val t = ta.coerceIn(0, 200); if (a != percent(c, ALARM) || t != percent(c, TASK)) p(c).edit().putInt(ALARM, a).putInt(TASK, t).commit(); ready(c) }

    /** a file of your own: turned down to match the wood, and past 100% as far as its highest swing allows. Above 1 the player can't do it, and a louder copy of the part is made */
    fun own(q: Choice.Pick, p: Int): Double = if (p <= 0) 0.0 else if (p <= 100) q.even * gain(p) else max(q.even, min(q.even * (p / 100.0).pow(1.661), .98 / q.peak))
    private fun canCopy(q: Choice.Pick) = q.span <= 61_000

    /** with something in or on your ears, nothing gets louder than the file. A Bluetooth speaker can't be told from earphones, so it counts as one */
    fun ears(c: Context) = c.service<AudioManager>().getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in EARS }
    private val EARS = setOf(AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_USB_DEVICE, AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BLE_HEADSET, AudioDeviceInfo.TYPE_BLE_SPEAKER, AudioDeviceInfo.TYPE_HEARING_AID)

    /* ---------- the louder files ---------- */
    private fun build(c: Context) = c.packageManager.getPackageInfo(c.packageName, 0).lastUpdateTime // an update can bring other sounds
    private fun dir(c: Context) = File(safe(c).filesDir, "loud")
    private fun at(c: Context, name: String, p: Int) = File(dir(c), "$name-$p-${build(c)}.wav")
    /** the file to play at this percent. null: the normal one */
    fun file(c: Context, name: String, p: Int): File? = if (p <= 100) null else at(c, name, p).takeIf { it.length() > 44 }

    /** makes whatever is missing for the two sliders as they stand, and drops the rest only after that */
    fun ready(c: Context) {
        val a = c.applicationContext
        work.execute {
            val keep = ArrayList<File>(); var fine = true
            for ((k, keys) in Choice.KEYS) { val q = percent(a, k); if (q <= 100) continue; val l = keys.map { Choice.pick(a, it) }.filter { it.k != "none" }
                val names = l.map { it.wood }.distinct() + (if (k == TASK) listOf("deep", "shallow", "break").map { "end_$it" } else emptyList()) // the wood also stands behind a file that breaks
                for (n in names) { val f = at(a, n, q); keep += f; if (f.length() <= 44 && !make(a, n, q)) fine = false }
                for (o in l) if (o.file && own(o, q) > 1 && canCopy(o)) { val f = at(a, Choice.name(o, q), q); keep += f; if (f.length() <= 44 && !makeOwn(a, o, q)) fine = false } }
            if (fine) dir(a).listFiles()?.filter { it !in keep }?.forEach { it.delete() }
        }
    }
    /** makes one file. False: it didn't work, and the normal one stays in use */
    fun make(c: Context, name: String, p: Int): Boolean = runCatching {
        @SuppressLint("DiscouragedApi") val id = c.resources.getIdentifier("struct_$name", "raw", c.packageName); if (id == 0) return false
        val (x, rate) = decode({ e -> c.resources.openRawResourceFd(id).use { e.setDataSource(it.fileDescriptor, it.startOffset, it.length) } }) ?: return false; keep(at(c, name, p), wav(clack(x, rate, p, name), rate))
    }.getOrDefault(false)
    /** the part of your own file, louder */
    fun makeOwn(c: Context, q: Choice.Pick, p: Int): Boolean = runCatching {
        if (!canCopy(q)) return false; val (x, rate) = decode({ it.setDataSource(Choice.file(c, q.f).path) }, q.from * 1000L, q.span * 1000) ?: return false; val g = own(q, p).toFloat(); for (i in x.indices) x[i] *= g; keep(at(c, Choice.name(q, p), p), wav(x, rate))
    }.getOrDefault(false)
    private fun keep(f: File, b: ByteArray): Boolean { f.parentFile!!.mkdirs(); val t = File(f.path + ".new"); t.writeBytes(b); if (!t.renameTo(f)) { t.delete(); return false }; return true }

    /** from and span in millionths of a second. span 0: all of it */
    private fun decode(open: (MediaExtractor) -> Unit, from: Long = 0, span: Long = 0): Pair<FloatArray, Int>? {
        val e = MediaExtractor(); var m: MediaCodec? = null
        try {
            open(e)
            val i = (0 until e.trackCount).firstOrNull { e.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true } ?: return null; e.selectTrack(i); val f = e.getTrackFormat(i); if (from > 0) e.seekTo(from, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
            val d = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME)!!).also { m = it }; d.configure(f, null, null, 0); d.start(); val out = ByteArrayOutputStream(); val info = MediaCodec.BufferInfo(); var fed = false
            var rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE); var many = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT); var float = false; val until = System.nanoTime() + 20_000_000_000L
            while (System.nanoTime() < until) {
                if (!fed) { val b = d.dequeueInputBuffer(10_000); if (b >= 0) { val n = if (span > 0 && e.sampleTime > from + span) -1 else e.readSampleData(d.getInputBuffer(b)!!, 0); if (n < 0) { d.queueInputBuffer(b, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fed = true } else { d.queueInputBuffer(b, 0, n, e.sampleTime, 0); e.advance() } } }
                val o = d.dequeueOutputBuffer(info, 10_000)
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { val g = d.outputFormat; rate = g.getInteger(MediaFormat.KEY_SAMPLE_RATE); many = g.getInteger(MediaFormat.KEY_CHANNEL_COUNT); float = g.containsKey(MediaFormat.KEY_PCM_ENCODING) && g.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT }
                if (o >= 0) { val b = ByteArray(info.size); d.getOutputBuffer(o)!!.apply { position(info.offset); get(b) }; val w = many * (if (float) 4 else 2)
                    fun cut(t: Long) = ((t - info.presentationTimeUs) * rate / 1_000_000 * w).coerceIn(0, info.size.toLong()).toInt()
                    val x = cut(from); val z = if (span > 0) cut(from + span) else info.size; if (z > x) out.write(b, x, z - x); d.releaseOutputBuffer(o, false); if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) {
                    val q = ByteBuffer.wrap(out.toByteArray()).order(ByteOrder.nativeOrder()); val all = if (float) q.asFloatBuffer().let { v -> FloatArray(v.remaining()) { v.get(it) } } else q.asShortBuffer().let { v -> FloatArray(v.remaining()) { v.get(it) / 32768f } }
                    val one = if (many == 1) all else FloatArray(all.size / many) { k -> var s = 0f; for (j in 0 until many) s += all[k * many + j]; s / many }; return if (one.isEmpty()) null else one to rate } }
            }
            return null
        } finally { runCatching { m?.stop() }; m?.release(); e.release() }
    }
    fun wav(y: FloatArray, rate: Int): ByteArray {
        val b = ByteBuffer.allocate(44 + y.size * 2).order(ByteOrder.LITTLE_ENDIAN); fun s(t: String) = b.put(t.toByteArray(Charsets.US_ASCII))
        s("RIFF"); b.putInt(36 + y.size * 2); s("WAVEfmt "); b.putInt(16).putShort(1).putShort(1).putInt(rate).putInt(rate * 2).putShort(2).putShort(16); s("data"); b.putInt(y.size * 2)
        for (v in y) b.putShort((v.coerceIn(-1f, 1f) * 32767).roundToInt().toShort()); return b.array()
    }

    /* ---------- the sums, line for line those of js/loud.js ---------- */
    private const val TOP = .94
    private const val BASE = .85; private const val LOW = 380.0; private const val DOWN = .75; private const val MID = 1150.0; private const val Q = .55; private const val UP = 1.0; private const val LOOK = .005; private const val BACK = .022
    /** The extra push for the loudest knocks at 125, 150, 175 and 200%, in dB, so that 200% is twice as loud on a phone's speaker. The numbers belong to these files: new sounds need new ones */
    private val PUSH = mapOf("break" to doubleArrayOf(1.7, 3.6, 6.2, 11.9), "deep" to doubleArrayOf(2.9, 3.5, 3.3, 4.0), "end" to doubleArrayOf(-0.2, 2.3, 4.7, 7.4), "end_break" to doubleArrayOf(1.7, 3.5, 6.1, 11.6), "end_deep" to doubleArrayOf(3.4, 4.0, 4.1, 4.7), "end_shallow" to doubleArrayOf(-0.2, 4.9, 6.9, 8.9),
        "errand" to doubleArrayOf(3.3, 5.8, 8.0, 10.3), "habit" to doubleArrayOf(-0.1, 2.4, 4.1, 9.4), "ready" to doubleArrayOf(-0.1, 7.2, 9.0, 11.5), "salah" to doubleArrayOf(2.8, 6.6, 12.5, 17.3), "shallow" to doubleArrayOf(-0.2, 5.0, 7.1, 9.2), "wake" to doubleArrayOf(0.1, 5.3, 8.2, 13.1))
    private fun push(name: String, p: Int): Double { val t = doubleArrayOf(0.0) + (PUSH[name] ?: PUSH["end"]!!); val u = min(100, p - 100) / 25.0; val i = min(3, u.toInt()); return t[i] + (t[i + 1] - t[i]) * (u - i) }
    fun db(p: Int) = 33.22 * log10(p / 100.0)
    private fun run(x: DoubleArray, k: DoubleArray) { var x1 = 0.0; var x2 = 0.0; var y1 = 0.0; var y2 = 0.0; for (i in x.indices) { val v = x[i]; val y = k[0] * v + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y } }
    private fun shelf(r: Int, f: Double, d: Double): DoubleArray { val a = 10.0.pow(d / 40); val w = 2 * PI * f / r; val c = cos(w); val s = sin(w) / 2 * sqrt(2.0) * sqrt(a); val o = (a + 1) + (a - 1) * c + 2 * s; return doubleArrayOf(a * ((a + 1) - (a - 1) * c + 2 * s), 2 * a * ((a - 1) - (a + 1) * c), a * ((a + 1) - (a - 1) * c - 2 * s), -2 * ((a - 1) + (a + 1) * c), (a + 1) + (a - 1) * c - 2 * s).also { v -> for (i in v.indices) v[i] /= o } }
    private fun bell(r: Int, f: Double, q: Double, d: Double): DoubleArray { val a = 10.0.pow(d / 40); val w = 2 * PI * f / r; val c = cos(w); val s = sin(w) / (2 * q); val o = 1 + s / a; return doubleArrayOf(1 + s * a, -2 * c, 1 - s * a, -2 * c, 1 - s / a).also { v -> for (i in v.indices) v[i] /= o } }
    private fun high(r: Int, f: Double): DoubleArray { val w = 2 * PI * f / r; val c = cos(w); val s = sin(w) / sqrt(2.0); val o = 1 + s; return doubleArrayOf((1 + c) / 2, -(1 + c), (1 + c) / 2, -2 * c, 1 - s).also { v -> for (i in v.indices) v[i] /= o } }
    /** how much each hundredth of a second needs the push: 1 around the loudest knock, 0 where it is 12 dB softer. So a wake-up still begins softly */
    private fun where(x: FloatArray, r: Int): Pair<Int, DoubleArray> {
        val y = DoubleArray(x.size) { x[it].toDouble() }; val h = high(r, 700.0); run(y, h); run(y, h); val b = (r / 100.0).roundToInt(); val n = (y.size + b - 1) / b + 1; val e = DoubleArray(n); for (i in y.indices) e[i / b] += y[i] * y[i]
        val l = DoubleArray(n) { i -> var s = 1e-12; for (j in max(0, i - 6)..min(n - 1, i + 6)) s += e[j]; 10 * log10(s) }; val top = max(-200.0, l.max())
        val w = DoubleArray(n) { i -> var m = -200.0; for (j in max(0, i - 15)..min(n - 1, i + 15)) m = max(m, l[j]); (1 - (top - m) / 12).coerceIn(0.0, 1.0) }
        return b to DoubleArray(n) { i -> var s = 0.0; for (j in i - 6..i + 6) s += w[j.coerceIn(0, n - 1)]; s / 13 }
    }
    private fun limit(x: DoubleArray, r: Int) {
        val l = (r * LOOK).roundToInt(); val n = x.size; val k = exp(-1 / (r * BACK)); var any = false; val need = DoubleArray(n) { val v = abs(x[it]); if (v > TOP) { any = true; TOP / v } else 1.0 }; if (!any) return
        val m = DoubleArray(n); val q = IntArray(n); var h = 0; var t = 0; var j = 0
        for (i in 0 until n) { while (j < min(n, i + l + 1)) { while (t > h && need[q[t - 1]] >= need[j]) t--; q[t++] = j; j++ }; while (q[h] < i - l) h++; m[i] = need[q[h]] }
        var g = 1.0; for (i in 0 until n) { g = if (m[i] < g) m[i] else 1 - (1 - g) * k; if (g > m[i]) g = m[i]; m[i] = g }
        val w = l shr 1; fun soft(a: DoubleArray): DoubleArray { val o = DoubleArray(n); var s = 0.0; for (i in -w..w) s += a[i.coerceIn(0, n - 1)]; for (i in 0 until n) { o[i] = s / (2 * w + 1); s += a[min(n - 1, i + w + 1)] - a[max(0, i - w)] }; return o }
        val z = soft(soft(m)); for (i in 0 until n) x[i] *= z[i]
    }
    /** a clack at this percent, as new samples. name: which sound, because each needs its own push */
    fun clack(x: FloatArray, r: Int, p: Int, name: String): FloatArray {
        val d = max(0.0, db(p)); if (d == 0.0) return x; val y = DoubleArray(x.size) { x[it].toDouble() }; val (b, w) = where(x, r); val more = push(name, p); run(y, shelf(r, LOW, -d * DOWN)); run(y, bell(r, MID, Q, d * UP))
        var i = 0; var j = 0; while (i < y.size) { var g = 10.0.pow((d * BASE + more * w[j]) / 20); val s = (10.0.pow((d * BASE + more * w[min(w.size - 1, j + 1)]) / 20) - g) / b; val z = min(y.size, i + b); while (i < z) { y[i] *= g; i++; g += s }; j++ }
        limit(y, r); return FloatArray(y.size) { y[it].toFloat() }
    }
}
