import { rules, validate } from "@/domain/validators";
import { route } from "../router";
import { hashPassword, newId } from "../database";
import { HttpError, validationError } from "../httpError";
import { accountConflicts, addMonths, findAccount, lower, planById, publicUser, today } from "../helpers";

const SESSION_DAYS = 7;

function createSession(db, perfil, userId, now) {
  const token = `${crypto.randomUUID?.() ?? newId("tk")}-${Date.now().toString(36)}`;
  const expira = new Date(now.getTime() + SESSION_DAYS * 86400000).toISOString();
  db.sessoes = db.sessoes.filter((s) => s.expira_em > now.toISOString());
  db.sessoes.push({ token, perfil, usuario_id: userId, criado_em: now.toISOString(), expira_em: expira });
  return token;
}

const tokenResponse = (token, perfil, rec) => ({ access_token: token, token_type: "bearer", usuario: publicUser(perfil, rec) });

const profileSchema = (perfil) => ({
  nome: [rules.required("Informe seu nome."), rules.fullName(), rules.maxLength(80)],
  nome_usuario: [rules.required("Informe um nome de usuário."), rules.username()],
  email: [rules.required("Informe o e-mail."), rules.email(), rules.maxLength(100)],
  telefone: [rules.phone()],
  sexo: [rules.oneOf(["feminino", "masculino", "outro"], "Informe o sexo.")],
  ...(perfil === "aluno" ? { data_nascimento: [rules.birthDate()] } : {}),
});

/** Converte erros de validação com chaves snake para camel (formato da resposta 422). */
const camelKeys = (errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]));

export function registerAuthRoutes() {
  route(
    "POST",
    "/auth/login",
    ({ db, body, now }) => {
      if (!body?.identificador?.trim() || !body?.senha) throw validationError({ identificador: "Informe e-mail/usuário e senha." });
      const account = findAccount(db, body.identificador);
      if (!account || account.rec.senha_hash !== hashPassword(body.senha)) {
        throw new HttpError(401, "E-mail, usuário ou senha incorretos.");
      }
      return tokenResponse(createSession(db, account.perfil, account.rec.id, now), account.perfil, account.rec);
    },
    { public: true },
  );

  route(
    "POST",
    "/auth/registro",
    ({ db, body, now }) => {
      const data = { ...body, nome_usuario: lower(body.nome_usuario), email: lower(body.email) };
      const errors = camelKeys(
        validate(
          {
            ...profileSchema("aluno"),
            senha: [rules.minLength(6, "A senha precisa ter ao menos 6 caracteres."), rules.maxLength(64)],
            plano_id: [rules.oneOf(db.planos.map((p) => p.id), "Escolha um plano.")],
          },
          data,
        ),
      );
      Object.assign(errors, accountConflicts(db, data));
      if (Object.keys(errors).length) throw validationError(errors);

      const plano = planById(db, data.plano_id);
      const start = today(now);
      const aluno = {
        id: newId("al"),
        nome: data.nome.trim(),
        nome_usuario: data.nome_usuario,
        email: data.email,
        sexo: data.sexo,
        telefone: data.telefone,
        data_nascimento: data.data_nascimento,
        data_matricula: start,
        agenda: null,
        senha_hash: hashPassword(data.senha),
      };
      db.alunos.push(aluno);
      db.matriculas.push({
        id: newId("mat"),
        aluno_id: aluno.id,
        plano_id: plano.id,
        data_inicio: start,
        data_vencimento: addMonths(start, plano.duracao_meses),
        data_pagamento: start,
        status: "ativo",
        criado_em: now.toISOString(),
      });
      // O novo aluno fica com o professor que acompanha menos alunos.
      const load = (pid) => db.acompanhamentos.filter((a) => a.professor_id === pid).length;
      const prof = [...db.professores].sort((a, b) => load(a.id) - load(b.id))[0];
      if (prof) db.acompanhamentos.push({ id: newId("acp"), professor_id: prof.id, aluno_id: aluno.id });

      return tokenResponse(createSession(db, "aluno", aluno.id, now), "aluno", aluno);
    },
    { public: true, status: 201 },
  );

  route("GET", "/auth/me", ({ auth }) => publicUser(auth.perfil, auth.user), { readOnly: true });

  route("POST", "/auth/logout", ({ db, auth }) => {
    db.sessoes = db.sessoes.filter((s) => s.token !== auth.token);
    return { ok: true };
  });

  route("PUT", "/auth/perfil", ({ db, auth, body }) => {
    const data = { ...body, nome_usuario: lower(body.nome_usuario), email: lower(body.email) };
    const errors = camelKeys(validate(profileSchema(auth.perfil), data));
    Object.assign(errors, accountConflicts(db, data, auth.user.id));
    if (Object.keys(errors).length) throw validationError(errors);

    const list = auth.perfil === "aluno" ? db.alunos : db.professores;
    const rec = list.find((u) => u.id === auth.user.id);
    Object.assign(rec, {
      nome: data.nome.trim(),
      nome_usuario: data.nome_usuario,
      email: data.email,
      telefone: data.telefone,
      sexo: data.sexo,
      ...(auth.perfil === "aluno" ? { data_nascimento: data.data_nascimento } : { turno: data.turno || rec.turno }),
    });
    return publicUser(auth.perfil, rec);
  });

  route("PUT", "/auth/senha", ({ db, auth, body }) => {
    const list = auth.perfil === "aluno" ? db.alunos : db.professores;
    const rec = list.find((u) => u.id === auth.user.id);
    if (rec.senha_hash !== hashPassword(body.senha_atual ?? "")) throw validationError({ senhaAtual: "A senha atual está incorreta." });
    if (String(body.nova_senha ?? "").length < 6) throw validationError({ novaSenha: "A nova senha precisa ter ao menos 6 caracteres." });
    if (body.nova_senha === body.senha_atual) throw validationError({ novaSenha: "A nova senha deve ser diferente da atual." });
    rec.senha_hash = hashPassword(body.nova_senha);
    return { ok: true };
  });
}
