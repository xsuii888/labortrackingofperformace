import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { limpaTexto } from "@/lib/import-utils";
import { normalizaTurno } from "@/lib/farol";
import type { CulturaRow } from "@/lib/cultura";

const CAMPOS =
  "base,operacao,filial,dia,usuario_lms,user_norm,semana_dados,valido,completed_on,completed_by,gestor,dados";

async function fetchAll<T>(table: string, cols: string, filtro?: { campo: string; valor: string }) {
  const out: T[] = [];
  const size = 1000;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;
  for (let from = 0; ; from += size) {
    let q = client.from(table).select(cols).range(from, from + size - 1);
    if (filtro) q = q.eq(filtro.campo, filtro.valor);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...((data ?? []) as unknown as T[]));
    if (!data || data.length < size) break;
  }
  return out;
}

/** Base PD ou PC do Farol de Cultura. */
export function useCultura(base: "PD" | "PC") {
  return useQuery({
    queryKey: ["cultura", base],
    queryFn: () => fetchAll<CulturaRow>("cultura_base", CAMPOS, { campo: "base", valor: base }),
  });
}

/** Turno de cada gestor, obtido na base ABS Head Count. */
export function useTurnoPorGestor() {
  return useQuery({
    queryKey: ["cultura-turnos"],
    queryFn: async () => {
      const hc = await fetchAll<{ nome_norm: string; gestor: string; turno: string; filial: string }>(
        "abs_head_count",
        "nome_norm,gestor,turno,filial",
      );
      const mapa = new Map<string, string>();
      // 1) O próprio gestor cadastrado como colaborador.
      for (const h of hc) {
        const t = normalizaTurno(h.turno, h.filial);
        if (h.nome_norm && t) mapa.set(limpaTexto(h.nome_norm), t);
      }
      // 2) Turno predominante da equipe do gestor.
      const contagem = new Map<string, Map<string, number>>();
      for (const h of hc) {
        const g = limpaTexto(h.gestor ?? "");
        const t = normalizaTurno(h.turno, h.filial);
        if (!g || !t) continue;
        if (!contagem.has(g)) contagem.set(g, new Map());
        const m = contagem.get(g)!;
        m.set(t, (m.get(t) ?? 0) + 1);
      }
      for (const [g, m] of contagem) {
        if (mapa.has(g)) continue;
        const top = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
        if (top) mapa.set(g, top[0]);
      }
      return mapa;
    },
  });
}
