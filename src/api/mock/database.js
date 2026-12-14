import { config } from "@/config/env";
import { createSeed } from "./seed";

/**
 * Banco temporário persistido no localStorage.
 * Cada requisição trabalha sobre uma cópia do estado; a cópia só é gravada se o handler
 * terminar sem erro (comportamento parecido com uma transação).
 */
const SCHEMA_VERSION = 1;
let state = null;

function read() {
  try {
    const raw = window.localStorage.getItem(config.storageKeys.database);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.versao === SCHEMA_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

function write(next) {
  window.localStorage.setItem(config.storageKeys.database, JSON.stringify(next));
}

export function getState() {
  if (!state) {
    state = read();
    if (!state) {
      state = createSeed(new Date());
      state.versao = SCHEMA_VERSION;
      try {
        write(state);
      } catch {
        /* sem armazenamento: o banco vive só na memória */
      }
    }
  }
  return state;
}

/** Executa fn sobre uma cópia do estado e grava o resultado. Lança o erro do handler sem gravar nada. */
export async function transaction(fn, { readOnly = false } = {}) {
  const draft = structuredClone(getState());
  const result = await fn(draft);
  if (!readOnly) {
    try {
      write(draft);
    } catch {
      const err = new Error("Armazenamento do navegador cheio. Remova imagens grandes e tente novamente.");
      err.status = 507;
      throw err;
    }
    state = draft;
  }
  return result;
}

/** Volta aos dados iniciais de demonstração. */
export function resetDatabase() {
  state = null;
  try {
    window.localStorage.removeItem(config.storageKeys.database);
  } catch {
    /* nada a fazer */
  }
  return getState();
}

export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export { hashPassword } from "./hashPassword";
