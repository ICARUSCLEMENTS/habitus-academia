import { Dumbbell, Lightbulb, VideoOff } from "lucide-react";
import { resolveImage } from "@/assets/media";
import { Badge, Dialog, Row } from "@/components/ui";
import { weightsLabel } from "@/domain/workouts";
import styles from "./ExerciseDialog.module.css";

/** Detalhes de um exercício: imagem, prescrição, dicas de execução e equipamentos. */
export function ExerciseDialog({ exercise, onClose }) {
  const e = exercise;
  return (
    <Dialog open={!!e} onClose={onClose} title={e?.nome ?? ""} description={e?.grupoMuscular} size="lg">
      {e && (
        <div className={styles.wrap}>
          <div className={styles.media}>
            <img src={resolveImage(e.imagem)} alt={`Demonstração: ${e.nome}`} />
            {!e.videoUrl && (
              <span className={styles.noVideo}>
                <VideoOff aria-hidden="true" /> Vídeo de demonstração indisponível
              </span>
            )}
          </div>
          <div className={styles.info}>
            {e.series !== undefined && (
              <div className={styles.prescription}>
                <Row label="Séries" value={e.series} />
                <Row label="Repetições" value={e.repeticoes} />
                <Row label="Carga" value={weightsLabel(e)} />
                <Row label="Descanso" value={`${e.descansoSeg}s`} />
              </div>
            )}
            {e.descricao && <p className={styles.desc}>{e.descricao}</p>}
            {e.dicas?.length > 0 && (
              <section>
                <h3 className={styles.h}>
                  <Lightbulb aria-hidden="true" /> Dicas de execução
                </h3>
                <ul className={styles.tips}>
                  {e.dicas.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </section>
            )}
            {e.equipamentos?.length > 0 && (
              <section>
                <h3 className={styles.h}>
                  <Dumbbell aria-hidden="true" /> Equipamentos
                </h3>
                <div className={styles.equip}>
                  {e.equipamentos.map((q) => (
                    <Badge key={q.id} tone="neutral">
                      {q.nome}
                    </Badge>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
