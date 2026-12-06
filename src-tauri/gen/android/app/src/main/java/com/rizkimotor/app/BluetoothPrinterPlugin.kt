package com.rizkimotor.app

import android.Manifest
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.pm.PackageManager
import android.os.Build
import android.util.Base64
import androidx.core.content.ContextCompat
import app.tauri.annotation.Command
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.IOException
import java.util.UUID

private const val BLUETOOTH_ALIAS = "bluetooth"
private const val PERMISSION_DENIED = "Izin Bluetooth belum diberikan. Izinkan akses Bluetooth lalu coba lagi."
private const val BLUETOOTH_OFF = "Bluetooth belum aktif. Aktifkan Bluetooth lalu coba lagi."
private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

@TauriPlugin(
  permissions = [
    Permission(strings = [Manifest.permission.BLUETOOTH_CONNECT], alias = BLUETOOTH_ALIAS)
  ]
)
class BluetoothPrinterPlugin(activity: Activity) : Plugin(activity) {
  private val appActivity = activity

  private fun hasPermission(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    return ContextCompat.checkSelfPermission(appActivity, Manifest.permission.BLUETOOTH_CONNECT) ==
      PackageManager.PERMISSION_GRANTED
  }

  private fun adapter(): BluetoothAdapter? =
    appActivity.getSystemService(BluetoothManager::class.java)?.adapter

  @Command
  fun listPairedDevices(invoke: Invoke) {
    if (!hasPermission()) {
      requestPermissionForAlias(BLUETOOTH_ALIAS, invoke, "onListPermissionResult")
      return
    }
    listDevices(invoke)
  }

  @PermissionCallback
  fun onListPermissionResult(invoke: Invoke) {
    if (hasPermission()) listDevices(invoke) else invoke.reject(PERMISSION_DENIED)
  }

  private fun listDevices(invoke: Invoke) {
    val bluetooth = adapter()
    if (bluetooth == null) {
      invoke.reject("Perangkat ini tidak memiliki Bluetooth.")
      return
    }
    if (!bluetooth.isEnabled) {
      invoke.reject(BLUETOOTH_OFF)
      return
    }
    val devices = JSArray()
    try {
      for (device in bluetooth.bondedDevices.orEmpty()) {
        devices.put(JSObject().put("name", device.name ?: device.address).put("address", device.address))
      }
    } catch (error: SecurityException) {
      invoke.reject(PERMISSION_DENIED)
      return
    }
    invoke.resolve(JSObject().put("devices", devices))
  }

  @Command
  fun printData(invoke: Invoke) {
    if (!hasPermission()) {
      requestPermissionForAlias(BLUETOOTH_ALIAS, invoke, "onPrintPermissionResult")
      return
    }
    startPrint(invoke)
  }

  @PermissionCallback
  fun onPrintPermissionResult(invoke: Invoke) {
    if (hasPermission()) startPrint(invoke) else invoke.reject(PERMISSION_DENIED)
  }

  private fun startPrint(invoke: Invoke) {
    val args = invoke.getArgs()
    val address = args.optString("address", "")
    val data = args.optString("data", "")
    val bluetooth = adapter()
    if (bluetooth == null) {
      invoke.reject("Perangkat ini tidak memiliki Bluetooth.")
      return
    }
    if (!bluetooth.isEnabled) {
      invoke.reject(BLUETOOTH_OFF)
      return
    }
    if (address.isBlank() || data.isBlank()) {
      invoke.reject("Data cetak Bluetooth tidak lengkap.")
      return
    }
    val bytes = try {
      Base64.decode(data, Base64.DEFAULT)
    } catch (error: IllegalArgumentException) {
      invoke.reject("Data struk tidak valid.")
      return
    }

    // Koneksi RFCOMM dan penulisan data memblokir, jadi dijalankan di thread terpisah.
    Thread {
      val failure = sendToPrinter(bluetooth, address, bytes)
      appActivity.runOnUiThread {
        if (failure == null) invoke.resolve() else invoke.reject(failure)
      }
    }.start()
  }

  // Mengembalikan pesan error, atau null jika data berhasil dikirim.
  private fun sendToPrinter(bluetooth: BluetoothAdapter, address: String, bytes: ByteArray): String? {
    var socket: BluetoothSocket? = null
    return try {
      val device = bluetooth.getRemoteDevice(address)
      val connection = device.createRfcommSocketToServiceRecord(SPP_UUID)
      socket = connection
      connection.connect()
      connection.outputStream.apply {
        write(bytes)
        flush()
      }
      // Beri waktu printer membaca buffer sebelum koneksi ditutup.
      Thread.sleep(500L + bytes.size / 1000L)
      null
    } catch (error: IllegalArgumentException) {
      "Alamat printer Bluetooth tidak valid."
    } catch (error: SecurityException) {
      PERMISSION_DENIED
    } catch (error: IOException) {
      "Gagal terhubung ke printer Bluetooth. Pastikan printer menyala dan sudah dipasangkan."
    } finally {
      try {
        socket?.close()
      } catch (error: IOException) {
        // Socket sudah tertutup; tidak perlu tindakan lanjutan.
      }
    }
  }
}
