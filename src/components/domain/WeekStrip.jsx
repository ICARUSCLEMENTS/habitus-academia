import { Check } from "lucide-react";
import { WEEK_LABELS, WEEK_NAMES } from "@/domain/dates";
import styles from "./WeekStrip.module.css";
import { cn } from "@/utils/cn";

/**
 * Semana atual: letra do treino programado em cada dia e marcação dos dias treinados.
 * @param agenda [7] ids de treino (ou null = descanso)
 * @param letters { treinoId: "A" }
 * @param trained Set de índices (0-6) com treino concluído
 */
export function WeekStrip({ agenda, letters, trained, today = new Date().getDay() }) {
  return (
    <ol className={styles.strip} aria-label="Semana de treinos">
      {agenda.map((id, i) => {
        const done = trained.has(i);
        const letter = id ? letters[id] : null;
        const desc = `${WEEK_NAMES[i]}: ${letter ? `Treino ${letter}` : "descanso"}${done ? ", concluído" : ""}${i === today ? " (hoje)" : ""}`;
        return (
          <li key={i} className={cn(styles.day, i === today && styles.today, done && styles.done)} style={{ "--i": i }} aria-label={desc}>
            <span className={styles.label} aria-hidden="true">
              {WEEK_LABELS[i]}
            </span>
            <span className={styles.dot} aria-hidden="true">
              {done ? <Check strokeWidth={3} /> : (letter ?? "–")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
