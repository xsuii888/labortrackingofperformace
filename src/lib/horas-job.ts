import type { ColabRow } from "./farol";

export type TipoJob = "DIRETO" | "INDIRETO";

/** Soma o tempo (coluna M) dos jobs por tipo; jobs sem cadastro ficam como "semTipo". */
export function horasPorTipo(linhas: ColabRow[], tipos: Map<string, TipoJob>) {
  const out = { diretas: 0, indiretas: 0, semTipo: 0 };
  for (const l of linhas) {
    for (const j of l.jobs ?? []) {
      const t = tipos.get(j.job);
      if (t === "DIRETO") out.diretas += j.seg;
      else if (t === "INDIRETO") out.indiretas += j.seg;
      else out.semTipo += j.seg;
    }
  }
  return out;
}

export function fmtHoras(seg: number) {
  const h = Math.floor(seg / 3600);
  const m = Math.round((seg % 3600) / 60);
  return `${h}h${String(m).padStart(2, "0")}`;
}
