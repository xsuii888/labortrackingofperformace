import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent } from "react";
import { toJpeg } from "html-to-image";
import { ClipboardPaste, ImagePlus, Send, X } from "lucide-react";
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
import { TabelaColaboradoresCaptura } from "@/components/farol/TabelaColaboradores";

type TipoReport = "primeiro" | "segundo";
type Print = { file?: File; url: string; automatico?: boolean };
type ReportPronto = { imageDataUrl: string; caption: string };

function carregarImagem(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

async function mesclarImagens(prints: [Print, Print]) {
  const [imagemAutomatica, segundoPrint]: [HTMLImageElement, HTMLImageElement] = await Promise.all([
    carregarImagem(prints[0].url),
    carregarImagem(prints[1].url),
  ]);
  const targetWidth = Math.max(1, imagemAutomatica.naturalWidth);
  const targetHeight = Math.max(1, imagemAutomatica.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a imagem final.");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagemAutomatica, 0, 0, targetWidth, targetHeight);
  ctx.drawImage(segundoPrint, 0, targetHeight, targetWidth, targetHeight);
  return canvas.toDataURL("image/jpeg", 0.9);
}

function PrintSlot({
  filial,
  numero,
  print,
  ativo,
  onAtivar,
  onRemover,
  automatico = false,
  preparando = false,
}: {
  filial: string;
  numero: number;
  print: Print | null;
  ativo: boolean;
  onAtivar: () => void;
  onRemover: () => void;
  automatico?: boolean;
  preparando?: boolean;
}) {
  return (
    <div
      role="button"
      tabIndex={automatico ? -1 : 0}
      aria-label={automatico ? `${filial} - base automática` : `${filial} - colar print ${numero}`}
      onClick={automatico ? undefined : onAtivar}
      onFocus={automatico ? undefined : onAtivar}
      className={`relative flex min-h-28 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed p-2 text-center transition-colors ${
        ativo ? "border-dhl-red bg-dhl-yellow/30" : "border-dhl-red/35 bg-dhl-cream"
      }`}
    >
      {print ? (
        <>
          <img
            src={print.url}
            alt={`Print ${numero} do report`}
            className="max-h-44 max-w-full object-contain"
          />
          {!automatico && (
            <Button
              type="button"
              size="icon"
              variant="destructive"
              aria-label={`Remover print ${numero}`}
              onClick={(event) => {
                event.stopPropagation();
                onRemover();
              }}
              className="absolute right-2 top-2 size-7"
            >
              <X />
            </Button>
          )}
          {automatico && (
            <span className="absolute bottom-2 left-2 rounded bg-dhl-red px-2 py-1 text-[9px] font-extrabold text-dhl-cream uppercase">
              Base automática
            </span>
          )}
        </>
      ) : (
        <span className="flex flex-col items-center gap-2 text-dhl-red">
          {automatico ? <ImagePlus className="size-6" /> : <ClipboardPaste className="size-6" />}
          <strong className="text-xs uppercase">
            {automatico
              ? preparando
                ? "Preparando base automática..."
                : "Base automática"
              : `Report ${numero} - Colar print`}
          </strong>
          <span className="text-[10px] font-semibold opacity-75">
            {automatico
              ? "Capturada diretamente da tabela de colaboradores"
              : "Clique aqui e pressione Ctrl+V"}
          </span>
        </span>
      )}
    </div>
  );
}

function ReportDaFilial({
  chave,
  filial,
  gestor,
  tipo,
  linhas,
  apenasAutomatico = false,
  turnosFixos,
  onPronto,
}: {
  chave: string;
  filial: string;
  gestor?: string | undefined;
  tipo: TipoReport;
  linhas: ColabRow[];
  apenasAutomatico?: boolean;
  turnosFixos?: string[] | undefined;
  onPronto: (chave: string, report: ReportPronto | null) => void;
}) {
  const [prints, setPrints] = useState<[Print | null, Print | null]>([null, null]);
  const [slotAtivo, setSlotAtivo] = useState<0 | 1>(1);
  const [preparandoCaptura, setPreparandoCaptura] = useState(true);
  const [imagemFinal, setImagemFinal] = useState<string | null>(null);
  const urlsRef = useRef<string[]>([]);
  const texto = useMemo(() => {
    const base = gerarTextoReport(filial, tipo, linhas, turnosFixos);
    return gestor ? `GESTOR: ${gestor}\n\n${base}` : base;
  }, [filial, gestor, linhas, tipo, turnosFixos]);
  const captureId = useMemo(
    () => `base-colaboradores-report-${tipo}-${chave.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    [chave, tipo],
  );
  const linhasCaptura = useMemo(() => {
    const turnos = turnosFixos ?? (tipo === "primeiro" ? ["1º TURNO"] : ["1º TURNO", "2º TURNO"]);
    return turnos.flatMap((turno) => linhas.filter((linha) => linha.turno === turno));
  }, [linhas, tipo, turnosFixos]);

  const receberPrint = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      setPrints((atuais) => {
        const novos: [Print | null, Print | null] = [...atuais];
        novos[slotAtivo] = { file, url };
        return novos;
      });
      setSlotAtivo(1);
    },
    [slotAtivo],
  );

  useEffect(() => {
    let cancelado = false;
    setPreparandoCaptura(true);
    setPrints((atuais) => [null, atuais[1]]);
    const capturar = async () => {
      await document.fonts?.ready;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const tabela = document.getElementById(captureId);
      if (!tabela) throw new Error("Tabela de colaboradores não encontrada.");
      const pixelRatio = Math.min(1.5, Math.max(0.75, 24000 / Math.max(tabela.scrollHeight, 1)));
      const url = await toJpeg(tabela, {
        cacheBust: true,
        quality: 0.94,
        pixelRatio,
        backgroundColor: "#ffffff",
        width: tabela.scrollWidth,
        height: tabela.scrollHeight,
      });
      if (!cancelado) setPrints((atuais) => [{ url, automatico: true }, atuais[1]]);
    };
    capturar()
      .catch(() => {
        if (!cancelado) toast.error(`Não foi possível capturar a base de ${siglaFilial(filial)}.`);
      })
      .finally(() => {
        if (!cancelado) setPreparandoCaptura(false);
      });
    return () => {
      cancelado = true;
    };
  }, [captureId, filial, linhasCaptura]);

  const colar = (event: ClipboardEvent<HTMLElement>) => {
    const item = [...event.clipboardData.items].find((entrada) =>
      entrada.type.startsWith("image/"),
    );
    const file = item?.getAsFile();
    if (!file) {
      toast.error("A área de transferência não contém uma imagem.");
      return;
    }
    event.preventDefault();
    receberPrint(file);
  };

  useEffect(() => {
    if (apenasAutomatico) {
      setImagemFinal(prints[0]?.url ?? null);
      return;
    }
    if (!prints[0] || !prints[1]) {
      setImagemFinal(null);
      return;
    }
    let cancelado = false;
    mesclarImagens([prints[0], prints[1]])
      .then((resultado) => {
        if (!cancelado) setImagemFinal(resultado);
      })
      .catch(() => {
        if (!cancelado)
          toast.error(`Não foi possível mesclar os prints de ${siglaFilial(filial)}.`);
      });
    return () => {
      cancelado = true;
    };
  }, [apenasAutomatico, filial, prints]);

  useEffect(() => {
    onPronto(chave, imagemFinal && texto ? { imageDataUrl: imagemFinal, caption: texto } : null);
    return () => onPronto(chave, null);
  }, [chave, imagemFinal, onPronto, texto]);

  useEffect(() => () => urlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  return (
    <section onPaste={colar} className="min-w-0 rounded-lg border border-dhl-red/30 bg-white p-3">
      <div aria-hidden="true" className="fixed left-[-20000px] top-0 w-[1600px] bg-white">
        <TabelaColaboradoresCaptura rows={linhasCaptura} id={captureId} />
      </div>
      <h3 className="mb-3 text-sm font-extrabold text-dhl-red uppercase">
        Filial {siglaFilial(filial)}
        {gestor ? ` - ${gestor}` : ""}
      </h3>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 space-y-2">
          <pre className="max-h-64 overflow-auto rounded-lg border border-dhl-red/20 bg-dhl-cream p-3 text-xs leading-relaxed font-semibold whitespace-pre-wrap text-foreground">
            {texto}
          </pre>
          <div className={`grid gap-2 ${apenasAutomatico ? "" : "sm:grid-cols-2"}`}>
            {(apenasAutomatico ? [0] : [0, 1]).map((index) => (
              <PrintSlot
                key={index}
                filial={siglaFilial(filial)}
                numero={index + 1}
                print={prints[index as 0 | 1]}
                ativo={index === 1 && slotAtivo === index}
                automatico={index === 0}
                preparando={index === 0 && preparandoCaptura}
                onAtivar={() => setSlotAtivo(1)}
                onRemover={() => {
                  if (index === 0) return;
                  setPrints((atuais) => {
                    const novos: [Print | null, Print | null] = [...atuais];
                    novos[index as 0 | 1] = null;
                    return novos;
                  });
                  setSlotAtivo(index as 0 | 1);
                }}
              />
            ))}
          </div>
        </div>
        <div className="min-w-0 rounded-lg border border-dhl-red/20 bg-dhl-cream p-3">
          <h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold text-dhl-red uppercase">
            <ImagePlus className="size-4" /> Prévia final
          </h4>
          {imagemFinal ? (
            <img
              src={imagemFinal}
              alt={`Prévia dos prints da filial ${siglaFilial(filial)}`}
              className="mx-auto max-h-[48vh] max-w-full object-contain"
            />
          ) : (
            <div className="flex min-h-40 items-center justify-center text-center text-xs font-semibold text-muted-foreground">
              {preparandoCaptura
                ? "Preparando a base automática..."
                : "Cole o segundo print desta filial."}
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
            apenasAutomatico: ehHubLr(filial),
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
        apenasAutomatico: true,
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
          <DialogDescription>
            Selecione as regiões e cole dois prints em cada filial que deseja enviar.
          </DialogDescription>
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
            Selecione uma região para abrir os espaços das filiais disponíveis.
          </div>
        ) : (
          <div className="space-y-4">
            {unidades.map((u) => (
              <ReportDaFilial
                key={`${tipo}-${u.chave}`}
                chave={u.chave}
                filial={u.filial}
                gestor={u.gestor}
                apenasAutomatico={u.apenasAutomatico}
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
