import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent } from "react";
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
import { aplicaFiltros } from "@/lib/farol";
import { useFarol, useFiltros } from "@/lib/farol-data";
import { gerarTextoReport } from "@/lib/report-text";
import { enviarReportTelegram } from "@/lib/telegram.functions";

type TipoReport = "primeiro" | "segundo";
type Print = { file: File; url: string };

const MAX_WIDTH = 1600;
const MAX_HEIGHT = 5000;

function carregarImagem(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

async function mesclarImagens(prints: [Print, Print]) {
  const imagens = await Promise.all(prints.map((print) => carregarImagem(print.url)));
  const larguraNatural = Math.max(...imagens.map((img) => img.naturalWidth));
  const alturaNatural = imagens.reduce((soma, img) => soma + img.naturalHeight, 0);
  const escala = Math.min(1, MAX_WIDTH / larguraNatural, MAX_HEIGHT / alturaNatural);
  const largura = Math.max(1, Math.round(larguraNatural * escala));
  const alturas = imagens.map((img) => Math.max(1, Math.round(img.naturalHeight * escala)));
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  const alturaPrimeiroPrint = alturas[0] ?? 1;
  const alturaSegundoPrint = alturas[1] ?? 1;
  canvas.height = alturaPrimeiroPrint + alturaSegundoPrint;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a imagem final.");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let y = 0;
  imagens.forEach((img, index) => {
    const w = Math.round(img.naturalWidth * escala);
    const h = alturas[index] ?? 1;
    ctx.drawImage(img, Math.round((largura - w) / 2), y, w, h);
    y += h;
  });
  return canvas.toDataURL("image/jpeg", 0.9);
}

function PrintSlot({
  numero,
  print,
  ativo,
  onAtivar,
  onRemover,
}: {
  numero: number;
  print: Print | null;
  ativo: boolean;
  onAtivar: () => void;
  onRemover: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Report ${numero} - colar print`}
      onClick={onAtivar}
      onFocus={onAtivar}
      className={`relative flex min-h-28 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed p-2 text-center transition-colors ${
        ativo ? "border-dhl-red bg-dhl-yellow/30" : "border-dhl-red/35 bg-dhl-cream"
      }`}
    >
      {print ? (
        <>
          <img src={print.url} alt={`Print ${numero} do report`} className="max-h-44 max-w-full object-contain" />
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
        </>
      ) : (
        <span className="flex flex-col items-center gap-2 text-dhl-red">
          <ClipboardPaste className="size-6" />
          <strong className="text-xs uppercase">Report {numero} - Colar print</strong>
          <span className="text-[10px] font-semibold opacity-75">Clique aqui e pressione Ctrl+V</span>
        </span>
      )}
    </div>
  );
}

export function TelegramReport() {
  const { filtros } = useFiltros();
  const { todas } = useFarol();
  const enviar = useServerFn(enviarReportTelegram);
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<TipoReport>("primeiro");
  const [prints, setPrints] = useState<[Print | null, Print | null]>([null, null]);
  const [slotAtivo, setSlotAtivo] = useState<0 | 1>(0);
  const [imagemFinal, setImagemFinal] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const urlsRef = useRef<string[]>([]);

  const filial = filtros.filiais.length === 1 ? filtros.filiais[0] ?? null : null;
  const linhasDoReport = useMemo(
    () =>
      filial
        ? aplicaFiltros(todas, { ...filtros, filiais: [filial], turnos: [] })
        : [],
    [filial, filtros, todas],
  );
  const texto = useMemo(
    () => (filial ? gerarTextoReport(filial, tipo, linhasDoReport) : ""),
    [filial, linhasDoReport, tipo],
  );

  const receberPrint = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    urlsRef.current.push(url);
    setPrints((atuais) => {
      const novos: [Print | null, Print | null] = [...atuais];
      novos[slotAtivo] = { file, url };
      return novos;
    });
    setSlotAtivo(slotAtivo === 0 ? 1 : 0);
  }, [slotAtivo]);

  const colar = (event: ClipboardEvent<HTMLDivElement>) => {
    const item = [...event.clipboardData.items].find((entrada) => entrada.type.startsWith("image/"));
    const file = item?.getAsFile();
    if (!file) {
      toast.error("A área de transferência não contém uma imagem.");
      return;
    }
    event.preventDefault();
    receberPrint(file);
  };

  useEffect(() => {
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
        if (!cancelado) toast.error("Não foi possível mesclar os prints.");
      });
    return () => {
      cancelado = true;
    };
  }, [prints]);

  useEffect(() => () => urlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const abrir = (novoTipo: TipoReport) => {
    setTipo(novoTipo);
    setAberto(true);
  };

  const enviarReport = async () => {
    if (!imagemFinal || !texto || !filial) return;
    setEnviando(true);
    try {
      await enviar({ data: { imageDataUrl: imagemFinal, caption: texto } });
      toast.success("Report enviado para o Telegram");
      setAberto(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar o report.");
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

      <DialogContent
        onPaste={colar}
        className="max-h-[92vh] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto rounded-lg border-dhl-red/40 bg-dhl-cream p-4 sm:p-5"
      >
        <DialogHeader>
          <DialogTitle className="text-dhl-red uppercase">
            {tipo === "primeiro" ? "1º Report" : "2º Report"}
          </DialogTitle>
          <DialogDescription>
            {filial
              ? "Cole os dois prints na ordem desejada e confira o resultado antes de enviar."
              : "Selecione somente uma filial no filtro para gerar o report."}
          </DialogDescription>
        </DialogHeader>

        {filial && (
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="min-w-0 space-y-3">
              <pre className="max-h-80 overflow-auto rounded-lg border border-dhl-red/30 bg-white p-3 text-xs leading-relaxed font-semibold whitespace-pre-wrap text-foreground">
                {texto}
              </pre>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {[0, 1].map((index) => (
                  <PrintSlot
                    key={index}
                    numero={index + 1}
                    print={prints[index as 0 | 1]}
                    ativo={slotAtivo === index}
                    onAtivar={() => setSlotAtivo(index as 0 | 1)}
                    onRemover={() => {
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

            <div className="min-w-0 rounded-lg border border-dhl-red/30 bg-white p-3">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-extrabold text-dhl-red uppercase">
                <ImagePlus className="size-4" /> Prévia final
              </h3>
              {imagemFinal ? (
                <img src={imagemFinal} alt="Prévia dos dois prints mesclados" className="mx-auto max-h-[58vh] max-w-full object-contain" />
              ) : (
                <div className="flex min-h-52 items-center justify-center text-center text-xs font-semibold text-muted-foreground">
                  Cole os dois prints para gerar a imagem final.
                </div>
              )}
            </div>
          </div>
        )}

        <Button
          type="button"
          disabled={!filial || !imagemFinal || !texto || enviando}
          onClick={enviarReport}
          className="w-full bg-dhl-red font-extrabold text-dhl-cream uppercase hover:bg-dhl-red-dark"
        >
          <Send /> {enviando ? "Enviando..." : "Enviar report para Telegram"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}