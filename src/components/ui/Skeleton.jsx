import styles from "./Skeleton.module.css";
import { cn } from "@/utils/cn";

/** Bloco de carregamento com brilho (mantém o layout estável enquanto os dados chegam). */
export function Skeleton({ height = 16, width = "100%", radius, className, style }) {
  return <span aria-hidden="true" className={cn(styles.skeleton, className)} style={{ height, width, borderRadius: radius, ...style }} />;
}

/** Lista de blocos de carregamento, anunciada a leitores de tela. */
export function SkeletonList({ count = 3, height = 96, className }) {
  return (
    <div className={cn(styles.stack, className)} role="status" aria-label="Carregando">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={height} radius="var(--r-2xl)" />
      ))}
    </div>
  );
}
