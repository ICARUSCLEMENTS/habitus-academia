import { api } from "@/api/httpClient";

/** Avaliações físicas (o professor cria, edita e exclui; o aluno consulta). */
export const evaluationService = {
  list: (alunoId = "me") => api.get(`/alunos/${alunoId}/avaliacoes`),
  get: (id) => api.get(`/avaliacoes/${id}`),
  create: (alunoId, data) => api.post(`/alunos/${alunoId}/avaliacoes`, data),
  update: (id, data) => api.put(`/avaliacoes/${id}`, data),
  remove: (id) => api.delete(`/avaliacoes/${id}`),
};
