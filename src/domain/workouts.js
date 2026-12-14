/** Regras de execução de treino. Exercícios seguem o formato devolvido pela API (camelCase). */

export const WORKOUT_TYPES = [
  { id: "inferiores", label: "Membros inferiores", description: "Pernas e glúteos" },
  { id: "superiores", label: "Membros superiores", description: "Peito, costas e braços" },
  { id: "core", label: "Core & Cardio", description: "Abdômen e condicionamento" },
];

export const MAX_SETS = 8;
/** Estimativa de minutos por exercício, usada na prévia do treino. */
export const MINUTES_PER_EXERCISE = 12;

/** Repetições previstas para uma série ("12/10/8" -> série 3 = 8). Valores por tempo ("40s") -> 0. */
export function repsForSet(reps, setIndex) {
  const parts = String(reps).split("/");
  const raw = (parts[Math.min(setIndex, parts.length - 1)] ?? "").trim();
  if (!/^\d+$/.test(raw)) return 0;
  return parseInt(raw, 10);
}

/** Carga total movimentada (kg) nas séries marcadas como feitas. */
export function volumeKg(exercises, setsDone) {
  let total = 0;
  for (const e of exercises) {
    const done = setsDone[e.id] ?? [];
    for (let i = 0; i < e.series; i++) {
      if (done[i]) total += (e.cargas[i] ?? 0) * repsForSet(e.repeticoes, i);
    }
  }
  return total;
}

export function formatClock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Agrupa exercícios consecutivos com o mesmo bi-set em um bloco. */
export function groupExercises(exercises) {
  const blocks = [];
  for (const e of exercises) {
    const last = blocks[blocks.length - 1];
    if (e.biset && last?.biset === e.biset) last.items.push(e);
    else blocks.push({ biset: e.biset ?? null, items: [e] });
  }
  return blocks;
}

/** Bi-set só vale enquanto os exercícios do par continuam lado a lado. */
export function sanitizeBisets(list) {
  return list.map((e, i) =>
    e.biset && list[i - 1]?.biset !== e.biset && list[i + 1]?.biset !== e.biset ? { ...e, biset: null } : e,
  );
}

export const weightsLabel = (e) => (e.cargas?.length ? `${e.cargas.join("/")} kg` : "Peso corporal");

/** Ajusta a lista de cargas quando o número de séries muda (repete a última carga). */
export function resizeWeights(weights, sets) {
  if (!weights.length) return [];
  return Array.from({ length: sets }, (_, k) => weights[k] ?? weights[weights.length - 1] ?? 0);
}

/** Dias da semana em que cada treino aparece na agenda. */
export const scheduledDays = (agenda, treinoId) =>
  agenda.map((id, i) => (id === treinoId ? i : null)).filter((i) => i !== null);
