package expo.modules.toothbrush

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.exception.CodedException

/** A reason the brush cannot be used at all, the app reads `code`. */
class BrushException(code: String, message: String) : CodedException(code, message, null)

/** The adapter, ready to scan and connect. */
fun readyAdapter(context: Context): BluetoothAdapter {
  val permissions = listOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || permissions.any { context.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }) {
    throw BrushException("PERMISSION_MISSING", "The permission for nearby devices is missing")
  }
  val adapter = (context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager).adapter
  if (adapter == null || !adapter.isEnabled) throw BrushException("BLUETOOTH_OFF", "Bluetooth is off")
  return adapter
}
