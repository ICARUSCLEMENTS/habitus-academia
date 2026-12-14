import { useMemo, useState } from "react";
import { History, RotateCcw, Save } from "lucide-react";
import { WorkoutCard } from "@/components/domain/WorkoutCard";
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, SectionTitle, Select, SkeletonList, useToast } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useQuery } from "@/hooks/useQuery";
import { workoutService } from "@/services";
import { fmtDateTime, WEEK_NAMES } from "@/domain/dates";
import { cn } from "@/utils/cn";
import layout from "@/styles/layout.module.css";
import styles from "./Student.module.css";

/** Editor da agenda semanal: qual treino o aluno faz em cada dia. */
function ScheduleEditor({ alunoId, agenda, custom, treinos }) {
  const toast = useToast();
  const [draft, setDraft] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const value = draft ?? agenda;
  const dirty = draft && draft.some((v, i) => v !== agenda[i]);
  const today = new Date().getDay();
  const options = useMemo(() => [{ value: "", label: "Descanso" }, ...treinos.map((t) => ({ value: t.id, label: `${t.nome} — ${t.grupos.join(", ")}` }))], [treinos]);
  const keys = [`aluno:${alunoId}:treinos`, `aluno:${alunoId}:alteracoes`];

  const save = useMutation(() => workoutService.saveSchedule(alunoId, value), {
    invalidates: keys,
    onSuccess: () => {
      setDraft(null);
      toast.success("Agenda salva", { description: "O aluno já vê a nova divisão da semana." });
    },
    onError: (err) => toast.error("Não foi possível salvar a agenda", { description: err.message }),
  });
  const reset = useMutation(() => workoutService.resetSchedule(alunoId), {
    invalidates: keys,
    onSuccess: () => {
      setDraft(null);
      setConfirmReset(false);
      toast.info("Agenda restaurada para o padrão da academia");
    },
    onError: (err) => toast.error("Não foi possível restaurar", { description: err.message }),
  });

  return (
    <Card>
      <SectionTitle as="h3" aside={custom ? <Badge tone="soft">Personalizada</Badge> : <Badge tone="neutral">Padrão</Badge>}>
        Agenda semanal
      </SectionTitle>
      <div className={styles.schedule}>
        {value.map((id, i) => (
          <div key={i} className={styles.scheduleRow}>
            <span className={cn(styles.scheduleDay, i === today && styles.today)} id={`dia-${i}`}>
              {WEEK_NAMES[i]}
            </span>
            <Select
              aria-labelledby={`dia-${i}`}
              value={id ?? ""}
              options={options}
              onChange={(v) => setDraft(value.map((x, k) => (k === i ? v || null : x)))}
            />
          </div>
        ))}
      </div>
      <div className={layout.inline} style={{ marginTop: "1rem" }}>
        <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!dirty}>
          <Save aria-hidden="true" /> Salvar agenda
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setDraft(null)} disabled={save.isPending}>
            Descartar
          </Button>
        )}
        {custom && !dirty && (
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden="true" /> Restaurar padrão
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => reset.mutate()}
        loading={reset.isPending}
        title="Restaurar a agenda padrão?"
        description="A divisão da semana volta a ser a da academia (A, B, C, D, E e A no sábado)."
        confirmLabel="Restaurar"
      />
    </Card>
  );
}

export function WorkoutsTab({ alunoId }) {
  const data = useQuery(`aluno:${alunoId}:treinos`, () => workoutService.listForStudent(alunoId));
  const changes = useQuery(`aluno:${alunoId}:alteracoes`, () => workoutService.changes(alunoId));
  if (data.isLoading) return <SkeletonList count={4} height={110} />;
  if (data.isError) return <ErrorState error={data.error} onRetry={data.refetch} />;
  const { agenda, agendaPersonalizada, treinos } = data.data;
  const today = agenda[new Date().getDay()];

  return (
    <div className={layout.split}>
      <div className={layout.stack}>
        <section aria-labelledby="treinos-aluno">
          <SectionTitle id="treinos-aluno" as="h3" aside={<span className={layout.tiny}>Toque para editar</span>}>
            Treinos do aluno
          </SectionTitle>
          <div className={layout.cards}>
            {treinos.map((t, i) => (
              <WorkoutCard key={t.id} treino={t} to={`/professor/alunos/${alunoId}/treinos/${t.id}`} isToday={t.id === today} style={{ "--i": i }} />
            ))}
          </div>
        </section>
        <Card>
          <SectionTitle as="h3">
            <History aria-hidden="true" style={{ width: "1.1rem", verticalAlign: "-3px", color: "var(--c-primary)" }} /> Alterações recentes
          </SectionTitle>
          {changes.isLoading && <SkeletonList count={2} height={48} />}
          {changes.data?.length === 0 && <EmptyState title="Nenhuma alteração">Os treinos seguem o padrão da academia.</EmptyState>}
          {changes.data?.length > 0 && (
            <ul className={styles.list}>
              {changes.data.slice(0, 8).map((c) => (
                <li key={c.id} className={styles.listItem}>
                  <div>
                    <strong>{c.descricao}</strong>
                    <span>
                      {c.professorNome} · {fmtDateTime(c.data)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <aside className={layout.aside}>
        <ScheduleEditor key={agenda.join()} alunoId={alunoId} agenda={agenda} custom={agendaPersonalizada} treinos={treinos} />
      </aside>
    </div>
  );
}
