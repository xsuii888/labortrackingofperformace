import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { buildRows, aderenciaSomada, type HeadCount } from "./farol";
import { headCountDesligado } from "./head-count-status";

const colab: HeadCount = {
  registro: "R1", nome: "ANA", nome_norm: "ANA", gestor: "G", filial: "VIX",
  cargo: "AUX LOG I", turno: "2", escala: "", usuario: "ANA", user_norm: "ANA",
};

describe("Inativo no Head Count conta como desligado", () => {
  it("reconhece Inativo independentemente de espaços e maiúsculas", () => {
    assert.equal(headCountDesligado("Inativo"), true);
    assert.equal(headCountDesligado(" inativo "), true);
    assert.equal(headCountDesligado("Ativo"), false);
    assert.equal(headCountDesligado(undefined), false);
  });

  it("exclui Inativo mesmo com User Maintenance ativo e lançamentos, em qualquer dia do período", () => {
    const users = [{ usuario: "ANA", user_norm: "ANA", registro: "R1", gestor: "G", status: "Ativo" }];
    const rows = ["2026-10-12", "2026-10-16", "2026-11-05"].flatMap((dia) => buildRows(
      [{ ...colab, status: "Inativo" }], users,
      [{ dia, usuario: "ANA", user_norm: "ANA", lancamento: "ISTART", tempo_sem_lunch_seg: 60, tempo_com_lunch_seg: 60 }],
      [], dia, () => true, [{ usuario: "ANA", dia: "2026-10-01" }],
    ));
    assert.equal(rows.length, 0);
    assert.equal(aderenciaSomada(rows).esperado, 0);
  });

  it("preserva os ativos e a regra do primeiro lançamento", () => {
    const primeiros = [{ usuario: "ANA", dia: "2026-10-16" }];
    assert.equal(buildRows([{ ...colab, status: "Ativo" }], [], [], [], "2026-10-15", () => true, primeiros).length, 0);
    const rows = buildRows([{ ...colab, status: "Ativo" }], [], [], [], "2026-10-16", () => true, primeiros);
    assert.equal(rows.length, 1);
    assert.equal(aderenciaSomada(rows).esperado, 4);
  });
});