import { useEffect, useState } from "react";
import { authApi } from "../auth";
import { IconPrint, IconSettings } from "../icons";
import { PAPER_LABEL, settingsApi, type Settings } from "../settings";
import { useToast } from "../ui";

export default function SettingsPage() {
  const toast = useToast();
  const [form, setForm] = useState<Settings | null>(null);
  const [printers, setPrinters] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    settingsApi
      .get()
      .then(setForm)
      .catch((err) => setError(String(err)));
    settingsApi.listPrinters().then(setPrinters).catch(() => setPrinters([]));
  }, []);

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
      setError(String(err));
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
      toast("error", String(err));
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
      toast("error", String(err));
    } finally {
      setPasswordBusy(false);
    }
  }

  if (!form) {
    return (
      <div className="page">
        <header className="page-head"><div><h1>Pengaturan</h1></div></header>
        {error ? <p className="error">{error}</p> : <div className="loading-row"><span className="spinner" /> Memuat...</div>}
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

        <section className="card card-pad">
          <h3 className="section-title" style={{ marginBottom: "0.7rem" }}><IconPrint size={14} /> Printer Thermal</h3>
          <div className="stack">
            <div className="filter-pills" style={{ alignSelf: "flex-start" }} role="group" aria-label="Mode printer">
              <button type="button" className={form.printerMode === "windows" ? "active" : ""} onClick={() => update("printerMode", "windows")}>
                Printer Windows
              </button>
              <button type="button" className={form.printerMode === "network" ? "active" : ""} onClick={() => update("printerMode", "network")}>
                Printer Jaringan (IP)
              </button>
            </div>

            {form.printerMode === "windows" ? (
              <label className="field" style={{ maxWidth: 420 }}>
                <span>Nama printer</span>
                {printers.length > 0 ? (
                  <select className="select" value={form.printerName} onChange={(event) => update("printerName", event.target.value)}>
                    <option value="">— Pilih printer —</option>
                    {printers.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      className="input"
                      value={form.printerName}
                      onChange={(event) => update("printerName", event.target.value)}
                      placeholder="mis. EPSON TM-T82"
                    />
                    <span className="field-help">Belum ada printer terdeteksi. Ketik nama printer sesuai Windows.</span>
                  </>
                )}
              </label>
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
      </div>
    </div>
  );
}