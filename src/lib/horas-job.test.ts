import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { horasPorTipo } from "./horas-job";
import { statusTempo } from "./istart";
import type { ColabRow } from "./farol";

describe("horas diretas e indiretas", () => {
  test("soma coluna M por tipo, inclusive LUNCH", () => {
    const linha = { jobs: [{ job: "PICK", seg: 3600 }, { job: "LUNCH", seg: 1800 }] } as ColabRow;
    const tipos = new Map([["PICK", "DIRETO"], ["LUNCH", "INDIRETO"]] as const);
    assert.deepEqual(horasPorTipo([linha], new Map(tipos)), { diretas: 3600, indiretas: 1800, semTipo: 0 });
  });

  test("job sem meta no Job Type nao e contabilizado", () => {
    const linha = { jobs: [{ job: "PICK", seg: 3600 }, { job: "X", seg: 600 }] } as ColabRow;
    const tipos = new Map([["PICK", "DIRETO"]] as const);
    assert.deepEqual(horasPorTipo([linha], new Map(tipos)), { diretas: 3600, indiretas: 0, semTipo: 0 });
  });
});

describe("status de tempo", () => {
  test("ISTART: 15min saudável, 16min fora, acima de 30min muito fora", () => {
    assert.equal(statusTempo("ISTART", 900), "saudavel");
    assert.equal(statusTempo("ISTART", 960), "fora");
    assert.equal(statusTempo("ISTART", 1801), "muito");
  });
  test("LUNCH acima de 2h40 é muito fora", () => {
    assert.equal(statusTempo("LUNCH", 80 * 60), "saudavel");
    assert.equal(statusTempo("LUNCH", 160 * 60 + 1), "muito");
  });
  test("IEND sem status", () => assert.equal(statusTempo("IEND", 9999), null));
});
