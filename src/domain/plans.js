import { addMonths, daysUntil, toYmd } from "./dates";

/** Valor total do plano (valor mensal × duração). */
export const planTotal = (plan) => plan.valor * plan.duracaoMeses;

/** Total sem o desconto do plano. */
export const planOriginalTotal = (plan) =>
  plan.desconto ? (plan.valor / (1 - plan.desconto / 100)) * plan.duracaoMeses : planTotal(plan);

export const monthsLabel = (n) => `${n} ${n > 1 ? "meses" : "mês"}`;

/**
 * Data a partir da qual uma renovação conta: o vencimento atual, se o plano está ativo e ainda não venceu;
 * senão, hoje.
 */
export function renewalStart(matricula, now = new Date()) {
  const today = toYmd(now);
  return matricula.status === "ativo" && matricula.dataVencimento > today ? matricula.dataVencimento : today;
}

export function renewalEnd(matricula, plan, now = new Date()) {
  return addMonths(renewalStart(matricula, now), plan.duracaoMeses);
}

/** Percentual do período do plano já utilizado (0 a 100). */
export function planProgress(matricula, now = new Date()) {
  const total = Math.max(1, daysUntil(matricula.dataVencimento, new Date(`${matricula.dataInicio}T12:00:00`)));
  const left = daysUntil(matricula.dataVencimento, now);
  return Math.min(100, Math.max(0, ((total - left) / total) * 100));
}
