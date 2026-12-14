import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { onUnauthorized } from "@/api/httpClient";
import { clearQueryCache } from "@/hooks/useQuery";
import { authService } from "@/services";
import { useToast } from "@/components/ui";

const AuthContext = createContext(null);

/** Tela inicial de cada perfil. */
export const homePath = (user) => (user?.perfil === "professor" ? "/professor" : "/inicio");

/**
 * Sessão do usuário. Ao abrir o app com token salvo, confirma a sessão em GET /auth/me.
 * Se a API responder 401 em qualquer chamada, a sessão é encerrada e o usuário volta ao login.
 * (Autenticação simulada enquanto o backend não existe — não é segurança real.)
 */
export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (authService.hasToken() ? "loading" : "anonymous"));

  useEffect(() => {
    if (status !== "loading") return;
    let alive = true;
    authService
      .me()
      .then((u) => {
        if (!alive) return;
        setUser(u);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!alive) return;
        authService.clearToken();
        setStatus("anonymous");
      });
    return () => {
      alive = false;
    };
  }, [status]);

  useEffect(
    () =>
      onUnauthorized(() => {
        authService.clearToken();
        clearQueryCache();
        setUser((current) => {
          if (current) toast.info("Sua sessão expirou", { description: "Entre novamente para continuar." });
          return null;
        });
        setStatus("anonymous");
      }),
    [toast],
  );

  const login = useCallback(async (identificador, senha) => {
    const u = await authService.login(identificador, senha);
    clearQueryCache();
    setUser(u);
    setStatus("authenticated");
    return u;
  }, []);

  const register = useCallback(async (data) => {
    const u = await authService.register(data);
    clearQueryCache();
    setUser(u);
    setStatus("authenticated");
    return u;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* mesmo com falha de rede a sessão local é encerrada */
    }
    clearQueryCache();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo(
    () => ({ user, status, isTrainer: user?.perfil === "professor", login, register, logout, setUser }),
    [user, status, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
