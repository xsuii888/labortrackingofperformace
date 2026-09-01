import { createFileRoute } from "@tanstack/react-router";
import { DashboardCultura } from "@/components/cultura/DashboardCultura";

export const Route = createFileRoute("/pdpc")({
  validateSearch: (search: Record<string, unknown>) => ({
    base: search['base'] === "PC" ? ("PC" as const) : ("PD" as const),
  }),
  head: () => ({
    meta: [
      { title: "PD Formal | Farol de Cultura DHL" },
      {
        name: "description",
        content:
          "Dashboard de aderência dos PDs e Process Confirmation da operação DHL, com ranking de operações, aderência semanal e histórico anual.",
      },
      { property: "og:title", content: "PD Formal | Farol de Cultura DHL" },
      {
        property: "og:description",
        content: "Acompanhe a aderência dos PDs por operação, gestor, turno e semana.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PdPc,
});

function PdPc() {
  const { base } = Route.useSearch();
  return <DashboardCultura base={base} />;
}
