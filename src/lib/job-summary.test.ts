import { test } from "node:test";
import { strict as assert } from "node:assert";
import { resumoJobs } from "./job-summary";
import type { ColabRow } from "./farol";

test("soma tempo por job e total", () => {
  const a = { jobs: [{ job: "PICK", seg: 3600 }, { job: "LUNCH", seg: 1800 }] } as ColabRow;
  const b = { jobs: [{ job: "PICK", seg: 600 }] } as ColabRow;
  assert.deepEqual(resumoJobs([a, b]), { jobs: [{ job: "PICK", seg: 4200 }, { job: "LUNCH", seg: 1800 }], total: 6000 });
});
