import { config } from "@/config/env";
import { usePersistentState } from "@/hooks/usePersistentState";

/**
 * Treino em andamento, salvo no navegador para sobreviver a recarregamentos
 * (o aluno pode fechar o app no meio do treino e continuar depois).
 * Formato: { treinoId, startedAt, sets: { [exercicioId]: boolean[] }, completed: string[], restEndsAt }
 */
export function useWorkoutSession() {
  return usePersistentState(config.storageKeys.workoutSession, null);
}

export function newSession(treinoId) {
  return { treinoId, startedAt: Date.now(), sets: {}, completed: [], restEndsAt: null };
}
