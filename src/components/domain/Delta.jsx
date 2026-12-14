import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { decimal } from "@/domain/format";
import styles from "./Delta.module.css";
import { cn } from "@/utils/cn";

/**
 * Variação entre duas medições, com seta e texto (não depende só da cor).
 * `lowerIsBetter` inverte a leitura de melhora (ex.: gordura, cintura).
 */
export function Delta({ current, previous, unit = "", lowerIsBetter = false, digits = 1 }) {
  if (previous === undefined || previous === null || current === undefined || current === null) return null;
  const diff = Math.round((current - previous) * 10 ** digits) / 10 ** digits;
  if (diff === 0) {
    return (
      <span className={cn(styles.delta, styles.same)}>
        <Minus aria-hidden="true" /> sem variação
      </span>
    );
  }
  const better = lowerIsBetter ? diff < 0 : diff > 0;
  const Icon = diff > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn(styles.delta, better ? styles.good : styles.bad)}>
      <Icon aria-hidden="true" />
      {diff > 0 ? "+" : "−"}
      {decimal(Math.abs(diff), digits)}
      {unit}
      <span className="sr-only">{better ? " (melhora)" : " (piora)"}</span>
    </span>
  );
}
