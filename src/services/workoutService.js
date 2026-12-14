import { api } from "@/api/httpClient";

/** Treinos do aluno (padrão da academia ou personalizados pelo professor) e agenda semanal. */
export const workoutService = {
  templates: () => api.get("/treinos"),
  listForStudent: (alunoId = "me") => api.get(`/alunos/${alunoId}/treinos`),
  getForStudent: (treinoId, alunoId = "me") => api.get(`/alunos/${alunoId}/treinos/${treinoId}`),
  /** exercicios: [{ exercicioId, series, repeticoes, cargas, descansoSeg, biset }] */
  saveCustom: (alunoId, treinoId, exercicios, descricao) =>
    api.put(`/alunos/${alunoId}/treinos/${treinoId}`, { exercicios, descricao }),
  resetCustom: (alunoId, treinoId) => api.delete(`/alunos/${alunoId}/treinos/${treinoId}`),
  changes: (alunoId, treinoId) => api.get(`/alunos/${alunoId}/alteracoes`, treinoId ? { treinoId } : undefined),
  saveSchedule: (alunoId, agenda) => api.put(`/alunos/${alunoId}/agenda`, { agenda }),
  resetSchedule: (alunoId) => api.delete(`/alunos/${alunoId}/agenda`),
};
