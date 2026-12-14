import { Brand } from "@/components/brand/Brand";
import { Spinner } from "@/components/ui";

/** Carregamento de tela inteira (ex.: confirmando a sessão ao abrir o app). */
export function FullScreenLoader({ label = "Carregando" }) {
  return (
    <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", alignContent: "center", gap: "1.5rem", animation: "fade-in 300ms ease both" }}>
      <Brand size="lg" />
      <Spinner size={26} label={label} className="loader-accent" />
    </div>
  );
}
