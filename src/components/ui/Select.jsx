import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { usePresence } from "@/hooks/usePresence";
import styles from "./Select.module.css";
import { cn } from "@/utils/cn";

/**
 * Lista suspensa acessível (padrão ARIA "listbox"), com animação de abertura/fechamento.
 * Teclado: Enter/Espaço/↓ abre; ↑/↓/Home/End navegam; letras saltam para a opção; Esc fecha.
 * options: [{ value, label, description?, disabled? }]
 */
export function Select({ value, onChange, options, placeholder = "Selecione", id, compact, className, disabled, "aria-label": ariaLabel, ...aria }) {
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [up, setUp] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const typed = useRef({ text: "", t: 0 });
  const { mounted, state } = usePresence(open, 140);
  const selected = options.find((o) => o.value === value);

  const openList = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    setUp(rect ? window.innerHeight - rect.bottom < 280 && rect.top > 280 : false);
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) triggerRef.current?.focus();
  };
  const choose = (opt) => {
    if (!opt || opt.disabled) return;
    if (opt.value !== value) onChange(opt.value);
    close();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!rootRef.current?.contains(e.target)) close(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const move = (delta) => {
    let i = active;
    for (let n = 0; n < options.length; n++) {
      i = (i + delta + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setActive(i);
  };

  const onKeyDown = (e) => {
    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(options[active]);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1) {
          const now = Date.now();
          typed.current = { text: (now - typed.current.t < 600 ? typed.current.text : "") + e.key.toLowerCase(), t: now };
          const i = options.findIndex((o) => String(o.label).toLowerCase().startsWith(typed.current.text));
          if (i >= 0) setActive(i);
        }
    }
  };

  return (
    <div ref={rootRef} className={cn(styles.root, compact && styles.compact, className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        disabled={disabled}
        className={styles.trigger}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        {...aria}
      >
        <span className={cn(styles.value, !selected && styles.placeholder)}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </button>
      {mounted && (
        <ul ref={listRef} id={listId} role="listbox" data-state={state} className={cn(styles.list, up && styles.up)} tabIndex={-1}>
          {options.map((o, i) => (
            <li
              key={String(o.value)}
              id={`${listId}-${i}`}
              data-index={i}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled || undefined}
              data-active={i === active}
              className={styles.option}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(o)}
            >
              <span>
                {o.label}
                {o.description && <span className={styles.desc}>{o.description}</span>}
              </span>
              {o.value === value && <Check aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
