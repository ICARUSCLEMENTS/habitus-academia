import { describe, expect, it } from "vitest";
import { addMonths, daysUntil, toYmd } from "@/domain/dates";
import { repsForSet, volumeKg, groupExercises, sanitizeBisets, resizeWeights } from "@/domain/workouts";
import { streak, trainedDaysThisWeek, studentStatus, canTrain } from "@/domain/students";
import { validateEvaluation, emptyEvaluationForm } from "@/domain/evaluations";
import { formatPhone, matchesSearch } from "@/domain/format";
import { rules, validate } from "@/domain/validators";

const h = (iso) => ({ id: iso, data: iso });

describe("regras de treino", () => {
  it("lê as repetições previstas por série, repetindo a última", () => {
    expect(repsForSet("12/10/8", 0)).toBe(12);
    expect(repsForSet("12/10/8", 2)).toBe(8);
    expect(repsForSet("12", 3)).toBe(12);
    expect(repsForSet("40s", 0)).toBe(0);
  });

  it("soma o volume só das séries feitas", () => {
    const ex = [{ id: "a1", series: 4, repeticoes: "12/10/10/8", cargas: [40, 50, 55, 60] }];
    expect(volumeKg(ex, { a1: [true, false, false, false] })).toBe(480);
  });

  it("agrupa bi-sets consecutivos e desfaz bi-set separado", () => {
    const list = [{ id: 1 }, { id: 2, biset: "x" }, { id: 3, biset: "x" }];
    expect(groupExercises(list).at(-1).items.map((e) => e.id)).toEqual([2, 3]);
    expect(sanitizeBisets([{ id: 1, biset: "x" }, { id: 2 }, { id: 3, biset: "x" }]).every((e) => !e.biset)).toBe(true);
  });

  it("ajusta cargas ao mudar o número de séries", () => {
    expect(resizeWeights([10, 12], 4)).toEqual([10, 12, 12, 12]);
    expect(resizeWeights([], 4)).toEqual([]);
  });
});

describe("regras de semana, plano e situação", () => {
  it("marca só os dias treinados da semana atual", () => {
    const now = new Date(2026, 10, 11, 12); // quarta
    const days = trainedDaysThisWeek([h(new Date(2026, 10, 9, 8).toISOString()), h(new Date(2026, 10, 6, 8).toISOString())], now);
    expect([...days]).toEqual([1]);
  });

  it("conta a sequência terminando ontem", () => {
    const now = new Date(2026, 10, 11, 12);
    expect(streak([h(new Date(2026, 10, 10, 8).toISOString()), h(new Date(2026, 10, 9, 8).toISOString())], now)).toBe(2);
  });

  it("renovação soma meses e respeita o fim do mês", () => {
    expect(addMonths("2026-11-11", 3)).toBe("2027-02-11");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  });

  it("classifica a situação do aluno", () => {
    const now = new Date(2026, 10, 11, 12);
    const end = (d) => toYmd(new Date(2026, 10, 11 + d));
    expect(studentStatus({ status: "ativo", dataVencimento: end(30) }, now)).toBe("ativo");
    expect(studentStatus({ status: "ativo", dataVencimento: end(10) }, now)).toBe("vencendo");
    expect(studentStatus({ status: "ativo", dataVencimento: end(-1) }, now)).toBe("vencido");
    expect(studentStatus({ status: "cancelado", dataVencimento: end(30) }, now)).toBe("cancelado");
    expect(canTrain({ status: "cancelado", dataVencimento: end(3) }, now)).toBe(true);
    expect(canTrain({ status: "ativo", dataVencimento: end(-1) }, now)).toBe(false);
    expect(daysUntil(end(5), now)).toBe(5);
  });
});

describe("validações", () => {
  it("valida avaliação física e aceita altura em cm", () => {
    const form = { ...emptyEvaluationForm("2026-11-10"), peso: "64,2", altura: "165", gordura: "22,4", fcRepouso: "64" };
    const { errors, value } = validateEvaluation(form, "2026-11-11");
    expect(errors).toEqual({});
    expect(value.altura).toBe(1.65);
    expect(validateEvaluation({ ...form, peso: "10" }, "2026-11-11").errors.peso).toBeTruthy();
    expect(validateEvaluation({ ...form, data: "2027-01-01" }, "2026-11-11").errors.data).toBeTruthy();
  });

  it("formata telefone e faz busca sem acento", () => {
    expect(formatPhone("84998112034")).toBe("(84) 99811-2034");
    expect(matchesSearch("Tríceps Corda - Polia", "triceps polia")).toBe(true);
  });

  it("aplica esquema de regras", () => {
    const errors = validate({ email: [rules.email()], nome: [rules.fullName()] }, { email: "x@", nome: "Ana Lima" });
    expect(Object.keys(errors)).toEqual(["email"]);
  });
});
