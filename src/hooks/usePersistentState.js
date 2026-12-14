import { useCallback, useState } from "react";

/** useState que também grava no localStorage (preferências e o treino em andamento). */
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = key ? window.localStorage.getItem(key) : null;
      return raw ? JSON.parse(raw) : typeof initial === "function" ? initial() : initial;
    } catch {
      return typeof initial === "function" ? initial() : initial;
    }
  });

  const set = useCallback(
    (next) => {
      setValue((prev) => {
        const v = typeof next === "function" ? next(prev) : next;
        try {
          if (key) {
            if (v === null || v === undefined) window.localStorage.removeItem(key);
            else window.localStorage.setItem(key, JSON.stringify(v));
          }
        } catch {
          /* armazenamento indisponível */
        }
        return v;
      });
    },
    [key],
  );

  return [value, set];
}
