import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ToastProvider } from "./ui";

const bootstrap = async () => {
  if (import.meta.env.DEV && !("__TAURI_INTERNALS__" in window)) {
    await import("./devMock");
  }

  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <ToastProvider>
        <App />
      </ToastProvider>
    </React.StrictMode>,
  );
};

void bootstrap();