import { parseDecimal } from "./format";

/** Medidas corporais (cm) sempre exibidas, na ordem da avaliação. */
export const MEASURE_LABELS = ["Braço", "Ombro", "Cintura", "Abdômen", "Quadril", "Coxa", "Panturrilha"];
/** Medidas em que diminuir é a evolução desejada. */
export const LOWER_IS_BETTER = ["Cintura", "Abdômen"];

export const bmi = (e) => e.peso / (e.altura * e.altura);

export function bmiLabel(v) {
  if (v < 18.5) return "Abaixo do peso";
  if (v < 25) return "Peso normal";
  if (v < 30) return "Sobrepeso";
  return "Obesidade";
}

export const leanMass = (peso, gordura) => Math.round(peso * (1 - gordura / 100) * 10) / 10;

/** Limites aceitos em uma avaliação física. */
export const EVALUATION_LIMITS = {
  peso: [20, 300],
  altura: [1, 2.5],
  gordura: [2, 70],
  fcRepouso: [30, 220],
  medida: [5, 250],
};

/** Formulário vazio de avaliação. */
export const emptyEvaluationForm = (today) => ({
  data: today,
  peso: "",
  altura: "",
  gordura: "",
  fcRepouso: "",
  gorduraVisceral: "",
  objetivo: "",
  problemas: "",
  observacoes: "",
  medidas: Object.fromEntries(MEASURE_LABELS.map((m) => [m, ""])),
});

/** Converte uma avaliação existente no formato do formulário (para edição). */
export function evaluationToForm(e) {
  const str = (n) => (n === null || n === undefined ? "" : String(n).replace(".", ","));
  return {
    data: e.data,
    peso: str(e.peso),
    altura: str(e.altura),
    gordura: str(e.gordura),
    fcRepouso: str(e.fcRepouso),
    gorduraVisceral: str(e.gorduraVisceral),
    objetivo: e.objetivo ?? "",
    problemas: (e.problemas ?? []).join("\n"),
    observacoes: e.observacoes ?? "",
    medidas: Object.fromEntries(MEASURE_LABELS.map((m) => [m, str(e.medidas?.find((x) => x.rotulo === m)?.valor)])),
  };
}

/**
 * Valida o formulário e devolve { errors, value }.
 * Aceita altura em centímetros (165 vira 1,65 m).
 */
export function validateEvaluation(form, today) {
  const errors = {};
  const inRange = (v, [min, max]) => Number.isFinite(v) && v >= min && v <= max;

  if (!form.data) errors.data = "Informe a data da avaliação.";
  else if (form.data > today) errors.data = "A data não pode estar no futuro.";

  const peso = parseDecimal(form.peso);
  if (!inRange(peso, EVALUATION_LIMITS.peso)) errors.peso = "Informe o peso entre 20 e 300 kg (ex.: 64,2).";

  let altura = parseDecimal(form.altura);
  if (altura > 3) altura = altura / 100;
  if (!inRange(altura, EVALUATION_LIMITS.altura)) errors.altura = "Informe a altura em metros (ex.: 1,65).";

  const gordura = parseDecimal(form.gordura);
  if (!inRange(gordura, EVALUATION_LIMITS.gordura)) errors.gordura = "Informe a gordura entre 2 e 70% (ex.: 22,4).";

  const fcRepouso = parseDecimal(form.fcRepouso);
  if (!inRange(fcRepouso, EVALUATION_LIMITS.fcRepouso)) errors.fcRepouso = "Informe a FC entre 30 e 220 bpm.";

  let gorduraVisceral = null;
  if (String(form.gorduraVisceral).trim()) {
    gorduraVisceral = parseDecimal(form.gorduraVisceral);
    if (!inRange(gorduraVisceral, [1, 59])) errors.gorduraVisceral = "Nível entre 1 e 59.";
  }

  const medidas = [];
  for (const rotulo of MEASURE_LABELS) {
    const raw = String(form.medidas[rotulo] ?? "").trim();
    if (!raw) continue;
    const valor = parseDecimal(raw);
    if (!inRange(valor, EVALUATION_LIMITS.medida)) errors[`medida_${rotulo}`] = "Valor inválido.";
    else medidas.push({ rotulo, valor });
  }

  if (form.observacoes.length > 1000) errors.observacoes = "Use no máximo 1000 caracteres.";

  const value = {
    data: form.data,
    peso,
    altura: Math.round(altura * 100) / 100,
    gordura,
    fcRepouso: Math.round(fcRepouso),
    gorduraVisceral,
    massaMagra: Number.isFinite(peso) && Number.isFinite(gordura) ? leanMass(peso, gordura) : null,
    objetivo: form.objetivo.trim(),
    problemas: form.problemas.split("\n").map((x) => x.trim()).filter(Boolean),
    observacoes: form.observacoes.trim(),
    medidas,
  };
  return { errors, value };
}
