import styles from "./Spinner.module.css";
import { cn } from "@/utils/cn";

/** Indicador de carregamento circular. `label` é lido por leitores de tela. */
export function Spinner({ size = 20, label = "Carregando", className }) {
  return (
    <span role="status" className={cn(styles.wrap, className)}>
      <span className={styles.spinner} style={{ width: size, height: size }} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
