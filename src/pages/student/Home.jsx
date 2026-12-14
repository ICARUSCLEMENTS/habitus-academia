import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Flame, Moon, Play, Timer, Trophy } from "lucide-react";
import { Page } from "@/layouts/Page";
import { resolveImage } from "@/assets/media";
import { PostCard } from "@/components/domain/PostCard";
import { WeekStrip } from "@/components/domain/WeekStrip";
import { Button, Card, ErrorState, Notice, SectionTitle, Skeleton, SkeletonList, StatCard } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkoutSession } from "@/features/workoutSession";
import { usePosts } from "@/features/posts";
import { useQuery } from "@/hooks/useQuery";
import { historyService, planService, workoutService } from "@/services";
import { daysUntil, fmtDateLong, toYmd, WEEK_NAMES } from "@/domain/dates";
import { firstName, plural } from "@/domain/format";
import { canTrain, dueText, lastWorkoutText, streak, studentStatus, trainedDaysThisWeek, frequencySummary } from "@/domain/students";
import { MINUTES_PER_EXERCISE } from "@/domain/workouts";
import layout from "@/styles/layout.module.css";
import styles from "./Home.module.css";

function greeting(h = new Date().getHours()) {
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

/** Aviso do plano (vencendo, vencido ou cancelado) com atalho para resolver. */
function PlanAlert({ matricula }) {
  const status = studentStatus(matricula);
  if (status === "ativo" || !matricula) return null;
  const left = daysUntil(matricula.dataVencimento);
  const text = {
    vencendo: `Seu plano ${dueText(left).toLowerCase()}. Renove para não interromper seus treinos.`,
    vencido: "Seu plano venceu. Renove para voltar a registrar seus treinos.",
    cancelado: canTrain(matricula) ? `Plano cancelado — o acesso segue até o vencimento (${dueText(left).toLowerCase()}).` : "Plano cancelado.",
  }[status];
  return (
    <Notice tone={status === "vencendo" || status === "cancelado" ? "warning" : "danger"}>
      {text}{" "}
      <Link to="/plano" className={styles.inlineLink}>
        Ver meu plano
      </Link>
    </Notice>
  );
}

function TodayCard({ treino, session, nextWorkout }) {
  if (!treino) {
    return (
      <Card className={styles.rest}>
        <span className={styles.restIcon} aria-hidden="true">
          <Moon />
        </span>
        <div>
          <p className={styles.eyebrow}>Hoje</p>
          <h2 className={styles.restTitle}>Dia de descanso</h2>
          <p className={layout.muted}>
            {nextWorkout ? `Próximo: ${nextWorkout.treino.nome} na ${WEEK_NAMES[nextWorkout.day].toLowerCase()}.` : "Recupere as energias."} Se quiser treinar mesmo assim, escolha um treino abaixo.
          </p>
        </div>
        <Button variant="secondary" to="/treinos">
          Ver treinos
        </Button>
      </Card>
    );
  }
  const inProgress = session?.treinoId === treino.id;
  const n = treino.exercicios.length;
  return (
    <article className={styles.today}>
      <img src={resolveImage(treino.capa)} alt="" className={styles.todayImg} />
      <div className={styles.todayShade} aria-hidden="true" />
      <div className={styles.todayBody}>
        <p className={styles.eyebrow}>{inProgress ? "Treino em andamento" : "Treino de hoje"}</p>
        <h2 className={styles.todayTitle}>{treino.nome}</h2>
        <p className={styles.todayGroups}>{treino.grupos.join(" · ")}</p>
        <p className={styles.todayMeta}>
          <span>{plural(n, "exercício", "exercícios")}</span>
          <span>
            <Timer aria-hidden="true" /> ~{n * MINUTES_PER_EXERCISE} min
          </span>
        </p>
        <Button size="lg" to={`/treinos/${treino.id}`} className={styles.todayBtn}>
          <Play aria-hidden="true" /> {inProgress ? "Continuar treino" : "Começar treino"}
        </Button>
      </div>
    </article>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [session] = useWorkoutSession();
  const workouts = useQuery("me:treinos", () => workoutService.listForStudent());
  const history = useQuery("me:historico", () => historyService.list());
  const enrollment = useQuery("me:matricula", () => planService.enrollment());
  const posts = usePosts();

  const now = new Date();
  const todayIdx = now.getDay();
  const data = workouts.data;
  const byId = Object.fromEntries((data?.treinos ?? []).map((t) => [t.id, t]));
  const letters = Object.fromEntries((data?.treinos ?? []).map((t) => [t.id, t.letra]));
  const sessionWorkout = session ? byId[session.treinoId] : null;
  const todayWorkout = sessionWorkout ?? (data ? byId[data.agenda[todayIdx]] : null);
  const nextWorkout = data
    ? [1, 2, 3, 4, 5, 6].map((k) => (todayIdx + k) % 7).map((day) => ({ day, treino: byId[data.agenda[day]] })).find((x) => x.treino)
    : null;

  const hist = history.data ?? [];
  const trained = trainedDaysThisWeek(hist, now);
  const scheduled = data ? data.agenda.filter(Boolean).length : 0;
  const freq = frequencySummary(hist, now);
  const matricula = enrollment.data?.atual;

  return (
    <Page title="Início" subtitle={fmtDateLong(toYmd(now))} docTitle="Início">
      <div className={layout.split}>
        <div className={layout.stack}>
          <header className={styles.hello}>
            <p className={layout.muted}>{greeting()},</p>
            <p className={styles.helloName}>{firstName(user.nome)} 👊</p>
          </header>

          {matricula && <PlanAlert matricula={matricula} />}

          {workouts.isLoading ? (
            <Skeleton height={260} radius="var(--r-2xl)" />
          ) : workouts.isError ? (
            <ErrorState error={workouts.error} onRetry={workouts.refetch} />
          ) : (
            <TodayCard treino={todayWorkout} session={session} nextWorkout={nextWorkout} />
          )}

          <div className={layout.grid3}>
            <StatCard icon={Flame} label="dias seguidos" value={history.data ? streak(hist, now) : "–"} centered />
            <StatCard icon={CalendarDays} label="na semana" value={history.data ? `${trained.size}/${scheduled || 7}` : "–"} centered />
            <StatCard icon={Trophy} label="treinos no mês" value={history.data ? freq.treinosMes : "–"} centered />
          </div>

          <section aria-labelledby="semana">
            <SectionTitle id="semana" aside={<span className={layout.tiny}>{lastWorkoutText(freq.diasSemTreinar)}</span>}>
              Sua semana
            </SectionTitle>
            <Card compact>{data ? <WeekStrip agenda={data.agenda} letters={letters} trained={trained} today={todayIdx} /> : <Skeleton height={72} />}</Card>
          </section>

          <Link to="/treinos" className={styles.allLink}>
            Ver todos os treinos <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <aside className={layout.aside} aria-labelledby="recados">
          <SectionTitle id="recados">Motivação do dia</SectionTitle>
          {posts.isLoading && <SkeletonList count={2} height={150} />}
          {posts.isError && <ErrorState error={posts.error} onRetry={posts.refetch} />}
          {posts.data?.map((p, i) => (
            <PostCard key={p.id} post={p} onLike={posts.toggleLike} style={{ "--i": i }} />
          ))}
        </aside>
      </div>
    </Page>
  );
}
