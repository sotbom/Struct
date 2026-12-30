package com.sotbom.struct.test

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.database.MatrixCursor
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import android.util.Log
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * Keeps the app up to date. This is the only part of the app that uses the internet: it reads one small file at
 * BuildConfig.UPDATE_ADDRESS and, when that names a newer version, fetches it. It sends nothing about you or the phone.
 *
 * The file is JSON: version (a number), name, size, sha256, url, notes.
 */
object Updates {
    class New(val version: Long, val name: String, val size: Long, val sha256: String, val url: String, val notes: String)
    enum class Step { IDLE, CHECKING, DOWNLOADING, INSTALLING }

    /** A reason that can be shown as it is */
    class Refused(message: String) : IOException(message)

    var step = Step.IDLE; private set
    var percent = 0; private set
    var found: New? = null; private set
    var problem: String? = null; private set
    /** screens of the app that are open now. A quiet update waits until there are none */
    var screens = 0
    val listeners = mutableSetOf<() -> Unit>()

    private val work = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private const val BIGGEST = 60L * 1024 * 1024

    private fun prefs(c: Context) = c.getSharedPreferences("updates", Context.MODE_PRIVATE)
    fun checked(c: Context) = prefs(c).getLong("checked", 0)
    fun allowed(c: Context) = c.packageManager.canRequestPackageInstalls()
    fun file(c: Context) = File(c.cacheDir, "struct-update.apk")

    private fun now(s: Step, why: String? = null) { main.post { step = s; problem = why; listeners.toList().forEach { it() } } }

    /** Looks for a newer version. Call from the main thread; [then] runs there too */
    fun check(c: Context, then: (New?) -> Unit = {}) {
        if (step != Step.IDLE) return
        step = Step.CHECKING; problem = null; listeners.toList().forEach { it() }
        val app = c.applicationContext
        work.execute {
            val n = runCatching { look(app) }
            // only the design changed: its pages come by themselves. A whole new version brings its own
            val pages = if (n.isSuccess && n.getOrNull() == null) runCatching { Pages.fetch(app) { open(it).inputStream } }.onFailure { Log.i("StructUpdate", "pages: ${it.message}"); if (it is Refused) Store(app).add("pagesno", "why" to it.message.orEmpty()) }.getOrDefault(false) else false
            main.post { if (n.isSuccess) found = n.getOrNull() }
            now(Step.IDLE, n.exceptionOrNull()?.let(::words))
            main.post { then(n.getOrNull()); if (pages) DesignActivity.pages() }
        }
    }

    /** Fetches the version that was found, checks it, and hands it to Android */
    fun install(c: Context, byHand: Boolean, then: (Boolean) -> Unit = {}) {
        val n = found ?: return then(false)
        if (step != Step.IDLE) return then(false)
        step = Step.DOWNLOADING; percent = 0; problem = null; listeners.toList().forEach { it() }
        val app = c.applicationContext
        work.execute {
            val r = runCatching {
                fetch(app, n); now(Step.INSTALLING)
                prefs(app).edit().putLong("next", n.version).putString("nextName", n.name).putString("notes", n.notes)
                    .putLong("byHand", if (byHand) System.currentTimeMillis() else 0).commit()
                commit(app, byHand)
            }
            if (r.isFailure) now(Step.IDLE, words(r.exceptionOrNull()!!))
            main.post { then(r.isSuccess) }
        }
    }

    private fun words(e: Throwable) = if (e is Refused) e.message else "Couldn’t reach the updates. The app will try again later."

    private fun open(address: String): HttpURLConnection = (URL(address).openConnection() as HttpURLConnection).apply {
        connectTimeout = 15_000; readTimeout = 30_000; useCaches = false
        setRequestProperty("User-Agent", "Struct") // Android's own would name the phone's model
        if (responseCode != 200) { disconnect(); throw IOException("Answer $responseCode") }
    }

    private fun look(c: Context): New? {
        val text = open(BuildConfig.UPDATE_ADDRESS).run { inputStream.use { s -> String(s.readNBytes(64 * 1024)) } }
        val o = JSONObject(text)
        prefs(c).edit().putLong("checked", System.currentTimeMillis()).apply()
        val n = New(o.getLong("version"), o.getString("name").take(20), o.getLong("size"), o.getString("sha256").lowercase(), o.getString("url"), o.optString("notes").trim().take(1200))
        return n.takeIf { it.version > mine(c).longVersionCode }
    }

    private fun mine(c: Context): PackageInfo = c.packageManager.getPackageInfo(c.packageName, PackageManager.GET_SIGNING_CERTIFICATES)

    private fun fetch(c: Context, n: New) {
        val f = file(c); f.delete()
        if (n.size !in 1..BIGGEST) throw Refused("The new version has a wrong size, so it wasn’t installed.")
        val sum = MessageDigest.getInstance("SHA-256"); var got = 0L
        open(n.url).inputStream.use { from -> f.outputStream().use { to ->
            val b = ByteArray(64 * 1024)
            while (true) {
                val k = from.read(b); if (k < 0) break
                got += k; if (got > n.size) throw Refused("The new version has a wrong size, so it wasn’t installed.")
                sum.update(b, 0, k); to.write(b, 0, k)
                val p = (got * 100 / n.size).toInt(); if (p != percent) { percent = p; now(Step.DOWNLOADING) }
            }
        } }
        if (got != n.size || sum.digest().joinToString("") { "%02x".format(it) } != n.sha256) { f.delete(); throw Refused("The new version arrived damaged, so it wasn’t installed.") }
        judge(c, f, n)
    }

