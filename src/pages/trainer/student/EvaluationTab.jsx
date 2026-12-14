import { useState } from "react";
import { ClipboardList, Pencil, Plus, Trash2 } from "lucide-react";
import { EvaluationView } from "@/components/domain/EvaluationView";
import { Button, Chips, ConfirmDialog, EmptyState, ErrorState, SkeletonList, useToast } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useQuery } from "@/hooks/useQuery";
import { evaluationService } from "@/services";
import { fmtDate } from "@/domain/dates";
import layout from "@/styles/layout.module.css";
import { EvaluationForm } from "./EvaluationForm";
import styles from "./Student.module.css";

export function EvaluationTab({ alunoId }) {
  const toast = useToast();
  const key = `aluno:${alunoId}:avaliacoes`;
  const list = useQuery(key, () => evaluationService.list(alunoId));
  const [selectedId, setSelectedId] = useState(null);
  const [editor, setEditor] = useState(null); // { mode: "new" | "edit", n }
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [apiError, setApiError] = useState(null);

  const items = list.data ?? [];
  const index = Math.max(0, items.findIndex((e) => e.id === selectedId));
  const current = items[index];
  const previous = items[index + 1];

  const save = useMutation((value) => (editor?.mode === "edit" ? evaluationService.update(current.id, value) : evaluationService.create(alunoId, value)), {
    invalidates: [key, `aluno:${alunoId}`],
    onSuccess: (saved) => {
      toast.success(editor?.mode === "edit" ? "Avaliação atualizada" : "Avaliação registrada", { description: `Avaliação de ${fmtDate(saved.data)}.` });
      setSelectedId(saved.id);
      setEditor((e) => (e ? { ...e, open: false } : e));
    },
    onError: (err) => setApiError(err.message),
  });
  const remove = useMutation(() => evaluationService.remove(current.id), {
    invalidates: [key],
    onSuccess: () => {
      setConfirmDelete(false);
      setSelectedId(null);
      toast.info("Avaliação excluída");
    },
    onError: (err) => toast.error("Não foi possível excluir", { description: err.message }),
  });

  const openEditor = (mode) => {
    setApiError(null);
    setEditor((e) => ({ mode, open: true, n: (e?.n ?? 0) + 1 }));
  };

  if (list.isLoading) return <SkeletonList count={3} height={130} />;
  if (list.isError) return <ErrorState error={list.error} onRetry={list.refetch} />;

  return (
    <div className={layout.stack}>
      <div className={styles.evalBar}>
        <div className={styles.evalChips}>
          {items.length > 0 && <Chips label="Escolher avaliação" items={items.map((e) => ({ id: e.id, label: fmtDate(e.data) }))} value={current?.id} onChange={setSelectedId} />}
        </div>
        <div className={layout.inline}>
          {current && (
            <>
              <Button variant="dangerGhost" size="sm" onClick={() => setConfirmDelete(true)}>
                <Trash2 aria-hidden="true" /> Excluir
              </Button>
              <Button variant="secondary" size="sm" onClick={() => openEditor("edit")}>
                <Pencil aria-hidden="true" /> Editar
              </Button>
            </>
          )}
          <Button size="sm" onClick={() => openEditor("new")}>
            <Plus aria-hidden="true" /> Nova avaliação
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Nenhuma avaliação registrada" action={<Button onClick={() => openEditor("new")}>Registrar a primeira</Button>}>
          Registre peso, composição corporal e medidas para acompanhar a evolução.
        </EmptyState>
      ) : (
        <EvaluationView key={current.id} current={current} previous={previous} />
      )}

      {editor && (
        <EvaluationForm
          key={editor.n}
          open={editor.open}
          initial={editor.mode === "edit" ? current : null}
          onClose={() => setEditor({ ...editor, open: false })}
          onSubmit={(value) => save.mutate(value)}
          saving={save.isPending}
          apiError={apiError}
        />
      )}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate()}
        loading={remove.isPending}
        title="Excluir esta avaliação?"
        description={current ? `A avaliação de ${fmtDate(current.data)} será apagada definitivamente e deixará de aparecer para o aluno.` : ""}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}
