/**
 * Farol de Cultura — regras de leitura e cálculo das bases PD e PC.
 * Mapeamento oficial da planilha (aba PD / PC):
 * A = Operação · B = Usuário LMS · D = Semana dos Dados · E = Válido
 * I = Completed On · J = Completed By · K = Gestor
 */
import { limpaTexto, paraData } from "@/lib/import-utils";
import { regiaoDaFilial } from "@/lib/farol";

export type CulturaRow = {
  base: string;
  operacao: string;
  filial: string;
  dia: string | null;
  usuario_lms: string;
  user_norm: string;
  semana_dados: string;
  valido: string;
  completed_on: string;
  completed_by: string;
  gestor: string;
  /** Dados brutos importados (colunas originais da planilha). */
  dados?: Record<string, string>;
};

export const MESES_CURTOS = [
  "JAN", "FEV", "MAR", "ABR", "MAI", "JUN",
  "JUL", "AGO", "SET", "OUT", "NOV", "DEZ",
];

/**
 * Realizado:
 * · PD — coluna E ("Válido") igual a "SIM".
 * · PC — coluna E ("Record No") preenchida, o que só ocorre quando a
 *   auditoria foi finalizada e aplicada.
 */
export function ehValido(v: string, base?: string) {
  const t = (v ?? "").trim();
  if ((base ?? "").toUpperCase() === "PC") return t.length > 0;
  return limpaTexto(t) === "SIM";
}

/** Pendente: tudo que não é realizado. */
export function ehPendente(v: string, base?: string) {
  return !ehValido(v, base);
}

/** Semana do ano de uma data ISO (padrão ISO 8601). */
export function semanaISO(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  const alvo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dia = (alvo.getUTCDay() + 6) % 7;
  alvo.setUTCDate(alvo.getUTCDate() - dia + 3);
  const primeira = new Date(Date.UTC(alvo.getUTCFullYear(), 0, 4));
  const diaP = (primeira.getUTCDay() + 6) % 7;
  primeira.setUTCDate(primeira.getUTCDate() - diaP + 3);
  return 1 + Math.round((alvo.getTime() - primeira.getTime()) / (7 * 86400000));
}

/** Data (segunda-feira) de uma semana ISO de um ano. */
function dataDaSemana(ano: number, semana: number) {
  const quatroJan = new Date(Date.UTC(ano, 0, 4));
  const dia = (quatroJan.getUTCDay() + 6) % 7;
  const segunda = new Date(quatroJan.getTime() - dia * 86400000 + (semana - 1) * 7 * 86400000);
  return segunda;
}

/**
 * Semana e mês de um registro. Vale a "Semana dos Dados" (coluna D): um
 * registro concluído no dia 1º pertence à semana/mês da base a que se refere.
 */
export function periodoDaLinha(r: CulturaRow): { semana: number | null; mes: number | null; ano: number | null } {
  const bruto = (r.semana_dados ?? "").trim();
  // Coluna D é a data da semana de aplicação: sempre manda no período.
  const iso = paraData(r.semana_dados);
  if (iso) {
    return { semana: semanaISO(iso), mes: Number(iso.slice(5, 7)), ano: Number(iso.slice(0, 4)) };
  }

  // Fallback: coluna D com "Semana 34" / "S34".
  const anoTxt = bruto.match(/(20\d{2})/)?.[1];
  const semTexto = bruto.replace(/20\d{2}/g, "").match(/^(?:SEMANA|WEEK|S)?\s*(\d{1,2})\s*$/i)?.[1];
  const alt = r.dia || paraData(r.completed_on);
  const ano = anoTxt ? Number(anoTxt) : alt ? Number(alt.slice(0, 4)) : null;

  let semana: number | null = null;
  if (semTexto && Number(semTexto) >= 1 && Number(semTexto) <= 53) semana = Number(semTexto);
  else if (alt) semana = semanaISO(alt);

  let mes: number | null = null;
  if (semana && ano) mes = dataDaSemana(ano, semana).getUTCMonth() + 1;
  else if (alt) mes = Number(alt.slice(5, 7));

  return { semana, mes, ano };
}


export type Filtros = {
  semanas: number[];
  meses: number[];
  filiais: string[];
  gestores: string[];
  turnos: string[];
};

export const FILTROS_VAZIOS: Filtros = {
  semanas: [], meses: [], filiais: [], gestores: [], turnos: [],
};

/** Nome de gestor usado nos filtros: Completed By e Gestor Responsável. */
export function gestoresDaLinha(r: CulturaRow) {
  return [r.gestor, r.completed_by].map((v) => (v ?? "").trim()).filter(Boolean);
}

