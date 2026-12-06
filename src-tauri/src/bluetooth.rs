//! Printer struk Bluetooth (SPP) untuk Android.
//! Implementasi native ada di `BluetoothPrinterPlugin.kt`; platform lain hanya mengembalikan pesan bahwa fitur ini tidak tersedia.

use serde::{Deserialize, Serialize};
use tauri::AppHandle;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BluetoothDevice {
    pub name: String,
    pub address: String,
}

#[cfg(target_os = "android")]
mod android {
    use super::BluetoothDevice;
    use base64::Engine;
    use serde::{Deserialize, Serialize};
    use tauri::plugin::mobile::PluginInvokeError;
    use tauri::plugin::{Builder, PluginHandle, TauriPlugin};
    use tauri::{AppHandle, Manager, Wry};

    const PLUGIN_IDENTIFIER: &str = "com.rizkimotor.app";
    const PLUGIN_CLASS: &str = "BluetoothPrinterPlugin";

    pub struct BluetoothPrinter(PluginHandle<Wry>);

    #[derive(Deserialize)]
    struct DevicesResponse {
        devices: Vec<BluetoothDevice>,
    }

    #[derive(Serialize)]
    #[serde(rename_all = "camelCase")]
    struct PrintRequest<'a> {
        address: &'a str,
        data: String,
    }

    pub fn init() -> TauriPlugin<Wry> {
        Builder::new("bluetooth-printer")
            .setup(|app, api| {
                let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, PLUGIN_CLASS)?;
                app.manage(BluetoothPrinter(handle));
                Ok(())
            })
            .build()
    }

    fn describe(error: PluginInvokeError) -> String {
        match error {
            PluginInvokeError::InvokeRejected(response) => response
                .message
                .unwrap_or_else(|| "Gagal memakai printer Bluetooth.".into()),
            other => format!("Gagal memakai printer Bluetooth: {other}"),
        }
    }

    pub async fn paired_devices(app: &AppHandle) -> Result<Vec<BluetoothDevice>, String> {
        let plugin = app.state::<BluetoothPrinter>();
        let response: DevicesResponse = plugin
            .0
            .run_mobile_plugin_async("listPairedDevices", ())
            .await
            .map_err(describe)?;
        Ok(response.devices)
    }

    pub async fn print(app: &AppHandle, address: &str, bytes: &[u8]) -> Result<(), String> {
        let plugin = app.state::<BluetoothPrinter>();
        let request = PrintRequest {
            address,
            data: base64::engine::general_purpose::STANDARD.encode(bytes),
        };
        plugin
            .0
            .run_mobile_plugin_async::<serde_json::Value>("printData", request)
            .await
            .map(|_| ())
            .map_err(describe)
    }
}

#[cfg(target_os = "android")]
pub use android::init;

#[cfg(target_os = "android")]
pub async fn paired_devices(app: &AppHandle) -> Result<Vec<BluetoothDevice>, String> {
    android::paired_devices(app).await
}

#[cfg(target_os = "android")]
pub async fn print(app: &AppHandle, address: &str, bytes: &[u8]) -> Result<(), String> {
    android::print(app, address, bytes).await
}

#[cfg(not(target_os = "android"))]
pub async fn paired_devices(_app: &AppHandle) -> Result<Vec<BluetoothDevice>, String> {
    Err(UNAVAILABLE.into())
}

#[cfg(not(target_os = "android"))]
pub async fn print(_app: &AppHandle, _address: &str, _bytes: &[u8]) -> Result<(), String> {
    Err(UNAVAILABLE.into())
}

#[cfg(not(target_os = "android"))]
const UNAVAILABLE: &str = "Printer Bluetooth hanya tersedia di aplikasi Android.";
