import { Link } from "react-router-dom";
import styles from "./Card.module.css";
import { cn } from "@/utils/cn";

/** Superfície padrão. Com `to` ou `onClick` vira um cartão interativo. */
export function Card({ to, onClick, glow, flush, compact, className, children, as, ...rest }) {
  const classes = cn(styles.card, glow && styles.glow, flush && styles.flush, compact && styles.compact, (to || onClick) && styles.interactive, className);
  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes} {...rest}>
        {children}
      </button>
    );
  }
  const Tag = as ?? "div";
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, action, as: Tag = "h2" }) {
  return (
    <div className={styles.header}>
      <Tag className={styles.title}>{title}</Tag>
      {action}
    </div>
  );
}
