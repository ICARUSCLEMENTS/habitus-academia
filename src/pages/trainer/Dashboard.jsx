import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, ChevronRight, Megaphone, UserCheck, Users, UsersRound } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Avatar, Button, Card, EmptyState, ErrorState, SectionTitle, SkeletonList, StatCard, StatusBadge } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@/hooks/useQuery";
import { studentService } from "@/services";
import { fmtDateLong, toYmd, WEEK_LABELS, WEEK_NAMES } from "@/domain/dates";
import { firstName } from "@/domain/format";
import { dueText, lastWorkoutText } from "@/domain/students";
import layout from "@/styles/layout.module.css";
import styles from "./Dashboard.module.css";

function WeekChart({ data }) {
  const max = Math.max(1, ...data);
  const today = new Date().getDay();
  return (
    <ol className={styles.chart} aria-label="Treinos registrados por dia nesta semana">
      {data.map((n, i) => (
        <li key={i} className={i === today ? styles.today : undefined} aria-label={`${WEEK_NAMES[i]}: ${n} ${n === 1 ? "treino" : "treinos"}`}>
          <span className={styles.value} aria-hidden="true">
            {n}
          </span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.bar} style={{ "--h": `${(n / max) * 100}%`, "--i": i }} />
          </span>
          <span className={styles.day} aria-hidden="true">
            {WEEK_LABELS[i]}
          </span>
        </li>
      ))}
    </ol>
  );
}

function StudentRow({ aluno, detail, tab }) {
  return (
    <li>
      <Link to={`/professor/alunos/${aluno.id}${tab ? `?aba=${tab}` : ""}`} className={styles.row}>
        <Avatar name={aluno.nome} size={40} />
        <span className={styles.rowText}>
          <strong>{aluno.nome}</strong>
          <span>{detail}</span>
        </span>
        <StatusBadge status={aluno.status} />
        <ChevronRight className={styles.rowChev} aria-hidden="true" />
      </Link>
    </li>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const panel = useQuery("painel", studentService.dashboard);
  const d = panel.data;

  return (
    <Page title="Painel" subtitle={fmtDateLong(toYmd())} docTitle="Painel do professor" width="wide">
      {panel.isLoading && <SkeletonList count={3} height={140} />}
      {panel.isError && <ErrorState error={panel.error} onRetry={panel.refetch} />}
      {d && (
        <div className={layout.stack}>
          <div className={layout.between}>
            <div>
              <p className={layout.muted}>Olá,</p>
              <p className={styles.hello}>{firstName(user.nome)}</p>
            </div>
            <div className={layout.inline}>
              <Button variant="secondary" to="/professor/recados">
                <Megaphone aria-hidden="true" /> Novo recado
              </Button>
              <Button to="/professor/alunos">
                <Users aria-hidden="true" /> Ver alunos
              </Button>
            </div>
          </div>

          <div className={layout.grid4}>
            <StatCard icon={UserCheck} label="alunos ativos" value={d.alunosAtivos} />
            <StatCard icon={UsersRound} label="alunos cadastrados" value={d.totalAlunos} />
            <StatCard icon={Users} label="acompanhados por você" value={d.meusAlunos} />
            <StatCard icon={CalendarCheck} label="treinos nesta semana" value={d.treinosSemana} />
          </div>

          <div className={styles.grid}>
            <Card className={styles.chartCard}>
              <SectionTitle as="h2">Frequência da semana</SectionTitle>
              <WeekChart data={d.treinosPorDia} />
            </Card>

            <Card>
              <SectionTitle as="h2" aside={<span className={layout.tiny}>{d.vencimentos.length}</span>}>
                Planos vencendo ou vencidos
              </SectionTitle>
              {d.vencimentos.length === 0 ? (
                <EmptyState title="Tudo em dia">Nenhum plano vencendo nos próximos dias.</EmptyState>
              ) : (
                <ul className={styles.list}>
                  {d.vencimentos.slice(0, 6).map((a) => (
                    <StudentRow key={a.id} aluno={a} detail={`${a.plano?.nome ?? "Sem plano"} · ${dueText(a.diasRestantes)}`} tab="contrato" />
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <SectionTitle as="h2" aside={<span className={layout.tiny}>{d.semTreinar.length}</span>}>
                Sem treinar há 7+ dias
              </SectionTitle>
              {d.semTreinar.length === 0 ? (
                <EmptyState title="Turma engajada">Todos os alunos ativos treinaram nesta semana.</EmptyState>
              ) : (
                <ul className={styles.list}>
                  {d.semTreinar.slice(0, 6).map((a) => (
                    <StudentRow key={a.id} aluno={a} detail={lastWorkoutText(a.diasSemTreinar)} tab="dados" />
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Link to="/professor/alunos" className={styles.more}>
            Ver todos os alunos <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      )}
    </Page>
  );
}
