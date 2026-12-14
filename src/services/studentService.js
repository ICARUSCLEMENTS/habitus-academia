import { api } from "@/api/httpClient";

/** Alunos vistos pelo professor. */
export const studentService = {
  list: () => api.get("/alunos"),
  get: (alunoId) => api.get(`/alunos/${alunoId}`),
  follow: (alunoId) => api.post(`/alunos/${alunoId}/acompanhamento`),
  dashboard: () => api.get("/professor/painel"),
};
