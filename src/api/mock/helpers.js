import { addMonths, daysUntil, toYmd } from "@/domain/dates";
import { frequencySummary, INACTIVE_DAYS, studentStatus } from "@/domain/students";
import { sanitizeBisets } from "@/domain/workouts";
import { DEFAULT_SCHEDULE } from "./seed";
import { forbidden, HttpError, notFound } from "./httpError";

/*
 * Funções do "servidor" temporário: buscas, regras de acesso e montagem das respostas.
 * Tudo em snake_case, como o backend devolverá.
 */

export const lower = (s) => String(s ?? "").trim().toLowerCase();

export const omitSecret = ({ senha_hash: _s, ...rest }) => rest;

export function publicUser(perfil, rec) {
  return { ...omitSecret(rec), perfil };
}

/** Procura uma conta (aluno ou professor) por e-mail ou nome de usuário. */
export function findAccount(db, identificador) {
  const id = lower(identificador);
  for (const [perfil, list] of [["aluno", db.alunos], ["professor", db.professores]]) {
    const rec = list.find((u) => lower(u.email) === id || lower(u.nome_usuario) === id);
    if (rec) return { perfil, rec };
  }
  return null;
}

/** E-mail ou usuário já usado por outra conta (ignora a própria conta, se informada). */
export function accountConflicts(db, { email, nome_usuario }, ignoreId) {
  const all = [...db.alunos, ...db.professores].filter((u) => u.id !== ignoreId);
  const errors = {};
  if (email && all.some((u) => lower(u.email) === lower(email))) errors.email = "Este e-mail já está cadastrado.";
  if (nome_usuario && all.some((u) => lower(u.nome_usuario) === lower(nome_usuario)))
    errors.nomeUsuario = "Este nome de usuário já está em uso.";
  return errors;
}

export function requireRole(ctx, ...roles) {
  if (!roles.includes(ctx.auth.perfil)) throw forbidden();
}

/**
 * Resolve o aluno de uma rota /alunos/:alunoId. "me" = aluno logado.
 * Aluno só acessa a si mesmo; professor acessa qualquer aluno.
 */
export function resolveStudent(ctx, alunoId) {
  const { db, auth } = ctx;
  const id = alunoId === "me" ? (auth.perfil === "aluno" ? auth.user.id : null) : alunoId;
  if (!id) throw new HttpError(400, "Rota disponível apenas para alunos.");
  const aluno = db.alunos.find((a) => a.id === id);
  if (!aluno) throw notFound("Aluno");
  if (auth.perfil === "aluno" && auth.user.id !== aluno.id) throw forbidden();
  return aluno;
}

/** Ações que só o próprio aluno pode fazer (ex.: alterar o plano). */
export function requireSelf(ctx, aluno) {
  if (ctx.auth.perfil !== "aluno" || ctx.auth.user.id !== aluno.id) throw forbidden("Somente o próprio aluno pode fazer isso.");
}

export const planById = (db, id) => db.planos.find((p) => p.id === id);

/** Matrícula atual = a mais recente do aluno. */
export function currentEnrollment(db, alunoId) {
  return db.matriculas
    .filter((m) => m.aluno_id === alunoId)
    .sort((a, b) => b.criado_em.localeCompare(a.criado_em))[0] ?? null;
}

export function serializeEnrollment(db, m) {
  return m ? { ...m, plano: planById(db, m.plano_id) ?? null } : null;
}

export function responsibleTrainer(db, alunoId) {
  const link = db.acompanhamentos.find((a) => a.aluno_id === alunoId);
  const prof = link && db.professores.find((p) => p.id === link.professor_id);
  return prof ? { id: prof.id, nome: prof.nome, turno: prof.turno, telefone: prof.telefone, email: prof.email } : null;
}

export const historyOf = (db, alunoId) =>
  db.historico.filter((h) => h.aluno_id === alunoId).sort((a, b) => b.data.localeCompare(a.data));

