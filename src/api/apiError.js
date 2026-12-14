import { toCamel } from "./caseConverter";

/** Erro padronizado de qualquer chamada à API (real ou temporária). */
export class ApiError extends Error {
  constructor({ status = 0, message, fieldErrors = {}, code = "API_ERROR" }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    /** Erros por campo do formulário (ex.: { email: "Já cadastrado" }). */
    this.fieldErrors = fieldErrors;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

const STATUS_MESSAGES = {
  400: "Não foi possível processar a solicitação.",
  401: "Sua sessão expirou. Entre novamente.",
  403: "Você não tem permissão para esta ação.",
  404: "Registro não encontrado.",
  409: "Este registro entra em conflito com outro já existente.",
  422: "Confira os dados informados.",
  500: "Erro interno do servidor. Tente novamente em instantes.",
};

/**
 * Converte o erro do Axios no formato do FastAPI ({ detail: string } ou
 * { detail: [{ loc, msg }] } para erros de validação) em ApiError.
 */
export function normalizeError(error) {
  if (error instanceof ApiError) return error;

  if (error?.code === "ECONNABORTED") {
    return new ApiError({ status: 0, code: "TIMEOUT", message: "O servidor demorou para responder. Tente novamente." });
  }
  if (!error?.response) {
    return new ApiError({
      status: 0,
      code: "NETWORK",
      message: "Não foi possível conectar ao servidor. Verifique sua conexão.",
    });
  }

  const { status, data } = error.response;
  const detail = data?.detail;
  const fieldErrors = {};
  let message = STATUS_MESSAGES[status] ?? "Ocorreu um erro inesperado.";

  if (typeof detail === "string") {
    message = detail;
  } else if (Array.isArray(detail)) {
    for (const item of detail) {
      const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : null;
      if (field && field !== "body") fieldErrors[toCamel(String(field))] = item.msg;
    }
    if (detail[0]?.msg) message = Object.keys(fieldErrors).length ? STATUS_MESSAGES[422] : detail[0].msg;
  }

  return new ApiError({ status, message, fieldErrors, code: `HTTP_${status}` });
}
