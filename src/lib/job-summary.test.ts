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
  assert.deepEqual(resumoJobs([a, b]), { jobs: [{ job: "PICK", seg: 4200, logados: 2 }, { job: "LUNCH", seg: 1800, logados: 1 }], total: 6000, logados: 2 });
});

test("LUNCH usa o tempo do Farol (marcas), não a coluna M", () => {
  // Coluna M do LUNCH vale 9999, mas o Farol mostra 2400: deve sair 2400.
  const a = linha([{ job: "LUNCH", seg: 9999 }], 2400);
  assert.deepEqual(resumoJobs([a]), { jobs: [{ job: "LUNCH", seg: 2400, logados: 1 }], total: 2400, logados: 1 });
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
