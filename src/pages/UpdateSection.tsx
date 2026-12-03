import { useCallback, useEffect, useRef, useState } from "react";
import type { Update } from "@tauri-apps/plugin-updater";
import { IconCheck, IconDownload, IconRefresh } from "../icons";
import { humanUpdateError } from "../errors";
import {
  checkForUpdate,
  currentAppVersion,
  installUpdate,
  type UpdateProgress,
} from "../updater";

type CheckState =
  | { kind: "checking" }
  | { kind: "current" }
  | { kind: "available"; update: Update }
  | { kind: "error"; message: string };

function formatDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

export default function UpdateSection() {
  const [version, setVersion] = useState("—");
  const [state, setState] = useState<CheckState>({ kind: "checking" });
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [installing, setInstalling] = useState(false);
  const updateRef = useRef<Update | null>(null);

  const check = useCallback(async () => {
    const previous = updateRef.current;
    updateRef.current = null;
    if (previous) await previous.close().catch(() => undefined);

    setProgress(null);
    setState({ kind: "checking" });
    try {
      const found = await checkForUpdate();
      updateRef.current = found;
      setState(found ? { kind: "available", update: found } : { kind: "current" });
    } catch (err) {
      setState({ kind: "error", message: humanUpdateError(err) });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    currentAppVersion()
      .then((value) => {
        if (!cancelled) setVersion(value);
      })
      .catch(() => undefined);

    const timer = window.setTimeout(() => {
      if (!cancelled) void check();
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      void updateRef.current?.close().catch(() => undefined);
    };
  }, [check]);

  const install = async () => {
    if (state.kind !== "available" || installing) return;
    setInstalling(true);
    setProgress({ phase: "downloading", downloaded: 0 });
    try {
      await installUpdate(state.update, setProgress);
    } catch (err) {
      setInstalling(false);
      setState({
        kind: "error",
        message: humanUpdateError(err, "Pembaruan gagal dipasang. Coba lagi."),
      });
      setProgress(null);
    }
  };

  const available = state.kind === "available" ? state.update : null;
  const releaseDate = formatDate(available?.date);
  const notes = available?.body?.trim();

  return (
    <section className="card card-pad update-card">
      <div className="update-head">
        <div className="update-icon" aria-hidden="true">
          <IconDownload size={19} />
        </div>
        <div className="update-heading">
          <h3 className="section-title">Pembaruan Aplikasi</h3>
          <p className="card-subtitle">
            Versi terpasang <strong>v{version}</strong>. Periksa dan pasang pembaruan langsung dari aplikasi.
          </p>
        </div>
        <span
          className={`badge ${
            state.kind === "available"
              ? "badge-brand"
              : state.kind === "current"
                ? "badge-success"
                : state.kind === "error"
                  ? "badge-danger"
                  : "badge-neutral"
          }`}
        >
          {installing
            ? "Memasang"
            : state.kind === "checking"
              ? "Memeriksa"
              : state.kind === "available"
                ? "Tersedia"
                : state.kind === "current"
                  ? "Terbaru"
                  : "Gagal"}
        </span>
      </div>

      {state.kind === "checking" ? (
        <div className="update-status">
          <span className="spinner" aria-hidden="true" />
          <span>Menghubungi server pembaruan...</span>
        </div>
      ) : null}

      {state.kind === "current" ? (
        <div className="update-status update-status-ok">
          <IconCheck size={16} />
          <span>Aplikasi sudah menggunakan versi terbaru.</span>
        </div>
      ) : null}

      {state.kind === "error" ? (
        <div className="update-status update-status-error" role="alert">
          <span>{state.message}</span>
        </div>
      ) : null}

      {available ? (
        <div className="update-release">
          <div className="update-version-row">
            <div>
              <span className="update-label">Versi baru tersedia</span>
              <strong className="update-version">v{available.version}</strong>
            </div>
            {releaseDate ? <span className="small muted">Dirilis {releaseDate}</span> : null}
          </div>
          {notes ? (
            <div className="update-notes">
              <span className="update-label">Catatan rilis</span>
              <p>{notes}</p>
            </div>
          ) : null}
        </div>
      ) : null}

      {installing ? (
        <div className="update-progress-wrap" aria-live="polite">
          <div className="update-progress-label">
            <span>{progress?.phase === "installing" ? "Memasang pembaruan..." : "Mengunduh pembaruan..."}</span>
            <span>{progress?.percent != null ? `${progress.percent}%` : ""}</span>
          </div>
          <div
            className={`update-progress ${progress?.percent == null ? "indeterminate" : ""}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress?.percent ?? undefined}
          >
            <span style={progress?.percent != null ? { width: `${progress.percent}%` } : undefined} />
          </div>
          <p className="small muted update-progress-note">
            Jangan tutup aplikasi. Aplikasi akan dimulai ulang otomatis setelah pembaruan terpasang.
          </p>
        </div>
      ) : null}

      <div className="update-actions">
        <button type="button" className="btn btn-secondary" onClick={() => void check()} disabled={installing || state.kind === "checking"}>
          {state.kind === "checking" ? <span className="spinner" /> : <IconRefresh size={15} />}
          {state.kind === "checking" ? "Memeriksa..." : "Cek Pembaruan"}
        </button>
        {available ? (
          <button type="button" className="btn btn-primary" onClick={() => void install()} disabled={installing}>
            <IconDownload size={15} />
            {installing ? "Memasang..." : "Perbarui Sekarang"}
          </button>
        ) : null}
      </div>
    </section>
  );
}
