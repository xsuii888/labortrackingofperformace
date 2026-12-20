import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LockKeyhole, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Layout, LogoDHL } from "@/components/farol/Layout";
import { PainelBaseAdm } from "@/components/farol/PainelBaseAdm";
import { TelegramReport } from "@/components/farol/TelegramReport";
import { ReportDiario } from "@/components/farol/ReportDiario";
import { ReportOfensores } from "@/components/farol/ReportOfensores";
import { AprovacoesAdm } from "@/components/farol/AprovacoesAdm";
import { AbonosAdm } from "@/components/farol/AbonosAdm";
import { JobCodeSummary } from "@/components/farol/JobCodeSummary";
import { TopicosAdm } from "@/components/farol/TopicosAdm";
import { ProcessLog } from "@/components/farol/ProcessLog";
import { ProcessLogFiliais } from "@/components/farol/ProcessLogFiliais";
import { SetoresHubAdm } from "@/components/farol/SetoresHubAdm";
import { BASES } from "@/lib/adm-import";
import { entrarAdm, sairAdm, verificarSessaoAdm } from "@/lib/acesso.functions";

export const Route = createFileRoute("/adm")({
  head: () => ({
    meta: [
      { title: "ADM · Importação de Bases | Operação DHL" },
      { name: "description", content: "Central administrativa de importações, aprovações e reports da operação DHL." },
      { property: "og:title", content: "ADM · Importação de Bases | Operação DHL" },
      { property: "og:description", content: "Central administrativa de bases e reports da operação DHL." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Adm,
});

function Adm() {
  const qc = useQueryClient();
  const verificar = useServerFn(verificarSessaoAdm);
  const entrar = useServerFn(entrarAdm);
  const encerrar = useServerFn(sairAdm);
  const [pin, setPin] = useState("");
  const [enviando, setEnviando] = useState(false);
  const sessao = useQuery({ queryKey: ["sessao-adm"], queryFn: () => verificar(), retry: false });

  async function autenticar(evento: React.FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    try {
      await entrar({ data: { pin } });
      setPin("");
      await qc.invalidateQueries({ queryKey: ["sessao-adm"] });
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível entrar no ADM.");
    } finally {
      setEnviando(false);
    }
  }

  if (sessao.isLoading) {
    return <main className="flex min-h-screen items-center justify-center bg-dhl-yellow text-dhl-red"><Loader2 className="size-7 animate-spin" /></main>;
  }

  if (!sessao.data?.autorizado) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dhl-yellow p-4">
        <section className="relative z-10 w-full max-w-sm rounded-2xl border border-dhl-red/30 bg-dhl-cream p-6 text-center shadow-lg">
          <LogoDHL className="text-4xl" />
          <LockKeyhole className="mx-auto my-3 size-8 text-dhl-red" />
          <h1 className="text-lg font-extrabold text-dhl-red uppercase">Acesso ao ADM</h1>
          <p className="mt-2 text-sm text-neutral-600">Informe o PIN administrativo.</p>
          <form onSubmit={autenticar} className="mt-4 space-y-3">
            <Input aria-label="PIN administrativo" type="password" inputMode="numeric" autoComplete="off" required value={pin} onChange={(e) => setPin(e.target.value)} className="bg-white text-center text-lg" />
            <Button type="submit" disabled={enviando} className="w-full">
              {enviando ? <Loader2 className="animate-spin" /> : <LockKeyhole />} Entrar no ADM
            </Button>
          </form>
        </section>
      </main>
    );
  }

  const abas = [
    { id: "aprovacoes", titulo: "Aprovações" },
    ...BASES.map((b) => ({ id: b.id, titulo: b.titulo })),
    { id: "reports", titulo: "Reports" },
    { id: "abonos", titulo: "Abonos" },
    { id: "topicos", titulo: "Tópicos" },
    { id: "jobsummary", titulo: "Job Code Summary" },
    { id: "processlog", titulo: "Process log" },
    { id: "processlogfiliais", titulo: "Códigos filiais" },
    { id: "hubsetores", titulo: "Setores HUB" },
  ];

  return (
    <Layout titulo="ADM · Importações" comFiltros={false}>
      <div className="mb-2 flex justify-end">
        <Button variant="outline" size="sm" onClick={async () => { await encerrar(); qc.clear(); window.location.reload(); }}><LogOut /> Sair do ADM</Button>
      </div>
      <Tabs defaultValue="aprovacoes" className="gap-3">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-2xl border border-dhl-red/30 bg-dhl-cream p-1.5">
          {abas.map((b) => <TabsTrigger key={b.id} value={b.id} className="rounded-xl px-3 py-1.5 text-[11px] font-bold text-dhl-red uppercase transition-all data-[state=active]:bg-dhl-red data-[state=active]:text-dhl-cream data-[state=active]:shadow">{b.titulo}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="aprovacoes" className="mt-0"><AprovacoesAdm /></TabsContent>
        <TabsContent value="abonos" className="mt-0"><AbonosAdm /></TabsContent>
        <TabsContent value="topicos" className="mt-0"><TopicosAdm /></TabsContent>
        <TabsContent value="jobsummary" className="mt-0"><JobCodeSummary /></TabsContent>
        <TabsContent value="processlog" className="mt-0"><ProcessLog /></TabsContent>
        <TabsContent value="processlogfiliais" className="mt-0"><ProcessLogFiliais /></TabsContent>
        <TabsContent value="hubsetores" className="mt-0"><SetoresHubAdm /></TabsContent>
        {BASES.map((b) => <TabsContent key={b.id} value={b.id} className="mt-0"><PainelBaseAdm base={b.id} /></TabsContent>)}
        <TabsContent value="reports" className="mt-0">
          <div className="flex flex-col gap-3 md:flex-row md:items-start">
            <div className="w-full max-w-sm"><TelegramReport /></div>
            <div className="w-full max-w-md"><ReportDiario /></div>
            <div className="w-full max-w-md"><ReportOfensores /></div>
          </div>
        </TabsContent>
      </Tabs>
    </Layout>
  );
}