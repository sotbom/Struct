package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import java.io.File
import android.os.Looper
import android.os.Handler
import android.os.SystemClock
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
import android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.net.Uri
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import android.provider.AlarmClock
import com.sotbom.struct.test.Bells.place
import org.json.JSONArray
import org.json.JSONObject

/** The design prototype, full screen. Every file it asks for comes out of the app itself. */
class DesignActivity : Activity() {
    private lateinit var frame: FrameLayout
    private var web: WebView? = null
    private var planning = false
    private var active = false
    private var card: UpdateCard? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state); me = this; Store(this).moveIn()
        frame = FrameLayout(this)
        frame.background = strips
        // the page stops at the status bar, the navigation bar and the keyboard
        frame.setOnApplyWindowInsetsListener { v, all ->
            val i = all.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
            v.setPadding(i.left, i.top, i.right, i.bottom); strips.bar = i.top
            WindowInsets.CONSUMED
        }
        frame.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> guardEdges() }
        window.setDecorFitsSystemWindows(false)
        setContentView(frame)
        val s = Sky.at(Store(this), System.currentTimeMillis()); bars(getColor(R.color.bg).let { Strips.Look(s?.top ?: it, s?.page ?: it) })

        val version = WebView.getCurrentWebViewPackage()?.versionName.orEmpty()
        if ((version.substringBefore('.').toIntOrNull() ?: 0) < OLDEST_WEBVIEW) return tooOld(version)
        open()
    }

    override fun onResume() {
        super.onResume(); BubbleService.look(this); Updates.plan(this); Updates.hush(this)
        card?.let { return it.resumed() }
        Updates.news(this)?.let { return show(UpdateCard(this, it, ::hide)) }
        val since = SystemClock.elapsedRealtime()
        // only as you open the app. Later it would land under your finger, so then it waits for the next time
        Updates.check(this) { if (it != null && active && card == null && SystemClock.elapsedRealtime() - since < 5_000) show(UpdateCard(this, null, ::hide)) }
        renew(false)
    }
    override fun onStart() { super.onStart(); Updates.screens++; active = true; inFront = true }
    // a task that began while you were changing the day opens its bubble as you leave
    /** the phone shows this color while Struct opens the next time, so it doesn't flash white at night */
    private fun nextSplash() { if (Build.VERSION.SDK_INT >= 31) splashScreen.setSplashScreenTheme(Sky.at(Store(this), System.currentTimeMillis())?.let { if (it.dark) R.style.App_Night else R.style.App_Day } ?: 0) }
    override fun onStop() { nextSplash(); Updates.screens--; active = false; inFront = false; BubbleService.look(this, BubbleService.EDIT); super.onStop() }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); if (i.action == "now") tell("shellNow"); if (i.action == "trust") tell("shellTrust") }
    override fun onRequestPermissionsResult(code: Int, asked: Array<out String>, got: IntArray) { super.onRequestPermissionsResult(code, asked, got); tell("shellSteps"); BubbleService.look(this) }
    /** Calls one of the functions that shell.js gives the page */
    private fun tell(name: String) = runOnUiThread { web?.evaluateJavascript("window.$name && $name()", null) }
    /** New pages wait. They open right away while the page is as it opened. With boxes of yours on it, Struct asks first, because they go with a restart */
    private fun renew(quiet: Boolean) {
        val v = Pages.ready(this) ?: return; val w = web ?: return; if (card != null || !active) return
        w.evaluateJavascript("window.shellFree ? shellFree() : 'busy'") { r -> if (web !== w || card != null || !active) return@evaluateJavascript
            if (r == "\"busy\"") { hand.removeCallbacks(again); hand.postDelayed(again, 3_000) } else if (r == "\"free\"") reopen() else if (r == "\"yours\"" && !quiet && offered != v) { offered = v; show(UpdateCard(this, null, ::hide) { hide(); reopen() }) } }
    }
    private fun reopen() { val old = web; web = null; open(); old?.let { it.bringToFront(); it.animate().alpha(0f).setDuration(260).withEndAction { frame.removeView(it); it.destroy() }.start() } }
    private fun giveUp(why: String, stuck: Boolean = false) {
        hand.removeCallbacks(late); if (!Pages.trial(this)) return; Pages.failed(this, why)
        // a page that hangs takes its whole process with it, so that has to end first. Local.onRenderProcessGone then opens the page again
        if (!stuck || web?.webViewRenderProcess?.terminate() != true) reopen()
    }
    private val hand = Handler(Looper.getMainLooper()); private val late = Runnable { giveUp("It didn’t open in time.", true) }; private val again = Runnable { renew(true) }; private var offered = 0L; private var root: File? = null
    private fun show(c: UpdateCard) { card = c; frame.addView(c, FrameLayout.LayoutParams(MATCH, MATCH)) }
    private fun hide() { card?.let { frame.removeView(it) }; card = null }

    override fun onDestroy() { hand.removeCallbacksAndMessages(null); web?.let { frame.removeView(it); it.destroy() }; web = null; if (me === this) me = null; super.onDestroy() }

    @SuppressLint("SetJavaScriptEnabled")
    private fun open() {
        root = Pages.start(this); if (Pages.trial(this)) hand.postDelayed(late, 20_000); val w = WebView(this)
        w.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
            setSupportZoom(false) // pinch belongs to the day page
            textZoom = 100
        }
        w.overScrollMode = View.OVER_SCROLL_NEVER
        w.setBackgroundColor(Color.TRANSPARENT)
        // a long hold is one of the design's own gestures, so only a text field may use Android's
        w.isHapticFeedbackEnabled = false
        w.setOnLongClickListener { w.hitTestResult.type != WebView.HitTestResult.EDIT_TEXT_TYPE }
        w.addJavascriptInterface(Shell(), "Shell")
        w.webViewClient = Local(); w.webChromeClient = Files(); w.settings.mediaPlaybackRequiresUserGesture = false
        frame.addView(w, FrameLayout.LayoutParams(MATCH, MATCH))
        w.loadUrl("$HOME/index.html")
        web = w
    }

    private inner class Shell {
        @JavascriptInterface fun buzz(pattern: String) = Buzz.play(this@DesignActivity, pattern)
        /** the colors above and below the page, and the light in the sky, which goes on behind the phone's own bar */
        @JavascriptInterface fun look(json: String) { val l = Strips.read(json) ?: return; runOnUiThread { bars(l) } }
        @JavascriptInterface fun dim(o: Double, r: Int, g: Int, b: Int) = runOnUiThread { strips.sheet = 0xff000000.toInt() or (r shl 16) or (g shl 8) or b; strips.dim = o.toFloat().coerceIn(0f, 1f) }
        /** what the hour looks like, so that the page doesn't flash white while it opens at night */
        @JavascriptInterface fun first(): String = Sky.at(Store(this@DesignActivity), System.currentTimeMillis())?.let { s -> val c = { v: Int -> "#%06x".format(v and 0xffffff) }; JSONArray().put(if (s.dark) "dark" else "light").put(JSONObject().put("--bg", c(s.page)).put("--soft", c(s.soft)).put("--ink", c(s.words)).put("--sky", c(s.top))).toString() } ?: ""
        @JavascriptInterface fun sky(json: String) = runOnUiThread { val s = Store(this@DesignActivity); if (place != json) place = json; if (s.sky != json) { s.sky = json; BubbleService.look(this@DesignActivity, BubbleService.EDIT) } }
        /* the bubble: the page hands over its day, and gets back what you said on the bubble */
        @JavascriptInterface fun day(json: String) = runOnUiThread { val s = Store(this@DesignActivity); val was = s.day; s.take(json); if (s.day != was) BubbleService.look(this@DesignActivity, BubbleService.EDIT) }
        /** the ticks of today's prayers, which the page and the bubble share. turned() counts what the bubble has changed */
        @JavascriptInterface fun ticks(): String = Store(this@DesignActivity).ticks ?: ""
        @JavascriptInterface fun turned(): Int = Store(this@DesignActivity).turn
        @JavascriptInterface fun ticked(json: String) = runOnUiThread { val s = Store(this@DesignActivity); val was = s.ticks; s.takeTicks(json); if (s.ticks != was) BubbleService.look(this@DesignActivity, BubbleService.EDIT) }
        @JavascriptInterface fun held(): String = Store(this@DesignActivity).day ?: ""
        @JavascriptInterface fun answers(): String = JSONArray(Store(this@DesignActivity).answers()).toString()
        @JavascriptInterface fun bubble(): String = Steps.json(this@DesignActivity)
        @JavascriptInterface fun seen() { Store(this@DesignActivity).asked = true }
        @JavascriptInterface fun allow(id: String) = runOnUiThread { Steps.open(this@DesignActivity, id) }
        @JavascriptInterface fun turn(on: Boolean) = runOnUiThread { BubbleService.switch(this@DesignActivity, on) }
        /** the sounds, how loud they are, and the rules, as Settings has them */
        @JavascriptInterface fun choices(json: String) = runOnUiThread { Choice.take(this@DesignActivity, json) }
        /* a file of your own comes in pieces and is kept in the app. It never goes anywhere else */
        @JavascriptInterface fun files(): String = Choice.files(this@DesignActivity)
        @JavascriptInterface fun file(id: String, first: Boolean, last: Boolean, data: String): String = Choice.part(this@DesignActivity, id, first, last, data)
        @JavascriptInterface fun drop(id: String) = Choice.drop(this@DesignActivity, id)
        @JavascriptInterface fun version(): String = BuildConfig.VERSION_NAME
        @JavascriptInterface fun pull(kind: String, percent: Int): String = Ring.pull(this@DesignActivity, if (kind == Loud.TASK) Loud.TASK else Loud.ALARM, percent.coerceIn(0, 200))
        @JavascriptInterface fun pulled() = Ring.pulled(this@DesignActivity)
        /** the alarms for the next 120 days, and back: what was answered, and the page's own list if it was lost */
        @JavascriptInterface fun alarms(json: String) = runOnUiThread { Bells.take(this@DesignActivity, json) }
        @JavascriptInterface fun rung(): String = Bells.said(this@DesignActivity)
        @JavascriptInterface fun kept(): String = Bells.full(this@DesignActivity)
        @JavascriptInterface fun trust(): String = Steps.alarms(this@DesignActivity)
        @JavascriptInterface fun tryWake() = runOnUiThread { Bells.test(this@DesignActivity) }
        @JavascriptInterface fun inClock(h: Int, m: Int, name: String) = runOnUiThread { runCatching { startActivity(Intent(AlarmClock.ACTION_SET_ALARM).putExtra(AlarmClock.EXTRA_HOUR, h).putExtra(AlarmClock.EXTRA_MINUTES, m).putExtra(AlarmClock.EXTRA_MESSAGE, name).putExtra(AlarmClock.EXTRA_DAYS, ArrayList((1..7).toList())).putExtra(AlarmClock.EXTRA_SKIP_UI, false)) }.onFailure { tell("shellNoClock") } }
        @JavascriptInterface fun sounds(on: Boolean) { Store(this@DesignActivity).sounds = on }
        @JavascriptInterface fun hush() = Ring.stop(this@DesignActivity)
        @JavascriptInterface fun example(kind: String) = runOnUiThread { BubbleService.example(this@DesignActivity, kind) }
        /* the design's own pages: they say that they opened well, or what went wrong */
        @JavascriptInterface fun opened() = runOnUiThread { hand.removeCallbacks(late); if (Pages.opened(this@DesignActivity)) tell("shellNew") else renew(true) }
        @JavascriptInterface fun broken(why: String) = runOnUiThread { giveUp(why) }
        @JavascriptInterface fun planning(on: Boolean) = runOnUiThread { planning = on; guardEdges() }
    }

    /** While you plan, a glide that starts at the edge is a glide. Android allows this for 200dp of each edge. */
    private fun guardEdges() {
        val edge = dp(32); val tall = dp(200); val top = (frame.height - tall) / 2
        frame.systemGestureExclusionRects =
            if (!planning) emptyList()
            else listOf(Rect(0, top, edge, top + tall), Rect(frame.width - edge, top, frame.width, top + tall))
    }

    private val strips = Strips()
    private fun bars(l: Strips.Look) {
        strips.go(l); val light = (if (Color.luminance(l.top) > .3f) APPEARANCE_LIGHT_STATUS_BARS else 0) or (if (Color.luminance(l.low) > .3f) APPEARANCE_LIGHT_NAVIGATION_BARS else 0)
        window.insetsController?.setSystemBarsAppearance(light, APPEARANCE_LIGHT_STATUS_BARS or APPEARANCE_LIGHT_NAVIGATION_BARS)
    }

    /** Settings asks for an audio file: Android's own picker opens, which needs no permission */
    private inner class Files : WebChromeClient() {
        override fun onShowFileChooser(view: WebView, done: ValueCallback<Array<Uri>>, how: FileChooserParams): Boolean {
            chosen?.onReceiveValue(null); chosen = done; val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("audio/*", "application/ogg"))
            return runCatching { startActivityForResult(i, 21); true }.getOrElse { chosen = null; done.onReceiveValue(null); true }
        }
    }
    private var chosen: ValueCallback<Array<Uri>>? = null
    @Deprecated("Deprecated in Java") override fun onActivityResult(code: Int, result: Int, data: Intent?) { @Suppress("DEPRECATION") super.onActivityResult(code, result, data); if (code == 21) { chosen?.onReceiveValue(data?.data?.takeIf { result == RESULT_OK }?.let { arrayOf(it) }); chosen = null } }

    private inner class Local : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true

        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse {
            val url = request.url
            val path = when (url.host) {
                "struct.test" -> url.path.orEmpty().trimStart('/').let { if (it.startsWith("shell/")) it else "prototype/$it" }
                "fonts.googleapis.com" -> "shell/fonts.css"
                else -> null
            }
            return path?.let { runCatching { file(it) }.getOrNull() }
                ?: WebResourceResponse("text/plain", "utf-8", 404, "Not in the app", emptyMap(), "".byteInputStream())
        }

        /** The downloaded pages if there are any, else the ones that came with the app. The shell always comes with the app */
        private fun page(path: String): java.io.InputStream {
            val r = root; if (r == null || !path.startsWith("prototype/")) return assets.open(path)
            val f = File(r, path.removePrefix("prototype/")).canonicalFile; require(f.path.startsWith(r.canonicalPath + File.separator)); return f.inputStream()
        }

        /** the page plays the same wood sounds, to try them */
        @SuppressLint("DiscouragedApi") private fun wood(name: String) = resources.getIdentifier("struct_${name.filter { it.isLetter() || it == '_' }}", "raw", packageName).let { require(it != 0); resources.openRawResource(it) }

        private fun file(path: String): WebResourceResponse {
            if (path.startsWith("prototype/sound/")) return WebResourceResponse("audio/ogg", null, 200, "OK", mapOf("Cache-Control" to "no-store"), wood(path.substringAfterLast('/').substringBefore('.')))
            val type = when (path.substringAfterLast('.')) {
                "html" -> "text/html"; "js" -> "text/javascript"; "css" -> "text/css"; "woff2" -> "font/woff2"; "svg" -> "image/svg+xml"
                else -> "application/octet-stream"
            }
            val data = if (path == "prototype/index.html") {
                val html = page(path).reader().use { it.readText() }
                html.replaceFirst("<head>", "<head><script src=\"/shell/shell.js\"></script>").byteInputStream()
            } else page(path)
            return WebResourceResponse(type, if (type.startsWith("text")) "utf-8" else null, 200, "OK",
                mapOf("Access-Control-Allow-Origin" to "*", "Cache-Control" to "no-store", "Content-Security-Policy" to WALL), data)
        }

        /** Android may stop the page's own process when memory is short. Start it again instead of crashing. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            frame.removeView(view); view.destroy(); web = null; open(); return true
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        card?.let { return it.close() }
        val w = web ?: return super.onBackPressed()
        // stepping aside, not closing, keeps the boxes you made
        w.evaluateJavascript("window.shellBack ? shellBack() : false") { if (it != "true") moveTaskToBack(true) }
    }

    private fun tooOld(version: String) {
        frame.addView(TextView(this).apply {
            text = "This design needs a newer Android System WebView (version $OLDEST_WEBVIEW or later, this phone has ${version.ifEmpty { "none" }}). Update it in the Play Store, then open Struct again."
            textSize = 18f; setPadding(dp(24), dp(24), dp(24), dp(24)); typeface = figtree(500)
        })
    }

    companion object {
        private var me: DesignActivity? = null
        var inFront = false; private set
        fun pages() { me?.renew(true) }
        fun answered() { me?.tell("shellSaid") }
        fun back() { me?.tell("shellPrayed") }
        /** the bubble changed the day or a tick */
        fun changed() { me?.tell("shellTurn") }

        /** The updater needs the internet, this page doesn't. Together with the answers above, nothing on the page can reach it */
        private const val WALL = "default-src 'self' 'unsafe-inline' data: blob: https://fonts.googleapis.com; connect-src 'self'; form-action 'none'; base-uri 'none'"
        private const val HOME = "https://struct.test"
        private const val OLDEST_WEBVIEW = 123 // the first with light-dark() colors
    }
}
