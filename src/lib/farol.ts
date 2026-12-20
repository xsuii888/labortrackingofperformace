import { usuarioNaData, type UsuarioVigencia } from "./usuario-vigencia";
import { headCountDesligado } from "./head-count-status";

export const ATIVIDADES = ["ISTART", "PAUSA", "LUNCH", "IEND"] as const;
export type Atividade = (typeof ATIVIDADES)[number];

export const REGIOES: Record<string, string[]> = {
  NONECO: ["SSA", "GYN", "REC", "FOR"],
  SUDESTE: ["VIX", "RIO", "BHZ"],
  SP: ["SPB", "SPG", "LOU", "RAO"],
  SUL: ["POA", "CWB", "ITJ"],
};

export function regiaoDaFilial(f: string) {
  // A base traz "FILIAL SPB - ..."; a região é definida pela sigla.
  const alvo = siglaFilial(f ?? "");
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
  /** Status cadastral do ABS Head Count, independente do User Maintenance. */
  status?: string;
};

/** Report Summary — lançamentos do dia. */
export type Lancamento = {
  dia: string;
  usuario: string;
  user_norm: string;
  lancamento: string;
  tempo_sem_lunch_seg: number | null;
  tempo_com_lunch_seg: number | null;
  var?: string | null;
  units?: number | null;
  unit_desc?: string | null;
};

/** ABS Ausência — faltas do dia. */
export type Ausencia = {
  dia: string;
  registro: string;
  nome_norm: string;
  motivo: string;
};

/** User Maintenance — usuário, gestor direto e status. */
export type UserMaint = {
  usuario: string;
  user_norm: string;
  registro: string;
  gestor: string;
  status: string;
};

