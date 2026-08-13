export const ATIVIDADES = ["ISTART", "PAUSA", "LUNCH", "IEND"] as const;
export type Atividade = (typeof ATIVIDADES)[number];

export const REGIOES: Record<string, string[]> = {
  NONECO: ["SSA", "REC", "FOR", "GYN"],
  Sul: ["POA", "JOI", "CWB"],
  Sudeste: ["VIX", "RIO", "BHZ"],
  "Sao Paulo": ["SPB", "SPG", "RAO", "LOU"],
};

export function regiaoDaFilial(f: string) {
  const alvo = (f ?? "").toUpperCase();
  for (const [r, fs] of Object.entries(REGIOES)) if (fs.includes(alvo)) return r;
  return "Outros";
}

/** ABS Head Count — cadastro base dos colaboradores. */
export type HeadCount = {
  registro: string;
  nome: string;
  nome_norm: string;
  gestor: string;
  filial: string;
  cargo: string;
  turno: string;
  escala: string;
  usuario: string;
  user_norm: string;
};

/** Report Summary — lançamentos do dia. */
export type Lancamento = {
  dia: string;
  usuario: string;
  user_norm: string;
  lancamento: string;
  tempo_sem_lunch_seg: number | null;
  tempo_com_lunch_seg: number | null;
};

/** ABS Ausência — faltas do dia. */
export type Ausencia = {
  dia: string;
  registro: string;
  nome_norm: string;
  motivo: string;
};

/** User Maintenance — usuário, gestor direto e status. */
export type UserMaint = { usuario: string; user_norm: string; gestor: string; status: string };

export type ColabRow = HeadCount & {
  regiao: string;
  status: string;
  /** Escalado para trabalhar no dia selecionado. */
  escalado: boolean;
  ausente: boolean;
  motivo: string | null;
  /** Entra nas métricas: escalado e não ausente. */
  considerado: boolean;
  marcas: Record<Atividade, { feito: boolean; tempo: number | null }>;
};

export type Filtros = {
  data: string;
  regiao: string | null;
  filiais: string[];
  turno: string | null;
  gestor: string | null;
  cargo: string | null;
  status: string | null;
};

export const FILTROS_PADRAO = (data: string): Filtros => ({
  data,
  regiao: null,
  filiais: [],
  turno: null,
  gestor: null,
  cargo: null,
  status: null,
});

