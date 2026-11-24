/**
 * Importações do módulo ADM — quatro bases oficiais do sistema.
 * Todas as leituras são posicionais (coluna A = índice 0) e independem do
 * programa que gerou a planilha.
 */
import { supabase } from "@/integrations/supabase/client";
import {
  chaveNome,
  col,
  idx,
  limpaTexto,
  paraData,
  paraMinutos,
  paraSeg,
  type LinhaBruta,
} from "@/lib/import-utils";
import { colunasAusentes } from "@/lib/planilha";
import { filialDaOperacao } from "@/lib/operacoes";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = supabase as any;

export type BaseAdm =
  | "user_maintenance"
  | "report_summary"
  | "abs_head_count"
  | "abs_ausencia"
  | "cultura_pd"
  | "cultura_pc"
  | "job_type";

export type DefinicaoBase = {
  id: BaseAdm;
  titulo: string;
  descricao: string;
  colunas: { letra: string; rotulo: string }[];
  obrigatorias: string[];
};

export const BASES: DefinicaoBase[] = [
  {
    id: "user_maintenance",
    titulo: "User Maintenance",
    descricao: "Cadastro de usuários, gestor direto e status.",
    colunas: [
      { letra: "A", rotulo: "User" },
      { letra: "B", rotulo: "Registro" },
      { letra: "C", rotulo: "Gestor Direto" },
      { letra: "E", rotulo: "Status" },
    ],

    obrigatorias: ["A"],
  },
  {
    id: "report_summary",
    titulo: "Report Summary",
    descricao: "Lançamentos diários — base de todos os cálculos de aderência.",
    colunas: [
      { letra: "A", rotulo: "Dia do lançamento" },
      { letra: "B", rotulo: "User" },
      { letra: "C", rotulo: "Lançamento" },
      { letra: "M", rotulo: "Tempo sem Lunch" },
      { letra: "N", rotulo: "Tempo com Lunch" },
    ],
    obrigatorias: ["A", "B", "C"],
  },
  {
    id: "abs_head_count",
    titulo: "ABS Head Count",
    descricao: "Cadastro de colaboradores, turno e escala de trabalho.",
    colunas: [
      { letra: "A", rotulo: "Registro" },
      { letra: "B", rotulo: "Nome" },
      { letra: "E", rotulo: "Gestor Direto" },
      { letra: "F", rotulo: "Filial" },
      { letra: "G", rotulo: "Cargo" },
      { letra: "I", rotulo: "Turno" },
      { letra: "P", rotulo: "Escala" },
      { letra: "S", rotulo: "Status" },
    ],
    obrigatorias: ["A", "B"],
  },
  {
    id: "abs_ausencia",
    titulo: "ABS Ausência",
    descricao: "Ausências do período — cruzadas com Head Count e Report Summary.",
    colunas: [
      { letra: "B", rotulo: "Registro" },
      { letra: "C", rotulo: "Nome" },
      { letra: "D", rotulo: "Cargo" },
      { letra: "F", rotulo: "Gestor Direto" },
      { letra: "G", rotulo: "Motivo da Ausência" },
      { letra: "H", rotulo: "Turno" },
      { letra: "I", rotulo: "Filial" },
      { letra: "K", rotulo: "Dia da Ausência" },
    ],
    obrigatorias: ["K"],
  },
  {
    id: "cultura_pd",
    titulo: "PD",
    descricao:
      "Farol de Cultura — PD (treinamento). Coluna A traz a operação, convertida na sigla da filial.",
    colunas: [
      { letra: "A", rotulo: "Operação (BI) → Filial" },
      { letra: "B", rotulo: "Usuário LMS" },
      { letra: "D", rotulo: "Semana dos Dados" },
      { letra: "E", rotulo: "Válido" },
      { letra: "I", rotulo: "Completed On" },
      { letra: "J", rotulo: "Completed By" },
      { letra: "K", rotulo: "Gestor" },
    ],
    obrigatorias: ["A"],
  },
  {
    id: "cultura_pc",
    titulo: "PC",
    descricao:
      "Farol de Cultura — PC. Mapeamento próprio: A operação, B usuário, C semana dos dados, E válido, H completed on, F completed by/gestor.",
    colunas: [
      { letra: "A", rotulo: "Operação (BI) → Filial" },
      { letra: "B", rotulo: "Usuário LMS" },
      { letra: "C", rotulo: "Semana dos Dados" },
      { letra: "E", rotulo: "Válido" },
      { letra: "H", rotulo: "Completed On" },
      { letra: "F", rotulo: "Completed By / Gestor" },
    ],
    obrigatorias: ["A"],
  },
  {
    id: "job_type",
    titulo: "Job Type",
    descricao: "Classificação dos jobs em horas diretas ou indiretas.",
    colunas: [
      { letra: "A", rotulo: "Job" },
      { letra: "B", rotulo: "Tipo (DIRETO / INDIRETO)" },
    ],
    obrigatorias: ["A", "B"],
  },
];

