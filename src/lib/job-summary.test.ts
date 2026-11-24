import { test } from "node:test";
import { strict as assert } from "node:assert";
import { resumoJobs } from "./job-summary";
import type { ColabRow } from "./farol";

const linha = (
  jobs: { job: string; seg: number }[], lunchTempo: number | null,
  registro = "R1",
) =>
  ({
    registro,
    jobs,
    marcas: { LUNCH: { feito: lunchTempo != null, tempo: lunchTempo } },
  }) as unknown as ColabRow;

test("soma tempo por job e total", () => {
  const a = linha([{ job: "PICK", seg: 3600 }], 1800);
  const b = linha([{ job: "PICK", seg: 600 }], null, "R2");
  const r = resumoJobs([a, b]);
  assert.deepEqual(r.jobs.map((j) => [j.job, j.seg, j.logados]), [["PICK", 4200, 2], ["LUNCH", 1800, 1]]);
  assert.equal(r.total, 6000);
});

test("LUNCH usa o tempo do Farol (marcas), não a coluna M", () => {
  // Coluna M do LUNCH vale 9999, mas o Farol mostra 2400: deve sair 2400.
  const a = linha([{ job: "LUNCH", seg: 9999 }], 2400);
  assert.deepEqual(resumoJobs([a]).jobs.map((j) => [j.job, j.seg]), [["LUNCH", 2400]]);
});

test("LUNCH abonado (sem tempo) não entra na soma", () => {
  const a = linha([{ job: "LUNCH", seg: 9999 }], null);
  assert.deepEqual(resumoJobs([a]), { jobs: [], total: 0, logados: 0 });
});

test("num. logados conta pessoas diferentes, não lançamentos", () => {
  const a = linha([{ job: "PICK", seg: 60 }], null, "R1");
  const a2 = linha([{ job: "PICK", seg: 60 }], null, "R1");
  const b = linha([{ job: "PACK", seg: 60 }], null, "R2");
  const r = resumoJobs([a, a2, b]);
  assert.equal(r.jobs.find((j) => j.job === "PICK")?.logados, 1);
  assert.equal(r.logados, 2);
});

test("units soma coluna P e lista tempo por usuário", () => {
  const a = linha([{ job: "PICK", seg: 600, units: 10, var: "V1", unitDesc: "CX" } as never], null, "R1");
  const b = linha([{ job: "PICK", seg: 300, units: 5, var: "V1", unitDesc: "CX" } as never], null, "R2");
  const j = resumoJobs([a, b]).jobs[0]!;
  assert.equal(j.units, 15);
  assert.equal(j.var, "V1");
  assert.equal(j.unitDesc, "CX");
  assert.deepEqual(j.pessoas.map((p) => p.seg), [600, 300]);
});
