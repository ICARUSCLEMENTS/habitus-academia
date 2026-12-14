import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Spinner } from "./Spinner";
import styles from "./Button.module.css";
import { cn } from "@/utils/cn";

/**
 * Botão padrão. Variantes: primary, secondary, glass, outline, ghost, danger, dangerGhost.
 * Tamanhos: sm, md, lg, xl. Com `to` vira link (react-router). `loading` mostra o indicador
 * e bloqueia novos cliques.
 */
export const Button = forwardRef(function Button(
  { variant = "primary", size = "md", block, loading, disabled, to, className, children, type = "button", ...rest },
  ref,
) {
  const classes = cn(styles.btn, styles[variant], size !== "md" && styles[size], block && styles.block, loading && styles.loading, className);
  const content = (
    <>
      <span className={styles.label}>{children}</span>
      {loading && (
        <span className={styles.spinner}>
          <Spinner size={18} label="Processando" />
        </span>
      )}
    </>
  );
  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} aria-disabled={disabled || undefined} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button ref={ref} type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});

/** Botão redondo só com ícone. `label` é obrigatório (acessibilidade). */
export const IconButton = forwardRef(function IconButton({ label, size = "md", ghost, dot, className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(styles.icon, size === "sm" && styles.iconSm, ghost && styles.iconGhost, className)}
      {...rest}
    >
      {children}
      {dot && <span className={styles.dot} aria-hidden="true" />}
    </button>
  );
});
