import { daysUntil } from "@/domain/dates";
import { route } from "../router";
import { newId } from "../database";
import { HttpError, notFound, validationError } from "../httpError";
import { currentEnrollment, historyOf, requireSelf, resolveStudent } from "../helpers";

export function registerHistoryRoutes() {
  route(
    "GET",
    "/alunos/:alunoId/historico",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      return historyOf(ctx.db, aluno.id).map((h) => {
        const t = ctx.db.treinos.find((x) => x.id === h.treino_id);
        return { ...h, treino: t ? { id: t.id, nome: t.nome, capa: t.capa } : null };
      });
    },
    { readOnly: true },
  );

  /** O aluno registra um treino finalizado. */
  route(
    "POST",
    "/alunos/:alunoId/historico",
    (ctx) => {
      const { db, body, now } = ctx;
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      requireSelf(ctx, aluno);
      const mat = currentEnrollment(db, aluno.id);
      if (!mat || daysUntil(mat.data_vencimento, now) < 0) {
        throw new HttpError(403, "Seu plano está vencido. Renove para registrar novos treinos.");
      }
      if (!db.treinos.some((t) => t.id === body.treino_id)) throw notFound("Treino");
      const total = Number(body.total);
      const concluidos = Number(body.concluidos);
      const duracao = Number(body.duracao_seg);
      if (!(total > 0) || !(concluidos >= 0) || concluidos > total) throw validationError({ concluidos: "Quantidade de exercícios inválida." });
      if (!(duracao >= 0) || duracao > 6 * 3600) throw validationError({ duracaoSeg: "Duração inválida." });
      const entry = {
        id: newId("h"),
        aluno_id: aluno.id,
        treino_id: body.treino_id,
        data: now.toISOString(),
        duracao_seg: Math.round(duracao),
        concluidos,
        total,
        volume_kg: Math.max(0, Math.round(Number(body.volume_kg) || 0)),
      };
      db.historico.push(entry);
      return entry;
    },
    { status: 201 },
  );
}