export type Opcoes = {
  onProgresso?: (pct: number) => void;
  /** Apaga toda a base antes de gravar os novos registros. */
  substituir?: boolean;
};

const LOTE = 500;

async function gravar(
  tabela: string,
  linhas: object[],
  onConflict: string | null,
  onProgresso?: (p: number) => void,
) {
  for (let i = 0; i < linhas.length; i += LOTE) {
    const parte = linhas.slice(i, i + LOTE);
    const q = client.from(tabela);
    const { error } = onConflict ? await q.upsert(parte, { onConflict }) : await q.insert(parte);
    if (error) throw new Error(error.message);
    onProgresso?.(Math.min(100, Math.round(((i + parte.length) / linhas.length) * 100)));
  }
}

function valida(linhas: LinhaBruta[], def: DefinicaoBase) {
  const obrig = def.colunas.filter((c) => def.obrigatorias.includes(c.letra));
  const faltando = colunasAusentes(linhas, obrig);
  if (faltando.length)
    throw new Error(`Colunas obrigatórias ausentes ou vazias: ${faltando.join(", ")}`);
}

export type Resultado = { linhas: number; mensagem: string };

/** User Maintenance — A: User, B: Registro, C: Gestor Direto, E: Status. */
async function impUserMaintenance(linhas: LinhaBruta[], o: Opcoes): Promise<Resultado> {
  const mapa = new Map<string, object>();
  for (const l of linhas) {
    const usuario = col(l, "A").toUpperCase();
    if (!usuario) continue;
    mapa.set(usuario, {
      usuario,
      user_norm: usuario,
      registro: col(l, "B").toUpperCase(),
      gestor: col(l, "C"),
      status: col(l, "E") || "Ativo",
    });
  }

  const regs = [...mapa.values()];
  if (!regs.length) throw new Error("Nenhum usuário válido encontrado na planilha");
  if (o.substituir) {
    const { error } = await client.from("user_maintenance").delete().neq("usuario", "___nunca___");
    if (error) throw new Error(error.message);
  }
  await gravar("user_maintenance", regs, "usuario", o.onProgresso);
  // Database triggers preserve dated assignments even when replacing this base.
  return {
    linhas: regs.length,
    mensagem: `${regs.length} usuários ${o.substituir ? "substituídos" : "importados"}`,
  };
}

/**
 * Turno da madrugada (T3): a partir de um ISTART, todos os lançamentos
 * seguintes do mesmo colaborador caem no dia do ISTART. O turno encerra no
 * IEND (que ainda pertence ao dia do ISTART) ou quando passam 12 horas.
 */
function ajustaTurnoNoturno<
  T extends { dia: string; usuario: string; lancamento: string; min: number | null; ordem: number },
>(regs: T[]) {
  const ts = (r: T) => Date.parse(`${r.dia}T00:00:00Z`) + (r.min ?? 0) * 60000;
  const porUsuario = new Map<string, T[]>();
  for (const r of regs) {
    const arr = porUsuario.get(r.usuario);
    if (arr) arr.push(r);
    else porUsuario.set(r.usuario, [r]);
  }
  for (const lista of porUsuario.values()) {
    lista.sort((a, b) => ts(a) - ts(b) || a.ordem - b.ordem);
    let ancora: { dia: string; ts: number } | null = null;
    for (const r of lista) {
      const atv = r.lancamento.toUpperCase();
      if (atv.includes("ISTART")) {
        ancora = { dia: r.dia, ts: ts(r) };
        continue;
      }
      if (!ancora) continue;
      if (ts(r) - ancora.ts > 12 * 3600000) {
        ancora = null;
        continue;
      }
      r.dia = ancora.dia;
      if (atv.includes("IEND")) ancora = null;
    }
  }
  return regs;
}

