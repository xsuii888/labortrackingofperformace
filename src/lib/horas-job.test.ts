import { describe, expect, test } from "bun:test";
import { horasPorTipo } from "./horas-job";
import { statusTempo } from "./istart";
import type { ColabRow } from "./farol";

describe("horas diretas e indiretas", () => {
  test("soma coluna M por tipo, inclusive LUNCH", () => {
    const linha = { jobs: [{ job: "PICK", seg: 3600 }, { job: "LUNCH", seg: 1800 }, { job: "X", seg: 60 }] } as ColabRow;
    const tipos = new Map([["PICK", "DIRETO"], ["LUNCH", "INDIRETO"]] as const);
    expect(horasPorTipo([linha], new Map(tipos))).toEqual({ diretas: 3600, indiretas: 1800, semTipo: 60 });
  });
});

describe("status de tempo", () => {
  test("ISTART: 15min saudável, 16min fora, acima de 30min muito fora", () => {
    expect(statusTempo("ISTART", 900)).toBe("saudavel");
    expect(statusTempo("ISTART", 960)).toBe("fora");
    expect(statusTempo("ISTART", 1801)).toBe("muito");
  });
  test("LUNCH acima de 2h40 é muito fora", () => {
    expect(statusTempo("LUNCH", 80 * 60)).toBe("saudavel");
    expect(statusTempo("LUNCH", 160 * 60 + 1)).toBe("muito");
  });
  test("IEND sem status", () => expect(statusTempo("IEND", 9999)).toBeNull());
});
