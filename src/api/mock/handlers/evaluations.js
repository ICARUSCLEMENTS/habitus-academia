import { toYmd } from "@/domain/dates";
import { validateEvaluation } from "@/domain/evaluations";
import { keysToCamel, keysToSnake } from "../../caseConverter";
import { route } from "../router";
import { newId } from "../database";
import { notFound, validationError } from "../httpError";
import { requireRole, resolveStudent } from "../helpers";

/**
 * Reaproveita a validação de domínio (a mesma do formulário): o corpo chega em snake_case
 * com números; aqui ele vira o formato do formulário e é validado de novo, como faria o backend.
 */
function validateBody(body, now) {
  const b = keysToCamel(body);
  const str = (v) => (v === null || v === undefined ? "" : String(v));
  const form = {
    data: b.data,
    peso: str(b.peso),
    altura: str(b.altura),
    gordura: str(b.gordura),
    fcRepouso: str(b.fcRepouso),
    gorduraVisceral: str(b.gorduraVisceral),
    objetivo: str(b.objetivo),
    problemas: (b.problemas ?? []).join("\n"),
    observacoes: str(b.observacoes),
    medidas: Object.fromEntries((b.medidas ?? []).map((m) => [m.rotulo, str(m.valor)])),
  };
  const { errors, value } = validateEvaluation(form, toYmd(now));
  if (Object.keys(errors).length) throw validationError(errors);
  return keysToSnake(value);
}

function findEvaluation(ctx) {
  const av = ctx.db.avaliacoes.find((a) => a.id === ctx.params.id);
  if (!av) throw notFound("Avaliação");
  resolveStudent(ctx, av.aluno_id); // garante o acesso
  return av;
}

const sortDesc = (list) => [...list].sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));

export function registerEvaluationRoutes() {
  route(
    "GET",
    "/alunos/:alunoId/avaliacoes",
    (ctx) => {
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      return sortDesc(ctx.db.avaliacoes.filter((a) => a.aluno_id === aluno.id));
    },
    { readOnly: true },
  );

  route("GET", "/avaliacoes/:id", (ctx) => findEvaluation(ctx), { readOnly: true });

  route(
    "POST",
    "/alunos/:alunoId/avaliacoes",
    (ctx) => {
      requireRole(ctx, "professor");
      const aluno = resolveStudent(ctx, ctx.params.alunoId);
      const av = {
        id: newId("av"),
        aluno_id: aluno.id,
        professor_id: ctx.auth.user.id,
        professor_nome: ctx.auth.user.nome,
        ...validateBody(ctx.body, ctx.now),
      };
      ctx.db.avaliacoes.push(av);
      return av;
    },
    { status: 201 },
  );

  route("PUT", "/avaliacoes/:id", (ctx) => {
    requireRole(ctx, "professor");
    const av = findEvaluation(ctx);
    Object.assign(av, validateBody(ctx.body, ctx.now));
    return av;
  });

  route("DELETE", "/avaliacoes/:id", (ctx) => {
    requireRole(ctx, "professor");
    const av = findEvaluation(ctx);
    ctx.db.avaliacoes = ctx.db.avaliacoes.filter((a) => a.id !== av.id);
    return { ok: true };
  });
}
