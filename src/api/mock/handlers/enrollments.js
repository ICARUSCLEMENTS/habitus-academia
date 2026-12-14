import { route } from "../router";
import { newId } from "../database";
import { HttpError, validationError } from "../httpError";
import { addMonths, currentEnrollment, planById, requireSelf, resolveStudent, serializeEnrollment, today } from "../helpers";

export function registerEnrollmentRoutes() {
  route("GET", "/planos", ({ db }) => db.planos, { readOnly: true, public: true });

  route(
    "GET",
    "/alunos/:alunoId/matricula",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      const all = ctx.db.matriculas
        .filter((m) => m.aluno_id === aluno.id)
        .sort((a, b) => b.criado_em.localeCompare(a.criado_em))
        .map((m) => serializeEnrollment(ctx.db, m));
      return { atual: all[0] ?? null, historico: all };
    },
    { readOnly: true },
  );

  /** Troca de plano: a contagem começa hoje; a matrícula anterior é encerrada. */
  route("POST", "/alunos/:alunoId/matricula/alterar-plano", (ctx) => {
    const { db, body, now } = ctx;
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    requireSelf(ctx, aluno);
    const plano = planById(db, body.plano_id);
    if (!plano) throw validationError({ planoId: "Escolha um plano válido." });
    const atual = currentEnrollment(db, aluno.id);
    if (atual && atual.plano_id === plano.id && atual.status === "ativo") {
      throw new HttpError(400, "Você já está neste plano. Para estender, use Renovar.");
    }
    if (atual && atual.status === "ativo") atual.status = "encerrado";
    const start = today(now);
    const nova = {
      id: newId("mat"),
      aluno_id: aluno.id,
      plano_id: plano.id,
      data_inicio: start,
      data_vencimento: addMonths(start, plano.duracao_meses),
      data_pagamento: start,
      status: "ativo",
      criado_em: now.toISOString(),
    };
    db.matriculas.push(nova);
    return serializeEnrollment(db, nova);
  });

  /** Renovação: soma a duração do plano ao vencimento (ou a hoje, se já venceu/foi cancelado). */
  route("POST", "/alunos/:alunoId/matricula/renovar", (ctx) => {
    const { db, now } = ctx;
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    requireSelf(ctx, aluno);
    const atual = currentEnrollment(db, aluno.id);
    if (!atual) throw new HttpError(404, "Matrícula não encontrada.");
    const plano = planById(db, atual.plano_id);
    const hoje = today(now);
    const ativa = atual.status === "ativo" && atual.data_vencimento > hoje;
    atual.data_vencimento = addMonths(ativa ? atual.data_vencimento : hoje, plano.duracao_meses);
    if (!ativa) atual.data_inicio = hoje;
    atual.status = "ativo";
    atual.data_pagamento = hoje;
    return serializeEnrollment(db, atual);
  });

  /** Cancelamento: o acesso continua até o vencimento já pago. */
  route("POST", "/alunos/:alunoId/matricula/cancelar", (ctx) => {
    const { db } = ctx;
    const aluno = resolveStudent(ctx, ctx.params.alunoId);
    requireSelf(ctx, aluno);
    const atual = currentEnrollment(db, aluno.id);
    if (!atual || atual.status !== "ativo") throw new HttpError(400, "Não há plano ativo para cancelar.");
    atual.status = "cancelado";
    return serializeEnrollment(db, atual);
  });
}
