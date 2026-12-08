import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { horasPorTipo } from "./horas-job";
import { resumoJobs } from "./job-summary";
import { statusTempo } from "./istart";
import type { ColabRow } from "./farol";

describe("horas diretas e indiretas", () => {
  test("usa o tempo do Job Code Summary para LUNCH em vez da coluna M", () => {
    const linha = {
      registro: "R1",
      jobs: [{ job: "PICK", seg: 3600 }, { job: "LUNCH", seg: 9999 }],
      marcas: { LUNCH: { feito: true, tempo: 1800 } },
    } as unknown as ColabRow;
    const tipos = new Map([["PICK", "DIRETO"], ["LUNCH", "INDIRETO"]] as const);
    assert.deepEqual(horasPorTipo([linha], new Map(tipos)), { diretas: 3600, indiretas: 1800, semTipo: 0 });
    assert.equal(resumoJobs([linha]).total, 5400);
  });

  test("gráfico e summary somam os mesmos jobs de vários dias e colaboradores", () => {
    const rows = [
      { registro: "R1", jobs: [{ job: "PICK", seg: 3600 }], marcas: { LUNCH: { feito: true, tempo: 1800 } } },
      { registro: "R2", jobs: [{ job: "PICK", seg: 7200 }, { job: "MEETING", seg: 600 }], marcas: { LUNCH: { feito: true, tempo: 2400 } } },
    ] as unknown as ColabRow[];
    const tipos = new Map([["PICK", "DIRETO"], ["LUNCH", "INDIRETO"], ["MEETING", "INDIRETO"]] as const);
    const horas = horasPorTipo(rows, new Map(tipos));
    assert.deepEqual(horas, { diretas: 10800, indiretas: 4800, semTipo: 0 });
    assert.equal(horas.diretas + horas.indiretas, resumoJobs(rows).total);
  });

  test("LUNCH abonado sem tempo não acrescenta horas, igual ao summary", () => {
    const linha = {
      registro: "R1",
      jobs: [{ job: "LUNCH", seg: 9999 }],
      marcas: { LUNCH: { feito: true, tempo: null, abonado: true } },
    } as unknown as ColabRow;
    assert.deepEqual(horasPorTipo([linha], new Map([["LUNCH", "INDIRETO"]])), { diretas: 0, indiretas: 0, semTipo: 0 });
  });

  test("Work type salvo define a parcela direta ou indireta do mesmo tempo", () => {
    const linha = { registro: "R1", jobs: [{ job: "PICK", seg: 3600 }] } as unknown as ColabRow;
    assert.equal(horasPorTipo([linha], new Map([["PICK", "DIRETO"]])).diretas, 3600);
    assert.equal(horasPorTipo([linha], new Map([["PICK", "INDIRETO"]])).indiretas, 3600);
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
