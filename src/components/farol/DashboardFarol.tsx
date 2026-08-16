import { useMemo } from "react";
import { Donut } from "@/components/farol/Donut";
import { Painel } from "@/components/farol/Layout";
import {
  AderenciaTurno,
  BarrasRealizadoPendente,
  Indicadores,
  Ranking,
} from "@/components/farol/Graficos";
import {
  ATIVIDADES,
  calcAderencia,
  fmtPct,
  fmtTempo,
  porFilial,
  porTurno,
  rankingFiliais,
} from "@/lib/farol";
import { useFarol, useFiltros } from "@/lib/farol-data";

/** Altura dos cards do topo. */
const TOPO = "h-[300px]";
/** Altura de cada card empilhado de Realizado x Pendente. */
const EMPILHADO = "h-[236px]";

/** Painéis de aderência do Farol (rosca, indicadores, ranking, pendências e turnos). */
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
  const turnos = useMemo(() => porTurno(escopo), [escopo]);

  if (isLoading)
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={`${TOPO} animate-pulse rounded-2xl border border-dhl-red/20 bg-dhl-cream/60`}
          />
        ))}
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      {/* Topo: indicador circular e indicadores numéricos */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Painel titulo="Padronização dos Lançamentos" className={TOPO}>
          <Donut realizado={geral} />
        </Painel>
        <Painel titulo="Aderência por Lançamento" className={TOPO}>
          <Indicadores
            itens={ATIVIDADES.map((a) => ({ label: a, valor: fmtPct(ader[a].pct), pct: ader[a].pct }))}
          />
        </Painel>
        <Painel titulo="Tempo Médio por Lançamento" className={TOPO}>
          <Indicadores itens={ATIVIDADES.map((a) => ({ label: a, valor: fmtTempo(ader[a].tempo) }))} />
        </Painel>
      </div>

      {/* Ranking (painel principal à esquerda) x Realizado x Pendente empilhados */}
      <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[1.15fr_1fr]">
        <Painel
          titulo="Ranking das Melhores Filiais"
          className="min-h-[520px] lg:h-[748px]"
          bodyClassName="p-4"
        >
          <Ranking dados={ranking} selecionadas={filtros.filiais} onToggle={toggleFilial} />
        </Painel>

        <div className="flex flex-col gap-3">
          {(["ISTART", "LUNCH", "IEND"] as const).map((a) => (
            <Painel key={a} titulo={`Realizado x Pendente (${a})`} className={EMPILHADO}>
              <BarrasRealizadoPendente
                dados={porFilial(rows, a, comDados)}
                selecionadas={filtros.filiais}
                onToggle={toggleFilial}
              />
            </Painel>
          ))}
        </div>
      </div>

      {/* Aderência por turno */}
      <Painel titulo="Aderência por Turno" bodyClassName="p-4">
        <AderenciaTurno dados={turnos} />
      </Painel>
    </div>
  );
}
