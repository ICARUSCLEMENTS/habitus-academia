import { ageFrom } from "./dates";
import { onlyDigits } from "./format";

/**
 * Validadores reutilizáveis. Cada um recebe o valor (e o formulário inteiro)
 * e devolve uma mensagem de erro ou null.
 */
export const rules = {
  required: (msg = "Campo obrigatório.") => (v) => (String(v ?? "").trim() ? null : msg),
  minLength: (n, msg) => (v) => (String(v ?? "").trim().length >= n ? null : msg ?? `Mínimo de ${n} caracteres.`),
  maxLength: (n, msg) => (v) => (String(v ?? "").length <= n ? null : msg ?? `Máximo de ${n} caracteres.`),
  email: (msg = "Informe um e-mail válido.") => (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v ?? "").trim()) ? null : msg,
  phone: (msg = "Informe um telefone com DDD.") => (v) => ([10, 11].includes(onlyDigits(v).length) ? null : msg),
  username: (msg = "Use de 3 a 30 letras minúsculas, números, ponto ou _.") => (v) =>
    /^[a-z0-9._]{3,30}$/.test(String(v ?? "").trim()) ? null : msg,
  fullName: (msg = "Informe nome e sobrenome.") => (v) =>
    String(v ?? "").trim().split(/\s+/).filter((p) => p.length >= 2).length >= 2 ? null : msg,
  birthDate: (min = 12, max = 100) => (v) => {
    if (!v) return "Informe a data de nascimento.";
    const age = ageFrom(v);
    if (Number.isNaN(age) || age < min) return `É preciso ter ao menos ${min} anos.`;
    if (age > max) return "Confira a data de nascimento.";
    return null;
  },
  oneOf: (list, msg = "Escolha uma opção.") => (v) => (list.includes(v) ? null : msg),
  matches: (field, msg = "Os valores não conferem.") => (v, form) => (v === form[field] ? null : msg),
};

/** Aplica um esquema { campo: [regras] } e devolve { campo: mensagem } só com os campos inválidos. */
export function validate(schema, form) {
  const errors = {};
  for (const [field, fieldRules] of Object.entries(schema)) {
    for (const rule of fieldRules) {
      const msg = rule(form[field], form);
      if (msg) {
        errors[field] = msg;
        break;
      }
    }
  }
  return errors;
}

/** Força da senha de 0 a 4, para o indicador do cadastro. */
export function passwordStrength(pw = "") {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export const STRENGTH_LABEL = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];
