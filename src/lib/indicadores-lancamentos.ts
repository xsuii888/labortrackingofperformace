import { ATIVIDADES, type Atividade, type ColabRow } from "./farol";
import { excedeTempoSaudavel } from "./istart";

export type IndicadoresLancamentos = {
  esperados: number;
  saudaveis: number;
  foraDoTempo: number;
  pendentes: number;
};

/** Contagens sobre a mesma base considerada da aderência, sem modificá-la. */
export function indicadoresLancamentos(linhas: ColabRow[]) {
  const vazio = (): IndicadoresLancamentos => ({
    esperados: 0,
    saudaveis: 0,
    foraDoTempo: 0,
    pendentes: 0,
  });
  const atividades = Object.fromEntries(ATIVIDADES.map((a) => [a, vazio()])) as Record<
    Atividade,
    IndicadoresLancamentos
  >;
  const geral = vazio();
  for (const linha of linhas) {
    if (!linha.considerado) continue;
    for (const atividade of ATIVIDADES) {
      const indicador = atividades[atividade];
      const marca = linha.marcas[atividade];
      const categoria = !marca.feito
        ? "pendentes"
        : !marca.abonado && excedeTempoSaudavel(atividade, marca.tempo)
          ? "foraDoTempo"
          : "saudaveis";
      indicador.esperados += 1;
      indicador[categoria] += 1;
      geral.esperados += 1;
      geral[categoria] += 1;
    }
  }
  return { geral, atividades };
}