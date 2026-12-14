import { route } from "../router";
import { newId } from "../database";
import { forbidden, notFound, validationError } from "../httpError";
import { requireRole } from "../helpers";

const likeKey = (auth) => `${auth.perfil}:${auth.user.id}`;

function serializePost(db, post, auth) {
  const likes = db.curtidas.filter((c) => c.post_id === post.id);
  return {
    ...post,
    curtidas: post.curtidas_base + likes.length,
    curtido_por_mim: likes.some((c) => c.usuario === likeKey(auth)),
    meu: auth.perfil === "professor" && post.professor_id === auth.user.id,
  };
}

export function registerPostRoutes() {
  route(
    "GET",
    "/posts",
    ({ db, auth }) => [...db.posts].sort((a, b) => b.data.localeCompare(a.data)).map((p) => serializePost(db, p, auth)),
    { readOnly: true },
  );

  route(
    "POST",
    "/posts",
    (ctx) => {
      requireRole(ctx, "professor");
      const frase = String(ctx.body.frase ?? "").trim();
      const texto = String(ctx.body.texto ?? "").trim();
      const errors = {};
      if (frase.length < 5) errors.frase = "Escreva uma frase com ao menos 5 caracteres.";
      if (frase.length > 160) errors.frase = "Use no máximo 160 caracteres.";
      if (texto.length > 400) errors.texto = "Use no máximo 400 caracteres.";
      if (Object.keys(errors).length) throw validationError(errors);
      const post = {
        id: newId("post"),
        professor_id: ctx.auth.user.id,
        autor_nome: ctx.auth.user.nome,
        autor_papel: "Professor",
        data: ctx.now.toISOString(),
        frase,
        texto,
        curtidas_base: 0,
      };
      ctx.db.posts.push(post);
      return serializePost(ctx.db, post, ctx.auth);
    },
    { status: 201 },
  );

  route("DELETE", "/posts/:id", (ctx) => {
    requireRole(ctx, "professor");
    const post = ctx.db.posts.find((p) => p.id === ctx.params.id);
    if (!post) throw notFound("Recado");
    if (post.professor_id !== ctx.auth.user.id) throw forbidden("Você só pode excluir os seus recados.");
    ctx.db.posts = ctx.db.posts.filter((p) => p.id !== post.id);
    ctx.db.curtidas = ctx.db.curtidas.filter((c) => c.post_id !== post.id);
    return { ok: true };
  });

  /** Curtir / descurtir. */
  route("POST", "/posts/:id/curtida", (ctx) => {
    const post = ctx.db.posts.find((p) => p.id === ctx.params.id);
    if (!post) throw notFound("Recado");
    const key = likeKey(ctx.auth);
    const has = ctx.db.curtidas.some((c) => c.post_id === post.id && c.usuario === key);
    ctx.db.curtidas = has
      ? ctx.db.curtidas.filter((c) => !(c.post_id === post.id && c.usuario === key))
      : [...ctx.db.curtidas, { id: newId("like"), post_id: post.id, usuario: key }];
    return serializePost(ctx.db, post, ctx.auth);
  });
}