/** Report Summary — A: dia, B: user, C: lançamento, M/N: tempos. */
async function impReportSummary(linhas: LinhaBruta[], o: Opcoes): Promise<Resultado> {
  const brutos = linhas
    .map((l, ordem) => {
      const usuario = col(l, "B").toUpperCase();
      return {
        dia: paraData(col(l, "A")),
        diaOriginal: paraData(col(l, "A")),
        min: paraMinutos(col(l, "A")),
        ordem,
        usuario,
        user_norm: usuario,
        lancamento: col(l, "C").toUpperCase(),
        // Colunas M (TOTAL) e N (UNPDBRK): células vazias contam como 0.
        tempo_sem_lunch_seg: paraSeg(col(l, "M")) ?? 0,
        tempo_com_lunch_seg: paraSeg(col(l, "N")) ?? 0,
      };
    })
    .filter((r) => r.dia && r.usuario && r.lancamento);
  if (!brutos.length)
    throw new Error(
      "Nenhum lançamento válido — confira as colunas A (dia), B (user) e C (lançamento)",
    );

  ajustaTurnoNoturno(brutos);
  const dias = [...new Set(brutos.flatMap((r) => [r.dia, r.diaOriginal]))];
  const regs = brutos.map(({ diaOriginal: _d, min: _m, ordem: _o, ...r }) => r);
  // Reimportar um dia substitui os dados anteriores daquele mesmo dia.
  await client.from("report_summary").delete().in("dia", dias);
  await gravar("report_summary", regs, null, o.onProgresso);
  return {
    linhas: regs.length,
    mensagem: `${regs.length} lançamentos importados (${dias.length} dia(s))`,
  };
}

/**
 * ABS Head Count — mapeia pelos títulos do cabeçalho quando existirem
 * (o layout do arquivo muda de mês para mês) e cai nas letras
 * A: registro, B: nome, F: gestor, G: filial, H: cargo, J: turno, Q: escala, T: status.
 */
async function impAbsHeadCount(
  cabecalho: string[],
  linhas: LinhaBruta[],
  o: Opcoes,
): Promise<Resultado> {
  const acha = (re: RegExp, letra: string) => {
    const i = cabecalho.findIndex((h) => re.test(limpaTexto(h)));
    return i >= 0 ? i : idx(letra);
  };
  const get = (l: LinhaBruta, i: number) => (l[i] ?? "").toString().trim();

  const iRegistro = acha(/^(REGISTRO|MATRICULA|REG)\b/, "A");
  const iNome = acha(/^(NOME|COLABORADOR|NOME COLABORADOR|NOME DO COLABORADOR)\b/, "B");
  const iGestor = acha(/GESTOR|COORDENADOR|SUPERVISOR/, "F");
  const iFilial = acha(/^(FILIAL|SITE|BASE|UNIDADE)\b/, "G");
  const iCargo = acha(/^(CARGO|FUNCAO|POSICAO)\b/, "H");
  const iTurno = acha(/TURNO/, "J");
  const iEscala = acha(/ESCALA|JORNADA/, "Q");
  const iStatus = acha(/^(STATUS|SITUACAO)\b/, "T");

  const iUser = acha(/\bUSER\b|USUARIO|LOGIN/, "@"); // "@" = índice -1 (sem fallback)

  const mapa = new Map<string, object>();
  for (const l of linhas) {
    const registro = get(l, iRegistro);
    const nome = get(l, iNome);
    if (!registro && !nome) continue;
    const usuario = (iUser >= 0 ? get(l, iUser) : "").toUpperCase();
    // Status: células vazias ou inválidas não interrompem a importação.
    const status = get(l, iStatus).replace(/\s+/g, " ").slice(0, 60);
    mapa.set(registro || nome, {
      registro: registro || nome,
      nome,
      nome_norm: chaveNome(nome),
      gestor: get(l, iGestor),
      filial: get(l, iFilial).toUpperCase(),
      cargo: get(l, iCargo),
      turno: get(l, iTurno) || "Sem turno",
      escala: get(l, iEscala),
      status,
      usuario,
      user_norm: usuario,
    });
  }

  const regs = [...mapa.values()];
  if (!regs.length) throw new Error("Nenhum colaborador válido encontrado na planilha");
  if (o.substituir) {
    await client.from("abs_head_count").delete().neq("registro", "___nunca___");
  }
  await gravar("abs_head_count", regs, "registro", o.onProgresso);
  await vincularUsuarios();
  return { linhas: regs.length, mensagem: `${regs.length} colaboradores importados` };
}

