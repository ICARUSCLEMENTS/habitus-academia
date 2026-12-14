import { Dumbbell } from "lucide-react";
import styles from "./Brand.module.css";
import { cn } from "@/utils/cn";

/** Logotipo textual "HABITUS" com o ícone da academia. */
export function Brand({ size = "md", compact, className }) {
  return (
    <span className={cn(styles.brand, styles[size], className)}>
      <span className={styles.mark} aria-hidden="true">
        <Dumbbell />
      </span>
      {!compact && (
        <span className={styles.text}>
          HABITUS
          <span className="sr-only"> Academia</span>
        </span>
      )}
      {compact && <span className="sr-only">Habitus Academia</span>}
    </span>
  );
}
