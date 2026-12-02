import { useEffect, useState } from "react";
import { authApi, type AuthStatus, type AuthUser } from "./auth";
import { LoginPage, SetupPage } from "./pages/AuthPages";
import Dashboard from "./pages/Dashboard";
import "./App.css";
import "./theme.css";

function App() {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    authApi.status().then(setStatus).catch((err) => setLoadError(String(err)));
  }, []);

  if (loadError) {
    return <main className="auth-screen"><p className="error">{loadError}</p></main>;
  }
  if (!status) {
    return <main className="auth-screen"><p className="muted">Memuat...</p></main>;
  }
  if (status.user) {
    const logout = async () => {
      await authApi.logout();
      setStatus({ needsSetup: false, user: null });
    };
    return <Dashboard user={status.user} onLogout={logout} />;
  }

  const onLoggedIn = (user: AuthUser) => setStatus({ needsSetup: false, user });
  return status.needsSetup ? (
    <SetupPage onDone={onLoggedIn} />
  ) : (
    <LoginPage onDone={onLoggedIn} />
  );
}

export default App;
