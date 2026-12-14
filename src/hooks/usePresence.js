import { useEffect, useState } from "react";

/**
 * Mantém um elemento montado durante a animação de saída.
 * Devolve { mounted, state } — state é "open" ou "closed" (usar em data-state para o CSS).
 */
export function usePresence(open, exitMs = 220) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState(open ? "open" : "closed");

  if (open && !mounted) {
    setMounted(true);
    setState("open");
  }
  if (open && state !== "open" && mounted) setState("open");
  if (!open && state === "open") setState("closed");

  useEffect(() => {
    if (open || !mounted) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setMounted(false), reduce ? 0 : exitMs);
    return () => clearTimeout(t);
  }, [open, mounted, exitMs]);

  return { mounted, state };
}
