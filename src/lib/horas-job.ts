import type { ColabRow } from "./farol";
import { resumoJobs } from "./job-summary";

export type TipoJob = "DIRETO" | "INDIRETO";

/** Classifica os mesmos tempos do Job Code Summary pelo Work type salvo; não altera aderência. */
export function horasPorTipo(linhas: ColabRow[], tipos: Map<string, TipoJob>) {
  const out = { diretas: 0, indiretas: 0, semTipo: 0 };
  for (const j of resumoJobs(linhas).jobs) {
    const t = tipos.get(j.job.toUpperCase());
    if (t === "DIRETO") out.diretas += j.seg;
    else if (t === "INDIRETO") out.indiretas += j.seg;
  }
  return out;
}

export function fmtHoras(seg: number) {
  const h = Math.floor(seg / 3600);
  const m = Math.round((seg % 3600) / 60);
  return `${h}h${String(m).padStart(2, "0")}`;
}
