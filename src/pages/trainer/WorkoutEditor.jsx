import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowUp, ChevronDown, History, Link2, Plus, Replace, RotateCcw, Save, Trash2, Unlink } from "lucide-react";
import { Page } from "@/layouts/Page";
import { resolveImage } from "@/assets/media";
import { Badge, Button, Card, Collapse, ConfirmDialog, EmptyState, ErrorState, Field, IconButton, Input, Notice, NumberStepper, SectionTitle, SkeletonList, useToast } from "@/components/ui";
import { useQuery } from "@/hooks/useQuery";
import { useMutation } from "@/hooks/useMutation";
import { studentService, workoutService } from "@/services";
import { fmtDateTime } from "@/domain/dates";
import { firstName } from "@/domain/format";
import { MAX_SETS, resizeWeights, sanitizeBisets, weightsLabel } from "@/domain/workouts";
import { cn } from "@/utils/cn";
import layout from "@/styles/layout.module.css";
import { ExercisePicker } from "./ExercisePicker";
import styles from "./WorkoutEditor.module.css";

let uidSeq = 0;
const uid = () => `it-${++uidSeq}`;

const toItem = (e) => ({
  uid: uid(),
  id: e.id,
  nome: e.nome,
  grupoMuscular: e.grupoMuscular,
  imagem: e.imagem,
  series: e.series,
  repeticoes: String(e.repeticoes),
  cargas: [...(e.cargas ?? [])],
  descansoSeg: e.descansoSeg,
  biset: e.biset ?? null,
});

/** Exercício novo do catálogo entra com a prescrição padrão dele (ou 3 × 15, 60s). */
const fromCatalog = (e) => {
  const p = e.padrao ?? { series: 3, repeticoes: "15", cargas: [], descansoSeg: 60 };
  return toItem({ ...e, series: p.series, repeticoes: p.repeticoes, cargas: p.cargas, descansoSeg: p.descansoSeg, biset: null });
};

const snapshot = (items) => JSON.stringify(items.map(({ uid: _u, ...rest }) => rest));

function validateItem(it) {
  const errors = {};
  if (!String(it.repeticoes).trim()) errors.repeticoes = "Informe as repetições (ex.: 12 ou 12/10/8 ou 40s).";
  else if (String(it.repeticoes).length > 30) errors.repeticoes = "Máximo de 30 caracteres.";
  const d = Number(it.descansoSeg);
  if (!Number.isFinite(d) || d < 0 || d > 600) errors.descansoSeg = "Entre 0 e 600 segundos.";
  if (it.cargas.some((c) => !Number.isFinite(Number(c)) || Number(c) < 0 || Number(c) > 1000)) errors.cargas = "Cada carga deve ficar entre 0 e 1000 kg.";
  return errors;
}

function describeChanges(base, items, treinoNome) {
  const before = new Set(base.map((x) => x.id));
  const after = new Set(items.map((x) => x.id));
  const added = items.filter((x) => !before.has(x.id)).length;
  const removed = base.filter((x) => !after.has(x.id)).length;
  const parts = [];
  if (added) parts.push(`${added} exercício(s) adicionado(s)`);
  if (removed) parts.push(`${removed} removido(s)`);
  const kept = items.filter((x) => before.has(x.id));
  const tuned = kept.some((x) => {
    const b = base.find((y) => y.id === x.id);
    return b.series !== x.series || b.repeticoes !== x.repeticoes || b.descansoSeg !== x.descansoSeg || b.cargas.join() !== x.cargas.join() || b.biset !== x.biset;
  });
  if (tuned) parts.push("séries, cargas ou descanso ajustados");
  const orderChanged = kept.map((x) => x.id).join() !== base.filter((x) => after.has(x.id)).map((x) => x.id).join();
  if (orderChanged) parts.push("ordem alterada");
  return `${treinoNome}: ${parts.join(", ") || "atualizado"}`;
}

