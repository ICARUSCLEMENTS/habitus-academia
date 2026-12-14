import { api } from "@/api/httpClient";

/** Recados/motivação da equipe exibidos no início do aluno. */
export const postService = {
  list: () => api.get("/posts"),
  create: (data) => api.post("/posts", data),
  remove: (id) => api.delete(`/posts/${id}`),
  toggleLike: (id) => api.post(`/posts/${id}/curtida`),
};
