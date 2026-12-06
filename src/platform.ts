/** Perangkat mobile (Android/iOS) yang menjalankan aplikasi Tauri. */
export function isMobilePlatform() {
  return typeof navigator !== "undefined" && /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}
