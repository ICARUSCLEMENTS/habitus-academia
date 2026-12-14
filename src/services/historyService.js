import { api } from "@/api/httpClient";

/** Histórico de treinos concluídos. */
export const historyService = {
  list: (alunoId = "me") => api.get(`/alunos/${alunoId}/historico`),
  /** { treinoId, duracaoSeg, concluidos, total, volumeKg } */
  register: (entry, alunoId = "me") => api.post(`/alunos/${alunoId}/historico`, entry),
};
