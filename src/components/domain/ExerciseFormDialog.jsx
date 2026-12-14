import { useId, useRef, useState } from "react";
import { ImagePlus, Save } from "lucide-react";
import { resolveImage } from "@/assets/media";
import { FormField } from "@/components/forms/FormField";
import { Button, Dialog, Field, Notice, useToast } from "@/components/ui";
import { useForm } from "@/hooks/useForm";
import { useQuery } from "@/hooks/useQuery";
import { exerciseService } from "@/services";
import { rules } from "@/domain/validators";
import { resizeImage } from "@/utils/image";
import { cn } from "@/utils/cn";
import layout from "@/styles/layout.module.css";
import styles from "./ExerciseFormDialog.module.css";

const GALLERY = ["squat", "legpress", "deadlift", "hipthrust", "bench", "pulldown", "shoulder", "curl", "triceps", "plank", "treadmill"];

const schema = {
  nome: [rules.required("Informe o nome do exercício."), rules.minLength(3), rules.maxLength(60)],
  grupoMuscular: [rules.required("Informe o grupo muscular."), rules.minLength(3)],
  imagem: [rules.required("Escolha uma imagem da galeria ou envie uma foto.")],
  descricao: [rules.maxLength(500)],
};

/**
 * Criar ou editar um exercício do catálogo.
 * @param groups grupos musculares existentes (sugestões no campo)
 * @param onSaved recebe o exercício salvo
 */
export function ExerciseFormDialog({ open, onClose, exercise, groups = [], onSaved }) {
  const toast = useToast();
  const listId = useId();
  const fileRef = useRef(null);
  const [reading, setReading] = useState(false);
  const equipment = useQuery("equipamentos", exerciseService.equipment);

  const form = useForm({
    initialValues: {
      nome: exercise?.nome ?? "",
      grupoMuscular: exercise?.grupoMuscular ?? "",
      imagem: exercise?.imagem ?? "",
      descricao: exercise?.descricao ?? "",
      dicas: (exercise?.dicas ?? []).join("\n"),
      equipamentoIds: exercise?.equipamentoIds ?? [],
    },
    schema,
    onSubmit: async (v) => {
      const payload = {
        nome: v.nome.trim(),
        grupoMuscular: v.grupoMuscular.trim(),
        imagem: v.imagem,
        descricao: v.descricao.trim(),
        dicas: v.dicas.split("\n").map((d) => d.trim()).filter(Boolean),
        equipamentoIds: v.equipamentoIds,
      };
      const saved = exercise ? await exerciseService.update(exercise.id, payload) : await exerciseService.create(payload);
      toast.success(exercise ? "Exercício atualizado" : "Exercício criado", { description: saved.nome });
      onSaved?.(saved);
    },
  });

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReading(true);
    try {
      form.setValue("imagem", await resizeImage(file));
    } catch (err) {
      form.setErrors((x) => ({ ...x, imagem: err.message }));
    } finally {
      setReading(false);
    }
  };

  const toggleEquip = (id) => {
    const list = form.values.equipamentoIds;
    form.setValue("equipamentoIds", list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  return (
    <Dialog
      open={open}
      onClose={form.isSubmitting ? () => {} : onClose}
      dismissible={!form.isSubmitting}
      title={exercise ? "Editar exercício" : "Criar exercício"}
      description={exercise ? undefined : "Novos exercícios entram com 3 séries de 15 e 60s de descanso; ajuste no treino."}
      size="lg"
      footer={
        <div className={layout.footerActions}>
          <Button variant="secondary" onClick={onClose} disabled={form.isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form="form-exercicio" loading={form.isSubmitting}>
            <Save aria-hidden="true" /> {exercise ? "Salvar" : "Criar exercício"}
          </Button>
        </div>
      }
    >
      <form id="form-exercicio" onSubmit={form.handleSubmit} noValidate className={layout.stack}>
        {form.formError && <Notice tone="danger">{form.formError}</Notice>}
        <div className={layout.grid2}>
          <FormField form={form} name="nome" label="Nome" required placeholder="Ex.: Remada Curvada - Barra" maxLength={60} data-autofocus />
          <FormField form={form} name="grupoMuscular" label="Grupo muscular" required placeholder="Ex.: Dorsal" list={listId} autoComplete="off" />
          <datalist id={listId}>
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>

        <Field label="Imagem" required error={form.errors.imagem} name="imagem">
          <div className={styles.imageField} id="field-imagem" tabIndex={-1}>
            <div className={styles.preview}>
              {form.values.imagem ? <img src={resolveImage(form.values.imagem)} alt="Imagem escolhida" /> : <span>Nenhuma imagem</span>}
            </div>
            <div className={styles.imageSide}>
              <p className={layout.tiny}>Escolha da galeria:</p>
              <div className={styles.gallery} role="group" aria-label="Galeria de imagens">
                {GALLERY.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={cn(styles.thumb, form.values.imagem === `asset:${k}` && styles.selected)}
                    aria-pressed={form.values.imagem === `asset:${k}`}
                    aria-label={`Imagem ${k}`}
                    onClick={() => form.setValue("imagem", `asset:${k}`)}
                  >
                    <img src={resolveImage(`asset:${k}`)} alt="" />
                  </button>
                ))}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={pickFile} tabIndex={-1} aria-hidden="true" />
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} loading={reading}>
                <ImagePlus aria-hidden="true" /> Enviar foto
              </Button>
            </div>
          </div>
        </Field>

        <Field label="Equipamentos" name="equipamentoIds" hint="Toque para marcar ou desmarcar.">
          <div className={styles.equip} role="group" aria-label="Equipamentos">
            {(equipment.data ?? []).map((q) => (
              <button key={q.id} type="button" className={styles.equipBtn} aria-pressed={form.values.equipamentoIds.includes(q.id)} onClick={() => toggleEquip(q.id)}>
                {q.nome}
              </button>
            ))}
          </div>
        </Field>

        <FormField form={form} name="descricao" label="Descrição" control="textarea" rows={2} maxLength={500} counter />
        <FormField form={form} name="dicas" label="Dicas de execução" control="textarea" rows={3} hint="Uma dica por linha (até 8)." />
      </form>
    </Dialog>
  );
}
