package expo.modules.toothbrush

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.content.Context
import android.util.Log
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val TAG = "Toothbrush"
private const val SEARCH_MS = 20_000L
/** Model ids of the Oral-B iO series in FF02. */
private val IO_MODELS = setOf(48, 49, 50, 52, 53, 54)

/**
 * Finds the Oral-B toothbrush and reads its stored sessions over Bluetooth. It only keeps the raw bytes, the
 * app decodes them.
 */
class ToothbrushModule : Module() {
  /** Brush of the last search, waiting for `connect`. */
  private var found: Pair<String, String>? = null

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val store: RecordStore
    get() = RecordStore(context)

  override fun definition() = ModuleDefinition {
    Name("Toothbrush")

    Function("status") { store.status() }

    Function("pendingRecords") { store.pendingRecords() }

    Function("ackRecords") { keys: List<String> -> store.acknowledge(keys) }

    Function("connect") { found?.let { (address, name) -> store.connect(address, name) } }

    Function("forget") { store.forget() }

    // Both wait for the radio, so they run off the queue the other modules share.
    AsyncFunction("search") Coroutine { -> withContext(Dispatchers.IO) { search() } }

    AsyncFunction("fetchNow") Coroutine { -> withContext(Dispatchers.IO) { BrushReader.fetch(context) } }
  }

  /** The first brush that advertises, with what it shows when asked. Nothing is written to it. */
  @SuppressLint("MissingPermission")
  private fun search(): Map<String, Any?>? {
    found = null
    val device = findBrush(readyAdapter(context), null, SEARCH_MS) ?: return null
    return try {
      BrushGatt.connect(context, device).use { gatt -> describe(device, gatt) }
    } catch (error: GattException) {
      Log.w(TAG, "The found brush could not be read", error)
      null
    }
  }

  @SuppressLint("MissingPermission")
  private fun describe(device: BluetoothDevice, gatt: BrushGatt): Map<String, Any?> {
    val facts = BrushFacts.read(gatt)
    val name = brushName(facts.info, device.name)
    found = device.address to name
    return mapOf(
      "name" to name,
      "info" to facts.info,
      "battery" to facts.battery,
      "latest" to BrushReader.readSelected(gatt)?.let { rawRecord(device.address, it, facts) }
    )
  }

  private fun brushName(info: String, advertised: String?): String {
    val model = info.take(2).toIntOrNull(16)
    return if (model in IO_MODELS) "Oral-B iO" else advertised ?: "Oral-B"
  }
}
