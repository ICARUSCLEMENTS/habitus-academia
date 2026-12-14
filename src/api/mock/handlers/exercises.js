import { normalize } from "@/domain/format";
import { route } from "../router";
import { newId } from "../database";
import { HttpError, notFound, validationError } from "../httpError";
import { exerciseFull, requireRole } from "../helpers";

const MAX_IMAGE_CHARS = 900_000; // ~650 KB em base64

function validateExercise(db, body, ignoreId) {
  const errors = {};
  const nome = String(body.nome ?? "").trim();
  const grupo = String(body.grupo_muscular ?? "").trim();
  if (nome.length < 3) errors.nome = "Informe o nome do exercício (mínimo 3 caracteres).";
  else if (nome.length > 60) errors.nome = "Use no máximo 60 caracteres.";
  else if (db.exercicios.some((e) => e.id !== ignoreId && normalize(e.nome) === normalize(nome))) errors.nome = "Já existe um exercício com esse nome.";
  if (grupo.length < 3) errors.grupoMuscular = "Informe o grupo muscular.";
  if (!body.imagem) errors.imagem = "Escolha uma imagem para o exercício.";
  else if (String(body.imagem).length > MAX_IMAGE_CHARS) errors.imagem = "Imagem muito grande. Use uma foto menor.";
  if (String(body.descricao ?? "").length > 500) errors.descricao = "Use no máximo 500 caracteres.";
  const equipamento_ids = (body.equipamento_ids ?? []).filter((id) => db.equipamentos.some((e) => e.id === id));
  if (Object.keys(errors).length) throw validationError(errors);
  // Reaproveita a grafia de um grupo existente ("peitoral" -> "Peitoral").
  const grupoExistente = db.exercicios.find((e) => normalize(e.grupo_muscular) === normalize(grupo))?.grupo_muscular;
  return {
    nome,
    grupo_muscular: grupoExistente ?? grupo.charAt(0).toUpperCase() + grupo.slice(1),
    imagem: body.imagem,
    descricao: String(body.descricao ?? "").trim(),
    dicas: (body.dicas ?? []).map((d) => String(d).trim()).filter(Boolean).slice(0, 8),
    equipamento_ids,
  };
}

/** Em quantos treinos (padrão ou personalizados) o exercício aparece. */
const usageCount = (db, id) =>
  db.treino_exercicios.filter((te) => te.exercicio_id === id).length +
  db.treinos_aluno.filter((t) => t.exercicios.some((x) => x.exercicio_id === id)).length;

export function registerExerciseRoutes() {
  route("GET", "/equipamentos", ({ db }) => db.equipamentos, { readOnly: true });

  route(
    "GET",
    "/exercicios",
    ({ db }) =>
      db.exercicios
        .map((e) => ({ ...exerciseFull(db, e.id), em_uso: usageCount(db, e.id) }))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    { readOnly: true },
  );

  route(
    "POST",
    "/exercicios",
    (ctx) => {
      requireRole(ctx, "professor");
      const data = validateExercise(ctx.db, ctx.body);
      const ex = {
        id: newId("ex"),
        ...data,
        video_url: null,
        criado_por: ctx.auth.user.id,
        // Padrão 3 × 15, sem carga: o professor ajusta no editor do treino.
        padrao: { series: 3, repeticoes: "15", cargas: [], descanso_seg: 60 },
      };
      ctx.db.exercicios.push(ex);
      return { ...exerciseFull(ctx.db, ex.id), em_uso: 0 };
    },
    { status: 201 },
  );

  route("PUT", "/exercicios/:id", (ctx) => {
    requireRole(ctx, "professor");
    const ex = ctx.db.exercicios.find((e) => e.id === ctx.params.id);
    if (!ex) throw notFound("Exercício");
    Object.assign(ex, validateExercise(ctx.db, ctx.body, ex.id));
    return { ...exerciseFull(ctx.db, ex.id), em_uso: usageCount(ctx.db, ex.id) };
  });

  route("DELETE", "/exercicios/:id", (ctx) => {
    requireRole(ctx, "professor");
    const ex = ctx.db.exercicios.find((e) => e.id === ctx.params.id);
    if (!ex) throw notFound("Exercício");
    const uses = usageCount(ctx.db, ex.id);
    if (uses > 0) throw new HttpError(409, `Este exercício está em uso em ${uses} ${uses === 1 ? "treino" : "treinos"}. Remova-o dos treinos antes de excluir.`);
    ctx.db.exercicios = ctx.db.exercicios.filter((e) => e.id !== ex.id);
    return { ok: true };
  });
}
