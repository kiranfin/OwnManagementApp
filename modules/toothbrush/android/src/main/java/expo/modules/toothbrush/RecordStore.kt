package expo.modules.toothbrush

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest

private const val PREFERENCES = "toothbrush"
private const val ADDRESS = "address"
private const val NAME = "name"
private const val INFO = "info"
private const val BATTERY = "battery"
private const val LAST_FETCH = "lastFetchAt"
private const val KNOWN = "known"
private const val PENDING = "pending"
private const val WALK_COMPLETE = "walkComplete"
/** Start, session id, target and duration: a session that grew counts as new. */
private const val IDENTITY_CHARS = 20
private const val MAX_KNOWN = 30
private const val MAX_PENDING = 50
private const val BRUSH_ID_CHARS = 16
private const val NO_BATTERY = -1

private val PENDING_FIELDS = listOf("key", "brushId", "clock", "info", "readAt", "record")

/** Hash that names the brush outside of the phone, the address itself never leaves it. */
fun brushIdOf(address: String) = MessageDigest.getInstance("SHA-256").digest(address.toByteArray()).hex().take(BRUSH_ID_CHARS)

/** A record as the app gets it, all bytes as hex. */
fun rawRecord(address: String, record: String, facts: BrushFacts): Map<String, Any> = mapOf(
  "key" to record.take(IDENTITY_CHARS),
  "brushId" to brushIdOf(address),
  "clock" to facts.clock,
  "info" to facts.info,
  "readAt" to facts.readAt.toDouble(),
  "record" to record
)

/** The connected brush and the records that wait for the app, in the preferences of the phone. */
class RecordStore(context: Context) {
  private val preferences = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)

  val address: String? get() = preferences.getString(ADDRESS, null)

  /** False after a visit that did not get through all stored sessions. */
  var walkComplete: Boolean
    get() = preferences.getBoolean(WALK_COMPLETE, false)
    set(value) = preferences.edit().putBoolean(WALK_COMPLETE, value).apply()

  /** Makes this the connected brush. Records of an earlier one stay until the app took them. */
  fun connect(address: String, name: String) {
    preferences.edit()
      .putString(ADDRESS, address)
      .putString(NAME, name)
      .remove(INFO)
      .remove(BATTERY)
      .remove(LAST_FETCH)
      .remove(KNOWN)
      .remove(WALK_COMPLETE)
      .apply()
  }

  fun forget() = preferences.edit().clear().apply()

  fun status(): Map<String, Any?>? {
    if (address == null) return null
    val battery = preferences.getInt(BATTERY, NO_BATTERY)
    val lastFetch = preferences.getLong(LAST_FETCH, 0)
    return mapOf(
      "name" to preferences.getString(NAME, "").orEmpty(),
      "info" to preferences.getString(INFO, "").orEmpty(),
      "battery" to battery.takeIf { it != NO_BATTERY },
      "lastFetchAt" to lastFetch.takeIf { it != 0L }?.toDouble()
    )
  }

  fun saveVisit(facts: BrushFacts) {
    preferences.edit()
      .putString(INFO, facts.info)
      .putInt(BATTERY, facts.battery ?: NO_BATTERY)
      .putLong(LAST_FETCH, System.currentTimeMillis())
      .apply()
  }

  fun isKnown(record: String) = record.take(IDENTITY_CHARS) in known()

  @Synchronized
  fun add(record: String, facts: BrushFacts) {
    val brush = address ?: return
    if (isKnown(record)) return
    val entry = JSONObject(rawRecord(brush, record, facts))
    val pending = pendingEntries().filter { it.getString("key") != entry.getString("key") } + entry
    preferences.edit()
      .putString(PENDING, JSONArray(pending.takeLast(MAX_PENDING)).toString())
      .putString(KNOWN, JSONArray((known() + entry.getString("key")).takeLast(MAX_KNOWN)).toString())
      .apply()
  }

  fun pendingRecords(): List<Map<String, Any>> = pendingEntries().map { entry -> PENDING_FIELDS.associateWith { entry.get(it) } }

  @Synchronized
  fun acknowledge(keys: List<String>) {
    val left = pendingEntries().filter { it.getString("key") !in keys }
    preferences.edit().putString(PENDING, JSONArray(left).toString()).apply()
  }

  private fun known(): List<String> {
    val array = JSONArray(preferences.getString(KNOWN, "[]"))
    return List(array.length()) { array.getString(it) }
  }

  private fun pendingEntries(): List<JSONObject> {
    val array = JSONArray(preferences.getString(PENDING, "[]"))
    return List(array.length()) { array.getJSONObject(it) }
  }
}
