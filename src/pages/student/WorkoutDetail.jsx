import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, ChevronDown, CircleCheck, Clock, Dumbbell, Flag, Info, Link2, Play, SkipForward, Timer, Weight, X } from "lucide-react";
import { Page } from "@/layouts/Page";
import { resolveImage } from "@/assets/media";
import { ExerciseDialog } from "@/components/domain/ExerciseDialog";
import { Badge, Button, Card, Collapse, ConfirmDialog, EmptyState, ErrorState, IconButton, Notice, ProgressBar, Skeleton, SkeletonList, useToast } from "@/components/ui";
import { newSession, useWorkoutSession } from "@/features/workoutSession";
import { useDevice } from "@/hooks/useDevice";
import { useMutation } from "@/hooks/useMutation";
import { useNow } from "@/hooks/useNow";
import { useQuery } from "@/hooks/useQuery";
import { historyService, planService, workoutService } from "@/services";
import { canTrain } from "@/domain/students";
import { decimal, plural } from "@/domain/format";
import { formatClock, groupExercises, MINUTES_PER_EXERCISE, repsForSet, volumeKg, weightsLabel } from "@/domain/workouts";
import { cn } from "@/utils/cn";
import layout from "@/styles/layout.module.css";
import styles from "./WorkoutDetail.module.css";

const setsDone = (sets, ex) => (sets[ex.id] ?? []).filter(Boolean).length;
const isDone = (sets, ex) => setsDone(sets, ex) >= ex.series;

/** Linha de uma série: toque para marcar como feita (inicia o descanso). */
function SetRow({ ex, index, done, onToggle, disabled }) {
  const reps = String(ex.repeticoes).split("/");
  const repLabel = (reps[Math.min(index, reps.length - 1)] ?? "").trim();
  const load = ex.cargas?.length ? `${ex.cargas[index] ?? ex.cargas[ex.cargas.length - 1]} kg` : "Peso corporal";
  return (
    <li>
      <button type="button" className={cn(styles.set, done && styles.setDone)} aria-pressed={done} onClick={onToggle} disabled={disabled}>
        <span className={styles.setNum}>{index + 1}ª série</span>
        <span className={styles.setInfo}>
          {repsForSet(ex.repeticoes, index) ? `${repLabel} reps` : repLabel} · {load}
        </span>
        <span className={styles.check} aria-hidden="true">
          <Check strokeWidth={3} />
        </span>
        <span className="sr-only">{done ? "feita" : "marcar como feita"}</span>
      </button>
    </li>
  );
}

function ExerciseItem({ ex, index, active, sets, open, onToggleOpen, onToggleSet, onInfo }) {
  const done = setsDone(sets, ex);
  const complete = done >= ex.series;
  const bodyId = `ex-body-${ex.id}`;
  const summary = `${ex.series} × ${ex.repeticoes} · ${weightsLabel(ex)} · ${ex.descansoSeg}s descanso`;
  return (
    <li className={cn(styles.ex, complete && styles.exDone, open && styles.exOpen)} style={{ "--i": index }}>
      <div className={styles.exHead}>
        <button
          type="button"
          className={styles.exMain}
          onClick={active ? onToggleOpen : onInfo}
          aria-expanded={active ? open : undefined}
          aria-controls={active ? bodyId : undefined}
          aria-haspopup={active ? undefined : "dialog"}
        >
          <span className={styles.thumb}>
            <img src={resolveImage(ex.imagem)} alt="" loading="lazy" />
            {complete && (
              <span className={styles.thumbDone} aria-hidden="true">
                <CircleCheck />
              </span>
            )}
          </span>
          <span className={styles.exText}>
            <span className={styles.exName}>{ex.nome}</span>
            <span className={styles.exMeta}>{summary}</span>
            {active && (
              <span className={styles.exProgress}>
                {complete ? "Concluído" : `${done}/${ex.series} séries`}
              </span>
            )}
          </span>
          {active && <ChevronDown className={styles.chev} aria-hidden="true" />}
        </button>
        {active && (
          <IconButton size="sm" ghost label={`Como fazer: ${ex.nome}`} onClick={onInfo}>
            <Info />
          </IconButton>
        )}
      </div>
      {active && (
        <Collapse open={open} id={bodyId}>
          <ul className={styles.sets} aria-label={`Séries de ${ex.nome}`}>
            {Array.from({ length: ex.series }, (_, i) => (
              <SetRow key={i} ex={ex} index={i} done={!!sets[ex.id]?.[i]} onToggle={() => onToggleSet(ex, i)} />
            ))}
          </ul>
        </Collapse>
      )}
    </li>
  );
}

