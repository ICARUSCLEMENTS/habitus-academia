import { Check, CircleAlert, CircleCheck, Info, Inbox, Minus, Plus, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "./Button";
import styles from "./Misc.module.css";
import { cn } from "@/utils/cn";

/** Chips de filtro (botões alternáveis). items: [{ id, label, count? }] */
export function Chips({ items, value, onChange, label }) {
  return (
    <div className={cn(styles.chips, "no-scrollbar")} role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" className={styles.chip} aria-pressed={it.id === value} onClick={() => onChange(it.id)}>
          {it.label}
          {it.count !== undefined && <span className={styles.count}>{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * Grupo de opções em cartões, com <input type="radio"> nativo (teclado e leitores de tela).
 * options: [{ value, label, description?, aside?, disabled? }]
 */
export function RadioCards({ name, value, onChange, options, segmented, label, id, ...aria }) {
  return (
    <div id={id} role="radiogroup" aria-label={label} className={cn(styles.radios, segmented && styles.segmented)} {...aria}>
      {options.map((o) => (
        <label key={o.value} className={styles.radio}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} />
          <span className={styles.mark} aria-hidden="true">
            <Check strokeWidth={3} />
          </span>
          <span className={styles.radioBody}>
            <span className={styles.radioLabel}>{o.label}</span>
            {o.description && <span className={styles.radioDesc}>{o.description}</span>}
          </span>
          {o.aside && <span className={styles.radioAside}>{o.aside}</span>}
        </label>
      ))}
    </div>
  );
}

/** Conteúdo que expande/recolhe com altura animada (divulgação progressiva). */
export function Collapse({ open, id, children }) {
  return (
    <div id={id} className={styles.collapse} data-open={open} aria-hidden={!open} inert={!open ? true : undefined}>
      <div className={styles.collapseInner}>{children}</div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true">
        <Icon />
      </span>
      {title && <p className={styles.emptyTitle}>{title}</p>}
      {children && <p className={styles.emptyText}>{children}</p>}
      {action}
    </div>
  );
}

/** Falha ao carregar, com botão para tentar de novo (recuperação de erros). */
export function ErrorState({ error, onRetry, title = "Não foi possível carregar" }) {
  return (
    <div className={cn(styles.empty, styles.errorBox)} role="alert">
      <span className={styles.emptyIcon} aria-hidden="true">
        <CircleAlert />
      </span>
      <p className={styles.emptyTitle}>{title}</p>
      <p className={styles.emptyText}>{error?.message ?? "Tente novamente em instantes."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw /> Tentar novamente
        </Button>
      )}
    </div>
  );
}

export function ProgressBar({ value, label }) {
  const pct = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div className={styles.progress} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={styles.progressBar} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function NumberStepper({ value, onChange, min = 0, max = 99, label }) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <button type="button" className={styles.stepperBtn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Diminuir ${label}`}>
        <Minus />
      </button>
      <output className={styles.stepperValue} aria-live="polite">
        {value}
      </output>
      <button type="button" className={styles.stepperBtn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Aumentar ${label}`}>
        <Plus />
      </button>
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, tone, centered }) {
  return (
    <div className={cn(styles.stat, tone === "alert" && styles.alert, centered && styles.statCentered)}>
      {Icon && <Icon className={styles.statIcon} aria-hidden="true" />}
      <p className={styles.statValue}>{value}</p>
      <p className={styles.statLabel}>{label}</p>
    </div>
  );
}

export function Row({ label, value }) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue}>{value}</span>
    </div>
  );
}

export function SectionTitle({ children, aside, as: Tag = "h2", id }) {
  return (
    <div className={styles.section}>
      <Tag className={styles.sectionTitle} id={id}>
        {children}
      </Tag>
      {aside && <span className={styles.sectionAside}>{aside}</span>}
    </div>
  );
}

export function Eyebrow({ children }) {
  return <p className={styles.eyebrow}>{children}</p>;
}

const NOTICE_ICON = { info: Info, warning: TriangleAlert, danger: CircleAlert, success: CircleCheck };

/** Aviso em linha (informação, alerta, erro ou sucesso), sempre com ícone + texto. */
export function Notice({ tone = "info", children, className }) {
  const Icon = NOTICE_ICON[tone];
  const cls = { info: styles.noticeInfo, warning: styles.noticeWarning, danger: styles.noticeDanger, success: styles.noticeSuccess }[tone];
  return (
    <div className={cn(styles.notice, cls, className)} role={tone === "danger" ? "alert" : undefined}>
      <Icon aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
