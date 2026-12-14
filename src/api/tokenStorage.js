import { config } from "@/config/env";

/** Guarda o token de acesso (Bearer) entre recarregamentos da página. */
export const tokenStorage = {
  get: () => {
    try {
      return window.localStorage.getItem(config.storageKeys.token);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      window.localStorage.setItem(config.storageKeys.token, token);
    } catch {
      /* armazenamento indisponível: a sessão dura até fechar a página */
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(config.storageKeys.token);
    } catch {
      /* nada a fazer */
    }
  },
};
