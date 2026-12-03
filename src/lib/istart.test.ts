import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import type { ColabRow } from "./farol";
import {
  colaboradoresIstartPorTurno,
  destaqueTempo,
  excedeTempoIstart,
  excedeTempoLunch,
} from "./istart";

function linha(
  registro: string,
  turno: string,
  tempo: number | null,
  considerado = true,
  lunch: number | null = null,
): ColabRow {
  return {
    registro,
    nome: registro,
    nome_norm: registro,
    usuario: registro,
    user_norm: registro,
    gestor: "Gestor",
    filial: "HUB",
    cargo: "AUXILIAR LOGISTICO I",
    turno,
    escala: "",
    dia: "2026-10-10",
    regiao: "Outros",
    status: "",
    escalado: true,
    ausente: !considerado,
    motivo: null,
    considerado,
    marcas: {
      ISTART: { feito: tempo != null, tempo },
      PAUSA: { feito: false, tempo: null },
      LUNCH: { feito: lunch != null, tempo: lunch },
      IEND: { feito: false, tempo: null },
    },
  };
}

describe("tempo saudável de ISTART", () => {
  test("somente acima de 15 minutos excede o limite", () => {
    assert.equal(excedeTempoIstart(899), false);
    assert.equal(excedeTempoIstart(900), false);
    assert.equal(excedeTempoIstart(901), true);
    assert.equal(excedeTempoIstart(null), false);
  });
  test("identifica pessoas acima do limite separadamente por turno", () => {
    assert.deepEqual(
      colaboradoresIstartPorTurno([
        linha("Ana", "1º TURNO", 901),
        linha("Bia", "1º TURNO", 1200),
        linha("Caio", "2º TURNO", 1000),
        linha("Davi", "2º TURNO", 900),
        linha("Eva", "1º TURNO", 1200, false),
        linha("Ana", "1º TURNO", 950),
      ]),
      [
        { turno: "1º TURNO", nomes: ["Ana", "Bia"] },
        { turno: "2º TURNO", nomes: ["Caio"] },
      ],
    );
  });
});

describe("tempo saudável de LUNCH", () => {
  test("somente acima de 1 hora e 20 minutos excede o limite", () => {
    assert.equal(excedeTempoLunch(4799), false);
    assert.equal(excedeTempoLunch(4800), false);
    assert.equal(excedeTempoLunch(4801), true);
    assert.equal(excedeTempoLunch(null), false);
  });
  test("preserva os destaques de ISTART e LUNCH e deixa IEND sem limite", () => {
    assert.equal(destaqueTempo("ISTART", 901), true);
    assert.equal(destaqueTempo("LUNCH", 4801), true);
    assert.equal(destaqueTempo("LUNCH", 4800), false);
    assert.equal(destaqueTempo("IEND", 99999), false);
  });
});

describe("destaque do tempo de PAUSA", () => {
  test("destaca qualquer pausa estritamente acima de 20 minutos", () => {
    assert.equal(destaqueTempo("PAUSA", 1199), false);
    assert.equal(destaqueTempo("PAUSA", 1200), false);
    assert.equal(destaqueTempo("PAUSA", 1201), true);
    assert.equal(destaqueTempo("PAUSA", 40 * 60), true);
    assert.equal(destaqueTempo("PAUSA", 99999), true);
    assert.equal(destaqueTempo("PAUSA", null), false);
    assert.equal(destaqueTempo("PAUSA", undefined), false);
  });
});
