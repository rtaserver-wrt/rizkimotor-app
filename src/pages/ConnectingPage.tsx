import type { DatabaseStatus } from "../database";
import logo from "../assets/logo.png";

type Props = {
 database: DatabaseStatus;
 busy: boolean;
 error: string | null;
 onRetry: () => void;
 onLocal: () => void;
};

export function ConnectingPage({ database, busy, error, onRetry, onLocal }: Props) {
 return (
  <main className="auth-screen">
   <section className="auth-card wide">
    <div className="auth-card-brand">
     <img className="brand-logo" src={logo} alt="" />
     <div>
      <strong>RIZKI MOTOR</strong>
      <span>Point of Sale · Bengkel</span>
     </div>
    </div>
    <div className="auth-card-head">
     <span className="step-chip">Menyambungkan</span>
     <h1>{database.joined ? "Mengambil data toko" : "Menyiapkan toko online"}</h1>
     <p>{database.joined
       ? "Perangkat ini belum punya akun. Data pengguna dan transaksi sedang diambil dari Supabase. Pastikan ID toko benar dan akun Owner sudah dibuat di perangkat pertama."
       : "Data awal perangkat ini sedang diunggah ke Supabase. Tunggu sampai sinkronisasi awal selesai, lalu buat akun Owner. Jika ingin bekerja offline, gunakan SQLite lokal."}</p>
    </div>
    <div className="db-connect-box">
     <div className="loading-row"><span className="spinner" /> {database.storeName || "Toko online"}</div>
     <p className="small muted mono">{database.storeId}</p>
     {database.sync.lastError ? <p className="small error">{database.sync.lastError}</p> : null}
     {error ? <p className="small error" role="alert">{error}</p> : null}
     {database.joined ? <p className="small muted">Perangkat ini bergabung ke toko yang sudah ada. ID toko tidak bisa diganti otomatis setelah data mulai diambil; jika ID salah, gunakan instalasi baru dengan ID yang benar. Jangan membuat Owner lokal di perangkat ini.</p> : null}
    </div>
    <div className="form-actions">
     {!database.joined ? <button type="button" className="btn btn-secondary" onClick={onLocal} disabled={busy}>Pakai SQLite lokal</button> : null}
     <button type="button" className="btn btn-primary" onClick={onRetry} disabled={busy}>{busy ? "Menyambungkan..." : "Coba lagi"}</button>
    </div>
   </section>
  </main>
 );
}
