import { useState, type FormEvent, type ReactNode } from "react";
import { authApi, type AuthUser } from "../auth";
import { IconCheck } from "../icons";

type Props = { onDone: (user: AuthUser) => void };

function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-screen">
      <div className="auth-shell">
        <aside className="auth-brand">
          <div className="auth-brand-head">
            <div className="brand-mark" aria-hidden="true">RM</div>
            <div>
              <strong>RIZKI MOTOR</strong>
              <span>Point of Sale · Bengkel</span>
            </div>
          </div>

          <div className="auth-brand-body">
            <p className="auth-kicker">Jualan, stok, dan pelanggan</p>
            <h2>Suku cadang rapi,<br />kasir lebih cepat.</h2>
            <p>
              Satu tempat untuk mencatat penjualan, memantau stok, dan mencetak struk
              — tetap berjalan tanpa koneksi internet.
            </p>
          </div>

          <ul className="auth-points">
            <li><IconCheck size={13} /> Stok &amp; harga reseller</li>
            <li><IconCheck size={13} /> Struk printer thermal</li>
            <li><IconCheck size={13} /> Data tersimpan di perangkat</li>
          </ul>

          <div className="auth-brand-foot">
            <span className="auth-status-dot" aria-hidden="true" />
            Siap melayani pelanggan
          </div>
        </aside>

        <section className="auth-card">
          <div className="auth-card-head">
            <p className="auth-card-kicker">Rizki Motor</p>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </section>
      </div>
    </main>
  );
}

export function SetupPage({ onDone }: Props) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    setBusy(true);
    try {
      onDone(await authApi.setupOwner(name, username, password));
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Buat akun Owner"
      subtitle="Langkah pertama. Akun Owner dapat membuat akun Admin dan Pegawai."
    >
      <form className="stack" onSubmit={submit}>
        <label>
          Nama lengkap
          <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </label>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
        </label>
        <div className="auth-grid">
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
          </label>
          <label>
            Ulangi password
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} autoComplete="new-password" />
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Menyimpan..." : "Buat akun Owner"}
        </button>
      </form>
    </AuthCard>
  );
}

export function LoginPage({ onDone }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      onDone(await authApi.login(username, password));
    } catch (err) {
      setError(String(err));
      setPassword("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Masuk ke kasir" subtitle="Gunakan akun yang diberikan Owner toko.">
      <form className="stack" onSubmit={submit}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus autoComplete="username" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Memeriksa..." : "Masuk"}
        </button>
      </form>
    </AuthCard>
  );
}
