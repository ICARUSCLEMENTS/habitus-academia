import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronDown, LogOut, Menu, UserRound } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useDevice } from "@/hooks/useDevice";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePresence } from "@/hooks/usePresence";
import { Avatar, IconButton } from "@/components/ui";
import { firstName } from "@/domain/format";
import { useShell } from "./ShellContext";
import styles from "./Page.module.css";
import { cn } from "@/utils/cn";

/** Volta para a tela anterior do app; se não houver, vai para `fallback`. */
function useBack(fallback) {
  const navigate = useNavigate();
  const location = useLocation();
  return () => (location.key !== "default" ? navigate(-1) : navigate(fallback));
}

/** Menu suspenso do usuário no cabeçalho do desktop (abre com animação; Esc e clique fora fecham). */
function UserMenu() {
  const { user } = useAuth();
  const { requestLogout } = useShell();
  const [open, setOpen] = useState(false);
  const { mounted, state } = usePresence(open, 150);
  const ref = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = [...ref.current.querySelectorAll('[role="menuitem"]')];
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => ref.current?.querySelector('[role="menuitem"]')?.focus());
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={styles.userMenu}>
      <button ref={btnRef} type="button" className={styles.userBtn} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Avatar name={user.nome} size={36} />
        <span className={styles.userBtnName}>{firstName(user.nome)}</span>
        <ChevronDown className={styles.userChevron} aria-hidden="true" />
      </button>
      {mounted && (
        <div role="menu" data-state={state} className={styles.menu} aria-label="Conta">
          <div className={styles.menuHead}>
            <strong>{user.nome}</strong>
            <span>{user.email}</span>
          </div>
          <Link role="menuitem" to="/perfil" className={styles.menuItem} onClick={() => setOpen(false)}>
            <UserRound aria-hidden="true" /> Meu perfil
          </Link>
          <button
            role="menuitem"
            type="button"
            className={cn(styles.menuItem, styles.menuDanger)}
            onClick={() => {
              setOpen(false);
              requestLogout();
            }}
          >
            <LogOut aria-hidden="true" /> Sair
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Estrutura de cada tela autenticada: cabeçalho (título, voltar, ações), conteúdo e
 * barra de ações opcional fixa no rodapé. Adapta-se ao layout (celular ou desktop).
 *
 * @param back caminho de retorno (ativa o botão Voltar)
 * @param onBack substitui a ação do botão Voltar (ex.: confirmar alterações não salvas)
 * @param footer ações principais da tela (ficam fixas no rodapé)
 */
export function Page({ title, subtitle, back, onBack, actions, footer, children, width = "default", docTitle }) {
  const { user } = useAuth();
  const { isMobile } = useDevice();
  const { openMenu, bottomNav } = useShell();
  const goBack = useBack(back);
  useDocumentTitle(docTitle ?? title);

  const leading = back ? (
    <IconButton label="Voltar" onClick={onBack ?? goBack} className={styles.back}>
      <ArrowLeft />
    </IconButton>
  ) : isMobile ? (
    <button type="button" className={styles.menuBtn} onClick={openMenu} aria-label="Abrir menu">
      <Avatar name={user.nome} size={44} />
      <span className={styles.menuBadge} aria-hidden="true">
        <Menu />
      </span>
    </button>
  ) : null;

  return (
    <div className={cn(styles.page, isMobile ? styles.mobile : styles.desktop, footer && styles.hasFooter)}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {leading}
          <div className={styles.titles}>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && !isMobile && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          <div className={styles.actions}>
            {actions}
            {!isMobile && <UserMenu />}
          </div>
        </div>
      </header>
      <main className={styles.content}>
        <div className={cn(styles.inner, styles[width])}>{children}</div>
      </main>
      {footer &&
        (isMobile ? (
          createPortal(
            <div className={cn(styles.footer, bottomNav && styles.footerAboveNav)}>
              <div className={styles.footerInner}>{footer}</div>
            </div>,
            document.body,
          )
        ) : (
          <div className={styles.footer}>
            <div className={cn(styles.footerInner, styles[width])}>{footer}</div>
          </div>
        ))}
    </div>
  );
}
