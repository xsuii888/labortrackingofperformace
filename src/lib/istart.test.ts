/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import type { ColabRow } from "./farol";
import { colaboradoresIstartPorTurno, excedeTempoIstart } from "./istart";

function linha(
  registro: string,
  turno: string,
  tempo: number | null,
  considerado = true,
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
      LUNCH: { feito: false, tempo: null },
      IEND: { feito: false, tempo: null },
    },
  };
}

describe("tempo saudável de ISTART", () => {
  test("somente acima de 15 minutos excede o limite", () => {
    expect(excedeTempoIstart(899)).toBe(false);
    expect(excedeTempoIstart(900)).toBe(false);
    expect(excedeTempoIstart(901)).toBe(true);
    expect(excedeTempoIstart(null)).toBe(false);
  });
  test("identifica pessoas acima do limite separadamente por turno", () => {
    expect(
      colaboradoresIstartPorTurno([
        linha("Ana", "1º TURNO", 901),
        linha("Bia", "1º TURNO", 1200),
        linha("Caio", "2º TURNO", 1000),
        linha("Davi", "2º TURNO", 900),
        linha("Eva", "1º TURNO", 1200, false),
        linha("Ana", "1º TURNO", 950),
      ]),
    ).toEqual([
      { turno: "1º TURNO", nomes: ["Ana", "Bia"] },
      { turno: "2º TURNO", nomes: ["Caio"] },
    ]);
  });
});
