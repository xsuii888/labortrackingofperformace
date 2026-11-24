import { test } from "node:test";
import { strict as assert } from "node:assert";
import { resumoJobs } from "./job-summary";
import type { ColabRow } from "./farol";

const linha = (jobs: { job: string; seg: number }[], lunchTempo: number | null) =>
  ({
    jobs,
    marcas: { LUNCH: { feito: lunchTempo != null, tempo: lunchTempo } },
  }) as unknown as ColabRow;

test("soma tempo por job e total", () => {
  const a = linha([{ job: "PICK", seg: 3600 }], 1800);
  const b = linha([{ job: "PICK", seg: 600 }], null);
  assert.deepEqual(resumoJobs([a, b]), { jobs: [{ job: "PICK", seg: 4200 }, { job: "LUNCH", seg: 1800 }], total: 6000 });
});

test("LUNCH usa o tempo do Farol (marcas), não a coluna M", () => {
  // Coluna M do LUNCH vale 9999, mas o Farol mostra 2400: deve sair 2400.
  const a = linha([{ job: "LUNCH", seg: 9999 }], 2400);
  assert.deepEqual(resumoJobs([a]), { jobs: [{ job: "LUNCH", seg: 2400 }], total: 2400 });
});

test("LUNCH abonado (sem tempo) não entra na soma", () => {
  const a = linha([{ job: "LUNCH", seg: 9999 }], null);
  assert.deepEqual(resumoJobs([a]), { jobs: [], total: 0 });
});
