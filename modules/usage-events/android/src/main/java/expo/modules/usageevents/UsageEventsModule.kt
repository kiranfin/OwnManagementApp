package expo.modules.usageevents

import android.app.AlarmManager
import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Event ids of `UsageEvents.Event`, named here because two of them need a newer SDK than the compile target of old libraries. */
private const val EVENT_ACTIVITY_RESUMED = 1
private const val EVENT_SCREEN_INTERACTIVE = 15
private const val EVENT_SCREEN_NON_INTERACTIVE = 16
private const val EVENT_KEYGUARD_HIDDEN = 18

/**
 * Reads when the phone was used, from the event log Android keeps for a few days. Nothing runs in the
 * background: the app asks for a time range when it opens, so there is no service to keep alive.
 */
class UsageEventsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("UsageEvents")

    Function("hasAccess") { hasAccess() }

    Function("openAccessSettings") { openAccessSettings() }

    // Compact events of the range: { t: epoch ms, kind: unlock | screenOn | screenOff | app, pkg?: package name }.
    AsyncFunction("readEvents") { fromMs: Double, toMs: Double -> readEvents(fromMs.toLong(), toMs.toLong()) }

    // The readable names of installed apps, by package name. Unknown packages are left out.
    AsyncFunction("appLabels") { packages: List<String> -> appLabels(packages) }

    // Epoch ms of the next alarm of the clock app, or null when none is set.
    Function("nextAlarm") { nextAlarm() }
  }

  private fun hasAccess(): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private fun openAccessSettings() {
    val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:${context.packageName}"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(intent)
    } catch (error: android.content.ActivityNotFoundException) {
      // Some phones do not accept the package in the intent: the general list of the same screen works there.
      context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }

  private fun readEvents(from: Long, to: Long): List<Map<String, Any?>> {
    if (!hasAccess()) return emptyList()
    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val events = manager.queryEvents(from, to)
    val event = UsageEvents.Event()
    val result = ArrayList<Map<String, Any?>>()

    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val kind = when (event.eventType) {
        EVENT_KEYGUARD_HIDDEN -> "unlock"
        EVENT_SCREEN_INTERACTIVE -> "screenOn"
        EVENT_SCREEN_NON_INTERACTIVE -> "screenOff"
        EVENT_ACTIVITY_RESUMED -> "app"
        else -> null
      } ?: continue
      result.add(mapOf("t" to event.timeStamp.toDouble(), "kind" to kind, "pkg" to if (kind == "app") event.packageName else null))
    }
    return result
  }

  private fun appLabels(packages: List<String>): Map<String, String> {
    val manager = context.packageManager
    val labels = HashMap<String, String>()
    for (name in packages) {
      try {
        labels[name] = manager.getApplicationLabel(manager.getApplicationInfo(name, 0)).toString()
      } catch (error: PackageManager.NameNotFoundException) {
        // An app that was removed since: the caller falls back to the package name.
      }
    }
    return labels
  }

  private fun nextAlarm(): Double? {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    return manager.nextAlarmClock?.triggerTime?.toDouble()
  }
}
