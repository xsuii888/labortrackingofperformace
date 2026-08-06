export const ATIVIDADES = ["ISTART", "PAUSA", "LUNCH", "IEND"] as const;
export type Atividade = (typeof ATIVIDADES)[number];

export const REGIOES: Record<string, string[]> = {
  NONECO: ["SSA", "REC", "FOR", "GYN"],
  Sul: ["POA", "JOI", "CWB"],
  Sudeste: ["VIX", "RIO", "BHZ"],
  "Sao Paulo": ["SPB", "SPG", "RAO", "LOU"],
};

export type HeadCount = {
  matricula: string;
  user_lms: string;
  nome: string;
  gestor: string;
  cargo: string;
  filial: string;
  regiao: string;
  turno: string;
  status: string;
};

export type LmsEntry = {
  data: string;
  user_lms: string;
  atividade: string;
  total_seg: number | null;
  jnpdbrk_seg: number | null;
};

export type AbsEntry = {
  data: string;
  user_lms: string;
  presente: boolean;
  motivo: string | null;
};

export type ColabRow = HeadCount & {
  presente: boolean;
  motivo: string | null;
  marcas: Record<Atividade, { feito: boolean; tempo: number | null }>;
};

export type Filtros = {
  data: string;
  regiao: string | null;
  filiais: string[];
  turno: string | null;
  gestor: string | null;
};

export function fmtTempo(seg: number | null | undefined) {
  if (seg == null) return "00:00";
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function fmtPct(v: number) {
  return `${(v * 100).toFixed(1).replace(".", ",")}%`;
}

export function buildRows(
  hc: HeadCount[],
  lms: LmsEntry[],
  abs: AbsEntry[],
): ColabRow[] {
  const absMap = new Map(abs.map((a) => [a.user_lms, a]));
  const lmsMap = new Map<string, LmsEntry[]>();
  for (const e of lms) {
    const arr = lmsMap.get(e.user_lms);
    if (arr) arr.push(e);
    else lmsMap.set(e.user_lms, [e]);
  }
  return hc.map((h) => {
    const a = absMap.get(h.user_lms);
    const entries = lmsMap.get(h.user_lms) ?? [];
    const marcas = {} as ColabRow["marcas"];
    for (const at of ATIVIDADES) {
      const e = entries.find((x) => x.atividade === at);
      marcas[at] = {
        feito: !!e,
        tempo: e ? (at === "LUNCH" ? e.jnpdbrk_seg : e.total_seg) : null,
      };
    }
    return {
      ...h,
      presente: a ? a.presente : true,
      motivo: a?.motivo ?? null,
      marcas,
    };
  });
}

export function aplicaFiltros(rows: ColabRow[], f: Filtros) {
  return rows.filter((r) => {
    if (f.regiao && r.regiao !== f.regiao) return false;
    if (f.filiais.length && !f.filiais.includes(r.filial)) return false;
    if (f.turno && r.turno !== f.turno) return false;
    if (f.gestor && r.gestor !== f.gestor) return false;
    return true;
  });
}

/** Filiais que possuem ao menos um lançamento na data (regra: sem dados, não aparece). */
export function filiaisComDados(rows: ColabRow[]) {
  const set = new Set<string>();
  for (const r of rows) {
    if (ATIVIDADES.some((a) => r.marcas[a].feito)) set.add(r.filial);
  }
  return set;
}

export type Aderencia = { realizado: number; pendente: number; pct: number; tempo: number };

export function calcAderencia(rows: ColabRow[]): Record<Atividade, Aderencia> {
  const out = {} as Record<Atividade, Aderencia>;
  const presentes = rows.filter((r) => r.presente);
  for (const a of ATIVIDADES) {
    const realizado = presentes.filter((r) => r.marcas[a].feito).length;
    const pendente = presentes.length - realizado;
    const tempos = presentes
      .map((r) => r.marcas[a].tempo)
      .filter((t): t is number => t != null);
    out[a] = {
      realizado,
      pendente,
      pct: presentes.length ? realizado / presentes.length : 0,
      tempo: tempos.length ? tempos.reduce((s, t) => s + t, 0) / tempos.length : 0,
    };
  }
  return out;
}

export function rankingFiliais(rows: ColabRow[], comDados: Set<string>) {
  const map = new Map<string, { ok: number; total: number }>();
  for (const r of rows) {
    if (!r.presente || !comDados.has(r.filial)) continue;
    const cur = map.get(r.filial) ?? { ok: 0, total: 0 };
    for (const a of ATIVIDADES) {
      cur.total += 1;
      if (r.marcas[a].feito) cur.ok += 1;
    }
    map.set(r.filial, cur);
  }
  return [...map.entries()]
    .map(([filial, v]) => ({ filial, pct: v.total ? v.ok / v.total : 0 }))
    .sort((a, b) => b.pct - a.pct);
}

export function porFilial(rows: ColabRow[], a: Atividade, comDados: Set<string>) {
  const map = new Map<string, { ok: number; total: number }>();
  for (const r of rows) {
    if (!r.presente || !comDados.has(r.filial)) continue;
    const cur = map.get(r.filial) ?? { ok: 0, total: 0 };
    cur.total += 1;
    if (r.marcas[a].feito) cur.ok += 1;
    map.set(r.filial, cur);
  }
  return [...map.entries()]
    .map(([filial, v]) => ({ filial, pct: v.total ? v.ok / v.total : 0 }))
    .sort((x, y) => x.pct - y.pct);
}

/** Normaliza texto para busca: sem acentos, maiúsculo e sem espaços extras. */
export function limparAcentos(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}
