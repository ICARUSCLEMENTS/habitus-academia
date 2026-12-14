import axios from "axios";
import { config } from "@/config/env";
import { normalizeError } from "./apiError";
import { keysToCamel, keysToSnake } from "./caseConverter";
import { tokenStorage } from "./tokenStorage";
import { mockAdapter } from "./mock/mockAdapter";

/**
 * Instância única do Axios usada por todos os serviços.
 * - Com VITE_USE_MOCK=true, as requisições são atendidas pelo banco temporário (mockAdapter).
 * - Com VITE_USE_MOCK=false, vão para VITE_API_URL (FastAPI). Os serviços não mudam.
 */
export const http = axios.create({
  baseURL: config.apiUrl,
  timeout: config.apiTimeout,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  ...(config.useMock ? { adapter: mockAdapter } : {}),
});

/** Ouvintes avisados quando a API responde 401 (sessão expirada). */
const unauthorizedListeners = new Set();
export const onUnauthorized = (fn) => {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
};

http.interceptors.request.use((req) => {
  const token = tokenStorage.get();
  if (token) req.headers.Authorization = `Bearer ${token}`;
  if (req.data && !(req.data instanceof FormData)) req.data = keysToSnake(req.data);
  if (req.params) req.params = keysToSnake(req.params);
  return req;
});

http.interceptors.response.use(
  (res) => {
    res.data = keysToCamel(res.data);
    return res;
  },
  (error) => {
    const apiError = normalizeError(error);
    const isAuthRoute = String(error?.config?.url ?? "").startsWith("/auth/login");
    if (apiError.isUnauthorized && !isAuthRoute) unauthorizedListeners.forEach((fn) => fn(apiError));
    return Promise.reject(apiError);
  },
);

/** Atalhos que devolvem só o corpo da resposta. */
export const api = {
  get: (url, params) => http.get(url, { params }).then((r) => r.data),
  post: (url, body) => http.post(url, body).then((r) => r.data),
  put: (url, body) => http.put(url, body).then((r) => r.data),
  patch: (url, body) => http.patch(url, body).then((r) => r.data),
  delete: (url) => http.delete(url).then((r) => r.data),
};
