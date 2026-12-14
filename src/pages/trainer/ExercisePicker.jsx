import { useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { resolveImage } from "@/assets/media";
import { ExerciseFormDialog } from "@/components/domain/ExerciseFormDialog";
import { Button, Chips, Dialog, EmptyState, Input, SkeletonList } from "@/components/ui";
import { invalidate, useQuery } from "@/hooks/useQuery";
import { exerciseService } from "@/services";
import { matchesSearch } from "@/domain/format";
import { cn } from "@/utils/cn";
import layout from "@/styles/layout.module.css";
import styles from "./WorkoutEditor.module.css";

/**
 * Escolha de exercícios do catálogo por grupo muscular e nome.
 * mode "add": seleção múltipla; mode "replace": escolhe um para substituir.
 */
export function ExercisePicker({ open, onClose, mode = "add", exclude = [], onConfirm }) {
  const list = useQuery("exercicios", exerciseService.list);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("todos");
  const [selected, setSelected] = useState([]);
  const [creator, setCreator] = useState(null);
  const all = useMemo(() => list.data ?? [], [list.data]);
  const groups = useMemo(() => [...new Set(all.map((e) => e.grupoMuscular))].sort((a, b) => a.localeCompare(b, "pt-BR")), [all]);
  const shown = all.filter((e) => !exclude.includes(e.id) && (group === "todos" || e.grupoMuscular === group) && matchesSearch(`${e.nome} ${e.grupoMuscular}`, q));
  const single = mode === "replace";

  const toggle = (id) => setSelected((s) => (single ? [id] : s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const confirm = () => {
    onConfirm(selected.map((id) => all.find((e) => e.id === id)).filter(Boolean));
    setSelected([]);
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={single ? "Trocar exercício" : "Adicionar exercícios"}
        description={single ? "Escolha o exercício que vai substituir o atual." : "Selecione um ou mais exercícios do catálogo."}
        size="lg"
        footer={
          <div className={layout.footerActions}>
            <Button variant="secondary" onClick={() => setCreator((c) => ({ n: (c?.n ?? 0) + 1, open: true }))}>
              <Plus aria-hidden="true" /> Criar exercício
            </Button>
            <Button onClick={confirm} disabled={!selected.length}>
              <Check aria-hidden="true" /> {single ? "Trocar" : `Adicionar${selected.length ? ` (${selected.length})` : ""}`}
            </Button>
          </div>
        }
      >
        <div className={layout.stackSm}>
          <label htmlFor="busca-picker" className="sr-only">
            Buscar exercício
          </label>
          <Input id="busca-picker" icon={Search} type="search" placeholder="Buscar pelo nome" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <Chips label="Grupo muscular" items={[{ id: "todos", label: "Todos" }, ...groups.map((g) => ({ id: g, label: g }))]} value={group} onChange={setGroup} />
          {list.isLoading && <SkeletonList count={4} height={64} />}
          {list.data && shown.length === 0 && <EmptyState title="Nada encontrado">Ajuste a busca ou crie um exercício novo.</EmptyState>}
          <ul className={styles.pickList} role="listbox" aria-multiselectable={!single} aria-label="Exercícios do catálogo">
            {shown.map((e) => {
              const on = selected.includes(e.id);
              return (
                <li key={e.id} role="option" aria-selected={on}>
                  <button type="button" className={cn(styles.pick, on && styles.picked)} onClick={() => toggle(e.id)}>
                    <img src={resolveImage(e.imagem)} alt="" loading="lazy" />
                    <span className={styles.pickText}>
                      <strong>{e.nome}</strong>
                      <span>{e.grupoMuscular}</span>
                    </span>
                    <span className={styles.pickMark} aria-hidden="true">
                      <Check strokeWidth={3} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </Dialog>
      {creator && (
        <ExerciseFormDialog
          key={creator.n}
          open={creator.open}
          groups={groups}
          onClose={() => setCreator({ ...creator, open: false })}
          onSaved={(ex) => {
            invalidate("exercicios");
            setCreator({ ...creator, open: false });
            setGroup("todos");
            setQ("");
            setSelected((s) => (single ? [ex.id] : [...s, ex.id]));
          }}
        />
      )}
    </>
  );
}
