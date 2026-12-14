import { cloneElement, forwardRef, isValidElement, useId, useState } from "react";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { IconButton } from "./Button";
import styles from "./Field.module.css";
import { cn } from "@/utils/cn";

/**
 * Envolve um controle com rótulo, marcador de obrigatório, dica e mensagem de erro,
 * ligando tudo por id/aria-describedby (leitores de tela anunciam o erro junto do campo).
 */
export function Field({ label, required, hint, error, id: idProp, name, className, children, counter }) {
  const auto = useId();
  const id = idProp ?? (name ? `field-${name}` : `field-${auto}`);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        "aria-invalid": error ? "true" : undefined,
        "aria-describedby": describedBy,
        "aria-required": required || undefined,
      })
    : children;
  return (
    <div className={cn(styles.field, className)}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {control}
      {counter}
      {hint && !error && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          <CircleAlert aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ icon: Icon, className, ...rest }, ref) {
  if (!Icon) return <input ref={ref} className={cn(styles.input, className)} {...rest} />;
  return (
    <div className={styles.withIcon}>
      <Icon className={styles.leadingIcon} aria-hidden="true" />
      <input ref={ref} className={cn(styles.input, className)} {...rest} />
    </div>
  );
});

export const TextArea = forwardRef(function TextArea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(styles.input, className)} {...rest} />;
});

/** Campo de senha com botão de mostrar/ocultar. */
export const PasswordInput = forwardRef(function PasswordInput({ className, ...rest }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.withTrailing}>
      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className={cn(styles.input, className)}
        {...rest}
      />
      <span className={styles.trailing}>
        <IconButton size="sm" ghost label={visible ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
          {visible ? <EyeOff /> : <Eye />}
        </IconButton>
      </span>
    </div>
  );
});

export function CharCounter({ value = "", max }) {
  const n = value.length;
  return (
    <span className={styles.counter} aria-live="polite" style={n > max ? { color: "var(--c-danger)" } : undefined}>
      {n}/{max}
    </span>
  );
}

const STRENGTH_COLORS = ["var(--c-danger)", "var(--c-danger)", "var(--c-warning)", "var(--c-success)", "var(--c-success)"];

/** Indicador visual + textual da força da senha. */
export function StrengthMeter({ score, label }) {
  return (
    <div>
      <div className={styles.strength} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={i < score ? { background: STRENGTH_COLORS[score] } : undefined} />
        ))}
      </div>
      <p className={styles.hint} style={{ marginTop: "0.35rem" }} aria-live="polite">
        Força da senha: <strong style={{ color: STRENGTH_COLORS[score] }}>{label}</strong>
      </p>
    </div>
  );
}

export { styles as fieldStyles };
