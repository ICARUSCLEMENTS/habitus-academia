import { CircleAlert, CircleCheck, CircleX, Clock } from "lucide-react";
import { STATUS_LABEL } from "@/domain/students";
import styles from "./Badge.module.css";
import { cn } from "@/utils/cn";

export function Badge({ tone = "soft", pop, className, children, ...rest }) {
  return (
    <span className={cn(styles.badge, styles[tone], pop && styles.pop, className)} {...rest}>
      {children}
    </span>
  );
}

/** Situação do aluno/plano com cor E ícone (a informação não depende só da cor). */
const STATUS = {
  ativo: { tone: "success", icon: CircleCheck },
  vencendo: { tone: "warning", icon: Clock },
  vencido: { tone: "danger", icon: CircleAlert },
  cancelado: { tone: "neutral", icon: CircleX },
  encerrado: { tone: "neutral", icon: CircleX },
};

export function StatusBadge({ status, label }) {
  const s = STATUS[status] ?? STATUS.ativo;
  const Icon = s.icon;
  return (
    <Badge tone={s.tone}>
      <Icon aria-hidden="true" />
      {label ?? STATUS_LABEL[status] ?? status}
    </Badge>
  );
}
