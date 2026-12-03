import { useCallback, useEffect, useState } from "react";
import { authApi, type AuthStatus, type AuthUser } from "./auth";
import { humanError } from "./errors";
import logo from "./assets/logo.png";
import { LoginPage, SetupPage } from "./pages/AuthPages";
import Dashboard from "./pages/Dashboard";
import "./App.css";
import "./theme.css";

function App() {
 const [status, setStatus] = useState<AuthStatus | null>(null);
 const [loadError, setLoadError] = useState<string | null>(null);
 const [loading, setLoading] = useState(true);

 const loadStatus = useCallback(() => {
  setLoading(true);
  setLoadError(null);
  authApi
   .status()
   .then(setStatus)
   .catch((err) => setLoadError(humanError(err)))
   .finally(() => setLoading(false));
 }, []);

 useEffect(() => {
  loadStatus();
 }, [loadStatus]);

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

 if (loading || !status) {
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
   setStatus({ needsSetup: false, user: null });
  };
  return (
   <Dashboard
    user={status.user}
    onLogout={logout}
    onUserChange={(user) => setStatus({ needsSetup: false, user })}
   />
  );
 }

 const onLoggedIn = (user: AuthUser) => setStatus({ needsSetup: false, user });
 return status.needsSetup ? (
  <SetupPage onDone={onLoggedIn} />
 ) : (
  <LoginPage onDone={onLoggedIn} />
 );
}

export default App;
