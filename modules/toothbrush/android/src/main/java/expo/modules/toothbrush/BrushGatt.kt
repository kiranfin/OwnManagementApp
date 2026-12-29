package expo.modules.toothbrush

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothProfile
import android.content.Context
import android.os.Build
import android.os.SystemClock
import java.io.Closeable
import java.util.UUID
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

private const val CONNECT_TIMEOUT_MS = 20_000L
private const val OPERATION_TIMEOUT_MS = 5_000L

/** The link to the brush failed, the next visit tries again. */
class GattException(message: String) : Exception(message)

private enum class Step { CONNECTED, SERVICES, READ, WRITE, LOST }

private class Answer(val step: Step, val status: Int, val value: ByteArray = ByteArray(0))

/**
 * One connection to the brush, used like a blocking stream from a background thread: one operation at a time,
 * each with a time limit. Always close it, Android only has a few connections.
 */
@SuppressLint("MissingPermission")
class BrushGatt private constructor() : BluetoothGattCallback(), Closeable {
  private val answers = LinkedBlockingQueue<Answer>()
  private var gatt: BluetoothGatt? = null

  companion object {
    fun connect(context: Context, device: BluetoothDevice): BrushGatt {
      val brush = BrushGatt()
      try {
        brush.open(context, device)
      } catch (error: GattException) {
        brush.close()
        throw error
      }
      return brush
    }
  }

  private fun open(context: Context, device: BluetoothDevice) {
    val deadline = SystemClock.elapsedRealtime() + CONNECT_TIMEOUT_MS
    val link = device.connectGatt(context, false, this, BluetoothDevice.TRANSPORT_LE) ?: throw GattException("No connection")
    gatt = link
    await(Step.CONNECTED, deadline - SystemClock.elapsedRealtime())
    if (!link.discoverServices()) throw GattException("Services not readable")
    await(Step.SERVICES, deadline - SystemClock.elapsedRealtime())
  }

  fun has(uuid: UUID) = find(uuid) != null

  /** The value of a characteristic, null when the brush does not have it. */
  fun read(uuid: UUID): ByteArray? {
    val link = gatt ?: return null
    val characteristic = find(uuid) ?: return null
    answers.clear()
    if (!link.readCharacteristic(characteristic)) throw GattException("Read refused")
    return await(Step.READ, OPERATION_TIMEOUT_MS)
  }

  @Suppress("DEPRECATION")
  fun write(uuid: UUID, value: ByteArray) {
    val link = gatt ?: throw GattException("Not connected")
    val characteristic = find(uuid) ?: throw GattException("Characteristic missing")
    val acknowledged = characteristic.properties and BluetoothGattCharacteristic.PROPERTY_WRITE != 0
    val type = if (acknowledged) BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT else BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
    answers.clear()
    val started = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      link.writeCharacteristic(characteristic, value, type) == 0
    } else {
      characteristic.writeType = type
      characteristic.value = value
      link.writeCharacteristic(characteristic)
    }
    if (!started) throw GattException("Write refused")
    await(Step.WRITE, OPERATION_TIMEOUT_MS)
  }

  override fun close() {
    gatt?.disconnect()
    gatt?.close()
    gatt = null
  }

  private fun find(uuid: UUID) = gatt?.services?.firstNotNullOfOrNull { it.getCharacteristic(uuid) }

  /** Waits for the answer of the running operation. A lost connection ends the wait at once. */
  private fun await(step: Step, timeoutMs: Long): ByteArray {
    val deadline = SystemClock.elapsedRealtime() + timeoutMs
    while (true) {
      val answer = answers.poll(deadline - SystemClock.elapsedRealtime(), TimeUnit.MILLISECONDS) ?: throw GattException("Timeout at $step")
      if (answer.step == Step.LOST) throw GattException("Connection lost at $step with status ${answer.status}")
      if (answer.step != step) continue
      if (answer.status != BluetoothGatt.GATT_SUCCESS) throw GattException("Failed at $step with status ${answer.status}")
      return answer.value
    }
  }

  override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
    val connected = newState == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS
    answers.add(Answer(if (connected) Step.CONNECTED else Step.LOST, status))
  }

  override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
    answers.add(Answer(Step.SERVICES, status))
  }

  @Deprecated("Called below Android 13")
  @Suppress("DEPRECATION")
  override fun onCharacteristicRead(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
    answers.add(Answer(Step.READ, status, characteristic.value ?: ByteArray(0)))
  }

  override fun onCharacteristicRead(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, value: ByteArray, status: Int) {
    answers.add(Answer(Step.READ, status, value))
  }

  override fun onCharacteristicWrite(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
    answers.add(Answer(Step.WRITE, status))
  }
}
