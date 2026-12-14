import { beforeEach, describe, expect, it } from "vitest";
import { resetDatabase } from "@/api/mock/database";
import { tokenStorage } from "@/api/tokenStorage";
import { authService, evaluationService, exerciseService, historyService, planService, postService, studentService, workoutService } from "@/services";

describe("API com banco temporário", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetDatabase();
    tokenStorage.clear();
  });

  it("recusa login inválido e aceita e-mail ou nome de usuário", async () => {
    await expect(authService.login("maria@habitus.com", "errada")).rejects.toMatchObject({ status: 401 });
    const u = await authService.login("maria.nogueira", "123456");
    expect(u).toMatchObject({ perfil: "aluno", nome: "Maria Nogueira" });
    expect((await authService.me()).email).toBe("maria@habitus.com");
  });

  it("exige autenticação", async () => {
    await expect(workoutService.listForStudent()).rejects.toMatchObject({ status: 401 });
  });

  it("cadastra aluno com matrícula e valida duplicidade", async () => {
    const data = { nome: "João Silva", nomeUsuario: "joao.silva", email: "joao@x.com", sexo: "masculino", telefone: "(84) 99999-0000", dataNascimento: "2000-01-01", senha: "abcdef", planoId: "pl-mensal" };
    const u = await authService.register(data);
    expect(u.perfil).toBe("aluno");
    const mat = await planService.enrollment();
    expect(mat.atual).toMatchObject({ status: "ativo", plano: { nome: "Musculação Mensal" } });
    tokenStorage.clear();
    await expect(authService.register({ ...data, nomeUsuario: "outro" })).rejects.toMatchObject({ status: 422, fieldErrors: { email: "Este e-mail já está cadastrado." } });
  });

  it("aluno vê treinos, registra histórico e troca/renova/cancela plano", async () => {
    await authService.login("maria@habitus.com", "123456");
    const { treinos, agenda } = await workoutService.listForStudent();
    expect(treinos).toHaveLength(5);
    expect(agenda).toHaveLength(7);
    expect(treinos[2].exercicios.filter((e) => e.biset)).toHaveLength(2);
    const before = (await historyService.list()).length;
    await historyService.register({ treinoId: "t-a", duracaoSeg: 600, concluidos: 2, total: 4, volumeKg: 1000 });
    expect((await historyService.list()).length).toBe(before + 1);
    const changed = await planService.changePlan("pl-anual");
    expect(changed.plano.nome).toBe("Black Anual");
    await expect(planService.changePlan("pl-anual")).rejects.toMatchObject({ status: 400 });
    const canceled = await planService.cancel();
    expect(canceled.status).toBe("cancelado");
    const renewed = await planService.renew();
    expect(renewed.status).toBe("ativo");
    await expect(studentService.list()).rejects.toMatchObject({ status: 403 });
  });

  it("professor personaliza treino, agenda, avaliações e catálogo", async () => {
    await authService.login("prof@habitus.com", "123456");
    const rows = await studentService.list();
    expect(rows.find((r) => r.nome === "Bruno Teixeira").status).toBe("vencido");
    expect(rows.find((r) => r.nome === "Carla Mendes").status).toBe("cancelado");
    const painel = await studentService.dashboard();
    expect(painel.treinosPorDia).toHaveLength(7);

    const w = await workoutService.getForStudent("t-a", "al-maria");
    const items = w.exercicios.slice(1).map((e) => ({ exercicioId: e.id, series: e.series, repeticoes: e.repeticoes, cargas: e.cargas, descansoSeg: e.descansoSeg }));
    const saved = await workoutService.saveCustom("al-maria", "t-a", items, "Removeu agachamento");
    expect(saved.personalizado).toBe(true);
    expect(saved.exercicios).toHaveLength(3);
    expect((await workoutService.changes("al-maria", "t-a"))[0].descricao).toBe("Removeu agachamento");
    await expect(workoutService.saveCustom("al-maria", "t-a", [], "x")).rejects.toMatchObject({ status: 422 });
    await workoutService.resetCustom("al-maria", "t-a");

    const sch = await workoutService.saveSchedule("al-maria", ["t-e", null, null, null, null, null, null]);
    expect(sch.agendaPersonalizada).toBe(true);

    const av = await evaluationService.create("al-maria", { data: "2026-01-10", peso: 63, altura: 1.65, gordura: 21, fcRepouso: 62, problemas: [], medidas: [{ rotulo: "Braço", valor: 29 }], observacoes: "", objetivo: "" });
    expect(av.professorNome).toBe("Tibério Costa");
    await evaluationService.update(av.id, { ...av, peso: 62 });
    expect((await evaluationService.get(av.id)).peso).toBe(62);
    await evaluationService.remove(av.id);
    await expect(evaluationService.get(av.id)).rejects.toMatchObject({ status: 404 });

    const ex = await exerciseService.create({ nome: "Cadeira Extensora", grupoMuscular: "quadríceps", imagem: "data:image/png;base64,AAA", equipamentoIds: [] });
    expect(ex.grupoMuscular).toBe("Quadríceps");
    await expect(exerciseService.create({ nome: "cadeira extensora", grupoMuscular: "x", imagem: "a" })).rejects.toMatchObject({ status: 422 });
    await expect(exerciseService.remove("ex-supino")).rejects.toMatchObject({ status: 409 });
    await exerciseService.remove(ex.id);

    const post = await postService.create({ frase: "Bora treinar hoje!", texto: "" });
    expect((await postService.toggleLike(post.id)).curtidoPorMim).toBe(true);
    await postService.remove(post.id);
  });

  it("aluno não acessa dados de outro aluno", async () => {
    await authService.login("maria@habitus.com", "123456");
    await expect(evaluationService.list("al-ana")).rejects.toMatchObject({ status: 403 });
  });
});
