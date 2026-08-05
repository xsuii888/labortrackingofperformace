import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Layout, Painel } from "@/components/farol/Layout";
import { Donut } from "@/components/farol/Donut";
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

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Farol de Lançamentos Diário | Operação DHL" },
      {
        name: "description",
        content:
          "Painel diário de aderência dos lançamentos ISTART, PAUSA, LUNCH e IEND por filial, região e turno.",
      },
      { property: "og:title", content: "Farol de Lançamentos Diário | Operação DHL" },
      {
        property: "og:description",
        content: "Painel diário de aderência dos lançamentos ISTART, PAUSA, LUNCH e IEND por filial, região e turno.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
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

  return (
    <Layout titulo="Farol de Lançamentos Diário">
      {isLoading ? (
        <p className="p-6 text-center text-sm font-bold text-dhl-red">Carregando dados…</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <div className="flex flex-col gap-2">
            <Painel titulo="Padronização dos Lançamentos">
              <Donut realizado={geral} />
            </Painel>
            <Painel titulo="Ranking das Melhores Filiais" className="min-h-[300px]">
              <Ranking dados={ranking} selecionadas={filtros.filiais} onToggle={toggleFilial} />
            </Painel>
          </div>

          <div className="flex flex-col gap-2">
            <Painel titulo="Resumo das Filiais (Aderência)">
              <Indicadores
                itens={ATIVIDADES.map((a) => ({ label: a, valor: fmtPct(ader[a].pct) }))}
              />
            </Painel>
            <Painel titulo="Resumo das Filiais (Tempo Médio)">
              <Indicadores
                itens={ATIVIDADES.map((a) => ({ label: a, valor: fmtTempo(ader[a].tempo) }))}
              />
            </Painel>

            {(["ISTART", "LUNCH", "IEND"] as const).map((a) => (
              <Painel key={a} titulo={`Realizado x Pendente (${a})`}>
                <BarrasRealizadoPendente
                  dados={porFilial(rows, a, comDados)}
                  selecionadas={filtros.filiais}
                  onToggle={toggleFilial}
                />
              </Painel>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
