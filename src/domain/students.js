import { daysSince, daysUntil, isThisWeek, startOfDay } from "./dates";

/** Dias sem treinar a partir dos quais o aluno aparece como "sem treinar". */
export const INACTIVE_DAYS = 7;
/** Faltando esse número de dias (ou menos) o plano é considerado "vencendo". */
export const EXPIRING_DAYS = 10;

export const STATUS_LABEL = {
  ativo: "Ativo",
  vencendo: "Vencendo",
  vencido: "Vencido",
  cancelado: "Cancelado",
};

export const SEX_LABEL = { feminino: "Feminino", masculino: "Masculino", outro: "Outro" };

/** Situação do aluno a partir da matrícula atual. */
export function studentStatus(matricula, now = new Date()) {
  if (!matricula) return "vencido";
  if (matricula.status === "cancelado") return "cancelado";
  const left = daysUntil(matricula.dataVencimento, now);
  if (left < 0) return "vencido";
  if (left <= EXPIRING_DAYS) return "vencendo";
  return "ativo";
}

/**
 * O aluno pode registrar treinos enquanto o período pago não terminou.
 * Plano cancelado continua válido até o vencimento (regra da tela de cancelamento).
 */
export function canTrain(matricula, now = new Date()) {
  return !!matricula && daysUntil(matricula.dataVencimento, now) >= 0;
}

/** Índices (0-6) dos dias da semana atual com pelo menos um treino concluído. */
export function trainedDaysThisWeek(history, now = new Date()) {
  const days = new Set();
  for (const h of history) if (isThisWeek(h.data, now)) days.add(new Date(h.data).getDay());
  return days;
}

/** Dias consecutivos com treino, terminando hoje ou ontem. */
export function streak(history, now = new Date()) {
  const days = new Set(history.map((h) => startOfDay(new Date(h.data)).getTime()));
  const d = startOfDay(now);
  if (!days.has(d.getTime())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(d.getTime())) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function lastWorkoutText(days) {
  if (days === null || days === undefined) return "Ainda não treinou";
  if (days === 0) return "Treinou hoje";
  if (days === 1) return "Treinou ontem";
  return `Último treino há ${days} dias`;
}

export function dueText(daysLeft) {
  if (daysLeft < 0) return `Venceu há ${Math.abs(daysLeft)} ${Math.abs(daysLeft) === 1 ? "dia" : "dias"}`;
  if (daysLeft === 0) return "Vence hoje";
  return `Vence em ${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`;
}

/** Resumo de frequência a partir do histórico (do mais recente para o mais antigo). */
export function frequencySummary(history, now = new Date()) {
  const sorted = [...history].sort((a, b) => b.data.localeCompare(a.data));
  const last = sorted[0] ?? null;
  return {
    ultimoTreino: last?.data ?? null,
    diasSemTreinar: last ? Math.max(0, daysSince(last.data, now)) : null,
    treinosSemana: sorted.filter((h) => isThisWeek(h.data, now)).length,
    treinosMes: sorted.filter((h) => daysSince(h.data, now) <= 30).length,
  };
}
