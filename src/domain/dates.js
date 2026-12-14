/** Regras e formatação de datas. Datas "YMD" são strings AAAA-MM-DD no fuso local. */

const pad = (n) => String(n).padStart(2, "0");
export const DAY_MS = 86400000;

export const WEEK_LABELS = ["D", "S", "T", "Q", "Q", "S", "S"];
export const WEEK_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function toYmd(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseYmd(ymd) {
  const [y, m, d] = String(ymd).slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function startOfDay(d = new Date()) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  return s;
}

/** Soma meses a uma data YMD, ajustando o fim do mês (31/01 + 1 mês = 28/02 ou 29/02). */
export function addMonths(ymd, months) {
  const base = parseYmd(ymd);
  const day = base.getDate();
  const target = new Date(base.getFullYear(), base.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toYmd(target);
}

export function addDays(ymd, days) {
  const d = parseYmd(ymd);
  d.setDate(d.getDate() + days);
  return toYmd(d);
}

/** Dias inteiros de hoje até a data (negativo se já passou). */
export function daysUntil(ymd, now = new Date()) {
  return Math.round((parseYmd(ymd).getTime() - startOfDay(now).getTime()) / DAY_MS);
}

/** Dias inteiros desde uma data/hora ISO até hoje. */
export function daysSince(iso, now = new Date()) {
  return Math.round((startOfDay(now).getTime() - startOfDay(new Date(iso)).getTime()) / DAY_MS);
}

/** Domingo 00:00 da semana da data. */
export function weekStart(d = new Date()) {
  const s = startOfDay(d);
  s.setDate(s.getDate() - s.getDay());
  return s;
}

export function isThisWeek(iso, now = new Date()) {
  const t = new Date(iso).getTime();
  const start = weekStart(now).getTime();
  return t >= start && t < start + 7 * DAY_MS;
}

/** Idade completa em anos para uma data de nascimento YMD. */
export function ageFrom(ymd, now = new Date()) {
  const b = parseYmd(ymd);
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

export function fmtDate(value) {
  if (!value) return "—";
  const d = String(value).length <= 10 ? parseYmd(value) : new Date(value);
  return d.toLocaleDateString("pt-BR");
}

export function fmtDateLong(value) {
  const d = String(value).length <= 10 ? parseYmd(value) : new Date(value);
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });
}

export function fmtDateTime(iso) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/** "Hoje, 06:30", "Ontem, 18:10" ou "09/11". */
export function fmtRelative(iso, now = new Date()) {
  const diff = daysSince(iso, now);
  const time = new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (diff === 0) return `Hoje, ${time}`;
  if (diff === 1) return `Ontem, ${time}`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