/** Normaliza chaves (registro/usuário) removendo acentos e pontuação. */
const chave = (v: string | null | undefined) =>
  (v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

const chaveRegistro = (v: string | null | undefined) => chave(v).replace(/[^A-Z0-9]/g, "");

export type ColabRow = HeadCount & {
  setorHub?: string;
  /** Dia a que a linha se refere (permite selecionar vários dias). */
  dia: string;
  regiao: string;
  status: string;
  /** Escalado para trabalhar no dia selecionado. */
  escalado: boolean;
  ausente: boolean;
  motivo: string | null;
  /** Entra nas métricas: escalado e não ausente. */
  considerado: boolean;
  marcas: Record<Atividade, { feito: boolean; tempo: number | null; abonado?: boolean }>;
  /** Jobs lançados no dia com o tempo da coluna M (segundos). */
  jobs?: { job: string; seg: number; var?: string; units?: number; unitDesc?: string }[];
};

/** Filiais que compõem a operação HUB. */
export const FILIAIS_HUB_LR = ["HUB", "LR"];

export function ehHubLr(filial: string) {
  return FILIAIS_HUB_LR.includes(siglaFilial(filial));
}

export type Filtros = {
  datas: string[];
  regioes: string[];
  filiais: string[];
  turnos: string[];
  gestores: string[];
  status: string[];
  /** Quando ativo, mostra somente HUB e LR. */
  hubLr: boolean;
  /** Inclusão agregada no painel principal, sem mudar escopos dos reports. */
  incluirHubPrincipal?: boolean;
  setoresHub?: string[];
};

export const FILTROS_PADRAO = (datas: string[]): Filtros => ({
  datas,
  regioes: [],
  filiais: [],
  turnos: [],
  gestores: [],
  status: [],
  hubLr: false,
});

export function fmtTempo(seg: number | null | undefined) {
  if (seg == null) return "00:00:00";
  const total = Math.max(0, Math.floor(seg));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(h)}:${p(m)}:${p(s)}`;
}

export function fmtPct(v: number) {
  return `${(v * 100).toFixed(1).replace(".", ",")}%`;
}

/** Mostra apenas a sigla da filial (remove "FILIAL"/"FILIAIS", traços etc.). */
export function siglaFilial(v: string) {
  const limpo = (v ?? "")
    .replace(/\bFILIA(?:L|IS)\b/gi, "")
    .replace(/[-–—]/g, " ")
    .trim();
  const partes = limpo.split(/\s+/).filter(Boolean);
  const sigla = (partes[0] ?? "").toUpperCase();
  return sigla === "SP" ? "SPB" : sigla;
}

/** Lançamentos que contam como PAUSA além do próprio "PAUSA". */
export const ALIAS_PAUSA = ["MPAUSA", "M PAUSA"];

/** Classifica o texto da coluna C do Report Summary em uma das 4 atividades. */
export function chaveAtividade(v: string, filial?: string): Atividade | null {
  const t = (v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  if (!t) return null;
  if (t.includes("LUNCH")) return "LUNCH";
  if (t.includes("ISTART")) return "ISTART";
  if (t.includes("IEND")) return "IEND";
  if (t.includes("PAUSA") || ALIAS_PAUSA.some((a) => t.includes(a))) return "PAUSA";
  if (siglaFilial(filial ?? "") === "VIX" && t.replace(/\s+/g, "").includes("NOTK"))
    return "PAUSA";
  return null;
}

/**
 * Agrupamento de turnos usado em todo o sistema:
 * 4º turno entra no 2º, 5º turno entra no 3º e ADM entra no 1º.
 */
export function normalizaTurno(turno: string, filial?: string) {
  const t = (turno ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
  if (!t) return "";
  if (/\bADM/.test(t) || /^1/.test(t)) return "1º TURNO";
  // 4º turno de SPB/SP conta no 3º turno; nas demais filiais, no 2º.
  if (/^4/.test(t)) {
    const sigla = siglaFilial(filial ?? "");
    return sigla === "SPB" ? "3º TURNO" : "2º TURNO";
  }
  if (/^2/.test(t)) return "2º TURNO";
  if (/^3/.test(t) || /^5/.test(t)) return "3º TURNO";
  return turno.trim();
}

/** Falta injustificada não abona: conta como lançamento não realizado. */
export function faltaInjustificada(motivo: string | null | undefined) {
  return (motivo ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .includes("INJUSTIFICAD");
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
  primeiros?: { usuario: string; dia: string }[],
  abonos?: { registro: string; atividade: string }[],
  historico?: { usuario: string; registro: string }[],
  vigencias: UsuarioVigencia[] = [],
): ColabRow[] {
  const abonados = new Set(
    (abonos ?? []).map((a) => `${chaveRegistro(a.registro)}|${a.atividade}`),
  );
  // Registro do ABS Head Count → linha do User Maintenance (coluna B = registro).
  const umPorRegistro = new Map<string, UserMaint>();
  const umPorUsuario = new Map<string, UserMaint>();
  for (const u of users) {
    const reg = chaveRegistro(u.registro);
    if (reg) umPorRegistro.set(reg, u);
    const us = chave(u.usuario || u.user_norm);
    if (us) umPorUsuario.set(us, u);
  }

  // Usuário efetivo de cada colaborador: User Maintenance pelo registro,
  // caindo para o usuário já gravado no Head Count.
  const usuarioDe = new Map<string, string>();
  for (const h of hc) {
    const reg = chaveRegistro(h.registro);
    const um = umPorRegistro.get(reg);
    const us = usuarioNaData(reg, data, vigencias) ?? chave(um?.usuario || h.usuario || h.user_norm);
    if (reg) usuarioDe.set(reg, us);
  }

  // Usuário (coluna B do Report Summary) → registro do colaborador.
  const registroPorUsuario = new Map<string, string>();
  for (const [reg, us] of usuarioDe) if (us) registroPorUsuario.set(us, reg);
  // Usuários antigos continuam ligados ao mesmo registro para preservar o histórico.
  const regsHc = new Set(usuarioDe.keys());
  for (const h of historico ?? []) {
    const us = chave(h.usuario);
    const reg = chaveRegistro(h.registro);
    if (us && regsHc.has(reg) && !registroPorUsuario.has(us)) registroPorUsuario.set(us, reg);
  }
  for (const v of vigencias) {
    const reg = chaveRegistro(v.registro);
    const us = chave(v.usuario);
    if (us && regsHc.has(reg)) registroPorUsuario.set(us, reg);
  }
  const porNome = new Map<string, string>();
  for (const h of hc) if (h.nome_norm) porNome.set(chave(h.nome_norm), chaveRegistro(h.registro));

  const lancPorColab = new Map<string, Lancamento[]>();
  for (const l of lanc) {
    const k = chave(l.usuario || l.user_norm);
    const reg = registroPorUsuario.get(k) ?? porNome.get(k) ?? chaveRegistro(k);
    // Dated assignments never merge old and new accounts across the change day.
    const vigente = usuarioNaData(reg, data, vigencias);
    if (vigente && k !== vigente) continue;
    const arr = lancPorColab.get(reg);
    if (arr) arr.push(l);
    else lancPorColab.set(reg, [l]);
  }

  const ausPorRegistro = new Map<string, Ausencia>();
  const ausPorNome = new Map<string, Ausencia>();
  for (const a of aus) {
    if (a.registro) ausPorRegistro.set(a.registro.trim().toUpperCase(), a);
    if (a.nome_norm) ausPorNome.set(a.nome_norm, a);
  }

  // Colaborador só entra a partir do primeiro dia em que teve lançamento.
  let hcVigente = hc.filter((h) => !headCountDesligado(h.status));
  if (primeiros) {
    const primeiroPorReg = new Map<string, string>();
    for (const p of primeiros) {
      const k = chave(p.usuario);
      const reg = registroPorUsuario.get(k) ?? porNome.get(k) ?? chaveRegistro(k);
      const atual = primeiroPorReg.get(reg);
      if (!atual || p.dia < atual) primeiroPorReg.set(reg, p.dia);
    }
    hcVigente = hcVigente.filter((h) => {
      const ini = primeiroPorReg.get(chaveRegistro(h.registro));
      return !!ini && ini <= data;
    });
  }

  return hcVigente.map((h) => {
    const reg = chaveRegistro(h.registro);
    const um = umPorRegistro.get(reg);
    const usuario = usuarioDe.get(reg) ?? "";
    const entradas = lancPorColab.get(reg) ?? [];
    const marcas = {} as ColabRow["marcas"];
    // Evita duplicidade de tempo quando a planilha traz a mesma linha repetida.
    const vistos = new Set<string>();
    const unicas = entradas.filter((x) => {
      const k = `${(x.lancamento ?? "").toUpperCase()}|${x.tempo_sem_lunch_seg ?? ""}|${x.tempo_com_lunch_seg ?? ""}`;
      if (vistos.has(k)) return false;
      vistos.add(k);
      return true;
    });
    for (const at of ATIVIDADES) {
      // ISTART/IEND/PAUSA usam a coluna M (TOTAL); LUNCH usa a coluna N (UNPDBRK).
      // PAUSA soma PAUSA + MPAUSA; NOTK também conta somente em VIX, em qualquer data.
      const doAtivo = unicas.filter((x) => chaveAtividade(x.lancamento, h.filial) === at);
      const soma = doAtivo.reduce(
        (s, x) => s + ((at === "LUNCH" ? x.tempo_com_lunch_seg : x.tempo_sem_lunch_seg) ?? 0),
        0,
      );
      marcas[at] = { feito: doAtivo.length > 0, tempo: doAtivo.length ? soma : null };
    }
    const falta =
      ausPorRegistro.get(h.registro.trim().toUpperCase()) ?? ausPorNome.get(h.nome_norm);
    // Toda ausência (justificada ou injustificada) é anulada: sai das métricas.
    const ausente = !!falta;
    // Quem lançou no dia trabalhou, mesmo que a escala cadastrada diga o contrário.
    const temLancamento = ATIVIDADES.some((a) => marcas[a].feito);
    const escalado = trabalhaNoDia(h.escala, data) || temLancamento;
    // Lançamento abonado conta como realizado.
    if (abonos) {
      for (const at of ATIVIDADES) {
        if (!marcas[at].feito && abonados.has(`${reg}|${at}`))
          marcas[at] = { feito: true, tempo: null, abonado: true };
      }
    }
    // Com CLMANU e IEND no mesmo dia: PAUSA e LUNCH não lançados ficam abonados.
    if (
      marcas.IEND.feito &&
      unicas.some((x) => (x.lancamento ?? "").replace(/\s+/g, "").toUpperCase() === "CLMANU")
    )
      for (const at of ["PAUSA", "LUNCH"] as const)
        if (!marcas[at].feito) marcas[at] = { feito: true, tempo: null, abonado: true };

    return {
      ...h,
      dia: data,
      turno: normalizaTurno(h.turno, h.filial),
      usuario: usuario || h.usuario,
      user_norm: usuario || h.user_norm,
      gestor: h.gestor || um?.gestor || "",
      regiao: regiaoDaFilial(h.filial),
      status: um?.status ?? umPorUsuario.get(usuario)?.status ?? "",
      escalado,
      ausente,
      motivo: falta?.motivo ?? null,
      considerado: escalado && !ausente,
      marcas,
      // Tempo de cada job (coluna M) para horas diretas/indiretas; não afeta a aderência.
      jobs: unicas.map((x) => ({
        job: (x.lancamento ?? "").trim().toUpperCase(),
        seg: x.tempo_sem_lunch_seg ?? 0,
        var: x.var ?? "",
        units: Number(x.units ?? 0),
        unitDesc: x.unit_desc ?? "",
      })),
    };
  });
}

/** Somente auxiliares logísticos I e II (usado na tabela de colaboradores). */
export function ehAuxiliar(cargo: string) {
  const c = (cargo ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
  return /^AUX(ILIAR)? LOG(ISTICO)? (I|II|1|2)$/.test(c);
}

export function aplicaFiltros(rows: ColabRow[], f: Filtros) {
  const ok = (sel: string[], v: string) => !sel.length || sel.includes(v);
  return rows.filter(
    (r) =>
      (f.hubLr ? ehHubLr(r.filial) : f.incluirHubPrincipal || !ehHubLr(r.filial)) &&
      ok(f.regioes, r.regiao) &&
      (!f.filiais.length || f.filiais.some((filial) =>
        filial === r.filial || (!f.hubLr && f.incluirHubPrincipal &&
          siglaFilial(filial) === "HUB" && ehHubLr(r.filial)))) &&
      ok(f.turnos, r.turno) &&
      ok(f.gestores, r.gestor) &&
      (!f.hubLr || ok(f.setoresHub ?? [], r.setorHub ?? (siglaFilial(r.filial) === "LR" ? "LR" : "Sem setor"))) &&
      ok(f.status, r.status),
  );
}

/** Agrupa apenas a apresentação do principal; preserva as linhas e os reports. */
export function filialNoPainel(filial: string, filtros: Filtros) {
  return filtros.incluirHubPrincipal && !filtros.hubLr && ehHubLr(filial) ? "HUB" : filial;
}

export function linhasNoPainel(rows: ColabRow[], filtros: Filtros) {
  return rows.map((row) => {
    const filial = filtros.incluirHubPrincipal && filtros.hubLr
      ? row.setorHub ?? (siglaFilial(row.filial) === "LR" ? "LR" : "Sem setor")
      : filialNoPainel(row.filial, filtros);
    return filial === row.filial ? row : { ...row, filial };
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

/** Turnos presentes nos dados (ordenados). */
export function turnosDisponiveis(rows: ColabRow[], comDados: Set<string>) {
  const set = new Set<string>();
  for (const r of rows) if (r.considerado && comDados.has(r.filial) && r.turno) set.add(r.turno);
  return [...set].sort();
}

/** Aderência por filial dentro de um turno específico. */
export function porFilialNoTurno(rows: ColabRow[], turno: string, comDados: Set<string>) {
  const map = agrupa(
    rows.filter((r) => comDados.has(r.filial) && r.turno === turno),
    (r) => r.filial,
    ATIVIDADES,
  );
  return [...map.entries()]
    .map(([filial, v]) => ({ filial, pct: v.total ? v.ok / v.total : 0 }))
    .sort((a, b) => b.pct - a.pct);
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

/**
 * Aderência somando lançamentos: realizados ÷ esperados (4 por colaborador).
 * Nunca é média das porcentagens individuais.
 */
export function aderenciaSomada(rows: ColabRow[]) {
  const base = rows.filter((r) => r.considerado);
  const esperado = base.length * ATIVIDADES.length;
  let realizado = 0;
  for (const r of base) for (const a of ATIVIDADES) if (r.marcas[a].feito) realizado += 1;
  return {
    realizado,
    esperado,
    pendente: esperado - realizado,
    pct: esperado ? realizado / esperado : 0,
  };
}
