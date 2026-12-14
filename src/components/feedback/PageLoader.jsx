import { Skeleton, SkeletonList } from "@/components/ui";

/** Esqueleto exibido enquanto o código de uma tela é carregado. */
export function PageLoader() {
  return (
    <div style={{ padding: "1.25rem", maxWidth: "var(--content-max)", margin: "0 auto", width: "100%" }}>
      <Skeleton height={36} width="40%" radius="var(--r-md)" style={{ marginBottom: "1.5rem" }} />
      <SkeletonList count={3} height={120} />
    </div>
  );
}
