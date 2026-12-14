import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./Tabs.module.css";
import { cn } from "@/utils/cn";

/**
 * Abas com indicador deslizante (padrão ARIA "tablist").
 * Setas ←/→, Home e End mudam de aba pelo teclado.
 * tabs: [{ id, label, icon? }]
 */
export function Tabs({ tabs, value, onChange, label, idPrefix = "tab", className }) {
  const listRef = useRef(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });
  // A transição só é ligada depois que a primeira posição foi pintada,
  // para o indicador não "deslizar do zero" ao abrir a tela.
  const [ready, setReady] = useState(false);
  const measured = indicator.w > 0;

  useEffect(() => {
    if (!measured || ready) return undefined;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setReady(true));
    });
    return () => cancelAnimationFrame(id);
  }, [measured, ready]);

  useLayoutEffect(() => {
    const update = () => {
      const el = listRef.current?.querySelector(`[data-tab="${value}"]`);
      if (el) setIndicator({ x: el.offsetLeft, w: el.offsetWidth });
    };
    update();
    const ro = new ResizeObserver(update);
    if (listRef.current) ro.observe(listRef.current);
    return () => ro.disconnect();
  }, [value, tabs.length]);

  const onKeyDown = (e) => {
    const i = tabs.findIndex((t) => t.id === value);
    let next = null;
    if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
    if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
    if (e.key === "Home") next = tabs[0];
    if (e.key === "End") next = tabs[tabs.length - 1];
    if (next) {
      e.preventDefault();
      onChange(next.id);
      requestAnimationFrame(() => listRef.current?.querySelector(`[data-tab="${next.id}"]`)?.focus());
    }
  };

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={cn(styles.list, "no-scrollbar", className)} onKeyDown={onKeyDown}>
      <span className={styles.indicator} data-ready={ready} style={{ width: indicator.w, transform: `translateX(${indicator.x}px)`, opacity: indicator.w ? 1 : 0 }} aria-hidden="true" />
      {tabs.map((t) => {
        const selected = t.id === value;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${idPrefix}-${t.id}`}
            data-tab={t.id}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${t.id}`}
            tabIndex={selected ? 0 : -1}
            className={styles.tab}
            onClick={() => onChange(t.id)}
          >
            {Icon && <Icon aria-hidden="true" />}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, idPrefix = "tab", children }) {
  return (
    <div role="tabpanel" id={`${idPrefix}-panel-${id}`} aria-labelledby={`${idPrefix}-${id}`} className={styles.panel} key={id}>
      {children}
    </div>
  );
}
