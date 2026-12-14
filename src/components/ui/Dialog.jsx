import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { CircleHelp, TriangleAlert, X } from "lucide-react";
import { useDevice } from "@/hooks/useDevice";
import { useFocusTrap, useScrollLock } from "@/hooks/useFocusTrap";
import { usePresence } from "@/hooks/usePresence";
import { Button, IconButton } from "./Button";
import styles from "./Dialog.module.css";
import { cn } from "@/utils/cn";

/**
 * Diálogo modal. No celular vira uma folha que sobe da base (perto do polegar);
 * no tablet/desktop aparece centralizado com zoom suave. Esc, clique fora e o botão X fecham.
 */
export function Dialog({ open, onClose, title, description, children, footer, size = "md", variant = "auto", flush, dismissible = true, labelledBy }) {
  const { isMobile } = useDevice();
  const { mounted, state } = usePresence(open, 260);
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  const sheet = variant === "sheet" || (variant === "auto" && isMobile);
  useFocusTrap(ref, open, dismissible ? onClose : undefined);
  useScrollLock(mounted);

  if (!mounted) return null;
  return createPortal(
    <>
      <div className={styles.backdrop} data-state={state} onClick={dismissible ? onClose : undefined} aria-hidden="true" />
      <div className={cn(styles.layer, sheet && styles.sheetLayer)}>
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy ?? (title ? titleId : undefined)}
          aria-describedby={description ? descId : undefined}
          data-state={state}
          tabIndex={-1}
          className={cn(styles.dialog, sheet ? styles.sheet : styles[size])}
        >
          {sheet && (
            <div className={styles.grabber} aria-hidden="true">
              <span />
            </div>
          )}
          {title && (
            <div className={styles.header}>
              <div>
                <h2 id={titleId} className={styles.title}>
                  {title}
                </h2>
                {description && (
                  <p id={descId} className={styles.description}>
                    {description}
                  </p>
                )}
              </div>
              {dismissible && (
                <IconButton size="sm" label="Fechar" onClick={onClose}>
                  <X />
                </IconButton>
              )}
            </div>
          )}
          <div className={cn(styles.body, flush && styles.flushBody)}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </div>
      </div>
    </>,
    document.body,
  );
}

/**
 * Confirmação para ações importantes ou destrutivas (prevenção de erros).
 * O botão de confirmação mostra carregamento e não aceita cliques repetidos.
 */
export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = "Confirmar", cancelLabel = "Voltar", danger, loading, children }) {
  const titleId = useId();
  const Icon = danger ? TriangleAlert : CircleHelp;
  return (
    <Dialog open={open} onClose={loading ? () => {} : onClose} size="sm" variant="center" labelledBy={titleId} dismissible={!loading}>
      <div className={styles.confirm}>
        <span className={cn(styles.confirmIcon, danger && styles.dangerIcon)} aria-hidden="true">
          <Icon />
        </span>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {description && <p className={styles.description}>{description}</p>}
        {children}
        <div className={styles.confirmActions}>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={loading} data-autofocus>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} size="lg" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** Gaveta lateral que desliza da esquerda (menu do celular). */
export function Drawer({ open, onClose, label, children }) {
  const { mounted, state } = usePresence(open, 260);
  const ref = useRef(null);
  useFocusTrap(ref, open, onClose);
  useScrollLock(mounted);
  if (!mounted) return null;
  return createPortal(
    <>
      <div className={styles.backdrop} data-state={state} onClick={onClose} aria-hidden="true" />
      <aside ref={ref} role="dialog" aria-modal="true" aria-label={label} data-state={state} tabIndex={-1} className={styles.drawer}>
        {children}
      </aside>
    </>,
    document.body,
  );
}
