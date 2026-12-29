package expo.modules.toothbrush

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Company id of Procter & Gamble in the advertisements of the Oral-B brushes. */
private const val ORAL_B_COMPANY_ID = 0x00DC

/**
 * Looks for an advertising brush, any one or the one with `address`. Blocks for at most `timeoutMs`. Connecting
 * to a device that was just seen also works when Android does not know the type of its address.
 */
@SuppressLint("MissingPermission")
fun findBrush(adapter: BluetoothAdapter, address: String?, timeoutMs: Long): BluetoothDevice? {
  val scanner = adapter.bluetoothLeScanner ?: return null
  val found = CountDownLatch(1)
  var device: BluetoothDevice? = null
  val callback = object : ScanCallback() {
    override fun onScanResult(callbackType: Int, result: ScanResult) {
      if (address != null && result.device.address != address) return
      device = result.device
      found.countDown()
    }

    override fun onScanFailed(errorCode: Int) = found.countDown()
  }
  // A filter is needed, Android delivers nothing to an unfiltered scan while the screen is off.
  val filters = listOf(ScanFilter.Builder().setManufacturerData(ORAL_B_COMPANY_ID, ByteArray(0)).build())
  val settings = ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build()

  scanner.startScan(filters, settings, callback)
  try {
    found.await(timeoutMs, TimeUnit.MILLISECONDS)
  } finally {
    // Stopping throws when Bluetooth was switched off in the meantime, the scan is gone then anyway.
    if (adapter.isEnabled) scanner.stopScan(callback)
  }
  return device
}
