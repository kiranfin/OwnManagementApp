package expo.modules.toothbrush

import android.content.Context
import android.util.Log
import java.util.UUID

private const val TAG = "Toothbrush"
private const val FETCH_SCAN_MS = 8_000L
private const val STATE_RUNNING = 3
private const val SLOTS = 6
private const val MIN_RECORD_BYTES = 20
/** Command of the control characteristic that selects a stored session, followed by the slot (0 is the latest). */
private const val SELECT_SESSION: Byte = 0x02
/** Fixed key of the access control characteristic. The Oral-B app writes the same one after every connect. */
private val ACCESS_KEY = "MGS".toByteArray(Charsets.US_ASCII)
/** Without the key, brushes with these protocols refuse [SELECT_SESSION] with GATT status 8. */
private val LOCKED_PROTOCOLS = 7..9
/** An empty slot repeats one of these bytes. */
private val FILLERS = byteArrayOf(0x00, 0x44, 0xFF.toByte())

private fun characteristic(id: String) = UUID.fromString("a0f0$id-5047-4d53-8208-4f72616c2d42")

private val INFO = characteristic("ff02")
private val STATE = characteristic("ff04")
private val BATTERY = characteristic("ff05")
private val ACCESS = characteristic("ff10")
private val CONTROL = characteristic("ff21")
private val CLOCK = characteristic("ff22")
private val SESSION = characteristic("ff29")

fun ByteArray.hex() = joinToString("") { "%02x".format(it) }

/** What one visit found out about the brush itself. */
class BrushFacts(val info: String, val battery: Int?, val clock: String, val state: Int?) {
  /** Phone time that belongs to [clock]. */
  val readAt = System.currentTimeMillis()

  /** Second byte of FF02. */
  val protocol: Int? get() = info.drop(2).take(2).toIntOrNull(16)

  companion object {
    fun read(gatt: BrushGatt) = BrushFacts(
      info = gatt.read(INFO)?.hex().orEmpty(),
      battery = gatt.read(BATTERY)?.firstOrNull()?.toInt(),
      clock = gatt.read(CLOCK)?.hex().orEmpty(),
      state = gatt.read(STATE)?.firstOrNull()?.toInt()
    )
  }
}

/**
 * Reads the brush. The only things ever written are the key in [unlock] and the slot in [selectSlot], neither
 * changes a setting or a stored session.
 */
object BrushReader {
  /** The stored session that is selected right now, null when the slot is empty. */
  fun readSelected(gatt: BrushGatt): String? {
    val value = gatt.read(SESSION) ?: return null
    val empty = value.size < MIN_RECORD_BYTES || FILLERS.any { filler -> value.all { it == filler } }
    return if (empty) null else value.hex()
  }

  private fun unlock(gatt: BrushGatt, facts: BrushFacts) {
    if (facts.protocol in LOCKED_PROTOCOLS && gatt.has(ACCESS)) gatt.write(ACCESS, ACCESS_KEY)
  }

  private fun selectSlot(gatt: BrushGatt, slot: Int) {
    require(slot in 0 until SLOTS)
    gatt.write(CONTROL, byteArrayOf(SELECT_SESSION, slot.toByte()))
  }

  /**
   * Reads the connected brush and stores new records. False when it was not reachable, throws when the brush
   * answered but kept its sessions. Synchronized, the brush only takes one reader.
   */
  @Synchronized
  fun fetch(context: Context): Boolean {
    val store = RecordStore(context)
    val address = store.address ?: return false
    val device = findBrush(readyAdapter(context), address, FETCH_SCAN_MS) ?: return false
    return try {
      BrushGatt.connect(context, device).use { gatt -> visit(gatt, store) }
      true
    } catch (error: GattException) {
      Log.w(TAG, "The brush could not be read", error)
      false
    }
  }

  private fun visit(gatt: BrushGatt, store: RecordStore) {
    val facts = BrushFacts.read(gatt)
    store.saveVisit(facts)
    // A running brush is left alone, only what it shows anyway is read.
    if (facts.state == null || facts.state == STATE_RUNNING) {
      plainRead(gatt, store, facts)
      return
    }
    try {
      unlock(gatt, facts)
      readSlots(gatt, store, facts)
    } catch (error: GattException) {
      // This brush may not know the command: the plain read can still bring the latest session.
      Log.w(TAG, "The stored sessions could not be selected", error)
      if (!plainRead(gatt, store, facts)) throw BrushException("SESSIONS_REFUSED", "The brush did not hand over its sessions: ${error.message}")
    }
  }

  /** Stores the session that is selected anyway. False when there is none. */
  private fun plainRead(gatt: BrushGatt, store: RecordStore, facts: BrushFacts): Boolean {
    store.walkComplete = false
    val record = readSelected(gatt) ?: return false
    store.add(record, facts)
    return true
  }

  /**
   * Newest first until a slot is empty or already known. After a visit that broke off, known slots do not end
   * the walk, older sessions may still be missing.
   */
  private fun readSlots(gatt: BrushGatt, store: RecordStore, facts: BrushFacts) {
    val stopAtKnown = store.walkComplete
    store.walkComplete = false
    var previous: String? = null
    try {
      for (slot in 0 until SLOTS) {
        selectSlot(gatt, slot)
        val record = readSelected(gatt)
        Log.i(TAG, "Slot $slot: ${if (record == null) "empty" else "session"}")
        // The same record twice means the brush ignores the command.
        if (record == null || record == previous || (stopAtKnown && store.isKnown(record))) break
        store.add(record, facts)
        previous = record
      }
      store.walkComplete = true
    } finally {
      reselectLatest(gatt)
    }
  }

  /** The Oral-B app expects the latest session to be selected. */
  private fun reselectLatest(gatt: BrushGatt) {
    try {
      selectSlot(gatt, 0)
    } catch (error: GattException) {
      Log.w(TAG, "The latest session could not be selected again", error)
    }
  }
}