export function fmtTempo(seg: number | null | undefined) {
  if (seg == null) return "00:00";
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function fmtPct(v: number) {
  return `${(v * 100).toFixed(1).replace(".", ",")}%`;
}

/** Lançamentos que contam como PAUSA além do próprio "PAUSA". */
export const ALIAS_PAUSA = ["NOTK", "NO TK", "MPAUSA", "M PAUSA", "COFFE", "DISP"];

/** Classifica o texto da coluna C do Report Summary em uma das 4 atividades. */
export function chaveAtividade(v: string): Atividade | null {
  const t = (v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  if (!t) return null;
  if (t.includes("LUNCH")) return "LUNCH";
  if (t.includes("ISTART")) return "ISTART";
  if (t.includes("IEND")) return "IEND";
  if (t.includes("PAUSA") || ALIAS_PAUSA.some((a) => t.includes(a))) return "PAUSA";
  return null;
}

/**
 * Cruza as quatro bases em uma única lista de colaboradores do dia.
 * Dias fora da escala e dias de ausência não geram pendência.
 */
export function buildRows(
  hc: HeadCount[],
  users: UserMaint[],
  lanc: Lancamento[],
  aus: Ausencia[],
  data: string,
  trabalhaNoDia: (escala: string, data: string) => boolean,
): ColabRow[] {
  const statusPorUser = new Map(users.map((u) => [u.user_norm, u.status]));
  const gestorPorUser = new Map(users.map((u) => [u.user_norm, u.gestor]));

  // Índices para casar o "User" do Report Summary com o colaborador.
  const porUser = new Map<string, HeadCount>();
  const porRegistro = new Map<string, HeadCount>();
  const porNome = new Map<string, HeadCount>();
  for (const h of hc) {
    if (h.user_norm) porUser.set(h.user_norm, h);
    if (h.registro) porRegistro.set(h.registro.trim().toUpperCase(), h);
    if (h.nome_norm) porNome.set(h.nome_norm, h);
  }
  const resolve = (chave: string) => {
    const k = (chave ?? "").trim().toUpperCase();
    return porUser.get(k) ?? porRegistro.get(k) ?? porNome.get(k) ?? null;
  };

  const lancPorColab = new Map<string, Lancamento[]>();
  for (const l of lanc) {
    const alvo = resolve(l.user_norm || l.usuario);
    const chave = alvo ? alvo.registro : `?${l.user_norm}`;
    const arr = lancPorColab.get(chave);
    if (arr) arr.push(l);
    else lancPorColab.set(chave, [l]);
  }

  const ausPorRegistro = new Map<string, Ausencia>();
  const ausPorNome = new Map<string, Ausencia>();
  for (const a of aus) {
    if (a.registro) ausPorRegistro.set(a.registro.trim().toUpperCase(), a);
    if (a.nome_norm) ausPorNome.set(a.nome_norm, a);
  }

  return hc.map((h) => {
    const entradas = lancPorColab.get(h.registro) ?? [];
    const marcas = {} as ColabRow["marcas"];
    for (const at of ATIVIDADES) {
      const e = entradas.find((x) => chaveAtividade(x.lancamento) === at);
      marcas[at] = {
        feito: !!e,
        tempo: e ? (at === "LUNCH" ? e.tempo_com_lunch_seg : e.tempo_sem_lunch_seg) : null,
      };
    }
    const falta =
      ausPorRegistro.get(h.registro.trim().toUpperCase()) ?? ausPorNome.get(h.nome_norm);
    const escalado = trabalhaNoDia(h.escala, data);
    return {
      ...h,
      gestor: h.gestor || gestorPorUser.get(h.user_norm) || "",
      regiao: regiaoDaFilial(h.filial),
      status: statusPorUser.get(h.user_norm) ?? "",
      escalado,
      ausente: !!falta,
      motivo: falta?.motivo ?? null,
      considerado: escalado && !falta,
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
    if (f.cargo && r.cargo !== f.cargo) return false;
    if (f.status && r.status !== f.status) return false;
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
  const base = rows.filter((r) => r.considerado);
  for (const a of ATIVIDADES) {
    const realizado = base.filter((r) => r.marcas[a].feito).length;
    const pendente = base.length - realizado;
    const tempos = base.map((r) => r.marcas[a].tempo).filter((t): t is number => t != null);
    out[a] = {
      realizado,
      pendente,
      pct: base.length ? realizado / base.length : 0,
      tempo: tempos.length ? tempos.reduce((s, t) => s + t, 0) / tempos.length : 0,
    };
  }
  return out;
}

function agrupa(rows: ColabRow[], chave: (r: ColabRow) => string, ativs: readonly Atividade[]) {
  const map = new Map<string, { ok: number; total: number; pessoas: number }>();
  for (const r of rows) {
    if (!r.considerado) continue;
    const k = chave(r) || "—";
    const cur = map.get(k) ?? { ok: 0, total: 0, pessoas: 0 };
    cur.pessoas += 1;
    for (const a of ativs) {
      cur.total += 1;
      if (r.marcas[a].feito) cur.ok += 1;
    }
    map.set(k, cur);
  }
  return map;
}

export function rankingFiliais(rows: ColabRow[], comDados: Set<string>) {
  const map = agrupa(
    rows.filter((r) => comDados.has(r.filial)),
    (r) => r.filial,
    ATIVIDADES,
  );
  return [...map.entries()]
    .map(([filial, v]) => ({ filial, pct: v.total ? v.ok / v.total : 0 }))
    .sort((a, b) => b.pct - a.pct);
}

export function porFilial(rows: ColabRow[], a: Atividade, comDados: Set<string>) {
  const map = agrupa(
    rows.filter((r) => comDados.has(r.filial)),
    (r) => r.filial,
    [a],
  );
  return [...map.entries()]
    .map(([filial, v]) => ({ filial, pct: v.total ? v.ok / v.total : 0 }))
    .sort((x, y) => x.pct - y.pct);
}

export type LinhaTurno = {
  turno: string;
  pessoas: number;
  pct: number;
  realizado: number;
  pendente: number;
};

/** Aderência média por turno, respeitando escalas e ausências. */
export function porTurno(rows: ColabRow[]): LinhaTurno[] {
  const map = agrupa(rows, (r) => r.turno, ATIVIDADES);
  return [...map.entries()]
    .map(([turno, v]) => ({
      turno,
      pessoas: v.pessoas,
      pct: v.total ? v.ok / v.total : 0,
      realizado: v.ok,
      pendente: v.total - v.ok,
    }))
    .sort((a, b) => b.pct - a.pct);
}

/** Normaliza texto para busca: sem acentos, maiúsculo e sem espaços extras. */
export function limparAcentos(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}
