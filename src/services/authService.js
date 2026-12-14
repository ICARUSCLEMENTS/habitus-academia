import { api } from "@/api/httpClient";
import { tokenStorage } from "@/api/tokenStorage";

/** Autenticação (POST /auth/login, /auth/registro …). Guarda o token Bearer devolvido. */
export const authService = {
  async login(identificador, senha) {
    const res = await api.post("/auth/login", { identificador, senha });
    tokenStorage.set(res.accessToken);
    return res.usuario;
  },
  async register(data) {
    const res = await api.post("/auth/registro", data);
    tokenStorage.set(res.accessToken);
    return res.usuario;
  },
  me: () => api.get("/auth/me"),
  async logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      tokenStorage.clear();
    }
  },
  hasToken: () => !!tokenStorage.get(),
  clearToken: () => tokenStorage.clear(),
  updateProfile: (data) => api.put("/auth/perfil", data),
  changePassword: (senhaAtual, novaSenha) => api.put("/auth/senha", { senhaAtual, novaSenha }),
};
