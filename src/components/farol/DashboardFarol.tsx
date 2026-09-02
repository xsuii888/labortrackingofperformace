import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { Painel } from "@/components/farol/Layout";
import { BarrasVerticais, Ranking } from "@/components/farol/Graficos";
import {
  ATIVIDADES,
  aderenciaSomada,
  calcAderencia,
  fmtTempo,
  porFilialNoTurno,
  rankingFiliais,
  turnosDisponiveis,
} from "@/lib/farol";
import { useFarol, useFiltros } from "@/lib/farol-data";

/** Painéis de aderência do Farol, no mesmo arranjo do BI original. */
export function DashboardFarol() {
  const { rows, comDados, isLoading } = useFarol();
  const { filtros, toggleFilial } = useFiltros();

  const escopo = useMemo(() => rows.filter((r) => comDados.has(r.filial)), [rows, comDados]);
  const ader = useMemo(() => calcAderencia(escopo), [escopo]);

  const geral = useMemo(() => aderenciaSomada(escopo).pct, [escopo]);



  const ranking = useMemo(() => rankingFiliais(rows, comDados), [rows, comDados]);
  const turnos = useMemo(() => turnosDisponiveis(rows, comDados), [rows, comDados]);

  if (isLoading)
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-[300px] animate-pulse rounded-2xl border border-dhl-red/20 bg-dhl-cream/60"
          />
        ))}
      </div>
    );

  return (
    <div className="grid w-full grid-cols-1 items-stretch gap-2 lg:grid-cols-[280px_1fr]">
      {/* Coluna esquerda: resultado geral + ranking por filial */}
      <div className="flex min-h-0 min-w-0 flex-col gap-2">
        <Painel titulo="Resultado Geral" className="h-[240px] shrink-0">
          <Donut realizado={geral} legenda />
        </Painel>
        <Painel
          titulo="Resultado Geral por Operação"
          className="min-h-[360px] flex-1"
          bodyClassName="p-2"
        >
          <Ranking dados={ranking} selecionadas={filtros.filiais} onToggle={toggleFilial} />
        </Painel>
      </div>

      {/* Coluna direita */}
      <div className="flex min-w-0 flex-col gap-2">
        <Painel titulo="Resultado Geral por Lançamento" bodyClassName="p-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ATIVIDADES.map((a) => (
              <div
                key={a}
                className="flex flex-col overflow-hidden rounded-xl border border-dhl-red/30 bg-white"
              >
                <div className="bg-dhl-red py-1 text-center text-[10px] font-bold text-dhl-cream uppercase">
                  {a}
                </div>
                <div className="flex flex-1 items-center justify-center p-2">
                  <Donut realizado={ader[a].pct} tamanho="sm" />
                </div>
              </div>
            ))}
          </div>
        </Painel>

        <Painel titulo="Tempo Médio em Lançamentos" bodyClassName="p-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ATIVIDADES.map((a) => (
              <div
                key={a}
                className="flex flex-col overflow-hidden rounded-xl border border-dhl-red/30 bg-white"
              >
                <div className="bg-dhl-red py-1 text-center text-[10px] font-bold text-dhl-cream uppercase">
                  {a}
                </div>
                <div className="py-2 text-center text-base font-extrabold text-dhl-red">
                  {fmtTempo(ader[a].tempo)}
                </div>
              </div>
            ))}
          </div>
        </Painel>

        {!!turnos.length && (
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${turnos.length}, minmax(0, 1fr))` }}
          >
            {turnos.map((t) => (
              <Painel
                key={t}
                titulo={`Resultado por Operação — ${t}`}
                className="h-[200px] min-w-0"
                bodyClassName="p-2 min-w-0"
              >
                <BarrasVerticais
                  dados={porFilialNoTurno(rows, t, comDados)}
                  selecionadas={filtros.filiais}
                  onToggle={toggleFilial}
                />
              </Painel>
            ))}
          </div>
        )}

        {!turnos.length && (
          <Painel titulo="Resultado por Operação no Turno" className="h-[200px]">
            <p className="py-6 text-center text-[11px] font-semibold text-neutral-600">
              Sem dados de turno para os filtros selecionados
            </p>
          </Painel>
        )}
      </div>
    </div>
  );
}