export function aplicaFiltros(
  rows: CulturaRow[],
  f: Filtros,
  turnoPorGestor: Map<string, string>,
) {
  return rows.filter((r) => {
    const p = periodoDaLinha(r);
    if (f.semanas.length && (p.semana === null || !f.semanas.includes(p.semana))) return false;
    if (f.meses.length && (p.mes === null || !f.meses.includes(p.mes))) return false;
    if (f.filiais.length && !f.filiais.includes(r.filial || r.operacao)) return false;
    if (f.gestores.length && !gestoresDaLinha(r).some((g) => f.gestores.includes(g))) return false;
    if (f.turnos.length) {
      const t = gestoresDaLinha(r)
        .map((g) => turnoPorGestor.get(limpaTexto(g)))
        .find(Boolean);
      if (!t || !f.turnos.includes(t)) return false;
    }
    return true;
  });
}

export type Resumo = { total: number; realizado: number; pendente: number; pct: number };

export function resumo(rows: CulturaRow[]): Resumo {
  const realizado = rows.filter((r) => ehValido(r.valido)).length;
  const pendente = rows.filter((r) => !ehValido(r.valido) && ehPendente(r.valido)).length;
  const total = realizado + pendente;
  return {
    total,
    realizado,
    pendente,
    pct: total ? (realizado / total) * 100 : 0,
  };
}

/** Ranking de operações (filial) por aderência. */
export function rankingOperacoes(rows: CulturaRow[]) {
  const mapa = new Map<string, CulturaRow[]>();
  for (const r of rows) {
    const k = r.filial || r.operacao || "—";
    if (!mapa.has(k)) mapa.set(k, []);
    mapa.get(k)!.push(r);
  }
  return [...mapa.entries()]
    .map(([filial, rs]) => ({ filial, regiao: regiaoDaFilial(filial), ...resumo(rs) }))
    .sort((a, b) => b.pct - a.pct || b.realizado - a.realizado);
}

export type LinhaGestor = {
  filial: string;
  gestor: string;
  realizado: number;
  pendente: number;
  total: number;
  pct: number;
  /** Ganho na aderência geral caso este gestor atinja 100%. */
  avanco: number;
};

export function realizadosXPendentes(rows: CulturaRow[]): LinhaGestor[] {
  const geral = resumo(rows);
  const mapa = new Map<string, CulturaRow[]>();
  for (const r of rows) {
    const gestor = (r.gestor || r.completed_by || "—").trim();
    const k = `${r.filial || r.operacao}||${gestor}`;
    if (!mapa.has(k)) mapa.set(k, []);
    mapa.get(k)!.push(r);
  }
  return [...mapa.entries()]
    .map(([k, rs]) => {
      const [filial = "", gestor = ""] = k.split("||");
      const s = resumo(rs);
      const novaGeral = geral.total
        ? ((geral.realizado + s.pendente) / geral.total) * 100
        : 0;
      return {
        filial,
        gestor,
        realizado: s.realizado,
        pendente: s.pendente,
        total: s.total,
        pct: s.pct,
        avanco: Math.max(0, novaGeral - geral.pct),
      };
    })
    .sort((a, b) => b.pendente - a.pendente || b.total - a.total);
}

export function porSemana(rows: CulturaRow[]) {
  const mapa = new Map<number, CulturaRow[]>();
  for (const r of rows) {
    const { semana } = periodoDaLinha(r);
    if (semana === null) continue;
    if (!mapa.has(semana)) mapa.set(semana, []);
    mapa.get(semana)!.push(r);
  }
  return [...mapa.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([semana, rs]) => ({ rotulo: `SEMANA ${semana}`, semana, pct: resumo(rs).pct }));
}

export function porMes(rows: CulturaRow[]) {
  const mapa = new Map<number, CulturaRow[]>();
  for (const r of rows) {
    const { mes } = periodoDaLinha(r);
    if (mes === null) continue;
    if (!mapa.has(mes)) mapa.set(mes, []);
    mapa.get(mes)!.push(r);
  }
  return MESES_CURTOS.map((rotulo, i) => {
    const rs = mapa.get(i + 1);
    return { rotulo, pct: rs ? resumo(rs).pct : null };
  });
}

export type JobOfensor = { job: string; count: number };

/** Top N jobs mais recomendados (mais frequentes) — usado na base PC. */
export function topJobs(rows: CulturaRow[], limite = 5): JobOfensor[] {
  const mapa = new Map<string, number>();
  for (const r of rows) {
    const job = (r.dados?.["job"] ?? "").trim();
    if (!job) continue;
    mapa.set(job, (mapa.get(job) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([job, count]) => ({ job, count }))
    .sort((a, b) => b.count - a.count || a.job.localeCompare(b.job))
    .slice(0, limite);
}

export const META = 85;
