package com.sotbom.struct.test

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout

fun Activity.allowUpdates() = startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.fromParts("package", packageName, null)))

/** Rises over the design when a new version is there, and once after an update to say what changed */
@SuppressLint("ViewConstructor", "SetTextI18n")
class UpdateCard(private val home: Activity, private val news: Pair<String, String>?, private val closed: () -> Unit, private val restart: (() -> Unit)? = null) : FrameLayout(home) {
    private val look = Look(home)
    private val sheet = LinearLayout(home).apply { orientation = LinearLayout.VERTICAL; background = rounded(look.raise, home.dp(24)); isClickable = true; val p = home.dp(18); setPadding(p, home.dp(20), p, p) }
    private val dim = View(home).apply { setBackgroundColor(0x66041012); alpha = 0f; setOnClickListener { close() } }
    private val listen = { draw() }
    private var going = false

    init {
        addView(dim, LayoutParams(MATCH, MATCH)); val m = home.dp(8)
        addView(sheet, LayoutParams(MATCH, WRAP, Gravity.BOTTOM).apply { setMargins(m, m, m, m) })
        draw(); dim.animate().alpha(1f).setDuration(300).start()
        sheet.translationY = home.dp(420).toFloat(); sheet.animate().translationY(0f).setDuration(470).setInterpolator(SETTLE).start()
    }
    override fun onAttachedToWindow() { super.onAttachedToWindow(); Updates.listeners += listen }
    override fun onDetachedFromWindow() { Updates.listeners -= listen; super.onDetachedFromWindow() }

    /** Coming back from the switch: carry on by itself */
    fun resumed() { if (going && Updates.step == Updates.Step.IDLE && Updates.allowed(home)) Updates.install(home, true) else draw() }

    fun close() {
        if (Updates.step == Updates.Step.INSTALLING) return
        dim.animate().alpha(0f).setDuration(220).start(); sheet.animate().translationY(sheet.height + home.dp(40).toFloat()).setDuration(260).withEndAction(closed).start()
    }

    private fun draw() {
        sheet.removeAllViews()
        fun text(t: String, size: Int, color: Int, weight: Int = 400, bottom: Int = 14) = sheet.addView(home.words(t, size, color, weight), LinearLayout.LayoutParams(MATCH, WRAP).apply { bottomMargin = home.dp(bottom) })
        fun button(t: String, main: Boolean, tap: () -> Unit) = sheet.addView(home.button(t, if (main) look.bg else look.ink, if (main) look.ink else look.soft, tap), LinearLayout.LayoutParams(MATCH, home.dp(52)).apply { topMargin = home.dp(8) })
        if (news != null) { text("Updated to ${news.first}", 23, look.ink, 600); if (news.second.isNotEmpty()) text(news.second, 16, look.mute); return button("OK", true) { close() } }
        if (restart != null) {
            text("A new design is ready", 23, look.ink, 600); text("Struct opens again with it, and nothing is installed. The boxes you made on this page go with it, so finish here first if you need them. The bubble keeps your plan.", 16, look.mute)
            button("Open it now", true) { restart.invoke() }; return button("Later", false) { close() }
        }
        val n = Updates.found ?: return
        text("Version ${n.name} is ready", 23, look.ink, 600)
        if (n.notes.isNotEmpty()) text(n.notes, 16, look.mute)
        when (Updates.step) {
            Updates.Step.DOWNLOADING -> text("Downloading, ${Updates.percent}%", 16, look.ink, 600, 4)
            Updates.Step.INSTALLING -> text("Installing. Struct closes and opens again.", 16, look.ink, 600, 4)
            else -> {
                Updates.problem?.let { text(it, 15, look.time, 600) }
                if (!Updates.allowed(home)) {
                    text("Android asks once whether Struct may install its own updates. Switch it on, then come back here.", 15, look.mute)
                    button("Allow updates", true) { going = true; home.allowUpdates() }
                } else button("Update now", true) { going = true; Updates.install(home, true) }
                button("Later", false) { close() }
            }
        }
    }
}
