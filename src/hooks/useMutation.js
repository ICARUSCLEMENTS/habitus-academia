import { useCallback, useEffect, useRef, useState } from "react";
import { invalidate } from "./useQuery";

/**
 * Executa uma alteração (POST/PUT/DELETE) com estado de carregamento e proteção
 * contra envios duplicados (cliques repetidos são ignorados enquanto a requisição está em andamento).
 */
export function useMutation(mutationFn, { onSuccess, onError, invalidates = [] } = {}) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const pendingRef = useRef(false);
  const latest = useRef({ mutationFn, onSuccess, onError, invalidates });
  useEffect(() => {
    latest.current = { mutationFn, onSuccess, onError, invalidates };
  });

  const mutate = useCallback(async (...args) => {
    if (pendingRef.current) return undefined;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    const opts = latest.current;
    try {
      const result = await opts.mutationFn(...args);
      if (opts.invalidates.length) invalidate(...opts.invalidates);
      await opts.onSuccess?.(result, ...args);
      return result;
    } catch (err) {
      setError(err);
      opts.onError?.(err, ...args);
      return undefined;
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, []);

  const reset = useCallback(() => setError(null), []);
  return { mutate, isPending, error, reset };
}
