import assert from "node:assert/strict";
import test from "node:test";
import { aplicaFiltros, type ColabRow } from "./farol";
import { filtrosReportDiario, apurarReportDiario } from "./report-diario";

function linha(filial: string, regiao: string, feito: boolean): ColabRow {
  return {
    registro: filial, nome: filial, nome_norm: filial, gestor: "Gestor",
    filial, cargo: "AUX LOG I", turno: "1º TURNO", escala: "5x2",
    usuario: filial, user_norm: filial, dia: "2026-10-22", regiao,
    status: "ATIVO", escalado: true, ausente: false, motivo: null,
    considerado: true,
    marcas: {
      ISTART: { feito: true, tempo: 60 }, PAUSA: { feito, tempo: feito ? 60 : null },
      LUNCH: { feito, tempo: feito ? 60 : null }, IEND: { feito, tempo: feito ? 60 : null },
    },
  };
}

const linhas = [linha("HUB", "Outros", true), linha("LR", "Outros", false), linha("POA", "SUL", true)];

test("report do dia anterior HUB/LR inclui somente HUB e LR nos cálculos", () => {
  const filtros = filtrosReportDiario("2026-10-22", "HUB/LR");
  const selecionadas = aplicaFiltros(linhas, filtros);
  assert.deepEqual(filtros.datas, ["2026-10-22"]);
  assert.deepEqual(selecionadas.map((r) => r.filial), ["HUB", "LR"]);
  const resultado = apurarReportDiario(selecionadas);
  assert.equal(resultado.geral, 0.625);
  assert.equal(resultado.aderencia.PAUSA.realizado, 1);
  assert.equal(resultado.aderencia.PAUSA.pendente, 1);
});

test("report regional mantém HUB/LR excluídos", () => {
  assert.deepEqual(aplicaFiltros(linhas, filtrosReportDiario("2026-10-22", "SUL")).map((r) => r.filial), ["POA"]);
});