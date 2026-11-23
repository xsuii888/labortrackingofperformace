import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Painel } from "@/components/farol/Layout";
import { TabelaColaboradoresOfensores } from "@/components/farol/Ofensores";
import { useRecortes } from "@/components/farol/PeriodoTabs";
import { useFarolData } from "@/lib/farol-data";
import { siglaFilial } from "@/lib/farol";
import { rankingOfensores } from "@/lib/ofensores";
import { gerarTextoReportOfensores, semanasFechadas, TOP_OFENSORES } from "@/lib/report-ofensores";
import { capturarReport } from "@/lib/report-capture";
import { enviarReportTelegram } from "@/lib/telegram.functions";

/** Report semanal de ofensores de uma filial; padrão na última semana fechada. */
export function ReportOfensores() {
  const enviar = useServerFn(enviarReportTelegram);
  const { semanas } = useRecortes();
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const fechadas = useMemo(() => semanasFechadas(semanas, hoje), [semanas, hoje]);
  const [semanaIni, setSemanaIni] = useState("");
  const semana = fechadas.find((s) => s.ini === semanaIni) ?? fechadas[0];
  const query = useFarolData(semana?.datas ?? []);
  const todas = useMemo(() => query.data ?? [], [query.data]);
  const filiais = useMemo(() => [...new Set(todas.map((r) => r.filial))].sort(), [todas]);
  const [filial, setFilial] = useState("");
  const atual = filial || filiais[0] || "";
  const rows = useMemo(() => todas.filter((r) => r.filial === atual), [todas, atual]);
  const ranking = useMemo(() => rankingOfensores(rows).slice(0, TOP_OFENSORES), [rows]);
  const texto = useMemo(
    () => (semana && atual && rows.length ? gerarTextoReportOfensores(rows, atual, semana, new Date().getHours()) : ""),
    [rows, atual, semana],
  );
  const [imagem, setImagem] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const captureId = "captura-report-ofensores";

  useEffect(() => {
    setImagem(null);
    if (query.isLoading || !rows.length) return;
    let cancelado = false;
    (async () => {
      await document.fonts?.ready;
      await new Promise((r) => setTimeout(r, 400));
      const el = document.getElementById(captureId);
      if (!el || cancelado) return;
      const url = await capturarReport(el);
      if (!cancelado) setImagem(url);
    })().catch(() => !cancelado && toast.error("Não foi possível capturar a tela de ofensores."));
    return () => { cancelado = true; };
  }, [query.isLoading, rows]);

  async function enviarReport() {
    if (!imagem || !texto) return;
    setEnviando(true);
    try {
      await enviar({ data: { imageDataUrl: imagem, caption: texto } });
      toast.success("Report de ofensores enviado ao Telegram.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Painel titulo="Report de ofensores (semana)" bodyClassName="flex flex-col gap-2 p-3">
      <label className="text-xs font-bold text-dhl-red uppercase">
        Semana
        <select aria-label="Semana do report de ofensores" value={semana?.ini ?? ""} onChange={(e) => setSemanaIni(e.target.value)}
          className="mt-1 w-full rounded-md border border-dhl-red/30 bg-white p-1.5 text-sm">
          {!fechadas.length && <option value="">Sem semanas fechadas</option>}
          {fechadas.map((s) => <option key={s.ini} value={s.ini}>Semana {s.numero}</option>)}
        </select>
      </label>
      <label className="text-xs font-bold text-dhl-red uppercase">
        Filial
        <select aria-label="Filial do report de ofensores" value={atual} onChange={(e) => setFilial(e.target.value)}
          className="mt-1 w-full rounded-md border border-dhl-red/30 bg-white p-1.5 text-sm">
          {filiais.map((f) => <option key={f} value={f}>{siglaFilial(f)}</option>)}
        </select>
      </label>
      {query.isLoading ? <Loader2 className="mx-auto size-5 animate-spin text-dhl-red" /> :
        !rows.length ? <p className="text-xs text-neutral-600">Sem dados para essa filial na semana.</p> : (
        <>
          <pre className="max-h-64 overflow-auto rounded-md bg-white p-2 text-[11px] whitespace-pre-wrap">{texto}</pre>
          {imagem ? <img src={imagem} alt="Prévia da tela de ofensores" className="w-full rounded border" /> : <p className="text-xs">Preparando imagem…</p>}
        </>
      )}
      <Button onClick={enviarReport} disabled={!imagem || !texto || enviando}>
        {enviando ? <Loader2 className="animate-spin" /> : <Send />} Enviar report de ofensores
      </Button>
      {rows.length > 0 && semana && (
        <div aria-hidden className="pointer-events-none fixed top-0 -left-[10000px]">
          <div id={captureId} className="flex w-[1100px] flex-col border-2 border-dhl-red bg-dhl-cream">
            <div className="flex items-center gap-2 border-b-4 border-dhl-red bg-dhl-yellow px-5 py-3 text-xl font-black uppercase italic tracking-tight text-dhl-red">
              <TriangleAlert className="size-6" /> Ofensores
              <span className="ml-2 text-xs font-bold not-italic normal-case text-dhl-red-dark">
                {siglaFilial(atual)} · Semana {semana.numero}
              </span>
            </div>
            <div className="p-4"><div className="rounded-md border border-dhl-red/30 bg-background">
              <TabelaColaboradoresOfensores ranking={ranking} />
            </div></div>
          </div>
        </div>
      )}
    </Painel>
  );
}
