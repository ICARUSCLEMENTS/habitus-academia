import { useEffect } from "react";

/** Define o título da aba: "Página — Habitus Academia". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Habitus Academia` : "Habitus Academia";
  }, [title]);
}
