/**
 * Roteador mínimo do banco temporário: associa "MÉTODO /caminho/:param" a um handler,
 * imitando as rotas que o FastAPI vai expor.
 */
const routes = [];

/**
 * @param {string} method GET | POST | PUT | PATCH | DELETE
 * @param {string} pattern ex.: "/alunos/:alunoId/treinos/:treinoId"
 * @param {Function} handler (ctx) => resposta; ctx = { params, query, body, db, auth, now }
 * @param {{ public?: boolean, roles?: string[], status?: number }} options
 */
export function route(method, pattern, handler, options = {}) {
  const keys = [];
  const regex = new RegExp(
    "^" +
      pattern.replace(/\/:([A-Za-z_]+)/g, (_, key) => {
        keys.push(key);
        return "/([^/]+)";
      }) +
      "/?$",
  );
  routes.push({ method, regex, keys, handler, options });
}

export function match(method, path) {
  let pathExists = false;
  for (const r of routes) {
    const m = path.match(r.regex);
    if (!m) continue;
    pathExists = true;
    if (r.method !== method) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    return { route: r, params };
  }
  return { route: null, pathExists };
}
