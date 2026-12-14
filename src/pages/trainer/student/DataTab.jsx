import { Card, EmptyState, Row, SectionTitle, SkeletonList, StatCard } from "@/components/ui";
import { useQuery } from "@/hooks/useQuery";
import { historyService } from "@/services";
import { ageFrom, fmtDate, fmtDateTime } from "@/domain/dates";
import { onlyDigits } from "@/domain/format";
import { SEX_LABEL, streak } from "@/domain/students";
import { formatClock } from "@/domain/workouts";
import { CalendarCheck, CalendarDays, Flame } from "lucide-react";
import layout from "@/styles/layout.module.css";
import styles from "./Student.module.css";

export function DataTab({ student: s }) {
  const history = useQuery(`aluno:${s.id}:historico`, () => historyService.list(s.id));
  const r = s.resumo;
  return (
    <div className={layout.split}>
      <div className={layout.stack}>
        <div className={layout.grid3}>
          <StatCard icon={CalendarDays} label="na semana" value={r.treinosSemana} centered />
          <StatCard icon={CalendarCheck} label="em 30 dias" value={r.treinosMes} centered />
          <StatCard icon={Flame} label="dias seguidos" value={history.data ? streak(history.data) : "–"} centered />
        </div>
        <Card>
          <SectionTitle as="h3">Treinos recentes</SectionTitle>
          {history.isLoading && <SkeletonList count={3} height={52} />}
          {history.data?.length === 0 && <EmptyState title="Nenhum treino registrado" />}
          {history.data?.length > 0 && (
            <ul className={styles.list}>
              {history.data.slice(0, 8).map((h) => (
                <li key={h.id} className={styles.listItem}>
                  <div>
                    <strong>{h.treino?.nome ?? "Treino"}</strong>
                    <span>{fmtDateTime(h.data)}</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong>{formatClock(h.duracaoSeg)}</strong>
                    <span>
                      {h.concluidos}/{h.total} exercícios
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <aside className={layout.aside}>
        <Card>
          <SectionTitle as="h3">Contato e cadastro</SectionTitle>
          <div className={layout.stackSm}>
            <Row label="E-mail" value={<a href={`mailto:${s.email}`}>{s.email}</a>} />
            <Row label="Telefone" value={<a href={`tel:+55${onlyDigits(s.telefone)}`}>{s.telefone}</a>} />
            <Row label="Sexo" value={SEX_LABEL[s.sexo] ?? "—"} />
            <Row label="Nascimento" value={s.dataNascimento ? `${fmtDate(s.dataNascimento)} (${ageFrom(s.dataNascimento)} anos)` : "—"} />
            <Row label="Aluno desde" value={fmtDate(s.dataMatricula)} />
          </div>
        </Card>
      </aside>
    </div>
  );
}
