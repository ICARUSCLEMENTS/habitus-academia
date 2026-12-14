import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

/*
 * Cache de dados mínimo (inspirado no React Query) para os serviços:
 * - mostra o dado em cache imediatamente e atualiza em segundo plano;
 * - permite invalidar grupos de chaves após uma alteração (ex.: invalidate("me:")).
 */

const cache = new Map(); // key -> { data, error, status, promise, updatedAt }
const subscribers = new Map(); // key -> Set<fn>
const fetchers = new Map(); // key -> último fetcher usado

const EMPTY = { data: undefined, error: null, status: "idle", isFetching: false };

function notify(key) {
  subscribers.get(key)?.forEach((fn) => fn());
}

function setEntry(key, patch) {
  cache.set(key, { ...(cache.get(key) ?? EMPTY), ...patch });
  notify(key);
}

export function fetchQuery(key, fetcher) {
  const entry = cache.get(key);
  if (entry?.promise) return entry.promise;
  const promise = Promise.resolve()
    .then(fetcher)
    .then(
      (data) => {
        setEntry(key, { data, error: null, status: "success", isFetching: false, promise: null, updatedAt: Date.now() });
        return data;
      },
      (error) => {
        setEntry(key, { error, status: "error", isFetching: false, promise: null });
        throw error;
      },
    );
  setEntry(key, { promise, isFetching: true, status: entry?.data !== undefined ? "success" : "loading" });
  return promise;
}

/** Refaz as consultas cujas chaves começam com algum dos prefixos informados. */
export function invalidate(...prefixes) {
  for (const key of cache.keys()) {
    if (!prefixes.some((p) => key.startsWith(p))) continue;
    const fetcher = fetchers.get(key);
    if (subscribers.get(key)?.size && fetcher) fetchQuery(key, fetcher).catch(() => {});
    else cache.delete(key);
  }
}

/** Atualiza o dado em cache sem nova requisição (ex.: resposta de uma mutação). */
export function setQueryData(key, updater) {
  const entry = cache.get(key);
  const data = typeof updater === "function" ? updater(entry?.data) : updater;
  setEntry(key, { data, status: "success", error: null });
}

export function clearQueryCache() {
  cache.clear();
}

/**
 * @param {string|null} key chave do cache (null desativa a consulta)
 * @param {() => Promise<any>} fetcher
 */
export function useQuery(key, fetcher) {
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const subscribe = useCallback(
    (fn) => {
      if (!key) return () => {};
      if (!subscribers.has(key)) subscribers.set(key, new Set());
      subscribers.get(key).add(fn);
      return () => subscribers.get(key)?.delete(fn);
    },
    [key],
  );
  const entry = useSyncExternalStore(subscribe, () => (key ? (cache.get(key) ?? EMPTY) : EMPTY));

  useEffect(() => {
    if (!key) return;
    const run = () => fetcherRef.current();
    fetchers.set(key, run);
    fetchQuery(key, run).catch(() => {});
  }, [key]);

  const refetch = useCallback(() => (key ? fetchQuery(key, () => fetcherRef.current()) : Promise.resolve()), [key]);

  return {
    data: entry.data,
    error: entry.error,
    isLoading: entry.data === undefined && (entry.status === "loading" || entry.status === "idle") && !!key,
    isError: entry.status === "error" && entry.data === undefined,
    isFetching: !!entry.isFetching,
    refetch,
  };
}
