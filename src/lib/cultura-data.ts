import { useQuery } from "@tanstack/react-query";
import { carregarCulturaDados, carregarHeadCountCultura } from "@/lib/farol-data.functions";
import { limpaTexto } from "@/lib/import-utils";
import { normalizaTurno } from "@/lib/farol";
import type { CulturaRow } from "@/lib/cultura";

/** Base PD ou PC do Farol de Cultura. */
export function useCultura(base: "PD" | "PC") {
  return useQuery({
    queryKey: ["cultura", base],
    queryFn: async () => (await carregarCulturaDados({ data: { base } })) as CulturaRow[],
  });
}

/** Turno de cada gestor, obtido na base ABS Head Count. */
export function useTurnoPorGestor() {
  return useQuery({
    queryKey: ["cultura-turnos"],
    queryFn: async () => {
      const hc = (await carregarHeadCountCultura()) as {
        nome_norm: string;
        gestor: string;
        turno: string;
        filial: string;
      }[];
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