function ItemEditor({ it, index, total, open, errors, onToggle, onChange, onMove, onRemove, onReplace, onBiset, linkedNext, canLinkNext }) {
  const bodyId = `editor-${it.uid}`;
  const withLoad = it.cargas.length > 0;
  return (
    <li className={cn(styles.item, open && styles.itemOpen, it.biset && styles.itemBiset, Object.keys(errors).length && styles.itemError)}>
      <div className={styles.itemHead}>
        <button type="button" className={styles.itemMain} onClick={onToggle} aria-expanded={open} aria-controls={bodyId}>
          <span className={styles.order}>{index + 1}</span>
          <img src={resolveImage(it.imagem)} alt="" className={styles.itemImg} />
          <span className={styles.itemText}>
            <strong>{it.nome}</strong>
            <span>
              {it.series} × {it.repeticoes} · {weightsLabel(it)} · {it.descansoSeg}s
            </span>
            {it.biset && <Badge tone="soft">Bi-set</Badge>}
          </span>
          <ChevronDown className={styles.chev} aria-hidden="true" />
        </button>
        <div className={styles.move}>
          <IconButton size="sm" ghost label={`Mover ${it.nome} para cima`} onClick={() => onMove(-1)} disabled={index === 0}>
            <ArrowUp />
          </IconButton>
          <IconButton size="sm" ghost label={`Mover ${it.nome} para baixo`} onClick={() => onMove(1)} disabled={index === total - 1}>
            <ArrowDown />
          </IconButton>
        </div>
      </div>
      <Collapse open={open} id={bodyId}>
        <div className={styles.itemBody}>
          <div className={styles.fields}>
            <Field label="Séries" name={`series-${it.uid}`}>
              <NumberStepper
                label="séries"
                value={it.series}
                min={1}
                max={MAX_SETS}
                onChange={(n) => onChange({ series: n, cargas: withLoad ? resizeWeights(it.cargas, n) : [] })}
              />
            </Field>
            <Field label="Repetições" required hint="Ex.: 12, 12/10/8 ou 40s" error={errors.repeticoes} name={`reps-${it.uid}`}>
              <Input value={it.repeticoes} maxLength={30} onChange={(e) => onChange({ repeticoes: e.target.value })} />
            </Field>
            <Field label="Descanso (s)" error={errors.descansoSeg} name={`desc-${it.uid}`}>
              <Input type="number" inputMode="numeric" min={0} max={600} step={15} value={it.descansoSeg} onChange={(e) => onChange({ descansoSeg: e.target.value === "" ? "" : Number(e.target.value) })} />
            </Field>
          </div>

          <div className={styles.loadHead}>
            <label className={styles.switch}>
              <input
                type="checkbox"
                checked={withLoad}
                onChange={(e) => onChange({ cargas: e.target.checked ? Array.from({ length: it.series }, () => 10) : [] })}
              />
              <span aria-hidden="true" />
              Usar carga (kg) por série
            </label>
          </div>
          {withLoad && (
            <div className={styles.loads} role="group" aria-label="Carga por série">
              {it.cargas.map((c, k) => (
                <label key={k} className={styles.load}>
                  <span>{k + 1}ª</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={1000}
                    step={0.5}
                    value={c}
                    aria-label={`Carga da ${k + 1}ª série em kg`}
                    onChange={(e) => onChange({ cargas: it.cargas.map((x, j) => (j === k ? (e.target.value === "" ? "" : Number(e.target.value)) : x)) })}
                  />
                </label>
              ))}
            </div>
          )}
          {errors.cargas && <p className={styles.err}>{errors.cargas}</p>}

          <div className={styles.itemActions}>
            <Button variant="ghost" size="sm" onClick={onReplace}>
              <Replace aria-hidden="true" /> Trocar
            </Button>
            {(linkedNext || canLinkNext) && (
              <Button variant="ghost" size="sm" onClick={onBiset} aria-pressed={linkedNext}>
                {linkedNext ? <Unlink aria-hidden="true" /> : <Link2 aria-hidden="true" />} {linkedNext ? "Desfazer bi-set" : "Bi-set com o próximo"}
              </Button>
            )}
            <Button variant="dangerGhost" size="sm" onClick={onRemove} disabled={total <= 1} title={total <= 1 ? "O treino precisa ter ao menos um exercício" : undefined}>
              <Trash2 aria-hidden="true" /> Remover
            </Button>
          </div>
        </div>
      </Collapse>
    </li>
  );
}

