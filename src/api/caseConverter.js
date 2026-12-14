/**
 * Conversão de chaves entre camelCase (frontend) e snake_case (padrão do FastAPI/Python).
 * Só as chaves são convertidas; os valores (textos, imagens em base64 etc.) ficam intactos.
 */
const isPlainObject = (v) => Object.prototype.toString.call(v) === "[object Object]";

export const toSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

function convertKeys(value, fn) {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, fn));
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [fn(k), convertKeys(v, fn)]));
}

export const keysToSnake = (v) => convertKeys(v, toSnake);
export const keysToCamel = (v) => convertKeys(v, toCamel);
