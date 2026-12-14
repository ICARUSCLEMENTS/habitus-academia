/** Formatação de valores exibidos na interface. */

export const brl = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const decimal = (n, digits = 1) =>
  Number(n).toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

export const firstName = (name = "") => name.trim().split(" ")[0] ?? "";

/** Minúsculas e sem acento, para buscas. */
export const normalize = (t = "") =>
  String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Busca tolerante: todas as palavras da consulta precisam aparecer no texto (em qualquer ordem). */
export function matchesSearch(text, query) {
  const q = normalize(query);
  if (!q) return true;
  const t = normalize(text);
  return q.split(/\s+/).every((word) => t.includes(word));
}

export const onlyDigits = (v = "") => String(v).replace(/\D/g, "");

/** Formata telefone brasileiro: (84) 99999-9999 ou (84) 9999-9999. */
export function formatPhone(v) {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  const cut = d.length === 11 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, cut)}${rest.length > cut ? "-" + rest.slice(cut) : ""}`;
}

/** Converte "64,2" ou "64.2" em número (NaN se inválido). */
export const parseDecimal = (v) => (String(v ?? "").trim() === "" ? NaN : Number(String(v).replace(",", ".")));
