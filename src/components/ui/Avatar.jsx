import { initials } from "@/domain/format";
import styles from "./Avatar.module.css";
import { cn } from "@/utils/cn";

/** Avatar com iniciais. `status` (ok/bad) mostra um ponto de situação. */
export function Avatar({ name, size = 44, status, className }) {
  return (
    <span className={cn(styles.avatar, className)} style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {initials(name)}
      {status && <span className={cn(styles.status, styles[status])} />}
    </span>
  );
}
