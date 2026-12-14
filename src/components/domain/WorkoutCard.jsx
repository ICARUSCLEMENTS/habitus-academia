import { Clock, Dumbbell } from "lucide-react";
import { resolveImage } from "@/assets/media";
import { Badge, Card } from "@/components/ui";
import { WEEK_NAMES } from "@/domain/dates";
import { MINUTES_PER_EXERCISE } from "@/domain/workouts";
import styles from "./WorkoutCard.module.css";
import { cn } from "@/utils/cn";

/** Cartão de treino (lista de treinos, painel do aluno e ficha do aluno no professor). */
export function WorkoutCard({ treino, to, onClick, isToday, active, compact, style }) {
  const n = treino.exercicios?.length ?? treino.totalExercicios ?? 0;
  const days = (treino.dias ?? []).map((d) => WEEK_NAMES[d].slice(0, 3)).join(" · ");
  return (
    <Card to={to} onClick={onClick} flush className={cn(styles.card, compact && styles.compact, active && styles.active)} style={style} aria-current={active ? "true" : undefined}>
      <div className={styles.media}>
        <img src={resolveImage(treino.capa)} alt="" loading="lazy" />
        <span className={styles.letter} aria-hidden="true">
          {treino.letra}
        </span>
      </div>
      <div className={styles.body}>
        <div className={styles.badges}>
          {isToday && <Badge tone="primary">Hoje</Badge>}
          {treino.personalizado && <Badge tone="soft">Personalizado</Badge>}
        </div>
        <h3 className={styles.title}>{treino.nome}</h3>
        <p className={styles.groups}>{treino.grupos.join(" · ")}</p>
        <p className={styles.meta}>
          <span>
            <Dumbbell aria-hidden="true" /> {n} {n === 1 ? "exercício" : "exercícios"}
          </span>
          <span>
            <Clock aria-hidden="true" /> ~{n * MINUTES_PER_EXERCISE} min
          </span>
        </p>
        {!compact && <p className={styles.days}>{days ? `Agenda: ${days}` : "Fora da agenda semanal"}</p>}
      </div>
    </Card>
  );
}
