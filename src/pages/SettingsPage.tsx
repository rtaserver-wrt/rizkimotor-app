import { useCallback, useEffect, useState } from "react";
import { authApi, type AuthUser } from "../auth";
import { IconAlert, IconCheck, IconPrint, IconRefresh, IconSettings, IconTrash } from "../icons";
import { PAPER_LABEL, settingsApi, type PrinterInfo, type Settings } from "../settings";
import { humanError } from "../errors";
import { reportsApi } from "../reports";
import { isMobilePlatform } from "../platform";
import { ErrorState, Modal, useToast } from "../ui";
import UpdateSection from "./UpdateSection";
import DatabaseSettingsSection from "./DatabaseSettings";

type DetectState =
  | { kind: "idle" }
  | { kind: "scanning" }
  | { kind: "done"; at: string }
  | { kind: "error"; message: string };

function formatClock(date: Date) {
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function PrinterDetectPanel({
  printers,
  status,
  selected,
  detecting,
  onDetect,
  onSelect,
}: {
  printers: PrinterInfo[];
  status: DetectState;
  selected: string;
  detecting: boolean;
  onDetect: () => void;
  onSelect: (name: string) => void;
}) {
  return (
    <div className={`printer-detect ${status.kind === "error" ? "has-error" : ""}`}>
      <div className="printer-detect-head">
        <div>
          <p className="printer-detect-title">
            Printer terdeteksi
            <span className={`detect-count ${printers.length > 0 ? "ok" : ""}`}>{printers.length}</span>
          </p>
          <p className="printer-detect-note">
            {status.kind === "scanning"
              ? "Memindai printer yang terpasang di Windows..."
              : status.kind === "error"
                ? status.message
                : status.kind === "done"
                  ? `Diperbarui pukul ${status.at} · printer bawaan Windows ditandai Default.`
                  : "Daftar printer yang terpasang di Windows, termasuk printer jaringan yang sudah ditambahkan."}
          </p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDetect} disabled={detecting}>
          <IconRefresh size={14} /> Deteksi ulang
        </button>
      </div>

      {status.kind === "scanning" ? (
        <div className="loading-row"><span className="spinner" /> Memindai printer...</div>
      ) : printers.length === 0 ? (
        <div className="printer-empty">
          <p>Belum ada printer terdeteksi.</p>
          <p className="small muted">
            Pasang printer di Windows, pastikan layanan Print Spooler berjalan, lalu tekan Deteksi ulang.
          </p>
        </div>
      ) : (
        <ul className="printer-list">
          {printers.map((printer) => {
            const active = selected.trim() === printer.name;
            return (
              <li key={printer.name}>
                <button
                  type="button"
                  className={`printer-item ${active ? "active" : ""}`}
                  onClick={() => onSelect(printer.name)}
                  aria-pressed={active}
                >
                  <span className="printer-item-icon"><IconPrint size={15} /></span>
                  <span className="printer-item-body">
                    <strong>{printer.name}</strong>
                    <span>{printer.isDefault ? "Printer default Windows" : "Printer terpasang"}</span>
                  </span>
                  {printer.isDefault ? <span className="printer-badge">Default</span> : null}
                  <span className="printer-item-check">{active ? <IconCheck size={14} /> : null}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function SettingsPage({ user }: { user: AuthUser }) {
  const toast = useToast();
  const mobile = isMobilePlatform();
  const [form, setForm] = useState<Settings | null>(null);
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [detectStatus, setDetectStatus] = useState<DetectState>({ kind: "idle" });
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  async function detectPrinters() {
    setDetecting(true);
    setDetectStatus({ kind: "scanning" });
    try {
      const found = await settingsApi.listPrinters();
      setPrinters(found);
      setDetectStatus({ kind: "done", at: formatClock(new Date()) });
      setForm((prev) => {
        if (!prev || prev.printerMode !== "windows" || prev.printerName.trim()) return prev;
        const preferred = found.find((printer) => printer.isDefault) ?? found[0];
        return preferred ? { ...prev, printerName: preferred.name } : prev;
      });
    } catch (err) {
      setPrinters([]);
      setDetectStatus({ kind: "error", message: humanError(err) });
    } finally {
      setDetecting(false);
    }
  }

  const load = useCallback(() => {
    setError(null);
    settingsApi
      .get()
      .then(setForm)
      .catch((err) => setError(humanError(err)));
  }, []);

  useEffect(() => {
    load();
    if (!isMobilePlatform()) void detectPrinters();
  }, [load]);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    if (!form) return;
    setError(null);
    setBusy(true);
    try {
      const saved = await settingsApi.save(form);
      setForm(saved);
      toast("success", "Pengaturan disimpan.");
    } catch (err) {
      setError(humanError(err));
    } finally {
      setBusy(false);
    }
  }

  async function testPrint() {
    setError(null);
    setBusy(true);
    try {
      if (form) setForm(await settingsApi.save(form));
      toast("success", await settingsApi.testPrint());
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    if (newPassword.length < 6) return toast("error", "Password baru minimal 6 karakter.");
    if (newPassword !== confirmPassword) return toast("error", "Konfirmasi password tidak sama.");
    setPasswordBusy(true);
    try {
      await authApi.changeMyPassword(oldPassword, newPassword);
      toast("success", "Password berhasil diubah.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setPasswordBusy(false);
    }
  }

  async function resetSalesHistory() {
    if (resetText.trim().toUpperCase() !== "RESET") return;
    setResetBusy(true);
    try {
      const outcome = await reportsApi.resetSalesHistory();
      toast(
        "success",
        `Riwayat direset: ${outcome.sales} transaksi, ${outcome.items} item, ${outcome.debts} catatan utang dihapus.`,
      );
      setResetOpen(false);
      setResetText("");
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setResetBusy(false);
    }
  }

  if (!form) {
    return (
      <div className="page">
        <header className="page-head"><div><h1>Pengaturan</h1></div></header>
        {error ? (
          <section className="card">
            <ErrorState title="Pengaturan gagal dimuat" description={error} onRetry={load} />
          </section>
        ) : (
          <div className="loading-row"><span className="spinner" /> Memuat...</div>
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Pengaturan</h1>
          <p>Informasi toko, printer thermal, dan keamanan akun.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </header>

      {error ? <p className="error" style={{ marginBottom: "0.7rem" }} role="alert">{error}</p> : null}

      <div className="stack" style={{ gap: "0.8rem" }}>
        <section className="card card-pad">
          <h3 className="section-title" style={{ marginBottom: "0.7rem" }}><IconSettings size={14} /> Informasi Toko</h3>
          <div className="form-grid">
            <label className="field">
              <span>Nama toko</span>
              <input className="input" value={form.storeName} onChange={(event) => update("storeName", event.target.value)} />
            </label>
            <label className="field">
              <span>Telepon</span>
              <input className="input" value={form.storePhone} onChange={(event) => update("storePhone", event.target.value)} />
            </label>
            <label className="field span-2">
              <span>Alamat</span>
              <input className="input" value={form.storeAddress} onChange={(event) => update("storeAddress", event.target.value)} />
            </label>
            <label className="field span-2">
              <span>Ucapan penutup struk</span>
              <input className="input" value={form.receiptFooter} onChange={(event) => update("receiptFooter", event.target.value)} />
            </label>
          </div>
        </section>

        <DatabaseSettingsSection isOwner={user.role === "owner"} />

        <section className="card card-pad">
          <h3 className="section-title" style={{ marginBottom: "0.7rem" }}><IconPrint size={14} /> Printer Thermal</h3>
          <div className="stack">
            <div className="filter-pills" style={{ alignSelf: "flex-start" }} role="group" aria-label="Mode printer">
              {!mobile ? (
                <button type="button" className={form.printerMode === "windows" ? "active" : ""} onClick={() => update("printerMode", "windows")}>
                  Printer Windows
                </button>
              ) : null}
              <button type="button" className={form.printerMode === "network" ? "active" : ""} onClick={() => update("printerMode", "network")}>
                Printer Jaringan (IP)
              </button>
            </div>

            {form.printerMode === "windows" && !mobile ? (
                <>
              <div className="field" style={{ maxWidth: 420 }}>
                <label className="label" htmlFor="printer-name">Nama printer</label>
                <div className="field-inline">
                  <select
                    id="printer-name"
                    className="select"
                    value={form.printerName}
                    onChange={(event) => update("printerName", event.target.value)}
                  >
                    <option value="">{printers.length > 0 ? "Pilih printer" : "Belum ada printer terdeteksi"}</option>
                    {form.printerName && !printers.some((printer) => printer.name === form.printerName) ? (
                      <option value={form.printerName}>{form.printerName} (tidak terdeteksi)</option>
                    ) : null}
                    {printers.map((printer) => (
                      <option key={printer.name} value={printer.name}>
                        {printer.isDefault ? `${printer.name} (default)` : printer.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={detectPrinters}
                    disabled={detecting}
                    title="Deteksi ulang printer terpasang"
                  >
                    {detecting ? <span className="spinner" /> : <IconRefresh size={15} />}
                    Deteksi
                  </button>
                </div>
                <span className="field-help">Pilih dari daftar printer yang terpasang di Windows.</span>
              </div>

              <PrinterDetectPanel
                printers={printers}
                status={detectStatus}
                selected={form.printerName}
                detecting={detecting}
                onDetect={detectPrinters}
                onSelect={(name) => update("printerName", name)}
              />
                </>
              ) : (
              <div className="form-grid" style={{ maxWidth: 420 }}>
                <label className="field">
                  <span>Alamat IP printer</span>
                  <input className="input" value={form.printerIp} onChange={(event) => update("printerIp", event.target.value)} placeholder="192.168.1.100" />
                </label>
                <label className="field">
                  <span>Port</span>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={65535}
                    value={form.printerPort}
                    onChange={(event) => update("printerPort", Number(event.target.value))}
                  />
                </label>
              </div>
            )}

            <div className="form-grid">
              <label className="field">
                <span>Lebar kertas</span>
                <select className="select" value={form.paperWidth} onChange={(event) => update("paperWidth", Number(event.target.value))}>
                  {Object.entries(PAPER_LABEL).map(([width, label]) => (
                    <option key={width} value={Number(width)}>{label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="switch-row" style={{ maxWidth: 520 }}>
              <div>
                <strong style={{ fontSize: "0.78rem", display: "block" }}>Cetak struk otomatis</strong>
                <span className="small muted">Kirim struk ke printer segera setelah pembayaran.</span>
              </div>
              <button
                type="button"
                className={`switch ${form.autoPrint ? "on" : ""}`}
                onClick={() => update("autoPrint", !form.autoPrint)}
                aria-pressed={form.autoPrint}
                aria-label="Cetak struk otomatis"
            />
          </div>

          <div className="switch-row" style={{ maxWidth: 520 }}>
            <div>
              <strong style={{ fontSize: "0.78rem", display: "block" }}>Logo di struk</strong>
              <span className="small muted">Cetak logo Rizki Motor di bagian atas setiap struk.</span>
            </div>
            <button
              type="button"
              className={`switch ${form.receiptLogo ? "on" : ""}`}
              onClick={() => update("receiptLogo", !form.receiptLogo)}
              aria-pressed={form.receiptLogo}
              aria-label="Cetak logo di struk"
            />
          </div>

            <div className="row">
              <button type="button" className="btn btn-secondary" onClick={testPrint} disabled={busy}>
                <IconPrint size={15} /> Tes Cetak
              </button>
              <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>
                Simpan Pengaturan
              </button>
            </div>
          </div>
        </section>

        {!mobile ? <UpdateSection /> : null}

        <section className="card card-pad">
          <h3 className="section-title" style={{ marginBottom: "0.7rem" }}><IconSettings size={14} /> Keamanan Akun</h3>
          <div className="form-grid" style={{ maxWidth: 620 }}>
            <label className="field span-2">
              <span>Password saat ini</span>
              <input className="input" type="password" value={oldPassword} onChange={(event) => setOldPassword(event.target.value)} autoComplete="current-password" />
            </label>
            <label className="field">
              <span>Password baru</span>
              <input className="input" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" />
            </label>
            <label className="field">
              <span>Ulangi password baru</span>
              <input className="input" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
            </label>
            <div className="span-2 form-actions">
              <button type="button" className="btn btn-secondary" onClick={changePassword} disabled={passwordBusy}>
                {passwordBusy ? "Menyimpan..." : "Ubah Password"}
              </button>
            </div>
          </div>
        </section>

        {user.role === "owner" ? (
          <section className="card card-pad settings-danger">
            <div className="report-card-head">
              <div>
                <h3 className="section-title" style={{ marginBottom: "0.7rem" }}>
                  <IconTrash size={14} /> Riwayat Penjualan
                </h3>
                <p className="card-subtitle">
                  Hapus seluruh riwayat transaksi untuk memulai pembukuan dari awal.
                </p>
              </div>
              <span className="badge badge-neutral">Khusus Owner</span>
            </div>
            <div className="settings-danger-row">
              <p className="small muted">
                Reset akan menghapus transaksi, rincian item, dan catatan utang yang sudah lunas.
                Stok produk, harga, pelanggan, dan pengguna tidak berubah.
              </p>
              <button type="button" className="btn btn-danger" onClick={() => setResetOpen(true)}>
                <IconTrash size={15} /> Reset Riwayat
              </button>
            </div>
          </section>
        ) : null}
      </div>

      <Modal
        open={resetOpen}
        title="Reset Riwayat Penjualan"
        subtitle="Tindakan ini permanen dan tidak bisa dibatalkan."
        onClose={() => {
          if (resetBusy) return;
          setResetOpen(false);
          setResetText("");
        }}
      >
        <div className="stack">
          <div className="reset-warning">
            <IconAlert size={18} />
            <div>
              <strong>Semua transaksi akan dihapus</strong>
              <p>
                Laporan penjualan, daftar transaksi, dan riwayat item akan kosong setelah reset.
                Pastikan laporan penting sudah diekspor atau dicetak terlebih dahulu.
              </p>
            </div>
          </div>
          <ul className="reset-list">
            <li>Transaksi penjualan dan rincian item dihapus.</li>
            <li>Catatan utang yang sudah lunas ikut dihapus.</li>
            <li>Reset ditolak selama masih ada utang belum lunas.</li>
            <li>Stok, harga produk, pelanggan, dan pengguna tetap aman.</li>
          </ul>
          <label className="field">
            <span>Ketik RESET untuk melanjutkan</span>
            <input
              className="input"
              value={resetText}
              onChange={(event) => setResetText(event.target.value)}
              placeholder="RESET"
              autoComplete="off"
              autoFocus
            />
          </label>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setResetOpen(false);
                setResetText("");
              }}
              disabled={resetBusy}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => void resetSalesHistory()}
              disabled={resetBusy || resetText.trim().toUpperCase() !== "RESET"}
            >
              {resetBusy ? "Menghapus..." : "Hapus Riwayat Permanen"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}