/** ABS Ausência — B: registro, C: nome, D: cargo, F: gestor, G: motivo, H: turno, I: filial, L: dia. */
async function impAbsAusencia(linhas: LinhaBruta[], o: Opcoes): Promise<Resultado> {
  const regs = linhas
    .map((l) => ({
      registro: col(l, "B"),
      nome: col(l, "C"),
      nome_norm: chaveNome(col(l, "C")),
      cargo: col(l, "D"),
      gestor: col(l, "F"),
      motivo: col(l, "G") || "Ausência",
      turno: col(l, "H"),
      filial: col(l, "I").toUpperCase(),
      dia: paraData(col(l, "L")),
    }))
    .filter((r) => r.dia && (r.registro || r.nome));
  if (!regs.length)
    throw new Error("Nenhuma ausência válida — confira a coluna L (dia da ausência)");

  const dias = [...new Set(regs.map((r) => r.dia))];
  // Reimportar um dia substitui os dados anteriores daquele mesmo dia.
  await client.from("abs_ausencia").delete().in("dia", dias);
  await gravar("abs_ausencia", regs, null, o.onProgresso);
  return { linhas: regs.length, mensagem: `${regs.length} ausências importadas` };
}

/**
 * Liga o "User" do Report Summary ao colaborador do Head Count quando a
 * planilha de cadastro não traz o usuário: usa o registro ou o nome normalizado.
 */
async function vincularUsuarios() {
  const { data: users } = await client.from("user_maintenance").select("usuario,user_norm");
  const { data: hc } = await client.from("abs_head_count").select("registro,nome_norm,usuario");
  if (!users?.length || !hc?.length) return;
  const porChave = new Map<string, string>();
  for (const u of users as { usuario: string }[]) porChave.set(chaveNome(u.usuario), u.usuario);

  const updates = (hc as { registro: string; nome_norm: string; usuario: string }[])
    .filter((h) => !h.usuario)
    .map((h) => {
      const achado = porChave.get(chaveNome(h.registro)) ?? porChave.get(h.nome_norm) ?? null;
      return achado ? { registro: h.registro, usuario: achado, user_norm: achado } : null;
    })
    .filter((x): x is { registro: string; usuario: string; user_norm: string } => !!x);

  if (updates.length) await gravar("abs_head_count", updates, "registro");
}

/**
 * Farol de Cultura (PD e PC) — coluna A traz o nome da operação, convertido na
 * sigla da filial. PC tem mapeamento próprio de colunas.
 */
async function impCultura(
  base: "PD" | "PC",
  cabecalho: string[],
  linhas: LinhaBruta[],
  o: Opcoes,
): Promise<Resultado> {
  const map =
    base === "PC"
      ? { semana: "C", valido: "E", completedOn: "H", completedBy: "F", gestor: "F" }
      : { semana: "D", valido: "E", completedOn: "I", completedBy: "J", gestor: "K" };

  const iData = cabecalho.findIndex((h) =>
    /\bDATA\b|\bDIA\b|\bMES\b|COMPETENCIA/.test(limpaTexto(h)),
  );
  // Alguns arquivos não trazem a operação na coluna A; nesse caso procuramos
  // uma coluna cujo cabeçalho indique operação/setor/filial.
  const iOper = cabecalho.findIndex((h) => /OPERAC|SETOR|FILIAL|SITE|LOCAL/.test(limpaTexto(h)));

  const regs = linhas
    .map((l) => {
      const colA = col(l, "A");
      const alt = iOper >= 0 ? (l[iOper] ?? "").trim() : "";
      const filial = filialDaOperacao(colA) || filialDaOperacao(alt);
      const operacao = filialDaOperacao(colA) ? colA : alt || colA;
      if (!operacao) return null;
      const dados: Record<string, string> = {};
      l.forEach((v, i) => {
        const chave = (cabecalho[i] ?? `Coluna ${i + 1}`).trim() || `Coluna ${i + 1}`;
        dados[chave] = (v ?? "").trim();
      });
      // Na base PC o job fica na coluna D; padronizamos para leitura no dashboard.
      if (base === "PC") dados["job"] = col(l, "D");
      const completedOn = col(l, map.completedOn);
      const dia = paraData(completedOn) || (iData >= 0 ? paraData(l[iData] ?? "") : "");
      const usuario = col(l, "B");
      return {
        base,
        operacao,
        filial,

        dia: dia || null,
        usuario_lms: usuario,
        user_norm: limpaTexto(usuario),
        semana_dados: col(l, map.semana),
        valido: col(l, map.valido),
        completed_on: completedOn,
        completed_by: col(l, map.completedBy),
        gestor: col(l, map.gestor),
        dados,
      };
    })
    .filter((r): r is NonNullable<typeof r> => !!r);

  if (!regs.length) throw new Error("Nenhuma operação encontrada na coluna A da planilha");

  const semFilial = [...new Set(regs.filter((r) => !r.filial).map((r) => r.operacao))];

  if (o.substituir) await client.from("cultura_base").delete().eq("base", base);
  else {
    const dias = [...new Set(regs.map((r) => r.dia).filter(Boolean))];
    if (dias.length) await client.from("cultura_base").delete().eq("base", base).in("dia", dias);
    else await client.from("cultura_base").delete().eq("base", base);
  }
  await gravar("cultura_base", regs, null, o.onProgresso);

  return {
    linhas: regs.length,
    mensagem:
      `${regs.length} linhas importadas para ${base}` +
      (semFilial.length
        ? ` · ${semFilial.length} operação(ões) sem filial: ${semFilial.slice(0, 3).join(", ")}`
        : ""),
  };
}

