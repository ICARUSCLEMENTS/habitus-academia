import { api } from "@/api/httpClient";

/** Planos e matrícula do aluno. Use "me" como alunoId para o aluno logado. */
export const planService = {
  list: () => api.get("/planos"),
  enrollment: (alunoId = "me") => api.get(`/alunos/${alunoId}/matricula`),
  changePlan: (planoId, alunoId = "me") => api.post(`/alunos/${alunoId}/matricula/alterar-plano`, { planoId }),
  renew: (alunoId = "me") => api.post(`/alunos/${alunoId}/matricula/renovar`),
  cancel: (alunoId = "me") => api.post(`/alunos/${alunoId}/matricula/cancelar`),
};
