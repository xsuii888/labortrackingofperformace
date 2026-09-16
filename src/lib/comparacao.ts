/**
 * Comparação entre as bases: ABS Head Count → User Maintenance → Report Summary.
 *
 * Fluxo: pega o Registro do ABS Head Count, procura o mesmo valor na coluna A
 * (User) do User Maintenance e, com esse usuário, procura os lançamentos na
 * coluna B do Report Summary. A coluna C traz a atividade (ISTART, PAUSA,
 * LUNCH, IEND) — NOTK, MPAUSA, COFFE e DISP também contam como PAUSA.
 */
import { supabase } from "@/integrations/supabase/client";
import { chaveAtividade, type Atividade } from "@/lib/farol";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = supabase as any;

export type LinhaComparacao = {
  registro: string;
  nome: string;
  filial: string;
  turno: string;
  cargo: string;
  gestorHc: string;
  usuarioUm: string | null;
  /** Nome do gestor (via user do gestor → registro → ABS Head Count). */
  gestorUm: string;
  /** Usuário (login) do gestor do colaborador. */
  usuarioGestor: string;
  statusUm: string;
  /** Motivo da ausência do dia ou "Presente". */
  situacaoMotivo: string;
  /** Falta injustificada não é abonada. */
  abonado: boolean;
  statusLms: "Ativo" | "Inativo";
  statusHc: "Ativo" | "Inativo";
  divergenciaStatus: boolean;
  lancamentos: number;
  marcas: Record<Atividade, number>;
  /** Divergência entre Gestor HC e Gestor UM. */
  situacao: "divergente" | "nao_divergente";
};

export type DadosComparacao = { dias: string[]; linhas: LinhaComparacao[] };

const vazio = (): Record<Atividade, number> => ({ ISTART: 0, PAUSA: 0, LUNCH: 0, IEND: 0 });

