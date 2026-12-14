import { useState } from "react";
import { CalendarCheck, Clock, Flame, History as HistoryIcon, Weight } from "lucide-react";
import { Page } from "@/layouts/Page";
import { resolveImage } from "@/assets/media";
import { Button, Chips, EmptyState, ErrorState, SkeletonList, StatCard } from "@/components/ui";
import { useDevice } from "@/hooks/useDevice";
import { useQuery } from "@/hooks/useQuery";
import { historyService } from "@/services";
import { daysSince, fmtDateTime } from "@/domain/dates";
import { decimal } from "@/domain/format";
import { streak } from "@/domain/students";
import { formatClock } from "@/domain/workouts";
import layout from "@/styles/layout.module.css";
import styles from "./History.module.css";

const PERIODS = [
  { id: "30", label: "30 dias", days: 30 },
  { id: "90", label: "90 dias", days: 90 },
  { id: "all", label: "Tudo", days: Infinity },
];

const monthLabel = (iso) => new Date(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export default function History() {
  const { isMobile } = useDevice();
  const history = useQuery("me:historico", () => historyService.list());
  const [period, setPeriod] = useState("30");
  const days = PERIODS.find((p) => p.id === period).days;
  const all = history.data ?? [];
  const list = all.filter((h) => daysSince(h.data) <= days);
  const totalSec = list.reduce((s, h) => s + h.duracaoSeg, 0);
  const totalKg = list.reduce((s, h) => s + h.volumeKg, 0);

  const months = [];
  for (const h of list) {
    const key = monthLabel(h.data);
    const last = months[months.length - 1];
    if (last?.key === key) last.items.push(h);
    else months.push({ key, items: [h] });
  }

  return (
    <Page title="Histórico" subtitle="Todos os treinos que você registrou." docTitle="Histórico">
      {history.isLoading && <SkeletonList count={4} height={90} />}
      {history.isError && <ErrorState error={history.error} onRetry={history.refetch} />}
      {history.data && (
        <div className={layout.stack}>
          <div className={layout.grid4}>
            <StatCard icon={CalendarCheck} label="treinos no período" value={list.length} />
            <StatCard icon={Flame} label="dias seguidos" value={streak(all)} />
            <StatCard icon={Clock} label="tempo treinando" value={formatClock(totalSec)} />
            <StatCard icon={Weight} label="kg levantados" value={decimal(totalKg, 0)} />
          </div>

          <Chips label="Período" items={PERIODS.map((p) => ({ id: p.id, label: p.label }))} value={period} onChange={setPeriod} />

          {list.length === 0 ? (
            <EmptyState icon={HistoryIcon} title="Nenhum treino neste período" action={<Button to="/treinos">Escolher um treino</Button>}>
              Quando você finalizar um treino, ele aparece aqui.
            </EmptyState>
          ) : isMobile ? (
            months.map((m) => (
              <section key={m.key} aria-label={m.key}>
                <h2 className={styles.month}>{m.key}</h2>
                <ul className={styles.list}>
                  {m.items.map((h, i) => (
                    <li key={h.id} className={styles.item} style={{ "--i": i }}>
                      <img src={resolveImage(h.treino?.capa)} alt="" className={styles.thumb} />
                      <div className={styles.itemBody}>
                        <strong>{h.treino?.nome ?? "Treino removido"}</strong>
                        <span>{fmtDateTime(h.data)}</span>
                      </div>
                      <div className={styles.itemStats}>
                        <strong>{formatClock(h.duracaoSeg)}</strong>
                        <span>
                          {h.concluidos}/{h.total} exerc.
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption className="sr-only">Treinos registrados</caption>
                <thead>
                  <tr>
                    <th scope="col">Treino</th>
                    <th scope="col">Data</th>
                    <th scope="col">Duração</th>
                    <th scope="col">Exercícios</th>
                    <th scope="col">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((h) => (
                    <tr key={h.id}>
                      <th scope="row">
                        <span className={styles.cellTreino}>
                          <img src={resolveImage(h.treino?.capa)} alt="" />
                          {h.treino?.nome ?? "Treino removido"}
                        </span>
                      </th>
                      <td>{fmtDateTime(h.data)}</td>
                      <td>{formatClock(h.duracaoSeg)}</td>
                      <td>
                        {h.concluidos}/{h.total}
                        {h.concluidos < h.total && <span className={styles.partial}> parcial</span>}
                      </td>
                      <td>{decimal(h.volumeKg, 0)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Page>
  );
}
