import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/farol/Layout";
import { DashboardFarol } from "@/components/farol/DashboardFarol";
import { TabelaColaboradores } from "@/components/farol/TabelaColaboradores";
import { PeriodoTabs } from "@/components/farol/PeriodoTabs";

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
    ],
  }),
  component: Farol,
});

function Farol() {
  return (
    <Layout titulo="Farol de Lançamentos">
      <div className="flex flex-col gap-3">
        <PeriodoTabs />
        <DashboardFarol />
        <TabelaColaboradores />
      </div>
    </Layout>
  );
}
