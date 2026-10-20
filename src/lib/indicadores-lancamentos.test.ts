import { test } from "node:test";
import { strict as assert } from "node:assert";
import type { ColabRow } from "./farol";
import { indicadoresLancamentos } from "./indicadores-lancamentos";
import { excedeTempoSaudavel } from "./istart";

function linha(considerado = true): ColabRow {
  return {
    registro: "1",
    nome: "Ana",
    nome_norm: "ANA",
    usuario: "ANA",
    user_norm: "ANA",
    gestor: "Gestor",
    filial: "HUB",
    cargo: "AUXILIAR LOGISTICO I",
    turno: "1º TURNO",
    escala: "",
    dia: "2026-10-10",
    regiao: "Outros",
    status: "",
    escalado: true,
    ausente: false,
    motivo: null,
    considerado,
    marcas: {
      ISTART: { feito: true, tempo: 900 },
      PAUSA: { feito: true, tempo: 901 },
      LUNCH: { feito: false, tempo: null },
      IEND: { feito: true, tempo: 99999 },
    },
  };
}

test("indicadores contam somente a base considerada e somam quatro atividades", () => {
  const resultado = indicadoresLancamentos([linha(), linha(false)]);
  assert.deepEqual(resultado.geral, { esperados: 4, saudaveis: 2, foraDoTempo: 1, pendentes: 1 });
  assert.deepEqual(resultado.atividades.ISTART, {
    esperados: 1,
    saudaveis: 1,
    foraDoTempo: 0,
    pendentes: 0,
  });
  assert.deepEqual(resultado.atividades.PAUSA, {
    esperados: 1,
    saudaveis: 0,
    foraDoTempo: 1,
    pendentes: 0,
  });
  assert.deepEqual(resultado.atividades.LUNCH, {
    esperados: 1,
    saudaveis: 0,
    foraDoTempo: 0,
    pendentes: 1,
  });
});

test("indicadores respeitam limites estritos e IEND sem limite", () => {
  assert.equal(excedeTempoSaudavel("ISTART", 900), false);
  assert.equal(excedeTempoSaudavel("ISTART", 901), true);
  assert.equal(excedeTempoSaudavel("PAUSA", 900), false);
  assert.equal(excedeTempoSaudavel("PAUSA", 901), true);
  assert.equal(excedeTempoSaudavel("LUNCH", 4800), false);
  assert.equal(excedeTempoSaudavel("LUNCH", 4801), true);
  assert.equal(excedeTempoSaudavel("IEND", 99999), false);
});

test("abono realizado não é classificado fora do tempo", () => {
  const base = linha();
  base.marcas.PAUSA.abonado = true;
  assert.deepEqual(indicadoresLancamentos([base]).atividades.PAUSA, {
    esperados: 1,
    saudaveis: 1,
    foraDoTempo: 0,
    pendentes: 0,
  });
});