const norm = (v: string | null | undefined) =>
  (v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();

/** Registro sem pontuação residual de planilhas (ex.: "9861103."). */
const normRegistro = (v: string | null | undefined) => norm(v).replace(/[^A-Z0-9]/g, "");

const PAGINA = 1000;

/**
 * O backend limita cada resposta a 1.000 registros. Busca todas as páginas
 * para que bases grandes não deixem usuários ou lançamentos fora do cruzamento.
 */
async function carregarTodos(
  tabela: string,
  colunas: string,
  dia?: string | null,
): Promise<Record<string, unknown>[]> {
  const resultado: Record<string, unknown>[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    let consulta = client
      .from(tabela)
      .select(colunas)
      .range(inicio, inicio + PAGINA - 1);
    if (dia) consulta = consulta.eq("dia", dia);
    const { data, error } = await consulta;
    if (error) throw new Error(error.message);
    const pagina = (data ?? []) as Record<string, unknown>[];
    resultado.push(...pagina);
    if (pagina.length < PAGINA) break;
  }
  return resultado;
}

export async function carregarComparacao(dia: string | null): Promise<DadosComparacao> {
  const [hc, um, rs, aus] = await Promise.all([
    carregarTodos("abs_head_count", "registro,nome,gestor,filial,cargo,turno,data_inicio"),
    carregarTodos("user_maintenance", "usuario,registro,nome,gestor,status"),
    carregarTodos("report_summary", "dia,usuario,lancamento", dia),
    carregarTodos("abs_ausencia", "dia,registro,motivo", dia),
  ]);

  type Rs = { dia: string; usuario: string; lancamento: string };
  const lanc = rs as Rs[];

  const dias = [...new Set(lanc.map((l) => l.dia))].sort().reverse();

  type Um = {
    usuario: string;
    registro: string;
    nome: string;
    gestor: string;
    status: string;
  };
  const usersUm = um as Um[];

  /** Registro (ABS Head Count) → linha do User Maintenance. */
  const porRegistro = new Map<string, Um>();
  /** Usuário (coluna A) → linha do User Maintenance. */
  const porUsuarioUm = new Map<string, Um>();
  for (const u of usersUm) {
    const reg = normRegistro(u.registro);
    if (reg) porRegistro.set(reg, u);
    const usr = norm(u.usuario);
    if (usr) porUsuarioUm.set(usr, u);
  }

  const porUsuario = new Map<string, Rs[]>();
  for (const l of lanc) {
    const k = norm(l.usuario);
    if (!k) continue;
    const lista = porUsuario.get(k);
    if (lista) lista.push(l);
    else porUsuario.set(k, [l]);
  }

  type Hc = {
    registro: string;
    nome: string;
    gestor: string;
    filial: string;
    cargo: string;
    turno: string;
    data_inicio: string | null;
  };
  /** Somente auxiliares logísticos I e II entram no farol. */
  const ehAuxiliar = (cargo: string) => {
    const c = norm(cargo)
      .replace(/[^A-Z0-9]+/g, " ")
      .trim();
    return /^AUX(ILIAR)? LOG(ISTICO)? (I|II|1|2)$/.test(c);
  };
  const todosHc = hc as Hc[];
  const listaHc = todosHc.filter(
    (h) => ehAuxiliar(h.cargo) && (!dia || !h.data_inicio || dia >= h.data_inicio),
  );
  const hcPorRegistro = new Map<string, Hc>();
  for (const h of todosHc) {
    const r = normRegistro(h.registro);
    if (r) hcPorRegistro.set(r, h);
  }

  type Aus = { dia: string; registro: string; motivo: string };
  const ausPorRegistro = new Map<string, Aus>();
  for (const a of aus as Aus[]) {
    const r = normRegistro(a.registro);
    if (r) ausPorRegistro.set(r, a);
  }

  /**
   * Gestor UM: o valor da coluna gestor é o usuário do gestor. Procura esse
   * usuário no User Maintenance, pega o registro dele e busca o nome no ABS
   * Head Count.
   */
  const nomeDoGestor = (userGestor: string) => {
    const u = porUsuarioUm.get(norm(userGestor));
    if (!u) return "";
    const h = hcPorRegistro.get(normRegistro(u.registro));
    return h?.nome || u.nome || "";
  };

  const ehAtivo = (status: string) => {
    const s = norm(status);
    return !!s && !s.includes("INATIV") && !s.includes("DESLIG");
  };

  const linhas = listaHc.map((h) => {
    const chave = normRegistro(h.registro);
    const u = porRegistro.get(chave);
    const usuario = u ? norm(u.usuario) : "";
    const registros = usuario ? (porUsuario.get(usuario) ?? []) : [];
    const marcas = vazio();
    for (const r of registros) {
      const a = chaveAtividade(r.lancamento);
      if (a) marcas[a] += 1;
    }

    const userGestor = u?.gestor ?? "";
    const gestorUm = nomeDoGestor(userGestor);
    const situacao: LinhaComparacao["situacao"] =
      gestorUm && norm(gestorUm) === norm(h.gestor) ? "nao_divergente" : "divergente";

    const ausencia = ausPorRegistro.get(chave);
    const motivo = ausencia?.motivo ?? "";
    const injustificada = norm(motivo).includes("INJUSTIFICAD");
    const situacaoMotivo = motivo || "Presente";
    const abonado = !!motivo && !injustificada;

    const statusLms: "Ativo" | "Inativo" = u && ehAtivo(u.status) ? "Ativo" : "Inativo";
    const statusHc: "Ativo" | "Inativo" = "Ativo";

    return {
      registro: h.registro,
      nome: h.nome,
      filial: h.filial,
      turno: h.turno,
      cargo: h.cargo,
      gestorHc: h.gestor,
      usuarioUm: u?.usuario ?? null,
      gestorUm,
      usuarioGestor: userGestor,
      statusUm: u?.status ?? "",
      situacaoMotivo,
      abonado,
      statusLms,
      statusHc,
      divergenciaStatus: statusLms !== statusHc,
      lancamentos: registros.length,
      marcas,
      situacao,
    } satisfies LinhaComparacao;
  });

  linhas.sort((a, b) => a.nome.localeCompare(b.nome));
  return { dias, linhas };
}
