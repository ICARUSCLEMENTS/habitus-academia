import { useMemo, useState } from "react";
import { Dumbbell, Pencil, Plus, Search, SearchX, Trash2 } from "lucide-react";
import { Page } from "@/layouts/Page";
import { resolveImage } from "@/assets/media";
import { ExerciseDialog } from "@/components/domain/ExerciseDialog";
import { ExerciseFormDialog } from "@/components/domain/ExerciseFormDialog";
import { Badge, Button, Chips, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, SkeletonList, useToast } from "@/components/ui";
import { invalidate } from "@/hooks/useQuery";
import { useMutation } from "@/hooks/useMutation";
import { useQuery } from "@/hooks/useQuery";
import { exerciseService } from "@/services";
import { matchesSearch } from "@/domain/format";
import layout from "@/styles/layout.module.css";
import styles from "./Exercises.module.css";

export default function Exercises() {
  const toast = useToast();
  const list = useQuery("exercicios", exerciseService.list);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("todos");
  const [editor, setEditor] = useState(null); // { exercise, n, open }
  const [detail, setDetail] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const all = useMemo(() => list.data ?? [], [list.data]);
  const groups = useMemo(() => [...new Set(all.map((e) => e.grupoMuscular))].sort((a, b) => a.localeCompare(b, "pt-BR")), [all]);
  const shown = all.filter((e) => (group === "todos" || e.grupoMuscular === group) && matchesSearch(`${e.nome} ${e.grupoMuscular}`, q));

  const remove = useMutation((ex) => exerciseService.remove(ex.id), {
    invalidates: ["exercicios"],
    onSuccess: (_, ex) => {
      setToDelete(null);
      toast.info("Exercício excluído", { description: ex.nome });
    },
    onError: (err) => {
      setToDelete(null);
      toast.error("Não foi possível excluir", { description: err.message });
    },
  });

  const openEditor = (exercise = null) => setEditor((e) => ({ exercise, open: true, n: (e?.n ?? 0) + 1 }));

  return (
    <Page
      title="Exercícios"
      subtitle="Catálogo usado para montar os treinos dos alunos."
      docTitle="Exercícios"
      width="wide"
      actions={
        <Button onClick={() => openEditor()} size="sm" className={styles.newBtn}>
          <Plus aria-hidden="true" /> <span>Novo</span>
        </Button>
      }
    >
      <div className={layout.stack}>
        <div className={styles.tools}>
          <label htmlFor="busca-ex" className="sr-only">
            Buscar exercício
          </label>
          <Input id="busca-ex" icon={Search} type="search" placeholder="Buscar exercício" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <Chips label="Grupo muscular" items={[{ id: "todos", label: "Todos" }, ...groups.map((g) => ({ id: g, label: g }))]} value={group} onChange={setGroup} />
        </div>

        {list.isLoading && <SkeletonList count={4} height={100} />}
        {list.isError && <ErrorState error={list.error} onRetry={list.refetch} />}
        {list.data && shown.length === 0 && (
          <EmptyState icon={all.length ? SearchX : Dumbbell} title="Nenhum exercício encontrado" action={<Button variant="secondary" onClick={() => openEditor()}>Criar exercício</Button>}>
            Ajuste a busca ou crie um novo exercício.
          </EmptyState>
        )}
        <ul className={styles.grid}>
          {shown.map((e, i) => (
            <li key={e.id} className={styles.card} style={{ "--i": Math.min(i, 12) }}>
              <button type="button" className={styles.main} onClick={() => setDetail(e)} aria-haspopup="dialog">
                <img src={resolveImage(e.imagem)} alt="" loading="lazy" />
                <span className={styles.text}>
                  <strong>{e.nome}</strong>
                  <span>{e.grupoMuscular}</span>
                  <span className={layout.inline}>
                    {e.emUso > 0 ? <Badge tone="soft">Em {e.emUso} treino(s)</Badge> : <Badge tone="neutral">Sem uso</Badge>}
                    {e.criadoPor && <Badge tone="neutral">Criado na academia</Badge>}
                  </span>
                </span>
              </button>
              <div className={styles.actions}>
                <IconButton size="sm" ghost label={`Editar ${e.nome}`} onClick={() => openEditor(e)}>
                  <Pencil />
                </IconButton>
                <IconButton
                  size="sm"
                  ghost
                  label={e.emUso > 0 ? `${e.nome} está em uso e não pode ser excluído` : `Excluir ${e.nome}`}
                  onClick={() => setToDelete(e)}
                  disabled={e.emUso > 0}
                  className={styles.del}
                >
                  <Trash2 />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <ExerciseDialog exercise={detail} onClose={() => setDetail(null)} />
      {editor && (
        <ExerciseFormDialog
          key={editor.n}
          open={editor.open}
          exercise={editor.exercise}
          groups={groups}
          onClose={() => setEditor({ ...editor, open: false })}
          onSaved={() => {
            invalidate("exercicios", "aluno:");
            setEditor({ ...editor, open: false });
          }}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => remove.mutate(toDelete)}
        loading={remove.isPending}
        title="Excluir exercício?"
        description={toDelete ? `“${toDelete.nome}” será removido do catálogo. Esta ação não pode ser desfeita.` : ""}
        confirmLabel="Excluir"
        danger
      />
    </Page>
  );
}
