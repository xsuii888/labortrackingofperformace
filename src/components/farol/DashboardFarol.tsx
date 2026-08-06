import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { Painel } from "@/components/farol/Layout";
import { BarrasRealizadoPendente, Indicadores, Ranking } from "@/components/farol/Graficos";
import {
  ATIVIDADES,
  calcAderencia,
  fmtPct,
  fmtTempo,
  porFilial,
  rankingFiliais,
} from "@/lib/farol";
import { useFarol, useFiltros } from "@/lib/farol-data";

/** Altura única de todos os cards de gráfico — garante alinhamento perfeito. */
const ALTURA = "h-[320px]";

/** Painéis de aderência do Farol (rosca, indicadores, ranking e realizado x pendente). */
export function DashboardFarol() {
  const { rows, comDados, isLoading } = useFarol();
  const { filtros, toggleFilial } = useFiltros();

  const escopo = useMemo(() => rows.filter((r) => comDados.has(r.filial)), [rows, comDados]);
  const ader = useMemo(() => calcAderencia(escopo), [escopo]);

  const geral = useMemo(() => {
    const tot = ATIVIDADES.reduce(
      (acc, a) => {
        acc.ok += ader[a].realizado;
        acc.total += ader[a].realizado + ader[a].pendente;
        return acc;
      },
      { ok: 0, total: 0 },
    );
    return tot.total ? tot.ok / tot.total : 0;
  }, [ader]);

  const ranking = useMemo(() => rankingFiliais(rows, comDados), [rows, comDados]);

  if (isLoading)
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={`${ALTURA} animate-pulse rounded-2xl border border-dhl-red/20 bg-dhl-cream/60`}
          />
        ))}
      </div>
    );

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      <Painel titulo="Padronização dos Lançamentos" className={ALTURA}>
        <Donut realizado={geral} />
      </Painel>

      <Painel titulo="Aderência por Lançamento" className={ALTURA}>
        <Indicadores itens={ATIVIDADES.map((a) => ({ label: a, valor: fmtPct(ader[a].pct) }))} />
      </Painel>

      <Painel titulo="Tempo Médio por Lançamento" className={ALTURA}>
        <Indicadores itens={ATIVIDADES.map((a) => ({ label: a, valor: fmtTempo(ader[a].tempo) }))} />
      </Painel>

      <Painel titulo="Ranking das Melhores Filiais" className={ALTURA}>
        <Ranking dados={ranking} selecionadas={filtros.filiais} onToggle={toggleFilial} />
      </Painel>

      {(["ISTART", "LUNCH", "IEND"] as const).map((a) => (
        <Painel key={a} titulo={`Realizado x Pendente (${a})`} className={ALTURA}>
          <BarrasRealizadoPendente
            dados={porFilial(rows, a, comDados)}
            selecionadas={filtros.filiais}
            onToggle={toggleFilial}
          />
        </Painel>
      ))}
    </div>
  );
}
