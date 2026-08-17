import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { Painel } from "@/components/farol/Layout";
import { BarrasVerticais, Ranking } from "@/components/farol/Graficos";
import {
  ATIVIDADES,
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
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[320px_1fr]">
      {/* Coluna esquerda: resultado geral + ranking por filial */}
      <div className="flex flex-col gap-3">
        <Painel titulo="Resultado Geral" className="h-[280px]">
          <Donut realizado={geral} legenda />
        </Painel>
        <Painel titulo="Resultado Geral por Filial" className="min-h-[420px] lg:h-[760px]" bodyClassName="p-4">
          <Ranking dados={ranking} selecionadas={filtros.filiais} onToggle={toggleFilial} />
        </Painel>
      </div>

      {/* Coluna direita */}
      <div className="flex flex-col gap-3">
        <Painel titulo="Resultado Geral por Lançamento" bodyClassName="p-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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

        <Painel titulo="Tempo Médio em Lançamentos" bodyClassName="p-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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

        {turnos.map((t) => (
          <Painel key={t} titulo={`Resultado por Filial — ${t}`} className="h-[230px]">
            <BarrasVerticais
              dados={porFilialNoTurno(rows, t, comDados)}
              selecionadas={filtros.filiais}
              onToggle={toggleFilial}
            />
          </Painel>
        ))}

        {!turnos.length && (
          <Painel titulo="Resultado por Filial no Turno" className="h-[230px]">
            <p className="py-6 text-center text-[11px] font-semibold text-neutral-600">
              Sem dados de turno para os filtros selecionados
            </p>
          </Painel>
        )}
      </div>
    </div>
  );
}
