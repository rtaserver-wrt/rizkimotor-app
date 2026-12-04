import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isTauri } from "@tauri-apps/api/core";
import type { Update } from "@tauri-apps/plugin-updater";
import { humanUpdateError } from "./errors";
import {
  checkForUpdate,
  currentAppVersion,
  installUpdate,
  type UpdateProgress,
} from "./updater";

export type UpdatePhase =
  | "idle"
  | "checking"
  | "current"
  | "available"
  | "installing"
  | "error";

type CheckOptions = { openDialog?: boolean };

type UpdateContextValue = {
  currentVersion: string;
  phase: UpdatePhase;
  update: Update | null;
  progress: UpdateProgress | null;
  error: string | null;
  dialogOpen: boolean;
  check: (options?: CheckOptions) => Promise<Update | null>;
  install: () => Promise<void>;
  dismiss: () => void;
};

const UpdateContext = createContext<UpdateContextValue | null>(null);

export function UpdateProvider({ children }: { children: ReactNode }) {
  const [currentVersion, setCurrentVersion] = useState("—");
  const [phase, setPhase] = useState<UpdatePhase>("idle");
  const [update, setUpdate] = useState<Update | null>(null);
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const mountedRef = useRef(true);
  const installingRef = useRef(false);
  const updateRef = useRef<Update | null>(null);
  const checkSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const current = updateRef.current;
      updateRef.current = null;
      void current?.close().catch(() => undefined);
    };
  }, []);

  const check = useCallback(async (options: CheckOptions = {}) => {
    if (installingRef.current) return null;

    const seq = ++checkSeqRef.current;
    const previous = updateRef.current;
    updateRef.current = null;
    setUpdate(null);
    setProgress(null);
    setError(null);

    if (previous) await previous.close().catch(() => undefined);

    if (!isTauri()) {
      if (mountedRef.current && seq === checkSeqRef.current) {
        setPhase("error");
        setError("Pemeriksaan pembaruan hanya tersedia di aplikasi desktop.");
      }
      return null;
    }

    setPhase("checking");
    try {
      const found = await checkForUpdate();
      if (seq !== checkSeqRef.current || !mountedRef.current) {
        if (found) await found.close().catch(() => undefined);
        return null;
      }

      updateRef.current = found;
      setUpdate(found);
      setPhase(found ? "available" : "current");
      if (found && options.openDialog) setDialogOpen(true);
      return found;
    } catch (err) {
      if (seq === checkSeqRef.current && mountedRef.current) {
        setPhase("error");
        setError(humanUpdateError(err));
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    currentAppVersion()
      .then((value) => {
        if (!cancelled) setCurrentVersion(value);
      })
      .catch(() => undefined);

    if (!isTauri()) {
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setTimeout(() => {
      if (!cancelled) void check({ openDialog: true });
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [check]);

  const install = useCallback(async () => {
    const target = updateRef.current;
    if (!target || installingRef.current) return;

    installingRef.current = true;
    setError(null);
    setProgress({ phase: "downloading", downloaded: 0 });
    setPhase("installing");

    try {
      await installUpdate(target, (next) => {
        if (mountedRef.current) setProgress(next);
      });
    } catch (err) {
      updateRef.current = null;
      if (!mountedRef.current) return;
      setUpdate(null);
      setProgress(null);
      setPhase("error");
      setError(humanUpdateError(err, "Pembaruan gagal dipasang. Coba lagi."));
    } finally {
      installingRef.current = false;
    }
  }, []);

  const dismiss = useCallback(() => {
    if (!installingRef.current) setDialogOpen(false);
  }, []);

  const value = useMemo<UpdateContextValue>(
    () => ({
      currentVersion,
      phase,
      update,
      progress,
      error,
      dialogOpen,
      check,
      install,
      dismiss,
    }),
    [currentVersion, phase, update, progress, error, dialogOpen, check, install, dismiss],
  );

  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>;
}

export function useUpdate() {
  const context = useContext(UpdateContext);
  if (!context) throw new Error("useUpdate harus dipakai di dalam UpdateProvider.");
  return context;
}
