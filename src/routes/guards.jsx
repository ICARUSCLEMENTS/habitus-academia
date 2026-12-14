import { Navigate, Outlet, useLocation } from "react-router-dom";
import { homePath, useAuth } from "@/contexts/AuthContext";
import { FullScreenLoader } from "@/components/feedback/FullScreenLoader";

/** Exige login; com `role`, só o perfil indicado entra (o outro vai para a própria tela inicial). */
export function RequireAuth({ role }) {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === "loading") return <FullScreenLoader label="Verificando sua sessão" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.perfil !== role) return <Navigate to={homePath(user)} replace />;
  return <Outlet />;
}

/** Telas públicas (boas-vindas, login, cadastro): quem já está logado vai para o início. */
export function PublicOnly() {
  const { user, status } = useAuth();
  if (status === "loading") return <FullScreenLoader label="Verificando sua sessão" />;
  if (user) return <Navigate to={homePath(user)} replace />;
  return <Outlet />;
}
