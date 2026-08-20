import { createFileRoute } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Layout } from "@/components/farol/Layout";
import { PainelBaseAdm } from "@/components/farol/PainelBaseAdm";
import { ComparacaoBases } from "@/components/farol/ComparacaoBases";
import { PainelAprovacoes } from "@/components/farol/PainelAprovacoes";
import { PainelRemovidos } from "@/components/farol/PainelRemovidos";
import { BASES } from "@/lib/adm-import";

export const Route = createFileRoute("/adm")({
  head: () => ({
    meta: [
      { title: "ADM · Importação de Bases | Operação DHL" },
      {
        name: "description",
        content:
          "Central de importação das bases User Maintenance, Report Summary, ABS Head Count e ABS Ausência, com histórico e validação automática.",
      },
      { property: "og:title", content: "ADM · Importação de Bases | Operação DHL" },
      {
        property: "og:description",
        content:
          "Envio de planilhas Excel e CSV com detecção automática de formato, validação de colunas e histórico de importações.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Adm,
});

function Adm() {
  const abas = [
    ...BASES.map((b) => ({ id: b.id, titulo: b.titulo })),
    { id: "comparacao", titulo: "Comparação" },
    { id: "aprovacoes", titulo: "Aprovações" },
    { id: "removidos", titulo: "Removidos" },
  ];

  return (
    <Layout titulo="ADM · Importações" comFiltros={false}>
      <Tabs defaultValue={BASES[0]!.id} className="gap-3">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-2xl border border-dhl-red/30 bg-dhl-cream p-1.5">
          {abas.map((b) => (
            <TabsTrigger
              key={b.id}
              value={b.id}
              className="rounded-xl px-3 py-1.5 text-[11px] font-bold text-dhl-red uppercase transition-all data-[state=active]:bg-dhl-red data-[state=active]:text-dhl-cream data-[state=active]:shadow"
            >
              {b.titulo}
            </TabsTrigger>
          ))}
        </TabsList>
        {BASES.map((b) => (
          <TabsContent key={b.id} value={b.id} className="mt-0">
            <PainelBaseAdm base={b.id} />
          </TabsContent>
        ))}
        <TabsContent value="comparacao" className="mt-0">
          <ComparacaoBases />
        </TabsContent>
        <TabsContent value="aprovacoes" className="mt-0">
          <PainelAprovacoes />
        </TabsContent>
        <TabsContent value="removidos" className="mt-0">
          <PainelRemovidos />
        </TabsContent>
      </Tabs>
    </Layout>
  );
}
