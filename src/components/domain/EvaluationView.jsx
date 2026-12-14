import { CircleAlert, Target } from "lucide-react";
import { Card, SectionTitle } from "@/components/ui";
import { Delta } from "@/components/domain/Delta";
import { bmi, bmiLabel, LOWER_IS_BETTER, MEASURE_LABELS } from "@/domain/evaluations";
import { fmtDate } from "@/domain/dates";
import { decimal } from "@/domain/format";
import layout from "@/styles/layout.module.css";
import styles from "./EvaluationView.module.css";

const measure = (e, rotulo) => e?.medidas?.find((m) => m.rotulo === rotulo)?.valor;

/** Indicadores principais de uma avaliação, comparados com a anterior. */
export function EvaluationKpis({ current, previous }) {
  const imc = bmi(current);
  const items = [
    { label: "Peso", value: `${decimal(current.peso)} kg`, delta: <Delta current={current.peso} previous={previous?.peso} unit=" kg" lowerIsBetter /> },
    { label: "IMC", value: decimal(imc), note: bmiLabel(imc), delta: previous && <Delta current={imc} previous={bmi(previous)} lowerIsBetter /> },
    { label: "Gordura", value: `${decimal(current.gordura)}%`, delta: <Delta current={current.gordura} previous={previous?.gordura} unit="%" lowerIsBetter /> },
    { label: "Massa magra", value: current.massaMagra ? `${decimal(current.massaMagra)} kg` : "—", delta: <Delta current={current.massaMagra} previous={previous?.massaMagra} unit=" kg" /> },
    { label: "FC repouso", value: `${current.fcRepouso} bpm`, delta: <Delta current={current.fcRepouso} previous={previous?.fcRepouso} digits={0} lowerIsBetter /> },
    { label: "Gordura visceral", value: current.gorduraVisceral ?? "—", delta: <Delta current={current.gorduraVisceral} previous={previous?.gorduraVisceral} digits={0} lowerIsBetter /> },
  ];
  return (
    <dl className={styles.kpis}>
      {items.map((it, i) => (
        <div key={it.label} className={styles.kpi} style={{ "--i": i }}>
          <dt>{it.label}</dt>
          <dd>
            <strong>{it.value}</strong>
            {it.note && <span className={styles.note}>{it.note}</span>}
            {it.delta}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Avaliação completa: indicadores, medidas, objetivo, restrições e observações do professor. */
export function EvaluationView({ current, previous }) {
  return (
    <div className={layout.stack}>
      <p className={layout.muted}>
        Avaliação de {fmtDate(current.data)} · por {current.professorNome}
        {previous && <> · comparada com {fmtDate(previous.data)}</>}
      </p>
      <EvaluationKpis current={current} previous={previous} />

      <Card>
        <SectionTitle as="h3">Medidas (cm)</SectionTitle>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Medida</th>
              {previous && <th scope="col">Anterior</th>}
              <th scope="col">Atual</th>
              {previous && <th scope="col">Variação</th>}
            </tr>
          </thead>
          <tbody>
            {MEASURE_LABELS.map((r) => {
              const cur = measure(current, r);
              const prev = measure(previous, r);
              return (
                <tr key={r}>
                  <th scope="row">{r}</th>
                  {previous && <td>{prev !== undefined ? decimal(prev) : "—"}</td>}
                  <td>{cur !== undefined ? decimal(cur) : "—"}</td>
                  {previous && <td>{cur !== undefined && prev !== undefined ? <Delta current={cur} previous={prev} lowerIsBetter={LOWER_IS_BETTER.includes(r)} /> : "—"}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <div className={layout.grid2}>
        {current.objetivo && (
          <Card>
            <SectionTitle as="h3">
              <Target aria-hidden="true" className={styles.hIcon} /> Objetivo
            </SectionTitle>
            <p>{current.objetivo}</p>
          </Card>
        )}
        {current.problemas?.length > 0 && (
          <Card>
            <SectionTitle as="h3">
              <CircleAlert aria-hidden="true" className={styles.hIcon} /> Restrições e queixas
            </SectionTitle>
            <ul className={styles.issues}>
              {current.problemas.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      {current.observacoes && (
        <Card glow>
          <SectionTitle as="h3">Observações do professor</SectionTitle>
          <p className={styles.obs}>{current.observacoes}</p>
        </Card>
      )}
    </div>
  );
}
