import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { Painel } from "@/components/farol/Layout";
import { BarrasVerticais, Ranking } from "@/components/farol/Graficos";
import { usePeriodo } from "@/components/farol/PeriodoTabs";
import {
  ATIVIDADES,
  aderenciaSomada,
  calcAderencia,
  fmtTempo,
  porFilialNoTurno,
  rankingFiliais,
  turnosDisponiveis,
} from "@/lib/farol";
import { useDatasDisponiveis, useFarol, useFiltros } from "@/lib/farol-data";

/** Painéis de aderência do Farol, no mesmo arranjo do BI original. */
export function DashboardFarol() {
  const { rows, comDados, isLoading } = useFarol();
  const { filtros, toggleFilial, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const { periodo, setPeriodo } = usePeriodo();

  const escopo = useMemo(() => rows.filter((r) => comDados.has(r.filial)), [rows, comDados]);
  const ader = useMemo(() => calcAderencia(escopo), [escopo]);

  const geral = useMemo(() => aderenciaSomada(escopo).pct, [escopo]);

  const diaMaisRecente = datas?.[0];
  const ativo1 =
    periodo === "diario" &&
    filtros.datas.length === 1 &&
    filtros.datas[0] === diaMaisRecente &&
    filtros.turnos.length === 1 &&
    filtros.turnos[0] === "1º TURNO";
  const ativo2 =
    periodo === "diario" &&
    filtros.datas.length === 1 &&
    filtros.datas[0] === diaMaisRecente &&
    filtros.turnos.length === 2 &&
    filtros.turnos.includes("1º TURNO") &&
    filtros.turnos.includes("2º TURNO");

  const aplicar1Report = () => {
    if (!diaMaisRecente) return;
    setPeriodo("diario");
    setFiltros((p) => ({ ...p, datas: [diaMaisRecente], turnos: ["1º TURNO"] }));
  };
  const aplicar2Report = () => {
    if (!diaMaisRecente) return;
    setPeriodo("diario");
    setFiltros((p) => ({ ...p, datas: [diaMaisRecente], turnos: ["1º TURNO", "2º TURNO"] }));
  };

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
        <Painel titulo="Resultado Geral por Operação" className="min-h-[420px] lg:h-[760px]" bodyClassName="p-4">
          <div className="flex h-full flex-col gap-3 lg:flex-row">
            {periodo === "diario" && (
              <div className="flex flex-row gap-2 lg:w-24 lg:flex-col shrink-0">
                <button
                  type="button"
                  disabled={!diaMaisRecente}
                  onClick={aplicar1Report}
                  className={`flex flex-1 items-center justify-center rounded-xl px-2 py-2 text-[11px] font-extrabold uppercase transition-all active:scale-95 lg:flex-none lg:py-3 ${
                    ativo1
                      ? "bg-dhl-green text-white"
                      : "bg-dhl-red text-dhl-cream hover:-translate-y-0.5 hover:shadow-md"
                  } disabled:opacity-40`}
                >
                  1 Report
                </button>
                <button
                  type="button"
                  disabled={!diaMaisRecente}
                  onClick={aplicar2Report}
                  className={`flex flex-1 items-center justify-center rounded-xl px-2 py-2 text-[11px] font-extrabold uppercase transition-all active:scale-95 lg:flex-none lg:py-3 ${
                    ativo2
                      ? "bg-dhl-green text-white"
                      : "bg-dhl-red text-dhl-cream hover:-translate-y-0.5 hover:shadow-md"
                  } disabled:opacity-40`}
                >
                  2 Report
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1">
              <Ranking dados={ranking} selecionadas={filtros.filiais} onToggle={toggleFilial} />
            </div>
          </div>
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
          <Painel key={t} titulo={`Resultado por Operação — ${t}`} className="h-[230px]">
            <BarrasVerticais
              dados={porFilialNoTurno(rows, t, comDados)}
              selecionadas={filtros.filiais}
              onToggle={toggleFilial}
            />
          </Painel>
        ))}

        {!turnos.length && (
          <Painel titulo="Resultado por Operação no Turno" className="h-[230px]">
            <p className="py-6 text-center text-[11px] font-semibold text-neutral-600">
              Sem dados de turno para os filtros selecionados
            </p>
          </Painel>
        )}
      </div>
    </div>
  );
}
