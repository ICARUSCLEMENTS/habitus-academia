import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import styles from "./Toast.module.css";
import { cn } from "@/utils/cn";

const ToastContext = createContext(null);
const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };
const EXIT_MS = 200;

/**
 * Notificações temporárias. Entram com mola, saem deslizando, pausam ao passar o mouse
 * e são anunciadas por leitores de tela (role="status" / "alert").
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, state: "closed" } : t)));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), EXIT_MS);
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const show = useCallback(
    (type, title, opts = {}) => {
      const id = Math.random().toString(36).slice(2);
      const duration = opts.duration ?? (type === "error" ? 6000 : 3800);
      setToasts((list) => [...list.slice(-3), { id, type, title, description: opts.description, action: opts.action, duration, state: "open" }]);
      timers.current.set(id, setTimeout(() => dismiss(id), duration));
      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);

  const api = useMemo(
    () => ({
      success: (title, opts) => show("success", title, opts),
      error: (title, opts) => show("error", title, opts),
      info: (title, opts) => show("info", title, opts),
      dismiss,
    }),
    [show, dismiss],
  );

  const pause = (id) => clearTimeout(timers.current.get(id));
  const resume = (t) => timers.current.set(t.id, setTimeout(() => dismiss(t.id), 2000));

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className={styles.region} aria-label="Notificações">
          {toasts.map((t) => {
            const Icon = ICONS[t.type];
            return (
              <div
                key={t.id}
                role={t.type === "error" ? "alert" : "status"}
                aria-live={t.type === "error" ? "assertive" : "polite"}
                data-state={t.state}
                className={cn(styles.toast, styles[t.type])}
                onMouseEnter={() => pause(t.id)}
                onMouseLeave={() => resume(t)}
              >
                <Icon className={styles.icon} aria-hidden="true" />
                <div className={styles.text}>
                  <p className={styles.title}>{t.title}</p>
                  {t.description && <p className={styles.desc}>{t.description}</p>}
                </div>
                {t.action && (
                  <button
                    type="button"
                    className={styles.action}
                    onClick={() => {
                      t.action.onClick();
                      dismiss(t.id);
                    }}
                  >
                    {t.action.label}
                  </button>
                )}
                <button type="button" className={styles.close} aria-label="Fechar notificação" onClick={() => dismiss(t.id)}>
                  <X />
                </button>
                <span className={styles.timer} style={{ animationDuration: `${t.duration}ms` }} aria-hidden="true" />
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast precisa estar dentro de <ToastProvider>");
  return ctx;
}
