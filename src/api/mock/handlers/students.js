import { weekStart } from "@/domain/dates";
import { route } from "../router";
import { newId } from "../database";
import { notFound } from "../httpError";
import { currentEnrollment, omitSecret, requireRole, resolveStudent, serializeEnrollment, studentSummary } from "../helpers";

export function registerStudentRoutes() {
  /** Lista de alunos com situação do plano e frequência (somente professor). */
  route(
    "GET",
    "/alunos",
    (ctx) => {
      requireRole(ctx, "professor");
      return ctx.db.alunos
        .map((a) => studentSummary(ctx.db, a, ctx.now))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    },
    { readOnly: true },
  );

  /** Ficha completa do aluno. */
  route(
    "GET",
    "/alunos/:alunoId",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      return {
        ...omitSecret(aluno),
        resumo: studentSummary(ctx.db, aluno, ctx.now),
        matricula: serializeEnrollment(ctx.db, currentEnrollment(ctx.db, aluno.id)),
      };
    },
    { readOnly: true },
  );

  /** O professor logado passa a acompanhar o aluno. */
  route("POST", "/alunos/:alunoId/acompanhamento", (ctx) => {
    requireRole(ctx, "professor");
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    ctx.db.acompanhamentos = ctx.db.acompanhamentos.filter((a) => a.aluno_id !== aluno.id);
    ctx.db.acompanhamentos.push({ id: newId("acp"), professor_id: ctx.auth.user.id, aluno_id: aluno.id });
    return studentSummary(ctx.db, aluno, ctx.now);
  });

  route("GET", "/professores", ({ db }) => db.professores.map(omitSecret), { readOnly: true });

  /** Resumo do painel do professor. */
  route(
    "GET",
    "/professor/painel",
    (ctx) => {
      requireRole(ctx, "professor");
      const { db, now } = ctx;
      const rows = db.alunos.map((a) => studentSummary(db, a, now));
      const start = weekStart(now).getTime();
      const porDia = [0, 0, 0, 0, 0, 0, 0];
      for (const h of db.historico) {
        const t = new Date(h.data).getTime();
        if (t >= start && t < start + 7 * 86400000) porDia[new Date(h.data).getDay()]++;
      }
      const vencimentos = rows
        .filter((r) => r.status === "vencendo" || r.status === "vencido")
        .sort((a, b) => a.dias_restantes - b.dias_restantes);
      const semTreinar = rows
        .filter((r) => r.inativo)
        .sort((a, b) => (b.dias_sem_treinar ?? 999) - (a.dias_sem_treinar ?? 999));
      const meus = rows.filter((r) => r.professor_responsavel?.id === ctx.auth.user.id);
      return {
        alunos_ativos: rows.filter((r) => r.status === "ativo" || r.status === "vencendo").length,
        total_alunos: rows.length,
        meus_alunos: meus.length,
        treinos_semana: porDia.reduce((a, b) => a + b, 0),
        treinos_por_dia: porDia,
        vencimentos,
        sem_treinar: semTreinar,
      };
    },
    { readOnly: true },
  );

  route(
    "GET",
    "/professores/:id",
    ({ db, params }) => {
      const p = db.professores.find((x) => x.id === params.id);
      if (!p) throw notFound("Professor");
      return omitSecret(p);
    },
    { readOnly: true },
  );
}
