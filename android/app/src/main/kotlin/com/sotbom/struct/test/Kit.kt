package com.sotbom.struct.test

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.content.res.ColorStateList
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager
import android.view.ViewGroup
import android.view.animation.PathInterpolator
import android.widget.TextView

const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

fun Context.dp(v: Number) = (v.toFloat() * resources.displayMetrics.density + .5f).toInt()

@Suppress("UNNECESSARY_NOT_NULL_ASSERTION")
inline fun <reified T : Any> Context.service(): T = getSystemService(T::class.java)!!

private val faces = HashMap<Int, Typeface>()
fun Context.figtree(weight: Int): Typeface = faces.getOrPut(weight) {
    Typeface.Builder(assets, "shell/figtree.ttf").setFontVariationSettings("'wght' $weight").setWeight(weight).build() ?: Typeface.DEFAULT
}

/** The prototype's colors, light and dark. */
class Look(c: Context) {
    private val dark = c.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    private fun of(light: String, night: String) = Color.parseColor(if (dark) night else light)
    val bg = of("#ffffff", "#101617"); val raise = of("#ffffff", "#182022"); val soft = of("#f0f3f3", "#1c2628")
    val line = of("#dbe3e4", "#2b383a"); val ink = of("#16211f", "#e9efee"); val mute = of("#54625f", "#a3b2b0")
    val now = of("#f4603f", "#ff8263"); val time = of("#cc3a17", "#ff8f73"); val isDark = dark
}

val SETTLE = PathInterpolator(.2f, .8f, .3f, 1f)
val POP = PathInterpolator(.3f, 1.4f, .5f, 1f)

fun Context.words(t: CharSequence, size: Number, color: Int, weight: Int = 400) = TextView(this).apply {
    text = t; textSize = size.toFloat(); setTextColor(color); typeface = figtree(weight); setLineSpacing(0f, 1.1f)
}

fun rounded(fill: Int, radius: Number, stroke: Int = 0, width: Int = 0): Drawable = GradientDrawable().apply {
    setColor(fill); cornerRadius = radius.toFloat(); if (width > 0) setStroke(width, stroke)
}

fun pressable(shape: Drawable, ink: Int): Drawable = RippleDrawable(ColorStateList.valueOf(ink and 0xffffff or 0x22000000), shape, null)

/** Vibration. The design asks for 4 to 28 thousandths of a second, which is too short to feel on many phones, so each one is made longer. */
object Buzz {
    fun longer(ms: Long) = if (ms <= 0) 0 else if (ms < 10) 12 else 20 + ms

    /** note: as a notification, so it follows the phone's own silent and vibration settings */
    fun play(c: Context, pattern: String, note: Boolean = false) {
        val p = pattern.split(',').mapNotNull { it.trim().toDoubleOrNull()?.toLong() }.take(16)
        if (p.isEmpty() || p[0] <= 0) return
        // on, off, on becomes wait, on, off, on. Only the "on" parts get longer
        run(c, if (p.size == 1) VibrationEffect.createOneShot(longer(p[0]).coerceAtMost(500), VibrationEffect.DEFAULT_AMPLITUDE)
        else VibrationEffect.createWaveform(longArrayOf(0) + p.mapIndexed { i, v -> if (i % 2 == 0) longer(v).coerceIn(1, 500) else v.coerceIn(0, 500) }, -1), note)
    }

    private fun run(c: Context, e: VibrationEffect, note: Boolean) = if (Build.VERSION.SDK_INT >= 33) {
        // as media, so that the phone's "vibrate on touch" switch can't silence the test
        c.service<VibratorManager>().defaultVibrator.vibrate(e, VibrationAttributes.createForUsage(if (note) VibrationAttributes.USAGE_NOTIFICATION else VibrationAttributes.USAGE_MEDIA))
    } else {
        @Suppress("DEPRECATION") c.service<android.os.Vibrator>().vibrate(e)
    }
}

fun Context.button(t: String, ink: Int, fill: Int, tap: () -> Unit) = words(t, 16, ink, 600).apply {
    gravity = android.view.Gravity.CENTER; background = pressable(rounded(fill, dp(16)), ink); setPadding(dp(16), 0, dp(16), 0); minHeight = dp(48); setOnClickListener { tap() }
}
