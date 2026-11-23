import type { ColabRow } from "./farol";

/** Soma o tempo logado (coluna M do Report Summary) por job, do maior para o menor. */
export function resumoJobs(linhas: ColabRow[]) {
  const m = new Map<string, number>();
  for (const l of linhas) for (const j of l.jobs ?? []) m.set(j.job, (m.get(j.job) ?? 0) + j.seg);
  const jobs = [...m].map(([job, seg]) => ({ job, seg })).sort((a, b) => b.seg - a.seg || a.job.localeCompare(b.job));
  return { jobs, total: jobs.reduce((s, j) => s + j.seg, 0) };
}
