import { ATIVIDADES, filiaisComDados, type Atividade, type ColabRow } from "./farol";

export type Ofensor = {
  registro: string;
  nome: string;
  filial: string;
  turno: string;
  gestor: string;
  dias: number;
  esperados: number;
  pendentes: number;
  porAtividade: Record<Atividade, number>;
};

/** Ranking de pendências, sem alterar marcas, abonos ou aderência do Farol. */
function agrupar(rows: ColabRow[]) {
  const comDados = filiaisComDados(rows);
  const mapa = new Map<string, Ofensor>();
  for (const row of rows) {
    if (!row.considerado || !comDados.has(row.filial)) continue;
    const diaSemana = new Date(`${row.dia}T00:00:00`).getDay();
    if (diaSemana === 0 || diaSemana === 6) continue;
    const key = JSON.stringify([row.filial, row.registro || row.user_norm, row.turno]);
    const atual = mapa.get(key) ?? {
      registro: row.registro, nome: row.nome, filial: row.filial,
      turno: row.turno, gestor: row.gestor, dias: 0, esperados: 0, pendentes: 0,
      porAtividade: { ISTART: 0, PAUSA: 0, LUNCH: 0, IEND: 0 },
    };
    atual.dias += 1;
    atual.esperados += ATIVIDADES.length;
    for (const atividade of ATIVIDADES) {
      if (!row.marcas[atividade].feito && !row.marcas[atividade].abonado) {
        atual.porAtividade[atividade] += 1;
        atual.pendentes += 1;
      }
    }
    mapa.set(key, atual);
  }
  return [...mapa.values()];
}

export function rankingOfensores(rows: ColabRow[]) {
  const todos = agrupar(rows);
  const totalEsperados = todos.reduce((s, r) => s + r.esperados, 0);
  return todos.filter((r) => r.pendentes > 0)
    .map((r) => ({ ...r, impacto: totalEsperados ? r.pendentes / totalEsperados : 0 }))
    .sort((a, b) => b.pendentes - a.pendentes ||
      b.pendentes / b.esperados - a.pendentes / a.esperados ||
      a.nome.localeCompare(b.nome, "pt-BR") || a.registro.localeCompare(b.registro));
}
export type FilialOfensora = {
  filial: string;
  dias: number;
  esperados: number;
  pendentes: number;
  colaboradores: number;
  porAtividade: Record<Atividade, number>;
  piores: Atividade[];
};

/** Mesma base do ranking por colaborador, agregada por filial. */
export function rankingFiliaisOfensoras(rows: ColabRow[]): FilialOfensora[] {
  const mapa = new Map<string, FilialOfensora>();
  for (const o of agrupar(rows)) {
    const f = mapa.get(o.filial) ?? { filial: o.filial, dias: 0, esperados: 0, pendentes: 0, colaboradores: 0,
      porAtividade: { ISTART: 0, PAUSA: 0, LUNCH: 0, IEND: 0 }, piores: [] };
    f.dias += o.dias; f.esperados += o.esperados; f.pendentes += o.pendentes;
    if (o.pendentes > 0) f.colaboradores += 1;
    for (const a of ATIVIDADES) f.porAtividade[a] += o.porAtividade[a];
    mapa.set(o.filial, f);
  }
  return [...mapa.values()].map((f) => {
    const max = Math.max(...ATIVIDADES.map((a) => f.porAtividade[a]));
    return { ...f, piores: max > 0 ? ATIVIDADES.filter((a) => f.porAtividade[a] === max) : [] };
  }).sort((a, b) => b.pendentes / b.esperados - a.pendentes / a.esperados || a.filial.localeCompare(b.filial));
}
