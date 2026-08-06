import { createFileRoute } from "@tanstack/react-router";
import { LineChart } from "lucide-react";
import { Layout, Painel } from "@/components/farol/Layout";

export const Route = createFileRoute("/pdpc")({
  head: () => ({
    meta: [
      { title: "PD / PC | Operação DHL" },
      {
        name: "description",
        content: "Módulo de produtividade e performance (PD/PC) da operação DHL — em construção.",
      },
      { property: "og:title", content: "PD / PC | Operação DHL" },
      {
        property: "og:description",
        content: "Indicadores de produtividade e performance da operação DHL.",
      },
    ],
  }),
  component: PdPc,
});

function PdPc() {
  return (
    <Layout titulo="PD / PC" comFiltros={false}>
      <Painel titulo="Produtividade e Performance">
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <LineChart className="size-12 text-dhl-red" />
          <p className="text-sm font-bold text-dhl-red uppercase">Módulo em construção</p>
          <p className="max-w-md text-xs font-semibold text-neutral-700">
            Assim que as bases de PD/PC forem definidas, os indicadores aparecerão aqui com o mesmo
            padrão visual do Farol.
          </p>
        </div>
      </Painel>
    </Layout>
  );
}
