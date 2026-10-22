import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Painel } from "@/components/farol/Layout";
import { DashboardFarolDados } from "@/components/farol/DashboardFarol";
import { FILTROS_PADRAO, REGIOES, aplicaFiltros, filiaisComDados, type Filtros } from "@/lib/farol";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";
import { diaAnterior, gerarTextoReportDiario } from "@/lib/report-diario";
import { capturarReport } from "@/lib/report-capture";
import { enviarReportTelegram } from "@/lib/telegram.functions";

/** Resumo regional de um dia: texto calculado + imagem dos gráficos (sem colaboradores). */
export function ReportDiario() {
  const enviar = useServerFn(enviarReportTelegram);
  const { data: datas } = useDatasDisponiveis();
  const [dia, setDia] = useState(() => diaAnterior());
  const [regiao, setRegiao] = useState("SUL");
  const [imagem, setImagem] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const query = useFarolData(dia ? [dia] : []);

  const filtros = useMemo<Filtros>(
    () => ({ ...FILTROS_PADRAO([dia]), regioes: [regiao] }),
    [dia, regiao],
  );
  const todas = useMemo(() => query.data ?? [], [query.data]);
  const rows = useMemo(() => aplicaFiltros(todas, filtros), [todas, filtros]);
  const comDados = useMemo(() => filiaisComDados(rows), [rows]);
  const texto = useMemo(
    () => (rows.length ? gerarTextoReportDiario(dia, regiao, rows) : ""),
    [dia, regiao, rows],
  );
  const captureId = "captura-report-diario";

  useEffect(() => {
    setImagem(null);
    if (query.isLoading || !rows.length) return;
    let cancelado = false;
    (async () => {
      await document.fonts?.ready;
      await new Promise((r) => setTimeout(r, 400));
      const el = document.getElementById(captureId);
      if (!el || cancelado) return;
      const url = await toJpeg(el, {
        cacheBust: true,
        quality: 0.94,
        pixelRatio: 1.5,
        backgroundColor: "#ffffff",
        width: el.scrollWidth,
        height: el.scrollHeight,
      });
      if (!cancelado) setImagem(url);
    })().catch(() => !cancelado && toast.error("Não foi possível capturar os gráficos."));
    return () => {
      cancelado = true;
    };
  }, [query.isLoading, rows]);

  async function enviarReport() {
    if (!imagem || !texto) return;
    setEnviando(true);
    try {
      await enviar({ data: { imageDataUrl: imagem, caption: texto } });
      toast.success("Report do dia enviado ao Telegram.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Painel titulo="Report do dia (regional)" bodyClassName="flex flex-col gap-2 p-3">
      <label className="text-xs font-bold text-dhl-red uppercase">
        Dia
        <select
          aria-label="Dia do report"
          value={dia}
          onChange={(e) => setDia(e.target.value)}
          className="mt-1 w-full rounded-md border border-dhl-red/30 bg-white p-1.5 text-sm"
        >
          {!datas?.includes(dia) && (
            <option value={dia}>{dia.split("-").reverse().join("/")}</option>
          )}
          {datas?.map((d) => (
            <option key={d} value={d}>
              {d.split("-").reverse().join("/")}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        {Object.keys(REGIOES).map((r) => (
          <label key={r} className="flex items-center gap-1 text-xs font-bold">
            <input
              type="radio"
              name="regiao-diario"
              checked={regiao === r}
              onChange={() => setRegiao(r)}
            />{" "}
            {r}
          </label>
        ))}
      </div>
      {query.isLoading ? (
        <Loader2 className="mx-auto size-5 animate-spin text-dhl-red" />
      ) : !rows.length ? (
        <p className="text-xs text-neutral-600">Sem dados para esse dia e regional.</p>
      ) : (
        <>
          <pre className="max-h-64 overflow-auto rounded-md bg-white p-2 text-[11px] whitespace-pre-wrap">
            {texto}
          </pre>
          {imagem ? (
            <img
              src={imagem}
              alt="Prévia dos gráficos do report"
              className="w-full rounded border"
            />
          ) : (
            <p className="text-xs">Preparando imagem…</p>
          )}
        </>
      )}
      <Button onClick={enviarReport} disabled={!imagem || !texto || enviando}>
        {enviando ? <Loader2 className="animate-spin" /> : <Send />} Enviar report do dia
      </Button>
      {rows.length > 0 && (
        <div aria-hidden className="pointer-events-none fixed top-0 -left-[10000px]">
          <div id={captureId} className="w-[1200px] bg-dhl-yellow p-3">
            <DashboardFarolDados
              rows={rows}
              todas={todas}
              comDados={comDados}
              isLoading={false}
              filtros={filtros}
              toggleFilial={() => {}}
              setFiltros={() => {}}
            />
          </div>
        </div>
      )}
    </Painel>
  );
}
