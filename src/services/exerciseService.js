import { api } from "@/api/httpClient";

/** Catálogo de exercícios e equipamentos. */
export const exerciseService = {
  list: () => api.get("/exercicios"),
  create: (data) => api.post("/exercicios", data),
  update: (id, data) => api.put(`/exercicios/${id}`, data),
  remove: (id) => api.delete(`/exercicios/${id}`),
  equipment: () => api.get("/equipamentos"),
};
