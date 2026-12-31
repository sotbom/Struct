package com.sotbom.struct.test

import android.Manifest
import android.app.Activity
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject

/** What the bubble needs from the phone, one switch at a time. Struct's own page shows them, and so does Struct tests. */
object Steps {
    private val xiaomi = listOf("xiaomi", "redmi", "poco").any { it in "${Build.MANUFACTURER} ${Build.BRAND}".lowercase() }
    /** on: true or false, or null where the phone doesn't tell */
    class Step(val id: String, val name: String, val about: String, val on: Boolean?)

    fun list(c: Context): List<Step> = listOfNotNull(
        Step("over", "Show over other apps", "For the bubble itself. If the phone says it’s restricted: open App info, tap the three dots, then Allow restricted settings.", Settings.canDrawOverlays(c)),
        if (Build.VERSION.SDK_INT >= 33) Step("note", "Notifications", "The task and its countdown stay there after you swipe the bubble.", c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED && c.service<NotificationManager>().areNotificationsEnabled()) else null,
        Step("quiet", "Do Not Disturb", "So the phone goes silent during Salah, and gets its sound back after. Find Struct in the list.", Quiet.allowed(c)),
        if (xiaomi) Step("popup", "Pop-up windows", "Allow “Display pop-up windows” and “Open new windows while running in the background”.", null) else null,
        if (xiaomi) Step("auto", "Background autostart", "Switch it on for Struct.", null) else null,
        Step("power", "Battery", if (xiaomi) "In App info: Battery saver, No restrictions." else "So the phone doesn’t close the bubble.", if (xiaomi) null else c.service<PowerManager>().isIgnoringBatteryOptimizations(c.packageName)))

    fun json(c: Context): String { val s = Store(c); return JSONObject().put("on", s.on).put("asked", s.asked).put("sounds", s.sounds).put("steps", JSONArray(list(c).map { JSONObject().put("id", it.id).put("name", it.name).put("about", it.about).put("on", it.on ?: JSONObject.NULL) })).toString() }

    fun open(a: Activity, id: String) {
        val me = Uri.fromParts("package", a.packageName, null); val info = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me)
        fun go(i: Intent) { runCatching { a.startActivity(i) }.onFailure { runCatching { a.startActivity(info) } } } // Xiaomi's own pages have moved between versions. If one isn't there, App info always is
        when (id) {
            "over" -> go(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, me))
            "note" -> { val p = a.getSharedPreferences("steps", Context.MODE_PRIVATE)
                if (Build.VERSION.SDK_INT < 33 || p.getBoolean("note", false) && !a.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) go(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, a.packageName))
                else { p.edit().putBoolean("note", true).apply(); a.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1) } }
            "quiet" -> go(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
            "popup" -> go(Intent("miui.intent.action.APP_PERM_EDITOR").putExtra("extra_pkgname", a.packageName))
            "auto" -> go(Intent().setComponent(ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")))
            else -> go(info)
        }
    }
}