    /** Android refuses a file with another signature too. This says so before anything is asked of you */
    private fun judge(c: Context, f: File, n: New) {
        fun signers(p: PackageInfo?) = p?.signingInfo?.apkContentsSigners?.map { it.toCharsString() }?.toSet().orEmpty()
        val me = mine(c); val it = c.packageManager.getPackageArchiveInfo(f.path, PackageManager.GET_SIGNING_CERTIFICATES)
        val good = it != null && it.packageName == c.packageName && it.longVersionCode == n.version && it.longVersionCode > me.longVersionCode && signers(it).isNotEmpty() && signers(it) == signers(me)
        if (!good) { f.delete(); throw Refused("The new version isn’t signed with this app’s key, so it wasn’t installed.") }
    }

    private fun commit(c: Context, byHand: Boolean) {
        val f = file(c); val installer = c.packageManager.packageInstaller
        installer.mySessions.forEach { runCatching { installer.abandonSession(it.sessionId) } }
        val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(c.packageName); setSize(f.length())
            if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = installer.createSession(p)
        installer.openSession(id).use { s ->
            s.openWrite("struct", 0, f.length()).use { o -> f.inputStream().use { it.copyTo(o) }; s.fsync(o) }
            val back = PendingIntent.getBroadcast(c, id, Intent(c, UpdateReceiver::class.java).putExtra("byHand", byHand),
                PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
            s.commit(back.intentSender)
        }
    }

    /** What Android answered. Success never arrives here, because the update replaces the running app */
    fun answered(c: Context, i: Intent) {
        val byHand = i.getBooleanExtra("byHand", false) && screens > 0
        val id = i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1)
        Log.i("StructUpdate", "Android answered ${i.getIntExtra(PackageInstaller.EXTRA_STATUS, 99)}: ${i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)}")
        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_SUCCESS -> now(Step.IDLE)
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION") val ask = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
                now(Step.IDLE)
                if (byHand && ask != null) c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                else { runCatching { c.packageManager.packageInstaller.abandonSession(id) }; ready(c) }
            }
            PackageInstaller.STATUS_FAILURE_ABORTED -> now(Step.IDLE)
            // some Xiaomi phones refuse this way of installing. Their own installer takes the same checked file
            else -> { now(Step.IDLE); if (byHand) byInstaller(c) else ready(c) }
        }
    }

    private fun byInstaller(c: Context) {
        val uri = Uri.parse("content://${c.packageName}.update/struct.apk")
        runCatching {
            c.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
        }.onFailure { now(Step.IDLE, "Android wouldn’t install the new version.") }
    }

    private fun note(c: Context, title: String, text: String) {
        val m = c.service<NotificationManager>()
        m.createNotificationChannel(NotificationChannel("updates", "Updates", NotificationManager.IMPORTANCE_LOW))
        val open = PendingIntent.getActivity(c, 7, Intent(c, DesignActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        m.notify(7, Notification.Builder(c, "updates").setSmallIcon(R.drawable.ic_dot).setColor(0xfff4603f.toInt()).setContentTitle(title).setContentText(text).setContentIntent(open).setAutoCancel(true).build())
    }
    private fun ready(c: Context) { found?.let { note(c, "Struct ${it.name} is ready", "Tap to install it.") } }
    fun hush(c: Context) = c.service<NotificationManager>().cancel(7)

    /** Right after an update: open the app again if you were in it */
    fun replaced(c: Context) {
        val p = prefs(c); file(c).delete()
        if (System.currentTimeMillis() - p.getLong("byHand", 0) > 5 * 60_000) return
        note(c, "Struct is updated", "Tap to open it again.")
        runCatching { c.startActivity(Intent(c, DesignActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    /** The version that was just installed and what's new in it, once */
    fun news(c: Context): Pair<String, String>? {
        val p = prefs(c); if (p.getLong("next", -1) != mine(c).longVersionCode) return null
        val r = p.getString("nextName", "").orEmpty() to p.getString("notes", "").orEmpty()
        p.edit().remove("next").remove("byHand").apply(); return r
    }

    /** While you're not using the app: every six hours or so, when there's a connection */
    fun plan(c: Context) {
        val s = c.service<JobScheduler>(); if (s.getPendingJob(JOB) != null) return
        s.schedule(JobInfo.Builder(JOB, ComponentName(c, UpdateJob::class.java)).setPeriodic(6 * 3600_000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build())
    }
    fun quietly(c: Context, done: () -> Unit) = check(c) { n ->
        when {
            n == null -> done()
            !allowed(c) -> { ready(c); done() }
            screens > 0 -> done() // it offers the update itself
            else -> install(c, false) { done() }
        }
    }
    private const val JOB = 1
}

class UpdateJob : JobService() {
    override fun onStartJob(p: JobParameters): Boolean { if (Updates.step != Updates.Step.IDLE) return false; Updates.quietly(this) { jobFinished(p, false) }; return true }
    override fun onStopJob(p: JobParameters) = false
}

class UpdateReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = Updates.answered(c, i)
}

/** Lets the phone's installer, and nothing else, read the one downloaded file */
class UpdateFile : ContentProvider() {
    override fun onCreate() = true
    override fun getType(uri: Uri) = "application/vnd.android.package-archive"
    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor = ParcelFileDescriptor.open(Updates.file(context!!), ParcelFileDescriptor.MODE_READ_ONLY)
    override fun query(uri: Uri, columns: Array<out String>?, a: String?, b: Array<out String>?, s: String?) =
        MatrixCursor(arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)).apply { addRow(arrayOf<Any>("struct.apk", Updates.file(context!!).length())) }
    override fun insert(uri: Uri, v: ContentValues?): Uri? = null
    override fun delete(uri: Uri, a: String?, b: Array<out String>?) = 0
    override fun update(uri: Uri, v: ContentValues?, a: String?, b: Array<out String>?) = 0
}
