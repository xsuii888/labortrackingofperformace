import type { ColabRow } from "./farol";

export type JobResumo = {
  job: string;
  seg: number;
  logados: number;
  units: number;
  var: string;
  unitDesc: string;
  pessoas: { nome: string; usuario: string; seg: number }[];
};

/**
 * Soma o tempo logado por job, do maior para o menor.
 * Jobs comuns usam a coluna M do Report Summary; LUNCH usa a mesma coluna do
 * Farol de lançamentos (coluna N / UNPDBRK), já consolidada em marcas.LUNCH.
 * VAR (D), UNITS (P, somado) e UNITDESC (Q) vêm do Report Summary.
 */
export function resumoJobs(linhas: ColabRow[]) {
  type Acc = { seg: number; units: number; vars: Set<string>; descs: Set<string>; pessoas: Map<string, { nome: string; usuario: string; seg: number }> };
  const m = new Map<string, Acc>();
  const todos = new Set<string>();
  const somar = (job: string, l: ColabRow, seg: number, extra?: { var?: string; units?: number; unitDesc?: string }) => {
    let a = m.get(job);
    if (!a) m.set(job, (a = { seg: 0, units: 0, vars: new Set(), descs: new Set(), pessoas: new Map() }));
    const quem = l.registro || l.nome_norm || l.nome;
    a.seg += seg;
    a.units += extra?.units ?? 0;
    if (extra?.var) a.vars.add(extra.var);
    if (extra?.unitDesc) a.descs.add(extra.unitDesc);
    const p = a.pessoas.get(quem) ?? { nome: l.nome, usuario: l.usuario, seg: 0 };
    p.seg += seg;
    a.pessoas.set(quem, p);
    todos.add(quem);
  };
  for (const l of linhas) {
    for (const j of l.jobs ?? []) {
      if (j.job === "LUNCH") continue;
      somar(j.job, l, j.seg, j);
    }
    const lunch = l.marcas?.LUNCH;
    if (lunch?.feito && lunch.tempo != null) somar("LUNCH", l, lunch.tempo);
  }
  const jobs: JobResumo[] = [...m]
    .map(([job, a]) => ({
      job,
      seg: a.seg,
      logados: a.pessoas.size,
      units: a.units,
      var: [...a.vars].sort().join(", "),
      unitDesc: [...a.descs].sort().join(", "),
      pessoas: [...a.pessoas.values()].sort((x, y) => y.seg - x.seg || x.nome.localeCompare(y.nome)),
    }))
    .sort((a, b) => b.seg - a.seg || a.job.localeCompare(b.job));
  return { jobs, total: jobs.reduce((s, j) => s + j.seg, 0), logados: todos.size };
}
