import { useCallback, useEffect, useState } from "react";
import { authApi, type AuthStatus, type AuthUser } from "./auth";
import { databaseApi, type DatabaseStatus } from "./database";
import { humanError } from "./errors";
import logo from "./assets/logo.png";
import { LoginPage, SetupPage } from "./pages/AuthPages";
import { DatabaseSetupPage } from "./pages/DatabaseSetup";
import { ConnectingPage } from "./pages/ConnectingPage";
import Dashboard from "./pages/Dashboard";
import "./App.css";
import "./theme.css";

function App() {
 const [status, setStatus] = useState<AuthStatus | null>(null);
 const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);
 const [loadError, setLoadError] = useState<string | null>(null);
 const [loading, setLoading] = useState(true);
 const [syncBusy, setSyncBusy] = useState(false);
 const [syncError, setSyncError] = useState<string | null>(null);

 const refreshStatus = useCallback(async () => {
  const [auth, database] = await Promise.all([authApi.status(), databaseApi.status()]);
  setStatus(auth);
  setDbStatus(database);
  setLoadError(null);
 }, []);

 const loadStatus = useCallback(() => {
  setLoading(true);
  setLoadError(null);
  refreshStatus()
   .catch((err) => setLoadError(humanError(err)))
   .finally(() => setLoading(false));
 }, [refreshStatus]);

 useEffect(() => {
  loadStatus();
 }, [loadStatus]);

 useEffect(() => {
  if (!status?.requiresSync) return;
  const timer = window.setInterval(() => { void refreshStatus().catch(() => undefined); }, 2500);
  return () => window.clearInterval(timer);
 }, [status?.requiresSync, refreshStatus]);

 const retrySync = async () => {
  setSyncBusy(true);
  setSyncError(null);
  try {
   // Event yang gagal saat pengambilan awal harus diputar ulang, bukan hanya sync biasa.
   setDbStatus(dbStatus?.sync.failed ? await databaseApi.retryFailed() : await databaseApi.syncNow());
   await refreshStatus();
  } catch (err) {
   setSyncError(humanError(err));
   setDbStatus(await databaseApi.status().catch(() => dbStatus));
  } finally {
   setSyncBusy(false);
  }
 };

 const useLocal = async () => {
  setSyncBusy(true);
  setSyncError(null);
  try {
   await databaseApi.save({ mode: "local" });
   await refreshStatus();
  } catch (err) {
   setSyncError(humanError(err));
  } finally {
   setSyncBusy(false);
  }
 };

 if (loadError) {
  return (
   <main className="auth-screen">
    <div className="auth-shell">
     <section className="auth-card">
      <div className="auth-card-brand">
       <img className="brand-logo" src={logo} alt="" />
       <div>
        <strong>RIZKI MOTOR</strong>
        <span>Point of Sale · Bengkel</span>
       </div>
      </div>
      <div className="auth-card-head">
       <h1>Aplikasi gagal dimuat</h1>
       <p>{loadError}</p>
      </div>
      <button type="button" className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={loadStatus}>
       Coba lagi
      </button>
     </section>
    </div>
   </main>
  );
 }

 if (loading || !status || !dbStatus) {
  return (
   <main className="auth-screen">
    <div className="loading-row">
     <span className="spinner" aria-hidden="true" />
     <span>Menyiapkan aplikasi...</span>
    </div>
   </main>
  );
 }

 if (status.user) {
  const logout = async () => {
   await authApi.logout();
   setStatus({ needsSetup: false, requiresSync: false, user: null });
  };
  return (
   <Dashboard
    user={status.user}
    onLogout={logout}
    onUserChange={(user) => setStatus({ needsSetup: false, requiresSync: false, user })}
   />
  );
 }

 if (!dbStatus.configured && status.needsSetup) {
  return <DatabaseSetupPage onDone={loadStatus} />;
 }

 if (status.requiresSync && !status.user) {
  return (
   <ConnectingPage
    database={dbStatus}
    busy={syncBusy}
    error={syncError}
    onRetry={() => void retrySync()}
    onLocal={() => void useLocal()}
   />
  );
 }

 const onLoggedIn = (user: AuthUser) => setStatus({ needsSetup: false, requiresSync: false, user });
 return status.needsSetup ? (
  <SetupPage onDone={onLoggedIn} />
 ) : (
  <LoginPage onDone={onLoggedIn} />
 );
}

export default App;
