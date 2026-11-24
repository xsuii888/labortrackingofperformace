import type { ColabRow } from "./farol";

/**
 * Soma o tempo logado por job, do maior para o menor.
 * Jobs comuns usam a coluna M do Report Summary; LUNCH usa a mesma coluna do
 * Farol de lançamentos (coluna N / UNPDBRK), já consolidada em marcas.LUNCH.
 */
export function resumoJobs(linhas: ColabRow[]) {
  const m = new Map<string, number>();
  const pessoas = new Map<string, Set<string>>();
  const todos = new Set<string>();
  const marcar = (job: string, quem: string) => {
    if (!pessoas.has(job)) pessoas.set(job, new Set());
    pessoas.get(job)!.add(quem);
    todos.add(quem);
  };
  for (const l of linhas) {
    const quem = l.registro || l.nome_norm || l.nome;
    for (const j of l.jobs ?? []) {
      if (j.job === "LUNCH") continue;
      m.set(j.job, (m.get(j.job) ?? 0) + j.seg);
      marcar(j.job, quem);
    }
    const lunch = l.marcas?.LUNCH;
    if (lunch?.feito && lunch.tempo != null) {
      m.set("LUNCH", (m.get("LUNCH") ?? 0) + lunch.tempo);
      marcar("LUNCH", quem);
    }
  }
  const jobs = [...m].map(([job, seg]) => ({ job, seg, logados: pessoas.get(job)?.size ?? 0 })).sort((a, b) => b.seg - a.seg || a.job.localeCompare(b.job));
  return { jobs, total: jobs.reduce((s, j) => s + j.seg, 0), logados: todos.size };
}
