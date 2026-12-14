import { WEEK_NAMES } from "@/domain/dates";
import { MAX_SETS } from "@/domain/workouts";
import { route } from "../router";
import { newId } from "../database";
import { HttpError, notFound, validationError } from "../httpError";
import { requireRole, resolveStudent, resolveWorkout, scheduleOf, templateItems } from "../helpers";

const findWorkout = (db, id) => {
  const t = db.treinos.find((x) => x.id === id);
  if (!t) throw notFound("Treino");
  return t;
};

function logChange(ctx, aluno, treinoId, descricao) {
  ctx.db.alteracoes_treino.push({
    id: newId("alt"),
    professor_id: ctx.auth.user.id,
    professor_nome: ctx.auth.user.nome,
    aluno_id: aluno.id,
    treino_id: treinoId,
    data: ctx.now.toISOString(),
    descricao,
  });
}

/** Valida a lista de exercícios enviada pelo professor. */
function validateItems(db, items) {
  if (!Array.isArray(items) || items.length === 0) throw validationError({ exercicios: "O treino precisa ter ao menos um exercício." });
  const seen = new Set();
  return items.map((it, i) => {
    const pos = `Exercício ${i + 1}`;
    if (!db.exercicios.some((e) => e.id === it.exercicio_id)) throw validationError({ exercicios: `${pos}: exercício inexistente.` });
    if (seen.has(it.exercicio_id)) throw validationError({ exercicios: `${pos}: exercício repetido no treino.` });
    seen.add(it.exercicio_id);
    const series = Number(it.series);
    if (!Number.isInteger(series) || series < 1 || series > MAX_SETS) throw validationError({ exercicios: `${pos}: use de 1 a ${MAX_SETS} séries.` });
    const repeticoes = String(it.repeticoes ?? "").trim();
    if (!repeticoes || repeticoes.length > 30) throw validationError({ exercicios: `${pos}: informe as repetições (ex.: 12/10/8 ou 40s).` });
    const cargas = Array.isArray(it.cargas) ? it.cargas.map(Number) : [];
    if (cargas.length && (cargas.length !== series || cargas.some((c) => !Number.isFinite(c) || c < 0 || c > 1000))) {
      throw validationError({ exercicios: `${pos}: informe uma carga válida (0 a 1000 kg) para cada série.` });
    }
    const descanso = Number(it.descanso_seg ?? 0);
    if (!Number.isFinite(descanso) || descanso < 0 || descanso > 600) throw validationError({ exercicios: `${pos}: descanso entre 0 e 600 s.` });
    return { exercicio_id: it.exercicio_id, series, repeticoes, cargas, descanso_seg: Math.round(descanso), biset: it.biset ?? null };
  });
}

export function registerWorkoutRoutes() {
  /** Treinos-modelo da academia (para o professor). */
  route(
    "GET",
    "/treinos",
    ({ db }) => db.treinos.map((t) => ({ ...t, total_exercicios: templateItems(db, t.id).length })),
    { readOnly: true },
  );

  route(
    "GET",
    "/alunos/:alunoId/treinos",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      return {
        agenda: scheduleOf(aluno),
        agenda_personalizada: !!aluno.agenda,
        treinos: ctx.db.treinos.map((t) => resolveWorkout(ctx.db, aluno, t)),
      };
    },
    { readOnly: true },
  );

  route(
    "GET",
    "/alunos/:alunoId/treinos/:treinoId",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      return resolveWorkout(ctx.db, aluno, findWorkout(ctx.db, ctx.params.treinoId));
    },
    { readOnly: true },
  );

  /** Professor personaliza o treino de um aluno. */
  route("PUT", "/alunos/:alunoId/treinos/:treinoId", (ctx) => {
    requireRole(ctx, "professor");
    const { db, body } = ctx;
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    const treino = findWorkout(db, ctx.params.treinoId);
    const exercicios = validateItems(db, body.exercicios);
    const existing = db.treinos_aluno.find((t) => t.aluno_id === aluno.id && t.treino_id === treino.id);
    if (existing) existing.exercicios = exercicios;
    else db.treinos_aluno.push({ id: newId("ta"), aluno_id: aluno.id, treino_id: treino.id, exercicios });
    logChange(ctx, aluno, treino.id, String(body.descricao || `${treino.nome} atualizado`).slice(0, 200));
    return resolveWorkout(db, aluno, treino);
  });

  /** Volta o treino do aluno para o padrão da academia. */
  route("DELETE", "/alunos/:alunoId/treinos/:treinoId", (ctx) => {
    requireRole(ctx, "professor");
    const { db } = ctx;
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    const treino = findWorkout(db, ctx.params.treinoId);
    const before = db.treinos_aluno.length;
    db.treinos_aluno = db.treinos_aluno.filter((t) => !(t.aluno_id === aluno.id && t.treino_id === treino.id));
    if (before === db.treinos_aluno.length) throw new HttpError(400, "Este treino já é o padrão da academia.");
    logChange(ctx, aluno, treino.id, `${treino.nome} restaurado para o padrão da academia`);
    return resolveWorkout(db, aluno, treino);
  });

  route(
    "GET",
    "/alunos/:alunoId/alteracoes",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      const treinoId = ctx.query.treino_id;
      return ctx.db.alteracoes_treino
        .filter((a) => a.aluno_id === aluno.id && (!treinoId || a.treino_id === treinoId))
        .sort((a, b) => b.data.localeCompare(a.data));
    },
    { readOnly: true },
  );

  route("PUT", "/alunos/:alunoId/agenda", (ctx) => {
    requireRole(ctx, "professor");
    const { db, body } = ctx;
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    const agenda = body.agenda;
    if (!Array.isArray(agenda) || agenda.length !== 7 || agenda.some((id) => id !== null && !db.treinos.some((t) => t.id === id))) {
      throw validationError({ agenda: "Agenda inválida: informe um treino ou descanso para cada dia." });
    }
    const before = scheduleOf(aluno);
    aluno.agenda = agenda;
    const changes = agenda
      .map((id, i) => (id !== before[i] ? `${WEEK_NAMES[i]}: ${db.treinos.find((t) => t.id === id)?.nome ?? "Descanso"}` : null))
      .filter(Boolean);
    if (changes.length) logChange(ctx, aluno, null, `Agenda alterada — ${changes.join(", ")}`);
    return { agenda: scheduleOf(aluno), agenda_personalizada: true };
  });

  route("DELETE", "/alunos/:alunoId/agenda", (ctx) => {
    requireRole(ctx, "professor");
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    aluno.agenda = null;
    logChange(ctx, aluno, null, "Agenda restaurada para o padrão da academia");
    return { agenda: scheduleOf(aluno), agenda_personalizada: false };
  });
}
