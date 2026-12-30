package com.sotbom.struct.test

import android.content.Context
import android.util.Base64
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.security.KeyFactory
import java.security.MessageDigest
import java.security.Signature
import java.security.spec.X509EncodedKeySpec
import java.util.zip.ZipInputStream

/**
 * The design's own pages, renewed like a web page: when only they changed, the app fetches them, checks them and opens them in place of the old ones.
 * Nothing is installed. The pages that came with the app stay as the way back.
 *
 * pages.json holds two texts: "signed", which is JSON itself (version, needs, size, sha256, url, notes), and its "signature". Only the build on GitHub has the
 * private key. A file with another signature, an older version, or one that needs a newer app is left alone.
 */
object Pages {
    class New(val version: Long, val size: Long, val sha256: String, val url: String)
    private const val BIGGEST = 8L * 1024 * 1024; private const val OPEN = 24L * 1024 * 1024; private const val TRIES = 2

    private fun prefs(c: Context) = c.getSharedPreferences("pages", Context.MODE_PRIVATE)
    private fun app(c: Context) = c.packageManager.getPackageInfo(c.packageName, 0).longVersionCode
    private fun home(c: Context) = File(c.filesDir, "pages")
    private fun dir(c: Context, v: Long) = File(home(c), "$v")
    private fun there(c: Context, v: Long) = v > app(c) && File(dir(c, v), "index.html").isFile
    /** The version in use: the downloaded pages, or the ones that came with the app */
    fun version(c: Context) = prefs(c).getLong("use", 0).takeIf { there(c, it) } ?: app(c)
    /** Fetched, checked, and waiting for a good moment */
    fun ready(c: Context) = prefs(c).getLong("ready", 0).takeIf { it > version(c) && it != prefs(c).getLong("bad", 0) && there(c, it) }
    /** Opened for the first time, and not yet known to work */
    fun trial(c: Context) = prefs(c).getLong("trial", 0).let { it != 0L && it == version(c) }

    /** Before the page opens: take the waiting version, and say where the files are. null: the ones that came with the app */
    fun start(c: Context): File? {
        val p = prefs(c)
        ready(c)?.let { p.edit().putLong("before", version(c)).putLong("use", it).putLong("trial", it).putInt("tries", 0).remove("ready").commit() }
        if (trial(c)) { val n = p.getInt("tries", 0) + 1; if (n > TRIES) failed(c, "it closed the app") else p.edit().putInt("tries", n).commit() }
        val v = version(c); return if (v == app(c)) null else dir(c, v)
    }
    /** The page has opened well. Older ones aren't needed any more */
    fun opened(c: Context): Boolean {
        val p = prefs(c); val new = trial(c); if (new) { p.edit().remove("trial").remove("tries").commit(); Store(c).add("pages", "v" to version(c)) }
        val keep = setOf(version(c), p.getLong("ready", 0)); home(c).listFiles()?.forEach { if (it.name.toLongOrNull() !in keep) it.deleteRecursively() }
        return new
    }
    /** The page didn't open: never try this version again, and go back to the one before, or to the one that came with the app */
    fun failed(c: Context, why: String) {
        val p = prefs(c); val v = version(c); if (v == app(c)) return
        p.edit().putLong("bad", v).putLong("use", p.getLong("before", 0)).remove("before").remove("trial").remove("tries").commit()
        dir(c, v).deleteRecursively(); Store(c).add("badpages", "v" to v, "why" to why.take(160))
    }

    /* ---------- fetching, on the updater's own thread ---------- */
    fun address() = BuildConfig.UPDATE_ADDRESS.substringBeforeLast('/') + "/pages.json"

    /** Fetches newer pages if there are any. true: a new version is waiting now */
    fun fetch(c: Context, open: (String) -> java.io.InputStream): Boolean {
        if (BuildConfig.PAGES_KEY.isEmpty()) return false
        val n = judge(c, open(address()).use { String(it.readNBytes(64 * 1024)) }) ?: return false
        val out = File(home(c), "new"); out.deleteRecursively(); out.mkdirs()
        try {
            val zip = open(n.url).use { it.readNBytes(n.size.toInt() + 1) }
            if (zip.size.toLong() != n.size || MessageDigest.getInstance("SHA-256").digest(zip).joinToString("") { "%02x".format(it) } != n.sha256) throw Updates.Refused("The new pages arrived damaged, so they weren’t used.")
            unpack(zip, out); if (!File(out, "index.html").isFile) throw Updates.Refused("The new pages are incomplete, so they weren’t used.")
            val to = dir(c, n.version); to.deleteRecursively(); if (!out.renameTo(to)) throw java.io.IOException("Couldn't keep the pages")
        } finally { out.deleteRecursively() }
        prefs(c).edit().putLong("ready", n.version).commit(); return true
    }

    /** null: nothing new for this app */
    fun judge(c: Context, text: String): New? {
        val o = JSONObject(text); val signed = o.getString("signed")
        val key = KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(Base64.decode(BuildConfig.PAGES_KEY, Base64.DEFAULT)))
        val good = runCatching { Signature.getInstance("SHA256withECDSA").run { initVerify(key); update(signed.toByteArray()); verify(Base64.decode(o.getString("signature"), Base64.DEFAULT)) } }.getOrDefault(false)
        if (!good) throw Updates.Refused("The new pages aren’t signed with this app’s key, so they weren’t used.")
        val s = JSONObject(signed); val n = New(s.getLong("version"), s.getLong("size"), s.getString("sha256").lowercase(), s.getString("url")); val p = prefs(c)
        if (n.version <= version(c) || n.version == p.getLong("ready", 0) || n.version <= p.getLong("bad", 0) || s.getLong("needs") > app(c)) return null
        if (n.size !in 1..BIGGEST) throw Updates.Refused("The new pages have a wrong size, so they weren’t used.")
        return n
    }

    private fun unpack(zip: ByteArray, to: File) {
        val root = to.canonicalPath + File.separator; var all = 0L
        ZipInputStream(ByteArrayInputStream(zip)).use { z ->
            while (true) {
                val e = z.nextEntry ?: break; if (e.isDirectory) continue
                val f = File(to, e.name).canonicalFile; if (!f.path.startsWith(root)) throw Updates.Refused("The new pages hold a file in a wrong place, so they weren’t used.")
                val b = z.readNBytes((OPEN - all).toInt() + 1); all += b.size; if (all > OPEN) throw Updates.Refused("The new pages are too large, so they weren’t used.")
                f.parentFile!!.mkdirs(); f.writeBytes(b)
            }
        }
    }
}
