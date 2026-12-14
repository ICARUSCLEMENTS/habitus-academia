/**
 * Configuração centralizada lida das variáveis de ambiente do Vite (arquivo .env).
 * Nenhum outro módulo deve ler import.meta.env diretamente.
 */
const env = import.meta.env ?? {};

const toBool = (v, fallback) => (v === undefined || v === "" ? fallback : String(v).toLowerCase() === "true");
const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

export const config = Object.freeze({
  appName: "Habitus Academia",
  apiUrl: env.VITE_API_URL || "http://localhost:8000/api/v1",
  useMock: toBool(env.VITE_USE_MOCK, true),
  mockLatency: toInt(env.VITE_MOCK_LATENCY, 350),
  apiTimeout: toInt(env.VITE_API_TIMEOUT, 15000),
  storageKeys: {
    token: "habitus.token",
    database: "habitus.db.v1",
    workoutSession: "habitus.workout-session",
    sidebar: "habitus.sidebar-collapsed",
  },
});
