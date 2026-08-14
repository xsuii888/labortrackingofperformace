/**
 * Comparação entre as bases: ABS Head Count → User Maintenance → Report Summary.
 *
 * Fluxo: pega o Registro do ABS Head Count, procura o mesmo valor na coluna A
 * (User) do User Maintenance e, com esse usuário, procura os lançamentos na
 * coluna B do Report Summary. A coluna C traz a atividade (ISTART, PAUSA,
 * LUNCH, IEND) — NOTK, MPAUSA, COFFE e DISP também contam como PAUSA.
 */
import { supabase } from "@/integrations/supabase/client";
import { ATIVIDADES, chaveAtividade, type Atividade } from "@/lib/farol";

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
    let consulta = client.from(tabela).select(colunas).range(inicio, inicio + PAGINA - 1);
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
  const [hc, um, rs] = await Promise.all([
    carregarTodos("abs_head_count", "registro,nome,gestor,filial,cargo,turno"),
    carregarTodos("user_maintenance", "usuario,registro,nome,gestor,status"),
    carregarTodos("report_summary", "dia,usuario,lancamento", dia),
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
  /** Nome do gestor → usuário dele no User Maintenance. */
  const porNome = new Map<string, string>();
  for (const u of usersUm) {
    const reg = normRegistro(u.registro);
    if (reg) porRegistro.set(reg, u);
    const n = norm(u.nome);
    if (n) porNome.set(n, u.usuario);
  }

  const porUsuario = new Map<string, Rs[]>();
  for (const l of lanc) {
    const k = norm(l.usuario);
    if (!k) continue;
    const lista = porUsuario.get(k);
    if (lista) lista.push(l);
    else porUsuario.set(k, [l]);
  }

  /** Nome do gestor vindo do Head Count → registro dele, para achar o usuário. */
  type Hc = {
    registro: string;
    nome: string;
    gestor: string;
    filial: string;
    cargo: string;
    turno: string;
  };
  /** Somente auxiliares logísticos I e II entram no farol. */
  const ehAuxiliar = (cargo: string) => {
    const c = norm(cargo).replace(/[^A-Z0-9]+/g, " ").trim();
    return /^AUX(ILIAR)? LOG(ISTICO)? (I|II|1|2)$/.test(c);
  };
  const todosHc = hc as Hc[];
  const listaHc = todosHc.filter((h) => ehAuxiliar(h.cargo));
  const registroPorNomeHc = new Map<string, string>();
  for (const h of todosHc) {
    const n = norm(h.nome);
    if (n) registroPorNomeHc.set(n, normRegistro(h.registro));
  }

  const usuarioDoGestor = (nomeGestor: string) => {
    const n = norm(nomeGestor);
    if (!n) return "";
    const direto = porNome.get(n);
    if (direto) return direto;
    const reg = registroPorNomeHc.get(n);
    return (reg && porRegistro.get(reg)?.usuario) || "";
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
    const feitas = ATIVIDADES.filter((a) => marcas[a] > 0).length;
    const situacao: LinhaComparacao["situacao"] = !u
      ? "sem_usuario"
      : feitas === ATIVIDADES.length
        ? "completo"
        : feitas === 0
          ? "sem_lancamento"
          : "parcial";

    return {
      registro: h.registro,
      nome: h.nome,
      filial: h.filial,
      turno: h.turno,
      cargo: h.cargo,
      gestorHc: h.gestor,
      usuarioUm: u?.usuario ?? null,
      gestorUm: u?.gestor ?? "",
      usuarioGestor: usuarioDoGestor(u?.gestor || h.gestor),
      statusUm: u?.status ?? "",
      lancamentos: registros.length,
      marcas,
      situacao,
    } satisfies LinhaComparacao;
  });

  linhas.sort((a, b) => a.nome.localeCompare(b.nome));
  return { dias, linhas };
}