/** Job Type — A: job, B: DIRETO ou INDIRETO. */
async function impJobType(linhas: LinhaBruta[], o: Opcoes): Promise<Resultado> {
  const porJob = new Map<string, { job: string; tipo: string }>();
  for (const l of linhas) {
    const job = col(l, "A").trim().toUpperCase();
    const t = limpaTexto(col(l, "B")).toUpperCase();
    const tipo = t.startsWith("IN") ? "INDIRETO" : t.startsWith("DI") ? "DIRETO" : "";
    if (job && tipo) porJob.set(job, { job, tipo });
  }
  const regs = [...porJob.values()];
  if (!regs.length)
    throw new Error("Nenhum job válido — coluna A (job) e B (DIRETO ou INDIRETO)");
  if (o.substituir) {
    // Preserva as categorias definidas no Job Code Summary.
    const { data: atuais } = await client.from("job_type").select("job,categoria");
    const cat = new Map<string, string>((atuais ?? []).map((a: { job: string; categoria: string }) => [a.job, a.categoria] as [string, string]));
    for (const r of regs as { job: string; tipo: string; categoria?: string }[]) {
      const c = cat.get(r.job);
      if (c) r.categoria = c;
    }
    await client.from("job_type").delete().neq("job", "");
  }
  await gravar("job_type", regs, "job", o.onProgresso);
  return { linhas: regs.length, mensagem: `${regs.length} jobs importados para Job Type` };
}

export async function importarBase(
  base: BaseAdm,
  cabecalho: string[],
  linhas: LinhaBruta[],
  opcoes: Opcoes,
): Promise<Resultado> {
  const def = BASES.find((b) => b.id === base);
  if (!def) throw new Error("Base desconhecida");
  if (!linhas.length) throw new Error("A planilha selecionada está vazia");
  valida(linhas, def);

  if (base === "user_maintenance") return impUserMaintenance(linhas, opcoes);
  if (base === "job_type") return impJobType(linhas, opcoes);
  if (base === "report_summary") return impReportSummary(linhas, opcoes);
  if (base === "abs_head_count") return impAbsHeadCount(cabecalho, linhas, opcoes);
  if (base === "cultura_pd" || base === "cultura_pc")
    return impCultura(base === "cultura_pd" ? "PD" : "PC", cabecalho, linhas, opcoes);
  return impAbsAusencia(linhas, opcoes);
}

export type Importacao = {
  id: string;
  base: string;
  arquivo: string;
  arquivo_hash: string;
  aba: string;
  linhas: number;
  status: string;
  mensagem: string;
  created_at: string;
};

export async function registrarImportacao(reg: Omit<Importacao, "id" | "created_at">) {
  await client.from("importacoes_adm").insert(reg);
}

export async function ultimasImportacoes(): Promise<Importacao[]> {
  const { data, error } = await client
    .from("importacoes_adm")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as Importacao[];
}

/** Verifica se o mesmo arquivo já foi importado com sucesso nesta base. */
export async function jaImportado(base: BaseAdm, hash: string) {
  const { data } = await client
    .from("importacoes_adm")
    .select("id,arquivo,created_at")
    .eq("base", base)
    .eq("arquivo_hash", hash)
    .eq("status", "sucesso")
    .limit(1);
  return (data ?? [])[0] as { arquivo: string; created_at: string } | undefined;
}