function Editor({ alunoId, treino, aluno, changes }) {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [base, setBase] = useState(() => treino.exercicios.map(toItem));
  const [items, setItems] = useState(base);
  const [openUid, setOpenUid] = useState(null);
  const [errors, setErrors] = useState({});
  const [picker, setPicker] = useState(null); // { mode, uid?, n }
  const [confirm, setConfirm] = useState(null); // { type, uid? }
  const listRef = useRef(null);
  const dirty = snapshot(items) !== snapshot(base);
  const keys = [`aluno:${alunoId}:treino`, `aluno:${alunoId}:treinos`, `aluno:${alunoId}:alteracoes`, "exercicios"];

  // Aviso do navegador ao recarregar/fechar com alterações não salvas.
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const update = (next) => setItems(sanitizeBisets(next));
  const patch = (u, changesObj) => {
    update(items.map((x) => (x.uid === u ? { ...x, ...changesObj } : x)));
    if (errors[u]) setErrors((e) => ({ ...e, [u]: validateItem({ ...items.find((x) => x.uid === u), ...changesObj }) }));
  };
  const move = (i, dir) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    update(next);
    requestAnimationFrame(() => listRef.current?.querySelectorAll("li")[i + dir]?.querySelector("button")?.focus());
  };
  const toggleBiset = (i) => {
    const a = items[i];
    const b = items[i + 1];
    if (!b) return;
    if (a.biset && a.biset === b.biset) return update(items.map((x) => (x.biset === a.biset ? { ...x, biset: null } : x)));
    const id = `bs-${a.uid}`;
    return update(items.map((x) => (x.uid === a.uid || x.uid === b.uid ? { ...x, biset: id } : x.biset && (x.biset === a.biset || x.biset === b.biset) ? { ...x, biset: null } : x)));
  };

  const save = useMutation(
    () =>
      workoutService.saveCustom(
        alunoId,
        treino.id,
        items.map((x) => ({ exercicioId: x.id, series: x.series, repeticoes: String(x.repeticoes).trim(), cargas: x.cargas.map(Number), descansoSeg: Number(x.descansoSeg), biset: x.biset })),
        describeChanges(base, items, treino.nome),
      ),
    {
      invalidates: keys,
      onSuccess: (saved) => {
        const fresh = saved.exercicios.map(toItem);
        setBase(fresh);
        setItems(fresh);
        setOpenUid(null);
        toast.success("Treino salvo", { description: `${firstName(aluno.nome)} já vê a versão atualizada.` });
      },
      onError: (err) => toast.error("Não foi possível salvar", { description: err.message }),
    },
  );
  const reset = useMutation(() => workoutService.resetCustom(alunoId, treino.id), {
    invalidates: keys,
    onSuccess: (saved) => {
      const fresh = saved.exercicios.map(toItem);
      setBase(fresh);
      setItems(fresh);
      setConfirm(null);
      toast.info("Treino restaurado para o padrão da academia");
    },
    onError: (err) => toast.error("Não foi possível restaurar", { description: err.message }),
  });

  const trySave = () => {
    const errs = Object.fromEntries(items.map((x) => [x.uid, validateItem(x)]).filter(([, e]) => Object.keys(e).length));
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      setOpenUid(first);
      toast.error("Confira os campos destacados", { description: "Há exercícios com dados inválidos." });
      return;
    }
    save.mutate();
  };

  const leave = () => (location.key !== "default" ? navigate(-1) : navigate(`/professor/alunos/${alunoId}?aba=treinos`));

  const onPicked = (list) => {
    if (picker.mode === "replace") {
      const ex = list[0];
      if (ex) update(items.map((x) => (x.uid === picker.uid ? { ...fromCatalog(ex), uid: x.uid, biset: x.biset } : x)));
      toast.info("Exercício trocado", { description: "Revise séries e cargas antes de salvar." });
    } else if (list.length) {
      const added = list.map(fromCatalog);
      update([...items, ...added]);
      setOpenUid(added[0].uid);
      toast.success(`${list.length} exercício(s) adicionado(s)`, { description: "Ajuste a prescrição e salve." });
    }
    setPicker({ ...picker, open: false });
  };

  const footer = (
    <div className={layout.footerActions}>
      <Button variant="secondary" size="lg" onClick={() => setConfirm({ type: "discard" })} disabled={!dirty || save.isPending}>
        Descartar
      </Button>
      <Button size="lg" onClick={trySave} loading={save.isPending} disabled={!dirty}>
        <Save aria-hidden="true" /> Salvar treino
      </Button>
    </div>
  );

  return (
    <Page
      title={`${treino.nome} · ${firstName(aluno.nome)}`}
      back={`/professor/alunos/${alunoId}?aba=treinos`}
      onBack={() => (dirty ? setConfirm({ type: "leave" }) : leave())}
      footer={footer}
      docTitle={`Editar ${treino.nome}`}
      width="wide"
      actions={
        treino.personalizado && (
          <Button variant="ghost" size="sm" onClick={() => setConfirm({ type: "reset" })} aria-label="Restaurar treino padrão">
            <RotateCcw aria-hidden="true" /> <span className={styles.hideSm}>Restaurar padrão</span>
          </Button>
        )
      }
    >
      <div className={layout.split}>
        <div className={layout.stack}>
          <div className={layout.between}>
            <div className={layout.inline}>
              <Badge tone="primary">Treino {treino.letra}</Badge>
              {treino.personalizado ? <Badge tone="soft">Personalizado</Badge> : <Badge tone="neutral">Padrão da academia</Badge>}
              {dirty && (
                <Badge tone="warning" pop>
                  Alterações não salvas
                </Badge>
              )}
            </div>
            <Button variant="secondary" size="sm" onClick={() => setPicker((p) => ({ mode: "add", open: true, n: (p?.n ?? 0) + 1 }))}>
              <Plus aria-hidden="true" /> Adicionar exercício
            </Button>
          </div>
          {!treino.personalizado && !dirty && <Notice tone="info">Ao salvar, este treino passa a ser personalizado para {firstName(aluno.nome)}. O padrão da academia continua igual para os demais.</Notice>}

          {items.length === 0 ? (
            <EmptyState title="Sem exercícios" />
          ) : (
            <ol ref={listRef} className={styles.list} aria-label="Exercícios do treino">
              {items.map((it, i) => (
                <ItemEditor
                  key={it.uid}
                  it={it}
                  index={i}
                  total={items.length}
                  open={openUid === it.uid}
                  errors={errors[it.uid] ?? {}}
                  onToggle={() => setOpenUid(openUid === it.uid ? null : it.uid)}
                  onChange={(c) => patch(it.uid, c)}
                  onMove={(dir) => move(i, dir)}
                  onRemove={() => setConfirm({ type: "remove", uid: it.uid })}
                  onReplace={() => setPicker((p) => ({ mode: "replace", uid: it.uid, open: true, n: (p?.n ?? 0) + 1 }))}
                  onBiset={() => toggleBiset(i)}
                  linkedNext={!!it.biset && items[i + 1]?.biset === it.biset}
                  canLinkNext={i < items.length - 1 && !(it.biset && items[i - 1]?.biset === it.biset)}
                />
              ))}
            </ol>
          )}
        </div>

        <aside className={layout.aside}>
          <Card>
            <SectionTitle as="h2">
              <History aria-hidden="true" className={styles.hIcon} /> Alterações deste treino
            </SectionTitle>
            {changes.length === 0 ? (
              <p className={layout.tiny}>Nenhuma alteração registrada.</p>
            ) : (
              <ul className={styles.changes}>
                {changes.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    <strong>{c.descricao}</strong>
                    <span>
                      {c.professorNome} · {fmtDateTime(c.data)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>

      {picker && (
        <ExercisePicker
          key={picker.n}
          open={picker.open}
          mode={picker.mode}
          exclude={items.map((x) => x.id)}
          onClose={() => setPicker({ ...picker, open: false })}
          onConfirm={onPicked}
        />
      )}

      <ConfirmDialog
        open={confirm?.type === "remove"}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          const removed = items.find((x) => x.uid === confirm.uid);
          update(items.filter((x) => x.uid !== confirm.uid));
          setConfirm(null);
          toast.info("Exercício removido", { description: `${removed?.nome}. Salve para confirmar.` });
        }}
        title="Remover exercício?"
        description="Ele sai deste treino do aluno. A alteração só vale depois de salvar."
        confirmLabel="Remover"
        danger
      />
      <ConfirmDialog
        open={confirm?.type === "discard"}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          setItems(base);
          setErrors({});
          setConfirm(null);
        }}
        title="Descartar alterações?"
        description="O treino volta a ficar como estava quando você abriu."
        confirmLabel="Descartar"
        danger
      />
      <ConfirmDialog
        open={confirm?.type === "leave"}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          setItems(base);
          leave();
        }}
        title="Sair sem salvar?"
        description="As alterações feitas neste treino serão perdidas."
        confirmLabel="Sair sem salvar"
        cancelLabel="Continuar editando"
        danger
      />
      <ConfirmDialog
        open={confirm?.type === "reset"}
        onClose={() => setConfirm(null)}
        onConfirm={() => reset.mutate()}
        loading={reset.isPending}
        title="Restaurar o treino padrão?"
        description={`A personalização de ${firstName(aluno.nome)} neste treino será apagada e ele volta ao padrão da academia.`}
        confirmLabel="Restaurar"
        danger
      />
    </Page>
  );
}

export default function WorkoutEditor() {
  const { alunoId, treinoId } = useParams();
  const student = useQuery(`aluno:${alunoId}`, () => studentService.get(alunoId));
  const workout = useQuery(`aluno:${alunoId}:treino:${treinoId}`, () => workoutService.getForStudent(treinoId, alunoId));
  const changes = useQuery(`aluno:${alunoId}:alteracoes:${treinoId}`, () => workoutService.changes(alunoId, treinoId));
  const ready = student.data && workout.data;
  const error = student.error ?? workout.error;

  const editorKey = useMemo(() => (workout.data ? `${treinoId}-${workout.data.personalizado}` : treinoId), [workout.data, treinoId]);

  if (!ready) {
    return (
      <Page title="Editar treino" back={`/professor/alunos/${alunoId}?aba=treinos`} docTitle="Editar treino">
        {error ? <ErrorState error={error} onRetry={() => (student.refetch(), workout.refetch())} /> : <SkeletonList count={5} height={84} />}
      </Page>
    );
  }
  return <Editor key={editorKey} alunoId={alunoId} treino={workout.data} aluno={student.data} changes={changes.data ?? []} />;
}
