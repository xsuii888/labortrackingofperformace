import { carregarRegistrosRemovidos } from "@/lib/farol-data.functions";
import {
  listarRemovidosAdm,
  removerColaboradoresAdm,
  restaurarColaboradorAdm,
} from "@/lib/dados-adm.functions";

export type ColabRemovido = {
  id: string;
  registro: string;
  nome: string;
  filial: string;
  cargo: string;
  motivo: string;
  removido_email: string;
  created_at: string;
};

export async function listarRemovidos(): Promise<ColabRemovido[]> {
  return (await listarRemovidosAdm()) as ColabRemovido[];
}

export async function removerColaboradores(
  itens: { registro: string; nome: string; filial: string; cargo: string }[],
  quem: { id: string | null; email: string | null },
) {
  await removerColaboradoresAdm({ data: { itens, quem } });
}

export async function restaurarColaborador(registro: string) {
  await restaurarColaboradorAdm({ data: { registro } });
}

/** Registros removidos, usados para esconder colaboradores do Farol. */
export async function registrosRemovidos(): Promise<string[]> {
  const data = await carregarRegistrosRemovidos();
  return data.map((r) => r.registro.toUpperCase().replace(/[^A-Z0-9]/g, ""));
}
