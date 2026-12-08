import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/farol/Layout";
import { DashboardFarol } from "@/components/farol/DashboardFarol";
import { TabelaColaboradores } from "@/components/farol/TabelaColaboradores";
import { TabelaColaboradoresPeriodo } from "@/components/farol/TabelaColaboradoresPeriodo";
import { PeriodoNav, PeriodoProvider, usePeriodo } from "@/components/farol/PeriodoTabs";
import { BotoesReport } from "@/components/farol/BotoesReport";
import { Ofensores } from "@/components/farol/Ofensores";
import { Engajados } from "@/components/farol/Engajados";
import { DecoracaoFarol } from "@/components/natal/DecoracaoFarol";

export const Route = createFileRoute("/farol")({
  head: () => ({
    meta: [
      { title: "Farol de Lançamentos Diário | Operação DHL" },
      {
        name: "description",
        content:
          "Aderência dos lançamentos ISTART, PAUSA, LUNCH e IEND por filial, região e turno, com detalhamento por colaborador.",
      },
      { property: "og:title", content: "Farol de Lançamentos Diário | Operação DHL" },
      {
        property: "og:description",
        content:
          "Painel diário de aderência com ranking de filiais e detalhamento completo por colaborador.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Farol,
});

function Farol() {
  return (
    <PeriodoProvider>
      <DecoracaoFarol>
      <Layout titulo="Farol de Lançamentos">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-3">
          <div className="mb-2 flex w-full shrink-0 flex-col gap-2 lg:mb-0 lg:w-[170px]">
            <PeriodoNav />
            <BotoesReport />
            <Ofensores />
            <Engajados />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <DashboardFarol />
            <Colaboradores />
          </div>
        </div>
      </Layout>
      </DecoracaoFarol>
    </PeriodoProvider>
  );
}

/** Diário mostra a base detalhada; semanal e mensal mostram a evolução por período. */
function Colaboradores() {
  const { periodo } = usePeriodo();
  return periodo === "diario" ? <TabelaColaboradores /> : <TabelaColaboradoresPeriodo />;
}
