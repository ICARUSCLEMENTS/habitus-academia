import { AxiosError } from "axios";
import { config as appConfig } from "@/config/env";
import { transaction } from "./database";
import { HttpError } from "./httpError";
import { match } from "./router";
import { registerAuthRoutes } from "./handlers/auth";
import { registerEnrollmentRoutes } from "./handlers/enrollments";
import { registerWorkoutRoutes } from "./handlers/workouts";
import { registerExerciseRoutes } from "./handlers/exercises";
import { registerHistoryRoutes } from "./handlers/history";
import { registerEvaluationRoutes } from "./handlers/evaluations";
import { registerStudentRoutes } from "./handlers/students";
import { registerPostRoutes } from "./handlers/posts";

/*
 * Adaptador do Axios que atende as requisições com o banco temporário (localStorage),
 * simulando latência, códigos HTTP e o formato de erro do FastAPI.
 * Para usar a API real basta VITE_USE_MOCK=false: este arquivo deixa de ser usado.
 */

let ready = false;
function ensureRoutes() {
  if (ready) return;
  registerAuthRoutes();
  registerEnrollmentRoutes();
  registerWorkoutRoutes();
  registerExerciseRoutes();
  registerHistoryRoutes();
  registerEvaluationRoutes();
  registerStudentRoutes();
  registerPostRoutes();
  ready = true;
}

const STATUS_TEXT = { 200: "OK", 201: "Created", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 409: "Conflict", 422: "Unprocessable Entity", 500: "Internal Server Error", 507: "Insufficient Storage" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function respond(config, status, data) {
  const response = {
    data: JSON.stringify(data),
    status,
    statusText: STATUS_TEXT[status] ?? "",
    headers: { "content-type": "application/json" },
    config,
    request: { mock: true },
  };
  if (status >= 400) {
    throw new AxiosError(
      `Request failed with status code ${status}`,
      status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      response.request,
      response,
    );
  }
  return response;
}

function readToken(config) {
  const raw = config.headers?.get?.("Authorization") ?? config.headers?.Authorization ?? "";
  return String(raw).replace(/^Bearer\s+/i, "") || null;
}

function authenticate(db, token, now) {
  const session = token && db.sessoes.find((s) => s.token === token && s.expira_em > now.toISOString());
  if (!session) throw new HttpError(401, "Sua sessão expirou. Entre novamente.");
  const list = session.perfil === "aluno" ? db.alunos : db.professores;
  const user = list.find((u) => u.id === session.usuario_id);
  if (!user) throw new HttpError(401, "Conta não encontrada. Entre novamente.");
  return { perfil: session.perfil, user, token };
}

export async function mockAdapter(config) {
  ensureRoutes();
  await sleep(appConfig.mockLatency);

  const method = String(config.method || "get").toUpperCase();
  const url = new URL(config.url, "http://habitus.mock");
  const query = { ...Object.fromEntries(url.searchParams), ...(config.params ?? {}) };
  let body = {};
  try {
    body = typeof config.data === "string" ? JSON.parse(config.data) : (config.data ?? {});
  } catch {
    return respond(config, 400, { detail: "Corpo da requisição inválido." });
  }

  const { route, params, pathExists } = match(method, url.pathname);
  if (!route) {
    return respond(config, pathExists ? 405 : 404, { detail: pathExists ? "Método não permitido." : "Rota não encontrada." });
  }

  const token = readToken(config);
  try {
    const data = await transaction(
      (db) => {
        const now = new Date();
        const auth = route.options.public ? null : authenticate(db, token, now);
        return route.handler({ db, params, query, body, auth, now });
      },
      { readOnly: !!route.options.readOnly },
    );
    return respond(config, route.options.status ?? 200, data);
  } catch (err) {
    if (err instanceof AxiosError) throw err;
    if (err instanceof HttpError) return respond(config, err.status, { detail: err.detail });
    if (err?.status === 507) return respond(config, 507, { detail: err.message });
    console.error("[mock] erro inesperado em", method, url.pathname, err);
    return respond(config, 500, { detail: "Erro interno do servidor." });
  }
}
