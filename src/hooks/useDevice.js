import { useSyncExternalStore } from "react";

/**
 * Detecta as características do dispositivo sem depender do User-Agent:
 * largura/altura da janela, orientação, tipo de ponteiro (toque ou mouse) e suporte a hover.
 * Reage a redimensionamento, rotação e troca de dispositivo de entrada.
 *
 * Layouts:
 *  - "mobile":  largura < 768px, ou celular deitado (toque + altura < 500px)
 *  - "tablet":  768px – 1023px → shell de desktop com menu lateral compacto
 *  - "desktop": ≥ 1024px
 */
export const BREAKPOINTS = { tablet: 768, desktop: 1024, wide: 1440 };

const QUERIES = {
  coarse: "(pointer: coarse)",
  hover: "(hover: hover)",
  landscape: "(orientation: landscape)",
  reducedMotion: "(prefers-reduced-motion: reduce)",
};

function compute() {
  if (typeof window === "undefined") {
    return { width: 1280, height: 800, layout: "desktop", isTouch: false, hasHover: true, orientation: "landscape", reducedMotion: false };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const mq = (q) => window.matchMedia?.(q).matches ?? false;
  const isTouch = mq(QUERIES.coarse) || navigator.maxTouchPoints > 0;
  const hasHover = mq(QUERIES.hover);
  const orientation = mq(QUERIES.landscape) ? "landscape" : "portrait";
  const phoneLandscape = isTouch && !hasHover && orientation === "landscape" && height < 500;

  let layout = "desktop";
  if (width < BREAKPOINTS.tablet || phoneLandscape) layout = "mobile";
  else if (width < BREAKPOINTS.desktop) layout = "tablet";

  return { width, height, layout, isTouch, hasHover, orientation, reducedMotion: mq(QUERIES.reducedMotion) };
}

let snapshot = compute();
const listeners = new Set();

function refresh() {
  const next = compute();
  // Só notifica quando algo relevante muda (evita re-render a cada pixel de redimensionamento).
  const changed = ["layout", "isTouch", "hasHover", "orientation", "reducedMotion"].some((k) => next[k] !== snapshot[k]);
  const sizeChanged = next.width !== snapshot.width || next.height !== snapshot.height;
  if (!changed && !sizeChanged) return;
  snapshot = next;
  applyDocumentFlags(next);
  if (changed || sizeChanged) listeners.forEach((l) => l());
}

/** Expõe o layout no <html> para ajustes finos via CSS: [data-layout="mobile"], [data-input="touch"]. */
function applyDocumentFlags(s) {
  const root = document.documentElement;
  root.dataset.layout = s.layout;
  root.dataset.input = s.isTouch && !s.hasHover ? "touch" : "pointer";
}

let frame = 0;
function scheduleRefresh() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(refresh);
}

function subscribe(listener) {
  if (listeners.size === 0 && typeof window !== "undefined") {
    window.addEventListener("resize", scheduleRefresh);
    window.addEventListener("orientationchange", scheduleRefresh);
    Object.values(QUERIES).forEach((q) => window.matchMedia?.(q).addEventListener?.("change", scheduleRefresh));
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("resize", scheduleRefresh);
      window.removeEventListener("orientationchange", scheduleRefresh);
      Object.values(QUERIES).forEach((q) => window.matchMedia?.(q).removeEventListener?.("change", scheduleRefresh));
    }
  };
}

if (typeof document !== "undefined") applyDocumentFlags(snapshot);

export function useDevice() {
  const s = useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
  return { ...s, isMobile: s.layout === "mobile", isDesktopShell: s.layout !== "mobile" };
}
