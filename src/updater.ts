import { isTauri } from "@tauri-apps/api/core";
import { getVersion } from "@tauri-apps/api/app";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { isMobilePlatform } from "./platform";

export type UpdateProgress = {
  phase: "downloading" | "installing";
  downloaded: number;
  total?: number;
  percent?: number;
};

export async function currentAppVersion() {
  if (!isTauri()) return "—";
  return getVersion();
}

/** Pembaruan otomatis hanya untuk aplikasi desktop; Android diperbarui lewat APK baru. */
export function isUpdaterSupported() {
  return isTauri() && !isMobilePlatform();
}

export async function checkForUpdate() {
  if (!isUpdaterSupported()) {
    throw new Error("Pemeriksaan pembaruan hanya tersedia di aplikasi desktop.");
  }
  return check({ timeout: 20_000 });
}

export async function installUpdate(update: Update, onProgress: (progress: UpdateProgress) => void) {
  let downloaded = 0;
  let total: number | undefined;

  const report = (phase: UpdateProgress["phase"]) => {
    const percent = total && total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : undefined;
    onProgress({ phase, downloaded, total, percent });
  };

  try {
    await update.downloadAndInstall(
      (event) => {
        if (event.event === "Started") {
          total = event.data.contentLength;
          report("downloading");
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          report("downloading");
        } else if (event.event === "Finished") {
          report("installing");
        }
      },
      { timeout: 120_000, restartAfterInstall: true },
    );

    // Windows exits automatically while launching the NSIS installer.
    // macOS and Linux install in place, so restart the app explicitly.
    await relaunch();
  } finally {
    await update.close().catch(() => undefined);
  }
}
