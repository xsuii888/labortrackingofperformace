import { useCallback, useEffect, useMemo, useState } from "react";
import { toJpeg } from "html-to-image";
import { ImagePlus, Send } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FILIAIS_HUB_LR,
  REGIOES,
  aplicaFiltros,
  ehHubLr,
  siglaFilial,
  type ColabRow,
} from "@/lib/farol";
import { useFarol, useFiltros } from "@/lib/farol-data";
import { gerarTextoReport } from "@/lib/report-text";
import { enviarReportTelegram } from "@/lib/telegram.functions";
import { Checkbox } from "@/components/ui/checkbox";
import { ReportCaptura } from "@/components/farol/ReportCaptura";

type TipoReport = "primeiro" | "segundo";
type ReportPronto = { imageDataUrl: string; caption: string };

function ReportDaFilial({
  chave,
  filial,
  gestor,
  tipo,
  linhas,
  turnosFixos,
  onPronto,
}: {
  chave: string;
  filial: string;
  gestor?: string | undefined;
  tipo: TipoReport;
  linhas: ColabRow[];
  turnosFixos?: string[] | undefined;
  onPronto: (chave: string, report: ReportPronto | null) => void;
}) {
  const [preparandoCaptura, setPreparandoCaptura] = useState(true);
  const [imagemFinal, setImagemFinal] = useState<string | null>(null);
  const [falhaCaptura, setFalhaCaptura] = useState(false);
  const texto = useMemo(() => {
    const base = gerarTextoReport(filial, tipo, linhas, turnosFixos);
    return gestor ? `GESTOR: ${gestor}\n\n${base}` : base;
  }, [filial, gestor, linhas, tipo, turnosFixos]);
  const captureId = useMemo(
    () => `report-automatico-${tipo}-${chave.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    [chave, tipo],
  );
  const linhasCaptura = useMemo(() => {
    const turnos = turnosFixos ?? (tipo === "primeiro" ? ["1º TURNO"] : ["1º TURNO", "2º TURNO"]);
    return turnos.flatMap((turno) => linhas.filter((linha) => linha.turno === turno));
  }, [linhas, tipo, turnosFixos]);

  useEffect(() => {
    let cancelado = false;
    setPreparandoCaptura(true);
    setImagemFinal(null);
    setFalhaCaptura(false);
    const capturar = async () => {
      await document.fonts?.ready;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const elemento = document.getElementById(captureId);
      if (!elemento || cancelado) return;
      const pixelRatio = Math.min(1.5, Math.max(0.75, 24000 / Math.max(elemento.scrollHeight, 1)));
      const url = await toJpeg(elemento, {
        cacheBust: true,
        quality: 0.94,
        pixelRatio,
        width: elemento.scrollWidth,
        height: elemento.scrollHeight,
      });
      if (!cancelado) setImagemFinal(url);
    };
    capturar()
      .catch(() => {
        if (!cancelado) {
          setFalhaCaptura(true);
          toast.error(`Não foi possível capturar o report de ${siglaFilial(filial)}.`);
        }
      })
      .finally(() => {
        if (!cancelado) setPreparandoCaptura(false);
      });
    return () => {
      cancelado = true;
    };
  }, [captureId, filial, linhasCaptura]);

  useEffect(() => {
    onPronto(chave, imagemFinal && texto ? { imageDataUrl: imagemFinal, caption: texto } : null);
    return () => onPronto(chave, null);
  }, [chave, imagemFinal, onPronto, texto]);

  return (
    <section className="min-w-0 rounded-lg border border-dhl-red/30 bg-background p-3">
      <div aria-hidden="true" className="pointer-events-none fixed top-0 -left-[20000px]">
        <ReportCaptura rows={linhasCaptura} id={captureId} />
      </div>
      <h3 className="mb-3 text-sm font-extrabold text-dhl-red uppercase">
        Filial {siglaFilial(filial)}
        {gestor ? ` - ${gestor}` : ""}
      </h3>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <pre className="max-h-64 overflow-auto rounded-lg border border-dhl-red/20 bg-dhl-cream p-3 text-xs leading-relaxed font-semibold whitespace-pre-wrap text-foreground">
          {texto}
        </pre>
        <div className="min-w-0">
          <h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold text-dhl-red uppercase">
            <ImagePlus className="size-4" /> Prévia do report
          </h4>
          {imagemFinal ? (
            <img
              src={imagemFinal}
              alt={`Prévia do report da filial ${siglaFilial(filial)}`}
              className="mx-auto max-h-[48vh] max-w-full object-contain"
            />
          ) : (
            <div
              role="status"
              className="flex min-h-40 items-center justify-center text-center text-xs font-semibold text-muted-foreground"
            >
              {preparandoCaptura
                ? "Preparando report…"
                : falhaCaptura
                  ? "Não foi possível preparar a imagem."
                  : "Sem imagem disponível."}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function TelegramReport() {
  const { filtros } = useFiltros();
  const { todas } = useFarol();
  const enviar = useServerFn(enviarReportTelegram);
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<TipoReport>("primeiro");
  const [regioes, setRegioes] = useState<string[]>([]);
  const [prontos, setProntos] = useState<Record<string, ReportPronto>>({});
  const [enviando, setEnviando] = useState(false);

  const filiaisDisponiveis = useMemo(() => {
    const porSigla = new Map<string, string>();
    todas.forEach((linha) => {
      const sigla = siglaFilial(linha.filial);
      if (sigla && !porSigla.has(sigla)) porSigla.set(sigla, linha.filial);
    });
    return porSigla;
  }, [todas]);
  const filiaisSelecionadas = useMemo(
    () =>
      Object.entries({ ...REGIOES, "HUB/LR": FILIAIS_HUB_LR }).flatMap(([regiao, siglas]) =>
        regioes.includes(regiao)
          ? siglas
              .map((sigla) => filiaisDisponiveis.get(sigla))
              .filter((filial): filial is string => Boolean(filial))
          : [],
      ),
    [filiaisDisponiveis, regioes],
  );
  const linhasPorFilial = useMemo(() => {
    const resultado = new Map<string, ColabRow[]>();
    filiaisSelecionadas.forEach((filial) => {
      resultado.set(
        filial,
        aplicaFiltros(todas, {
          ...filtros,
          regioes: [],
          filiais: [filial],
          turnos: [],
          hubLr: ehHubLr(filial),
        }),
      );
    });
    return resultado;
  }, [filiaisSelecionadas, filtros, todas]);
  const unidades = useMemo(() => {
    // HUB: cada report mostra só o turno do próprio report (1º ou 2º).
    const turnos = tipo === "primeiro" ? ["1º TURNO"] : ["2º TURNO"];
    return filiaisSelecionadas.flatMap((filial) => {
      const linhas = linhasPorFilial.get(filial) ?? [];
      const sigla = siglaFilial(filial);
      if (sigla !== "HUB")
        return [
          {
            chave: filial,
            filial,
            gestor: undefined as string | undefined,
            linhas,
            turnosFixos: undefined as string[] | undefined,
          },
        ];
      const gestores = [
        ...new Set(
          linhas.filter((l) => turnos.includes(l.turno)).map((l) => l.gestor || "SEM GESTOR"),
        ),
      ].sort((a, b) => a.localeCompare(b));
      return gestores.map((gestor) => ({
        chave: `${filial}::${gestor}`,
        filial,
        gestor,
        linhas: linhas.filter(
          (l) => turnos.includes(l.turno) && (l.gestor || "SEM GESTOR") === gestor,
        ),
        turnosFixos: turnos,
      }));
    });
  }, [filiaisSelecionadas, linhasPorFilial, tipo]);
  const completos = unidades
    .map((u) => ({ filial: u.chave, report: prontos[u.chave] }))
    .filter((item): item is { filial: string; report: ReportPronto } => Boolean(item.report));

  const atualizarPronto = useCallback((filial: string, report: ReportPronto | null) => {
    setProntos((atuais) => {
      if (report) return { ...atuais, [filial]: report };
      if (!(filial in atuais)) return atuais;
      const novos = { ...atuais };
      delete novos[filial];
      return novos;
    });
  }, []);

  const abrir = (novoTipo: TipoReport) => {
    setTipo(novoTipo);
    setRegioes([]);
    setProntos({});
    setAberto(true);
  };

  const enviarReport = async () => {
    if (!completos.length) return;
    setEnviando(true);
    let enviados = 0;
    try {
      for (const { report } of completos) {
        await enviar({ data: report });
        enviados += 1;
      }
      toast.success(
        `${enviados} ${enviados === 1 ? "report enviado" : "reports enviados"} para o Telegram`,
      );
    } catch (error) {
      const detalhe = enviados ? `${enviados} enviado(s) antes da falha. ` : "";
      toast.error(
        `${detalhe}${error instanceof Error ? error.message : "Não foi possível enviar o report."}`,
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <div className="grid grid-cols-2 gap-1">
        <DialogTrigger asChild>
          <Button
            type="button"
            onClick={() => abrir("primeiro")}
            className="h-auto rounded-lg bg-dhl-red px-2 py-2 text-[10px] font-extrabold text-dhl-cream uppercase hover:bg-dhl-red-dark"
          >
            1º Report
          </Button>
        </DialogTrigger>
        <DialogTrigger asChild>
          <Button
            type="button"
            onClick={() => abrir("segundo")}
            className="h-auto rounded-lg bg-dhl-red px-2 py-2 text-[10px] font-extrabold text-dhl-cream uppercase hover:bg-dhl-red-dark"
          >
            2º Report
          </Button>
        </DialogTrigger>
      </div>

      <DialogContent className="max-h-[92vh] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto rounded-lg border-dhl-red/40 bg-dhl-cream p-4 sm:p-5">
        <DialogHeader>
          <DialogTitle className="text-dhl-red uppercase">
            {tipo === "primeiro" ? "1º Report" : "2º Report"}
          </DialogTitle>
          <DialogDescription>Imagem automática do report.</DialogDescription>
        </DialogHeader>

        <fieldset className="rounded-lg border border-dhl-red/30 bg-white p-3">
          <legend className="px-1 text-xs font-extrabold text-dhl-red uppercase">Regiões</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {Object.entries({ ...REGIOES, "HUB/LR": FILIAIS_HUB_LR }).map(([regiao, siglas]) => {
              const quantidade = siglas.filter((sigla) => filiaisDisponiveis.has(sigla)).length;
              return (
                <label
                  key={regiao}
                  className={`flex items-center gap-2 text-xs font-bold ${quantidade ? "cursor-pointer" : "opacity-45"}`}
                >
                  <Checkbox
                    checked={regioes.includes(regiao)}
                    disabled={!quantidade}
                    onCheckedChange={() =>
                      setRegioes((atuais) =>
                        atuais.includes(regiao)
                          ? atuais.filter((item) => item !== regiao)
                          : [...atuais, regiao],
                      )
                    }
                  />
                  {regiao} ({quantidade})
                </label>
              );
            })}
          </div>
        </fieldset>

        {!filiaisSelecionadas.length ? (
          <div className="flex min-h-36 items-center justify-center rounded-lg border border-dashed border-dhl-red/30 bg-white text-center text-sm font-semibold text-muted-foreground">
            Nenhuma região selecionada.
          </div>
        ) : (
          <div className="space-y-4">
            {unidades.map((u) => (
              <ReportDaFilial
                key={`${tipo}-${u.chave}`}
                chave={u.chave}
                filial={u.filial}
                gestor={u.gestor}
                turnosFixos={u.turnosFixos}
                tipo={tipo}
                linhas={u.linhas}
                onPronto={atualizarPronto}
              />
            ))}
          </div>
        )}

        <Button
          type="button"
          disabled={!completos.length || enviando}
          onClick={enviarReport}
          className="w-full bg-dhl-red font-extrabold text-dhl-cream uppercase hover:bg-dhl-red-dark"
        >
          <Send />{" "}
          {enviando
            ? "Enviando..."
            : `Enviar para Telegram${completos.length ? ` (${completos.length})` : ""}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
