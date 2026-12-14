import { toSnake } from "../caseConverter";

/** Erro lançado pelos handlers do banco temporário, no mesmo formato das respostas do FastAPI. */
export class HttpError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : "Erro de validação");
    this.status = status;
    this.detail = detail;
  }
}

/** Erro 422 com mensagens por campo: { email: "Já cadastrado" } -> detail [{ loc, msg }]. */
export function validationError(fields) {
  return new HttpError(
    422,
    Object.entries(fields).map(([field, msg]) => ({ loc: ["body", toSnake(field)], msg, type: "value_error" })),
  );
}

export const notFound = (what = "Registro") => new HttpError(404, `${what} não encontrado.`);
export const forbidden = (msg = "Você não tem permissão para esta ação.") => new HttpError(403, msg);
