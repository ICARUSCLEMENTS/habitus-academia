import { useMemo, useState, Suspense } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { config } from "@/config/env";
import { useAuth } from "@/contexts/AuthContext";
import { useDevice } from "@/hooks/useDevice";
import { usePersistentState } from "@/hooks/usePersistentState";
import { navFor } from "@/routes/navigation";
import { Brand } from "@/components/brand/Brand";
import { Avatar, ConfirmDialog, Drawer, IconButton, useToast } from "@/components/ui";
import { firstName } from "@/domain/format";
import { ShellContext } from "./ShellContext";
import styles from "./AppLayout.module.css";
import { cn } from "@/utils/cn";

/** Bloco do usuário no menu: nome, papel e situação. */
function UserBlock({ user, compact, onNavigate }) {
  const trainer = user.perfil === "professor";
  return (
    <NavLink to="/perfil" onClick={onNavigate} className={cn(styles.userBlock, compact && styles.userCompact)} aria-label={`Abrir meu perfil (${user.nome})`}>
      <Avatar name={user.nome} size={compact ? 42 : 52} />
      {!compact && (
        <>
          <span className={styles.userText}>
            <span className={styles.userName}>{firstName(user.nome)}</span>
            <span className={styles.userRole}>{trainer ? `Professor · ${user.turno ?? ""}` : "Aluno"}</span>
          </span>
          <ChevronRight className={styles.userChevron} aria-hidden="true" />
        </>
      )}
    </NavLink>
  );
}

function NavItems({ items, compact, onNavigate, variant = "side" }) {
  return (
    <ul className={variant === "side" ? styles.navList : styles.bottomList}>
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => cn(variant === "side" ? styles.navLink : styles.bottomLink, isActive && styles.active)}
            data-tooltip={compact ? item.label : undefined}
            aria-label={compact ? item.label : undefined}
          >
            <item.icon aria-hidden="true" />
            <span className={compact ? "sr-only" : undefined}>{variant === "side" ? item.label : item.short}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * Esqueleto das telas autenticadas.
 * - Celular: cabeçalho por página, menu em gaveta (toque no avatar) e barra de navegação inferior.
 * - Tablet: menu lateral compacto (só ícones, com dica ao passar o mouse).
 * - Desktop: menu lateral completo, recolhível.
 */
export function AppLayout({ fallback = null }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const device = useDevice();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [collapsedPref, setCollapsedPref] = usePersistentState(config.storageKeys.sidebar, false);

  const items = navFor(user);
  const collapsed = device.layout === "tablet" || collapsedPref;
  const bottomItems = items.filter((i) => !i.hideInBottomNav).slice(0, 5);
  const bottomNav = device.isMobile && items.some((i) => i.to === location.pathname);

  const doLogout = async () => {
    setLeaving(true);
    await logout();
    setLeaving(false);
    setConfirmLogout(false);
    toast.info("Você saiu da sua conta", { description: "Até o próximo treino!" });
    navigate("/", { replace: true });
  };

  const shell = useMemo(
    () => ({ openMenu: () => setMenuOpen(true), requestLogout: () => setConfirmLogout(true), bottomNav }),
    [bottomNav],
  );

  return (
    <ShellContext.Provider value={shell}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <div className={cn(styles.app, device.isMobile ? styles.mobile : styles.desktop, collapsed && styles.collapsed, bottomNav && styles.withBottomNav)}>
        {!device.isMobile && (
          <aside className={styles.sidebar} aria-label="Menu principal">
            <div className={styles.sideTop}>
              <Brand size="sm" compact={collapsed} />
              {device.layout === "desktop" && (
                <IconButton
                  size="sm"
                  ghost
                  label={collapsed ? "Expandir menu" : "Recolher menu"}
                  onClick={() => setCollapsedPref((v) => !v)}
                  className={styles.collapseBtn}
                >
                  {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
                </IconButton>
              )}
            </div>
            <UserBlock user={user} compact={collapsed} />
            <nav className={styles.sideNav} aria-label="Seções">
              <NavItems items={items} compact={collapsed} />
            </nav>
            <button
              type="button"
              className={cn(styles.logout, collapsed && styles.logoutCompact)}
              onClick={() => setConfirmLogout(true)}
              data-tooltip={collapsed ? "Sair" : undefined}
              aria-label="Sair da conta"
            >
              <LogOut aria-hidden="true" />
              {!collapsed && <span>Sair</span>}
            </button>
          </aside>
        )}

        <div className={styles.main} id="conteudo" tabIndex={-1}>
          <div key={location.pathname} className={styles.pageSlot}>
            <Suspense fallback={fallback}>
              <Outlet />
            </Suspense>
          </div>
        </div>

        {bottomNav && (
          <nav className={styles.bottomNav} aria-label="Navegação principal">
            <NavItems items={bottomItems} variant="bottom" />
          </nav>
        )}
      </div>

      {device.isMobile && (
        <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu">
          <div className={styles.drawerHead}>
            <UserBlock user={user} onNavigate={() => setMenuOpen(false)} />
            <div className={styles.drawerGym}>
              <span>Você está em</span>
              <strong className="display">HABITUS ACADEMIA</strong>
            </div>
          </div>
          <nav className={styles.drawerNav} aria-label="Seções">
            <NavItems items={items} onNavigate={() => setMenuOpen(false)} />
          </nav>
          <button
            type="button"
            className={styles.drawerLogout}
            onClick={() => {
              setMenuOpen(false);
              setConfirmLogout(true);
            }}
          >
            <LogOut aria-hidden="true" /> Sair
          </button>
        </Drawer>
      )}

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={doLogout}
        loading={leaving}
        title="Sair da conta?"
        description="Você precisará entrar novamente para acessar sua conta."
        confirmLabel="Sair"
        danger
      />
    </ShellContext.Provider>
  );
}