function SessionStatus({ elapsed, doneCount, total, volume, restLeft, onSkipRest, compact }) {
  const pct = total ? (doneCount / total) * 100 : 0;
  return (
    <div className={cn(styles.status, compact && styles.statusCompact)} aria-label="Andamento do treino" role="group">
      <div className={styles.statusRow}>
        <span className={styles.clock}>
          <Timer aria-hidden="true" />
          <span aria-label={`Tempo de treino ${formatClock(elapsed)}`}>{formatClock(elapsed)}</span>
        </span>
        <span className={styles.statusCount}>
          {doneCount}/{total} exercícios
        </span>
        {!compact && (
          <span className={styles.statusCount}>
            <Weight aria-hidden="true" /> {decimal(volume, 0)} kg
          </span>
        )}
      </div>
      <ProgressBar value={pct} label="Exercícios concluídos" />
      {restLeft > 0 && (
        <div className={styles.rest} role="timer" aria-live="off">
          <span className={styles.restPulse} aria-hidden="true" />
          <span>
            Descanso: <strong>{formatClock(restLeft)}</strong>
          </span>
          <Button size="sm" variant="ghost" onClick={onSkipRest}>
            <SkipForward aria-hidden="true" /> Pular
          </Button>
        </div>
      )}
    </div>
  );
}

function Summary({ result, treino }) {
  return (
    <Page title="Treino concluído" docTitle="Treino concluído">
      <div className={styles.summary}>
        <span className={styles.trophy} aria-hidden="true">
          <Flag />
        </span>
        <h2 className={styles.summaryTitle}>Mandou bem!</h2>
        <p className={layout.muted}>{treino.nome} registrado no seu histórico.</p>
        <div className={styles.summaryStats}>
          <div>
            <strong>{formatClock(result.duracaoSeg)}</strong>
            <span>duração</span>
          </div>
          <div>
            <strong>
              {result.concluidos}/{result.total}
            </strong>
            <span>exercícios</span>
          </div>
          <div>
            <strong>{decimal(result.volumeKg, 0)}</strong>
            <span>kg levantados</span>
          </div>
        </div>
        <div className={layout.actionsRow}>
          <Button size="lg" to="/inicio">
            Voltar ao início
          </Button>
          <Button size="lg" variant="secondary" to="/historico">
            Ver histórico
          </Button>
        </div>
      </div>
    </Page>
  );
}

