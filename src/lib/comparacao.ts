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
  gestorUm: string;
  statusUm: string;
  lancamentos: number;
  marcas: Record<Atividade, number>;
  /** Situação do cruzamento entre as três bases. */
  situacao: "completo" | "parcial" | "sem_lancamento" | "sem_usuario";
};

export type DadosComparacao = { dias: string[]; linhas: LinhaComparacao[] };

const vazio = (): Record<Atividade, number> => ({ ISTART: 0, PAUSA: 0, LUNCH: 0, IEND: 0 });

export async function carregarComparacao(dia: string | null): Promise<DadosComparacao> {
  const q = client
    .from("report_summary")
    .select("dia,usuario,lancamento")
    .order("dia", { ascending: false })
    .limit(50000);

  const [{ data: hc }, { data: um }, { data: rs }] = await Promise.all([
    client.from("abs_head_count").select("registro,nome,gestor,filial,cargo,turno").limit(20000),
    client.from("user_maintenance").select("usuario,gestor,status").limit(20000),
    dia ? q.eq("dia", dia) : q,
  ]);

  type Rs = { dia: string; usuario: string; lancamento: string };
  const lanc = (rs ?? []) as Rs[];

  const dias = [...new Set(lanc.map((l) => l.dia))].sort().reverse();

  const users = new Map<string, { gestor: string; status: string }>();
  for (const u of (um ?? []) as { usuario: string; gestor: string; status: string }[]) {
    users.set((u.usuario ?? "").trim().toUpperCase(), { gestor: u.gestor, status: u.status });
  }

  const porUsuario = new Map<string, Rs[]>();
  for (const l of lanc) {
    const k = (l.usuario ?? "").trim().toUpperCase();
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
  };

  const linhas = ((hc ?? []) as Hc[]).map((h) => {
    const chave = (h.registro ?? "").trim().toUpperCase();
    const u = users.get(chave);
    const registros = porUsuario.get(chave) ?? [];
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
      usuarioUm: u ? h.registro : null,
      gestorUm: u?.gestor ?? "",
      statusUm: u?.status ?? "",
      lancamentos: registros.length,
      marcas,
      situacao,
    } satisfies LinhaComparacao;
  });

  linhas.sort((a, b) => a.nome.localeCompare(b.nome));
  return { dias, linhas };
}