/** Converte o formato snake do banco para o camel usado pelas regras de domínio. */
const enrollmentForRules = (m) => m && { status: m.status, dataVencimento: m.data_vencimento, dataInicio: m.data_inicio };

export function studentSummary(db, aluno, now) {
  const mat = currentEnrollment(db, aluno.id);
  const history = historyOf(db, aluno.id);
  const freq = frequencySummary(history, now);
  const status = studentStatus(enrollmentForRules(mat), now);
  const plano = mat ? planById(db, mat.plano_id) : null;
  return {
    id: aluno.id,
    nome: aluno.nome,
    nome_usuario: aluno.nome_usuario,
    email: aluno.email,
    telefone: aluno.telefone,
    sexo: aluno.sexo,
    plano: plano ? { id: plano.id, nome: plano.nome } : null,
    matricula: mat,
    status,
    dias_restantes: mat ? daysUntil(mat.data_vencimento, now) : null,
    ultimo_treino: freq.ultimoTreino,
    dias_sem_treinar: freq.diasSemTreinar,
    treinos_semana: freq.treinosSemana,
    treinos_mes: freq.treinosMes,
    inativo:
      (status === "ativo" || status === "vencendo") && (freq.diasSemTreinar === null || freq.diasSemTreinar >= INACTIVE_DAYS),
    professor_responsavel: responsibleTrainer(db, aluno.id),
  };
}

export const scheduleOf = (aluno) => aluno.agenda ?? DEFAULT_SCHEDULE;

function serializeExercise(db, ex) {
  return {
    ...ex,
    equipamentos: (ex.equipamento_ids ?? [])
      .map((id) => db.equipamentos.find((e) => e.id === id))
      .filter(Boolean)
      .map((e) => ({ id: e.id, nome: e.nome })),
  };
}

export const exerciseFull = (db, id) => {
  const ex = db.exercicios.find((e) => e.id === id);
  return ex ? serializeExercise(db, ex) : null;
};

/** Itens do treino padrão no formato usado pelas personalizações. */
export const templateItems = (db, treinoId) =>
  db.treino_exercicios
    .filter((te) => te.treino_id === treinoId)
    .sort((a, b) => a.ordem - b.ordem)
    .map(({ exercicio_id, series, repeticoes, cargas, descanso_seg, biset }) => ({
      exercicio_id,
      series,
      repeticoes,
      cargas,
      descanso_seg,
      biset,
    }));

/** Treino como o aluno deve vê-lo: o padrão da academia ou a versão personalizada pelo professor. */
export function resolveWorkout(db, aluno, treino) {
  const custom = aluno ? db.treinos_aluno.find((t) => t.aluno_id === aluno.id && t.treino_id === treino.id) : null;
  const items = custom ? custom.exercicios : templateItems(db, treino.id);
  const exercicios = sanitizeBisets(
    items
      .map((item) => {
        const ex = exerciseFull(db, item.exercicio_id);
        if (!ex) return null;
        return {
          id: ex.id,
          nome: ex.nome,
          grupo_muscular: ex.grupo_muscular,
          imagem: ex.imagem,
          video_url: ex.video_url,
          dicas: ex.dicas,
          descricao: ex.descricao,
          equipamentos: ex.equipamentos,
          series: item.series,
          repeticoes: item.repeticoes,
          cargas: item.cargas,
          descanso_seg: item.descanso_seg,
          biset: item.biset ?? null,
        };
      })
      .filter(Boolean),
  );
  // Os grupos do cabeçalho acompanham os exercícios do treino personalizado.
  const grupos = custom ? [...new Set(exercicios.map((e) => e.grupo_muscular))] : treino.grupos;
  const agenda = aluno ? scheduleOf(aluno) : [];
  return {
    ...treino,
    grupos,
    personalizado: !!custom,
    dias: agenda.map((id, i) => (id === treino.id ? i : null)).filter((i) => i !== null),
    exercicios,
  };
}

export const today = (now) => toYmd(now);
export { addMonths };
