import { supabaseAdmin } from "@/integrations/supabase/client.server";

const PAGINA = 1000;

/** Paginação no servidor, sem expor o cliente privilegiado ao navegador. */
// O formato varia entre as bases operacionais e é tipificado na fronteira de cada módulo.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function buscarTodos<T = Record<string, any>>(
  tabela: string,
  colunas: string,
  filtro?: { campo: string; valor: string },
): Promise<T[]> {
  const resultado: T[] = [];
  // As tabelas e colunas são constantes escolhidas pelos handlers, nunca texto livre do navegador.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabaseAdmin as any;
  for (let inicio = 0; ; inicio += PAGINA) {
    let consulta = client.from(tabela).select(colunas).range(inicio, inicio + PAGINA - 1);
    if (filtro) consulta = consulta.eq(filtro.campo, filtro.valor);
    const { data, error } = await consulta;
    if (error) throw new Error(error.message);
    const pagina = (data ?? []) as T[];
    resultado.push(...pagina);
    if (pagina.length < PAGINA) break;
  }
  return resultado;
}

export async function clienteDados() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return supabaseAdmin as any;
}
