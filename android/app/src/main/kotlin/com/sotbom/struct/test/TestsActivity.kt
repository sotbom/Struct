package com.sotbom.struct.test

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
import android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView

/** Switches on what the dot needs, starts it, and keeps a list of what really happened. Also three buzzes to compare. */
@SuppressLint("SetTextI18n")
class TestsActivity : Activity() {
    private lateinit var look: Look
    private lateinit var diary: Diary
    private lateinit var page: LinearLayout
    private val xiaomi = listOf("xiaomi", "redmi", "poco").any { it in "${Build.MANUFACTURER} ${Build.BRAND}".lowercase() }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        look = Look(this); diary = Diary(this)
        page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val scroll = ScrollView(this).apply { isVerticalScrollBarEnabled = false; addView(page.apply { setPadding(dp(18), dp(14), dp(18), dp(24)) }) }
        val frame = FrameLayout(this).apply { setBackgroundColor(look.bg); addView(scroll) }
        frame.setOnApplyWindowInsetsListener { v, all ->
            val i = all.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); v.setPadding(i.left, i.top, i.right, i.bottom); WindowInsets.CONSUMED
        }
        window.setDecorFitsSystemWindows(false)
        setContentView(frame)
        val both = APPEARANCE_LIGHT_STATUS_BARS or APPEARANCE_LIGHT_NAVIGATION_BARS
        window.insetsController?.setSystemBarsAppearance(if (look.isDark) 0 else both, both)
    }

    override fun onResume() { super.onResume(); DotService.wake(this); Updates.plan(this); Updates.listeners += listen; DotService.listener = { runOnUiThread { draw() } }; draw() }
    private val listen = { draw() }
    override fun onStart() { super.onStart(); Updates.screens++ }
    override fun onStop() { Updates.screens--; super.onStop() }
    override fun onPause() { DotService.listener = null; Updates.listeners -= listen; super.onPause() }
    override fun onRequestPermissionsResult(code: Int, asked: Array<out String>, got: IntArray) { super.onRequestPermissionsResult(code, asked, got); draw() }

    private fun draw() {
        page.removeAllViews()
        val over = Settings.canDrawOverlays(this)
        text("Struct tests", 25, look.ink, 600, 4)
        text("A silent dot asks what you’re doing, over any app. Everything stays on this phone.", 16, look.mute)

        head("1. Switch these on")
        step("Display over other apps", if (over) "On" else "Needed for the dot. If the phone says it’s restricted: open App info, tap the three dots, then Allow restricted settings.", over, "Allow", { open(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, me())) },
            if (over) null else "App info" to { info() })
        if (Build.VERSION.SDK_INT >= 33) {
            val on = checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
            step("Notifications", if (on) "On" else "For the quiet notice that shows the test is running.", on, "Allow", {
                val before = getPreferences(MODE_PRIVATE)
                if (before.getBoolean("asked", false) && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))
                    open(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
                else { before.edit().putBoolean("asked", true).apply(); requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1) }
            })
        }
        if (xiaomi) {
            step("Pop-up windows", "Allow “Display pop-up windows” and “Open new windows while running in the background”.", null, "Open", {
                open(Intent("miui.intent.action.APP_PERM_EDITOR").putExtra("extra_pkgname", packageName)) })
            step("Background autostart", "Switch it on for Struct.", null, "Open", {
                open(Intent().setComponent(ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"))) })
        }
        step("Battery", if (xiaomi) "In App info: Battery saver, No restrictions. Also switch off “Pause app activity if unused”." else "In App info: Battery, Unrestricted.", null, "Open", { info() })
        val self = Updates.allowed(this)
        step("Install its own updates", if (self) "On" else "So that new versions arrive by themselves.", self, "Allow", { allowUpdates() })
        if (xiaomi) text("The phone doesn’t tell apps whether pop-ups, autostart and battery are set, so check them by eye. Last, open recent apps, hold Struct and tap the lock.", 14, look.mute)

        head("2. Try the dot")
        val state = if (!diary.running) "Off" else "${Diary.every(diary.every)}. Next dot at ${Diary.clock(diary.due, diary.every < 5 || diary.due - System.currentTimeMillis() < 60_000)}."
        text(state, 17, look.ink, 600)
        page.addView(button("Show the dot in 10 seconds", look.bg, look.ink) {
            if (!Settings.canDrawOverlays(this)) return@button open(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, me()))
            DotService.send(this, DotService.SOON)
        }, box(8, 52))
        val row = LinearLayout(this).apply { isBaselineAligned = false }
        for (m in listOf(2, 30)) {
            val on = diary.running && diary.every == m
            row.addView(button("Every $m min", if (on) look.bg else look.ink, if (on) look.time else look.soft) { DotService.send(this, DotService.START, m) },
                LinearLayout.LayoutParams(0, dp(52), 1f).apply { if (m == 2) rightMargin = dp(8) })
        }
        page.addView(row, box(8, WRAP))
        if (diary.running) page.addView(button("Stop", look.ink, look.soft) { DotService.send(this, DotService.STOP) }, box(8, 52))
        text("Tap the button, then open another app and wait. The dot can’t show over Settings, because Android hides it there. Each answer sets the next dot from that moment.", 14, look.mute)

        head("3. Feel the buzz")
        val buzz = LinearLayout(this).apply { isBaselineAligned = false }
        for ((i, b) in listOf("Tick" to "8", "Stop" to "28", "Double" to "20,60,20").withIndex())
            buzz.addView(button(b.first, look.ink, look.soft) { Buzz.play(this, b.second) }, LinearLayout.LayoutParams(0, dp(52), 1f).apply { if (i < 2) rightMargin = dp(8) })
        page.addView(buzz, box(8, WRAP))
        text("Tick is for each hour you pass while gliding. Stop is for when another box is in the way. Double is for a fixed stop, like an appointment.", 14, look.mute)

        head("4. Updates")
        val at = Updates.checked(this); val new = Updates.found
        text(when (Updates.step) {
            Updates.Step.CHECKING -> "Looking for a new version."
            Updates.Step.DOWNLOADING -> "Downloading ${new?.name}, ${Updates.percent}%"
            Updates.Step.INSTALLING -> "Installing ${new?.name}. Struct closes and opens again."
            else -> Updates.problem ?: if (new != null) "Version ${new.name} is ready." else "This is version ${BuildConfig.VERSION_NAME}." + if (at > 0) " It was the newest at ${Diary.clock(at)}." else ""
        }, 17, look.ink, 600)
        if (Updates.step == Updates.Step.IDLE) page.addView(when {
            new == null -> button("Check now", look.ink, look.soft) { Updates.check(this) }
            !Updates.allowed(this) -> button("Allow updates", look.bg, look.ink) { allowUpdates() }
            else -> button("Update now", look.bg, look.ink) { Updates.install(this, true) }
        }, box(8, 52))
        text("Struct looks for a new version when you open it, and a few times a day. Then it only reads a public file. It sends nothing about you or your phone.", 14, look.mute)

        head("What happened")
        val log = diary.log().asReversed()
        if (log.isEmpty()) text("Nothing yet. Every check-in is listed here, with when it was due and when it showed.", 16, look.mute)
        for (o in log.take(120)) {
            val (a, b) = Diary.tell(o)
            page.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL; setPadding(0, dp(9), 0, dp(9))
                addView(words(a, 16, look.ink, 600)); addView(words(b, 15, look.mute))
            })
            page.addView(View(this).apply { setBackgroundColor(look.line) }, LinearLayout.LayoutParams(MATCH, 1))
        }
        if (log.isNotEmpty()) page.addView(button("Clear the list", look.mute, look.bg) { diary.clear(); draw() }, box(4, 48))
    }

    private fun box(bottom: Int, height: Int) = LinearLayout.LayoutParams(MATCH, if (height == WRAP) WRAP else dp(height)).apply { bottomMargin = dp(bottom) }
    private fun text(t: String, size: Int, color: Int, weight: Int = 400, bottom: Int = 10) = page.addView(words(t, size, color, weight), box(bottom, WRAP))
    private fun head(t: String) = page.addView(words(t, 20, look.ink, 600), box(8, WRAP).apply { topMargin = dp(22) })

    private fun step(name: String, about: String, on: Boolean?, act: String, tap: () -> Unit, more: Pair<String, () -> Unit>? = null) {
        page.addView(LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL; setPadding(0, dp(8), 0, dp(8))
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                addView(words(name, 17, look.ink, 600)); addView(words(about, 14, look.mute))
                if (more != null) addView(words(more.first, 15, look.time, 600).apply { gravity = Gravity.CENTER_VERTICAL; minHeight = dp(44); setOnClickListener { more.second() } }, LinearLayout.LayoutParams(WRAP, WRAP))
            }, LinearLayout.LayoutParams(0, WRAP, 1f).apply { rightMargin = dp(12) })
            addView(if (on == true) words("✓", 20, look.time, 600).apply { setPadding(dp(12), 0, dp(12), 0) } else button(act, look.ink, look.soft, tap))
        })
    }

    private fun me() = Uri.fromParts("package", packageName, null)
    private fun info() = open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me()))
    /** Xiaomi's own pages have moved between versions. If one isn't there, App info always is */
    private fun open(i: Intent) { runCatching { startActivity(i) }.onFailure { runCatching { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me())) } } }
}