export default function WorkoutDetail() {
  const { treinoId } = useParams();
  const toast = useToast();
  const device = useDevice();
  const [session, setSession] = useWorkoutSession();
  const workout = useQuery(`me:treino:${treinoId}`, () => workoutService.getForStudent(treinoId));
  const enrollment = useQuery("me:matricula", () => planService.enrollment());
  const [detail, setDetail] = useState(null);
  const [openId, setOpenId] = useState(undefined);
  const [confirm, setConfirm] = useState(null);
  const [result, setResult] = useState(null);

  const active = session?.treinoId === treinoId;
  const otherSession = session && !active ? session : null;
  const now = useNow(active, 1000);
  const treino = workout.data;
  const exercises = useMemo(() => treino?.exercicios ?? [], [treino]);
  const sets = active ? session.sets : {};
  const doneCount = exercises.filter((e) => isDone(sets, e)).length;
  const firstPending = exercises.find((e) => !isDone(sets, e));
  const expanded = openId === undefined ? firstPending?.id : openId;
  const matricula = enrollment.data?.atual;
  const blocked = enrollment.data ? !canTrain(matricula) : false;
  const elapsed = active ? (now - session.startedAt) / 1000 : 0;
  const restLeft = active && session.restEndsAt ? Math.max(0, Math.ceil((session.restEndsAt - now) / 1000)) : 0;
  const volume = volumeKg(exercises, sets);
  const wide = device.width >= 1100;

  // Fim do descanso: aviso visual + vibração (quando o aparelho permite).
  const restEndsAt = active ? session.restEndsAt : null;
  useEffect(() => {
    if (!restEndsAt) return undefined;
    const t = setTimeout(() => {
      setSession((s) => (s ? { ...s, restEndsAt: null } : s));
      toast.info("Descanso concluído", { description: "Hora da próxima série!" });
      navigator.vibrate?.([120, 80, 120]);
    }, Math.max(0, restEndsAt - Date.now()));
    return () => clearTimeout(t);
  }, [restEndsAt, setSession, toast]);

  const finish = useMutation(
    (payload) => historyService.register(payload),
    {
      invalidates: ["me:historico"],
      onSuccess: (entry) => {
        setSession(null);
        setConfirm(null);
        setResult(entry);
        window.scrollTo({ top: 0 });
      },
      onError: (err) => {
        setConfirm(null);
        toast.error("Não foi possível registrar o treino", { description: err.message });
      },
    },
  );

  if (result && treino) return <Summary result={result} treino={treino} />;

  const start = () => {
    if (otherSession) return setConfirm("switch");
    setSession(newSession(treinoId));
    setOpenId(undefined);
    toast.success("Treino iniciado", { description: "Marque cada série ao terminar. Bom treino!" });
    return undefined;
  };

  const toggleSet = (ex, i) => {
    const cur = sets[ex.id] ?? [];
    const next = Array.from({ length: ex.series }, (_, k) => (k === i ? !cur[k] : !!cur[k]));
    const checking = next[i];
    const allDone = next.every(Boolean);
    const idx = exercises.findIndex((e) => e.id === ex.id);
    // No bi-set, o descanso só vem depois do segundo exercício do par.
    const pairNext = ex.biset && exercises[idx + 1]?.biset === ex.biset;
    let restEnds = session.restEndsAt;
    if (checking) restEnds = !allDone && !pairNext && ex.descansoSeg > 0 ? Date.now() + ex.descansoSeg * 1000 : null;
    const nextSets = { ...sets, [ex.id]: next };
    setSession({ ...session, sets: nextSets, restEndsAt: restEnds });
    if (checking && allDone) {
      const after = exercises.find((e) => !isDone(nextSets, e));
      setOpenId(after?.id ?? null);
      if (!after) toast.success("Todos os exercícios concluídos!", { description: "Finalize para registrar no histórico." });
    } else if (checking && pairNext) {
      setOpenId(exercises[idx + 1].id);
    }
  };

  const submitFinish = () =>
    finish.mutate({
      treinoId,
      duracaoSeg: Math.round(elapsed),
      concluidos: doneCount,
      total: exercises.length,
      volumeKg: Math.round(volume),
    });

  const status = active && (
    <SessionStatus
      elapsed={elapsed}
      doneCount={doneCount}
      total={exercises.length}
      volume={volume}
      restLeft={restLeft}
      compact={!wide}
      onSkipRest={() => setSession({ ...session, restEndsAt: null })}
    />
  );

  const footer = treino && !blocked && (
    <div className={layout.footerActions}>
      {active ? (
        <>
          <Button variant="secondary" size="lg" onClick={() => setConfirm("discard")}>
            <X aria-hidden="true" /> Cancelar
          </Button>
          <Button size="lg" onClick={() => (doneCount < exercises.length ? setConfirm("finish") : submitFinish())} loading={finish.isPending}>
            <Flag aria-hidden="true" /> Finalizar treino
          </Button>
        </>
      ) : (
        <Button size="lg" onClick={start} disabled={!exercises.length}>
          <Play aria-hidden="true" /> Começar treino
        </Button>
      )}
    </div>
  );

  return (
    <Page title={treino?.nome ?? "Treino"} back="/treinos" footer={footer} docTitle={treino?.nome ?? "Treino"}>
      {workout.isLoading && (
        <div className={layout.stack}>
          <Skeleton height={200} radius="var(--r-2xl)" />
          <SkeletonList count={4} height={84} />
        </div>
      )}
      {workout.isError && (
        <ErrorState error={workout.error} onRetry={workout.refetch} title={workout.error?.status === 404 ? "Treino não encontrado" : undefined} />
      )}
      {treino && (
        <div className={wide && active ? layout.split : undefined}>
          <div className={layout.stack}>
            <header className={styles.hero}>
              <img src={resolveImage(treino.capa)} alt="" />
              <div className={styles.heroShade} aria-hidden="true" />
              <div className={styles.heroBody}>
                <div className={layout.inline}>
                  <Badge tone="primary">Treino {treino.letra}</Badge>
                  {treino.personalizado && <Badge tone="soft">Personalizado pelo professor</Badge>}
                </div>
                <p className={styles.heroGroups}>{treino.grupos.join(" · ")}</p>
                {treino.objetivo && <p className={styles.heroGoal}>{treino.objetivo}</p>}
                <p className={styles.heroMeta}>
                  <span>
                    <Dumbbell aria-hidden="true" /> {plural(exercises.length, "exercício", "exercícios")}
                  </span>
                  <span>
                    <Clock aria-hidden="true" /> ~{exercises.length * MINUTES_PER_EXERCISE} min
                  </span>
                </p>
              </div>
            </header>

            {blocked && (
              <Notice tone="danger">
                Seu plano está vencido, então não é possível registrar treinos agora.{" "}
                <Link to="/plano" className={styles.link}>
                  Renovar meu plano
                </Link>
              </Notice>
            )}
            {otherSession && !blocked && (
              <Notice tone="warning">
                Você tem outro treino em andamento.{" "}
                <Link to={`/treinos/${otherSession.treinoId}`} className={styles.link}>
                  Continuar aquele treino
                </Link>
              </Notice>
            )}
            {!active && !blocked && !otherSession && exercises.length > 0 && (
              <p className={cn(layout.small, layout.muted)}>Toque em um exercício para ver como fazer. Ao começar, marque cada série concluída — o descanso é cronometrado automaticamente.</p>
            )}

            {active && !wide && <div className={styles.stickyStatus}>{status}</div>}

            {exercises.length === 0 ? (
              <EmptyState icon={Dumbbell} title="Treino sem exercícios">
                Fale com seu professor para montar este treino.
              </EmptyState>
            ) : (
              <ol className={styles.list} aria-label="Exercícios do treino">
                {groupExercises(exercises).map((block) =>
                  block.biset ? (
                    <li key={block.biset} className={styles.biset}>
                      <p className={styles.bisetLabel}>
                        <Link2 aria-hidden="true" /> Bi-set — faça em sequência, sem descanso entre eles
                      </p>
                      <ol className={styles.list}>
                        {block.items.map((ex) => (
                          <ExerciseItem
                            key={ex.id}
                            ex={ex}
                            index={exercises.indexOf(ex)}
                            active={active}
                            sets={sets}
                            open={expanded === ex.id}
                            onToggleOpen={() => setOpenId(expanded === ex.id ? null : ex.id)}
                            onToggleSet={toggleSet}
                            onInfo={() => setDetail(ex)}
                          />
                        ))}
                      </ol>
                    </li>
                  ) : (
                    <ExerciseItem
                      key={block.items[0].id}
                      ex={block.items[0]}
                      index={exercises.indexOf(block.items[0])}
                      active={active}
                      sets={sets}
                      open={expanded === block.items[0].id}
                      onToggleOpen={() => setOpenId(expanded === block.items[0].id ? null : block.items[0].id)}
                      onToggleSet={toggleSet}
                      onInfo={() => setDetail(block.items[0])}
                    />
                  ),
                )}
              </ol>
            )}
          </div>

          {active && wide && (
            <aside className={layout.aside}>
              <Card>{status}</Card>
              <p className={layout.tiny}>Seu progresso fica salvo neste aparelho: pode fechar o app e continuar depois.</p>
            </aside>
          )}
        </div>
      )}

      <ExerciseDialog exercise={detail} onClose={() => setDetail(null)} />

      <ConfirmDialog
        open={confirm === "finish"}
        onClose={() => setConfirm(null)}
        onConfirm={submitFinish}
        loading={finish.isPending}
        title="Finalizar mesmo assim?"
        description={`Você concluiu ${doneCount} de ${exercises.length} exercícios. O treino será registrado como parcial.`}
        confirmLabel="Finalizar"
        cancelLabel="Continuar treinando"
      />
      <ConfirmDialog
        open={confirm === "discard"}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          setSession(null);
          setConfirm(null);
          setOpenId(undefined);
          toast.info("Treino cancelado", { description: "Nada foi registrado no histórico." });
        }}
        title="Cancelar este treino?"
        description="As séries marcadas serão descartadas e nada será registrado."
        confirmLabel="Cancelar treino"
        cancelLabel="Voltar ao treino"
        danger
      />
      <ConfirmDialog
        open={confirm === "switch"}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          setSession(newSession(treinoId));
          setConfirm(null);
          setOpenId(undefined);
        }}
        title="Trocar de treino?"
        description="Há outro treino em andamento. Ao começar este, o progresso daquele será descartado."
        confirmLabel="Começar este"
        cancelLabel="Manter o outro"
        danger
      />
    </Page>
  );
}
