import { useState } from "react";
import { Save } from "lucide-react";
import { Button, CharCounter, Dialog, Field, Input, Notice, TextArea } from "@/components/ui";
import { emptyEvaluationForm, evaluationToForm, MEASURE_LABELS, validateEvaluation } from "@/domain/evaluations";
import { toYmd } from "@/domain/dates";
import layout from "@/styles/layout.module.css";
import styles from "./Student.module.css";

const NUMERIC = [
  { name: "peso", label: "Peso (kg)", placeholder: "64,2", required: true },
  { name: "altura", label: "Altura (m)", placeholder: "1,65", required: true, hint: "Aceita também em cm (165)." },
  { name: "gordura", label: "Gordura corporal (%)", placeholder: "22,4", required: true },
  { name: "fcRepouso", label: "FC de repouso (bpm)", placeholder: "64", required: true },
  { name: "gorduraVisceral", label: "Gordura visceral", placeholder: "4", hint: "Opcional (nível 1–59)." },
];

/** Formulário de avaliação física (nova ou edição), com validação antes do envio. */
export function EvaluationForm({ open, onClose, initial, onSubmit, saving, apiError }) {
  const today = toYmd();
  const [form, setForm] = useState(() => (initial ? evaluationToForm(initial) : emptyEvaluationForm(today)));
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);

  const set = (name, value) => {
    const next = { ...form, [name]: value };
    setForm(next);
    if (tried) setErrors(validateEvaluation(next, today).errors);
  };
  const setMeasure = (rotulo, value) => {
    const next = { ...form, medidas: { ...form.medidas, [rotulo]: value } };
    setForm(next);
    if (tried) setErrors(validateEvaluation(next, today).errors);
  };

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    const { errors: errs, value } = validateEvaluation(form, today);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      requestAnimationFrame(() => document.querySelector(`[name="${first}"]`)?.focus());
      return;
    }
    onSubmit(value);
  };

  const numberInput = (name, props = {}) => (
    <Input name={name} inputMode="decimal" autoComplete="off" value={form[name]} onChange={(e) => set(name, e.target.value.replace(/[^\d.,]/g, ""))} {...props} />
  );

  return (
    <Dialog
      open={open}
      onClose={saving ? () => {} : onClose}
      dismissible={!saving}
      title={initial ? "Editar avaliação" : "Nova avaliação"}
      description="Campos com * são obrigatórios. Use vírgula ou ponto para decimais."
      size="lg"
      footer={
        <div className={layout.footerActions}>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="form-avaliacao" loading={saving}>
            <Save aria-hidden="true" /> Salvar avaliação
          </Button>
        </div>
      }
    >
      <form id="form-avaliacao" onSubmit={submit} noValidate className={layout.stack}>
        {tried && Object.keys(errors).length > 0 && <Notice tone="danger">Confira os {Object.keys(errors).length} campo(s) destacados.</Notice>}
        {apiError && <Notice tone="danger">{apiError}</Notice>}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Composição corporal</legend>
          <div className={layout.grid2}>
            <Field label="Data da avaliação" required error={errors.data} name="data">
              <Input name="data" type="date" max={today} value={form.data} onChange={(e) => set("data", e.target.value)} data-autofocus />
            </Field>
            {NUMERIC.map((f) => (
              <Field key={f.name} label={f.label} required={f.required} hint={f.hint} error={errors[f.name]} name={f.name}>
                {numberInput(f.name, { placeholder: f.placeholder })}
              </Field>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Medidas (cm) — opcionais</legend>
          <div className={styles.measures}>
            {MEASURE_LABELS.map((r) => (
              <Field key={r} label={r} error={errors[`medida_${r}`]} name={`medida_${r}`}>
                <Input name={`medida_${r}`} inputMode="decimal" autoComplete="off" value={form.medidas[r]} onChange={(e) => setMeasure(r, e.target.value.replace(/[^\d.,]/g, ""))} />
              </Field>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Acompanhamento</legend>
          <Field label="Objetivo" name="objetivo">
            <Input name="objetivo" value={form.objetivo} maxLength={120} onChange={(e) => set("objetivo", e.target.value)} placeholder="Ex.: Hipertrofia e redução de gordura" />
          </Field>
          <Field label="Restrições e queixas" hint="Uma por linha." name="problemas">
            <TextArea name="problemas" rows={3} value={form.problemas} onChange={(e) => set("problemas", e.target.value)} placeholder={"Dor lombar leve\nDesconforto no joelho"} />
          </Field>
          <Field label="Observações" error={errors.observacoes} name="observacoes" counter={<CharCounter value={form.observacoes} max={1000} />}>
            <TextArea name="observacoes" rows={4} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
          </Field>
        </fieldset>
      </form>
    </Dialog>
  );
}
