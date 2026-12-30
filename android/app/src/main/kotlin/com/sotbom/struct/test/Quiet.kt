package com.sotbom.struct.test

import android.app.AutomaticZenRule
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.net.Uri
import android.os.Build
import android.service.notification.Condition

/**
 * Silent during Salah. Struct never touches the phone's own sound switch. It adds a rule of its own to Do Not Disturb and switches that rule on and off,
 * so whatever the phone was set to before, or is set to meanwhile, is simply there again when the rule goes off. Alarms still ring.
 */
object Quiet {
    private val ID = Uri.parse("condition://com.sotbom.struct.test/salah")
    fun allowed(c: Context) = c.service<NotificationManager>().isNotificationPolicyAccessGranted

    private var since = 0L
    /** Silent now? Switching the sound on yourself during Salah takes Do Not Disturb off, and that stays your choice. Android needs a moment to tell that the rule is on */
    fun holds(c: Context, s: Store) = s.quiet && (System.currentTimeMillis() - since in 0..3000 || c.service<NotificationManager>().currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL)

    private fun make(c: Context): AutomaticZenRule {
        val page = ComponentName(c, DesignActivity::class.java)
        return if (Build.VERSION.SDK_INT >= 35) AutomaticZenRule.Builder("Salah", ID).setConfigurationActivity(page).setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALARMS)
            .setType(AutomaticZenRule.TYPE_OTHER).setTriggerDescription("During Salah, by Struct").setManualInvocationAllowed(false).build()
        else AutomaticZenRule("Salah", null, page, ID, null, NotificationManager.INTERRUPTION_FILTER_ALARMS, true)
    }

    /** Makes the phone silent, or gives its sound back. Says whether it is silent now */
    fun set(c: Context, on: Boolean): Boolean {
        val s = Store(c); val nm = c.service<NotificationManager>(); if (!nm.isNotificationPolicyAccessGranted) { s.quiet = false; return false }
        return runCatching {
            var id = s.rule?.takeIf { nm.getAutomaticZenRule(it) != null } ?: nm.automaticZenRules.keys.firstOrNull()
            if (id == null) { if (!on) { s.quiet = false; return false }; id = nm.addAutomaticZenRule(make(c)) }
            s.rule = id
            nm.setAutomaticZenRuleState(id!!, Condition(ID, if (on) "During Salah" else "After Salah", if (on) Condition.STATE_TRUE else Condition.STATE_FALSE))
            if (on) since = System.currentTimeMillis(); s.quiet = on; on
        }.getOrElse { s.add("quiet failed: ${it.javaClass.simpleName} ${it.message}"); s.quiet = false; false }
    }
}
