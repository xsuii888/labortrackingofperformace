import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { Painel } from "@/components/farol/Layout";
import { BarrasVerticais, Ranking } from "@/components/farol/Graficos";
import {
  ATIVIDADES,
  aplicaFiltros,
  calcAderencia,
  filiaisComDados,
  fmtTempo,
  linhasNoPainel,
  porFilialNoTurno,
  rankingFiliais,
  turnosDisponiveis,
  type ColabRow,
  type Filtros,
} from "@/lib/farol";
import { useFarol, useFiltros } from "@/lib/farol-data";
import { indicadoresLancamentos } from "@/lib/indicadores-lancamentos";
import { IndicadoresRosca } from "@/components/farol/IndicadoresRosca";
import { HorasJob } from "@/components/farol/HorasJob";

/** Painéis de aderência do Farol, no mesmo arranjo do BI original. */
export function DashboardFarol() {
  const { rows, todas, comDados, isLoading } = useFarol();
  const { filtros, toggleFilial, setFiltros } = useFiltros();

  return <DashboardFarolDados rows={rows} todas={todas} comDados={comDados} isLoading={isLoading} filtros={filtros} toggleFilial={toggleFilial} setFiltros={setFiltros} />;
}

/** Reutiliza os mesmos gráficos e cálculos para a captura do report diário. */
export function DashboardFarolDados({ rows, todas, comDados, isLoading, filtros, toggleFilial, setFiltros }: {
  rows: ColabRow[];
  todas: ColabRow[];
  comDados: Set<string>;
  isLoading: boolean;
  filtros: Filtros;
  toggleFilial: (filial: string) => void;
  setFiltros: (atualizar: (filtros: Filtros) => Filtros) => void;
}) {

  // Clicar numa filial já selecionada a desmarca; com todas ativas, o clique
  // isola a filial escolhida; com seleção parcial, o clique adiciona.
  const totalFiliais = useMemo(
    () => new Set(todas.map((r) => r.filial).filter(Boolean)).size,
    [todas],
  );
  const clicarFilial = (f: string) => {
    if (filtros.incluirHubPrincipal && filtros.hubLr) {
      setFiltros((p) => ({ ...p, setoresHub: p.setoresHub?.includes(f)
        ? p.setoresHub.filter((s) => s !== f) : [...(p.setoresHub ?? []), f] }));
      return;
    }
    if (filtros.filiais.includes(f)) return toggleFilial(f);
    const todasAtivas = !filtros.filiais.length || filtros.filiais.length >= totalFiliais;
    if (todasAtivas) setFiltros((p) => ({ ...p, filiais: [f] }));
    else toggleFilial(f);
  };

  const escopo = useMemo(() => rows.filter((r) => comDados.has(r.filial)), [rows, comDados]);

  const ader = useMemo(() => calcAderencia(escopo), [escopo]);
  const indicadores = useMemo(() => indicadoresLancamentos(escopo), [escopo]);

  // Resultado geral = média da aderência das filiais (não soma de lançamentos).
  const geral = useMemo(() => {
    const linhas = linhasNoPainel(escopo, filtros);
    const porFilial = rankingFiliais(linhas, filiaisComDados(linhas));
    if (!porFilial.length) return 0;
    return porFilial.reduce((s, f) => s + f.pct, 0) / porFilial.length;
  }, [escopo, filtros]);

  // Gráficos mantêm todas as filiais visíveis, apenas realçando as selecionadas.
  const escopoGraficos = useMemo(() => {
    const semFilial = { ...filtros, filiais: [], setoresHub: [] };
    return linhasNoPainel(aplicaFiltros(todas, semFilial), filtros);
  }, [todas, filtros]);

  const comDadosGraficos = useMemo(() => filiaisComDados(escopoGraficos), [escopoGraficos]);

  const ranking = useMemo(() => rankingFiliais(escopoGraficos, comDadosGraficos), [escopoGraficos, comDadosGraficos]);
  const turnos = useMemo(() => turnosDisponiveis(escopoGraficos, comDadosGraficos), [escopoGraficos, comDadosGraficos]);
  const selecionadas = filtros.incluirHubPrincipal && filtros.hubLr ? filtros.setoresHub ?? [] : filtros.filiais;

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
          <div className="grid h-full grid-cols-[96px_minmax(0,1fr)] items-center gap-3">
            <Donut realizado={geral} tamanho="sm" />
            <IndicadoresRosca dados={indicadores.geral} />
          </div>
        </Painel>
        <Painel
          titulo="Resultado Geral por Operação"
          className="min-h-[360px] flex-1"
          bodyClassName="p-2"
        >
          <Ranking dados={ranking} selecionadas={selecionadas} onToggle={clicarFilial} />
        </Painel>
      </div>

      {/* Coluna direita */}
      <div className="flex min-w-0 flex-col gap-2">
        <Painel titulo="Resultado Geral por Lançamento" bodyClassName="p-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
            {ATIVIDADES.map((a) => (
              <div
                key={a}
                className="flex flex-col overflow-hidden rounded-xl border border-dhl-red/30 bg-white"
              >
                <div className="bg-dhl-red py-1 text-center text-[10px] font-bold text-dhl-cream uppercase">
                  {a}
                </div>
                <div className="grid flex-1 grid-cols-[96px_minmax(0,1fr)] items-center gap-2 p-2">
                  <Donut realizado={ader[a].pct} tamanho="sm" />
                  <IndicadoresRosca dados={indicadores.atividades[a]} />
                </div>
              </div>
            ))}
            <HorasJob rows={escopo} />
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


        {turnos.map((t) => (
          <Painel key={t} titulo={`Resultado por Operação — ${t}`} className="h-[200px]" bodyClassName="overflow-x-auto p-2">
            <BarrasVerticais
              dados={porFilialNoTurno(escopoGraficos, t, comDadosGraficos)}
              selecionadas={selecionadas}
              onToggle={clicarFilial}
            />
          </Painel>
        ))}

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
