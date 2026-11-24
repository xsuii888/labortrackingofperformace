import type { ColabRow } from "./farol";

/**
 * Soma o tempo logado por job, do maior para o menor.
 * Jobs comuns usam a coluna M do Report Summary; LUNCH usa a mesma coluna do
 * Farol de lançamentos (coluna N / UNPDBRK), já consolidada em marcas.LUNCH.
 */
export function resumoJobs(linhas: ColabRow[]) {
  const m = new Map<string, number>();
  for (const l of linhas) {
    for (const j of l.jobs ?? []) {
      if (j.job === "LUNCH") continue;
      m.set(j.job, (m.get(j.job) ?? 0) + j.seg);
    }
    const lunch = l.marcas?.LUNCH;
    if (lunch?.feito && lunch.tempo != null) m.set("LUNCH", (m.get("LUNCH") ?? 0) + lunch.tempo);
  }
  const jobs = [...m].map(([job, seg]) => ({ job, seg })).sort((a, b) => b.seg - a.seg || a.job.localeCompare(b.job));
  return { jobs, total: jobs.reduce((s, j) => s + j.seg, 0) };
}
