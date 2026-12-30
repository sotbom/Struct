package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
import android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView

/** Two examples of the bubble, the switches it needs, and a list of what really happened. Also three buzzes to compare. */
@SuppressLint("SetTextI18n")
class TestsActivity : Activity() {
    private lateinit var look: Look
    private lateinit var store: Store
    private lateinit var page: LinearLayout

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        look = Look(this); store = Store(this)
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

    override fun onResume() { super.onResume(); BubbleService.look(this); Updates.plan(this); Updates.listeners += listen; BubbleService.listener = { runOnUiThread { draw() } }; draw() }
    private val listen = { draw() }
    override fun onStart() { super.onStart(); Updates.screens++ }
    override fun onStop() { Updates.screens--; super.onStop() }
    override fun onPause() { BubbleService.listener = null; Updates.listeners -= listen; super.onPause() }
    override fun onRequestPermissionsResult(code: Int, asked: Array<out String>, got: IntArray) { super.onRequestPermissionsResult(code, asked, got); draw() }

    private fun draw() {
        page.removeAllViews()
        text("Struct tests", 25, look.ink, 600, 4)
        text("Try the bubble without waiting for your next task, and see what it did. Everything stays on this phone.", 16, look.mute)

        head("1. Switch these on")
        for (s in Steps.list(this)) step(s.name, if (s.on == true) "On" else s.about, s.on, if (s.on == null) "Open" else "Allow", { Steps.open(this, s.id) }, if (s.id == "over" && s.on != true) "App info" to { Steps.open(this, "info") } else null)
        val self = Updates.allowed(this)
        step("Install its own updates", if (self) "On" else "So that new versions arrive by themselves.", self, "Allow", { allowUpdates() })

        head("2. Try the bubble")
        text(if (store.on) "The bubble is on. It follows the day in Struct." else "The bubble is off. Switch it on in Struct, in the menu.", 17, look.ink, 600)
        page.addView(button("An example task", look.bg, look.ink) { try_("task") }, box(8, 52))
        page.addView(button("An example of Salah", look.ink, look.soft) { try_("salah") }, box(8, 52))
        text("Each takes two minutes. Open another app to see it there. The example of Salah really makes the phone silent, for one minute. The bubble can’t show over Settings, because Android hides it there.", 14, look.mute)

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
            else -> Updates.problem ?: if (new != null) "Version ${new.name} is ready." else "This is version ${BuildConfig.VERSION_NAME}" + (Pages.version(this).let { if (it > BuildConfig.VERSION_CODE) ", with the design of 0.1.$it." else "." }) + if (at > 0) " It was the newest at ${Store.clock(at)}." else ""
        }, 17, look.ink, 600)
        if (Updates.step == Updates.Step.IDLE) page.addView(when {
            new == null -> button("Check now", look.ink, look.soft) { Updates.check(this) }
            !Updates.allowed(this) -> button("Allow updates", look.bg, look.ink) { allowUpdates() }
            else -> button("Update now", look.bg, look.ink) { Updates.install(this, true) }
        }, box(8, 52))
        text("Struct looks for a new version when you open it, and a few times a day. Then it only reads a public file. It sends nothing about you or your phone.", 14, look.mute)

        head("What happened")
        val log = store.log().asReversed()
        if (log.isEmpty()) text("Nothing yet. Every bubble is listed here, with how late it was, and when the phone went silent.", 16, look.mute)
        for (o in log.take(120)) {
            val (a, b) = Store.tell(o)
            page.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL; setPadding(0, dp(9), 0, dp(9))
                addView(words(a, 16, look.ink, 600)); addView(words(b, 15, look.mute))
            })
            page.addView(View(this).apply { setBackgroundColor(look.line) }, LinearLayout.LayoutParams(MATCH, 1))
        }
        if (log.isNotEmpty()) page.addView(button("Clear the list", look.mute, look.bg) { store.clear(); draw() }, box(4, 48))
    }

    private fun try_(kind: String) { if (Steps.list(this).first().on == true) { BubbleService.example(this, kind); draw() } else Steps.open(this, "over") }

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
}
