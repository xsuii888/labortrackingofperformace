import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { FaixaHalloween } from "@/components/farol/EnfeitesReport";
import { HorasJob } from "@/components/farol/HorasJob";
import { IndicadoresRosca } from "@/components/farol/IndicadoresRosca";
import { TabelaColaboradoresCaptura } from "@/components/farol/TabelaColaboradores";
import {
  ATIVIDADES,
  calcAderencia,
  filiaisComDados,
  fmtTempo,
  rankingFiliais,
  type ColabRow,
} from "@/lib/farol";
import { indicadoresLancamentos } from "@/lib/indicadores-lancamentos";

/** Uma única superfície de captura, sem menus, filtros ou cortes na tabela. */
export function ReportCaptura({ rows, id }: { rows: ColabRow[]; id: string }) {
  const { escopo, aderencia, indicadores, geral } = useMemo(() => {
    const comDados = filiaisComDados(rows);
    const escopo = rows.filter((r) => comDados.has(r.filial));
    const ranking = rankingFiliais(escopo, comDados);
    return {
      escopo,
      aderencia: calcAderencia(escopo),
      indicadores: indicadoresLancamentos(escopo),
      geral: ranking.length
        ? ranking.reduce((soma, filial) => soma + filial.pct, 0) / ranking.length
        : 0,
    };
  }, [rows]);

  return (
    <div
      id={id}
      data-capture-report="true"
      className="flex w-[1600px] flex-col gap-2 bg-dhl-yellow p-2 text-foreground"
    >
      <FaixaHalloween lado="topo" />
      <div className="grid grid-cols-[280px_minmax(0,1fr)] gap-2">
        <section className="overflow-hidden rounded-lg border border-dhl-red/40 bg-dhl-cream">
          <h2 className="bg-dhl-red px-2 py-2 text-center text-xs font-bold text-dhl-cream uppercase">
            Resultado Geral
          </h2>
          <div className="grid h-[200px] grid-cols-[112px_minmax(0,1fr)] items-center gap-3 p-3">
            <Donut realizado={geral} tamanho="sm" />
            <IndicadoresRosca dados={indicadores.geral} />
          </div>
        </section>
        <section className="overflow-hidden rounded-lg border border-dhl-red/40 bg-dhl-cream">
          <h2 className="bg-dhl-red px-2 py-2 text-center text-xs font-bold text-dhl-cream uppercase">
            Resultado Geral por Lançamento
          </h2>
          <div className="grid grid-cols-4 gap-2 p-2">
            {ATIVIDADES.map((atividade) => (
              <section
                key={atividade}
                className="overflow-hidden rounded-lg border border-dhl-red/30 bg-background"
              >
                <h3 className="bg-dhl-red py-1.5 text-center text-xs font-bold text-dhl-cream">
                  {atividade}
                </h3>
                <div className="grid h-[168px] grid-cols-[104px_minmax(0,1fr)] items-center gap-2 p-2">
                  <Donut realizado={aderencia[atividade].pct} tamanho="sm" />
                  <IndicadoresRosca dados={indicadores.atividades[atividade]} />
                </div>
              </section>
            ))}
          </div>
        </section>
      </div>
      <section className="overflow-hidden rounded-lg border border-dhl-red/40 bg-dhl-cream">
        <h2 className="bg-dhl-red px-2 py-2 text-center text-xs font-bold text-dhl-cream uppercase">
          Tempo Médio em Lançamentos
        </h2>
        <div className="grid grid-cols-5 gap-2 p-2">
          {ATIVIDADES.map((atividade) => (
            <div
              key={atividade}
              className="flex flex-col overflow-hidden rounded-lg border border-dhl-red/30 bg-background"
            >
              <h3 className="bg-dhl-red py-1.5 text-center text-xs font-bold text-dhl-cream">
                {atividade}
              </h3>
              <p className="flex flex-1 items-center justify-center py-3 text-center text-lg font-extrabold text-dhl-red">
                {fmtTempo(aderencia[atividade].tempo)}
              </p>
            </div>
          ))}
          <HorasJob rows={escopo} />
        </div>
      </section>
      <TabelaColaboradoresCaptura rows={rows} id={`${id}-colaboradores`} />
      <FaixaHalloween lado="base" />
    </div>
  );
}
