import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, FileSpreadsheet, Loader2, Search, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { abrirPlanilha, hashArquivo, type Planilha } from "@/lib/planilha";
import {
  agruparErrosProcessLog,
  analisarProcessLog,
  CLASSIFICACOES_PROCESS_LOG,
  contarPorClassificacao,
  filtrarDiaProcessLog,
  mapaFiliaisProcessLog,
  type ClassificacaoProcessLog,
} from "@/lib/process-log";
import { carregarProcessLog, importarProcessLog } from "@/lib/process-log.functions";

const ACEITOS = ".xlsx,.xls,.xlsm,.xlsb,.csv,.txt";
const NAO_MAPEADA = "Não mapeada";

type Arquivo = {
  nome: string;
  hash: string;
  planilha: Planilha;
  aba: string;
};

function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function valoresDistintos(valores: (string | null)[]) {
  return [...new Set(valores.map((valor) => valor || "—"))].join(", ");
}

export function ProcessLog() {
  const qc = useQueryClient();
  const carregar = useServerFn(carregarProcessLog);
  const importarFn = useServerFn(importarProcessLog);
  const inputRef = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<Arquivo | null>(null);
  const [classificacao, setClassificacao] = useState<ClassificacaoProcessLog | "">("");
  const [filial, setFilial] = useState("");
  const [busca, setBusca] = useState("");
  const [dia, setDia] = useState("");

  const consulta = useQuery({ queryKey: ["process-log"], queryFn: () => carregar() });
  const registros = useMemo(() => consulta.data?.registros ?? [], [consulta.data]);
  const mapa = useMemo(() => mapaFiliaisProcessLog(consulta.data?.mapeamentos ?? []), [consulta.data]);

  const previa = useMemo(() => {
    if (!arquivo) return null;
    try {
      const { linhas } = arquivo.planilha.ler(arquivo.aba);
      return analisarProcessLog(linhas);
    } catch {
      return null;
    }
  }, [arquivo]);

  async function escolher(file: File | undefined) {
    if (!file) return;
    try {
      const [planilha, hash] = await Promise.all([abrirPlanilha(file), hashArquivo(file)]);
      setArquivo({ nome: file.name, hash, planilha, aba: planilha.abas[0] ?? "" });
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível ler o arquivo.");
    }
  }

  const importar = useMutation({
    mutationFn: async () => {
      if (!arquivo || !previa?.registros.length) {
        throw new Error("Nenhum dos três erros reconhecidos foi encontrado na coluna H.");
      }
      return importarFn({
        data: {
          arquivo: arquivo.nome,
          arquivoHash: arquivo.hash,
          registros: previa.registros,
        },
      });
    },
    onSuccess: async (resultado) => {
      toast.success(resultado.mensagem);
      setArquivo(null);
      if (inputRef.current) inputRef.current.value = "";
      await qc.invalidateQueries({ queryKey: ["process-log"] });
    },
    onError: (erro) => toast.error(erro instanceof Error ? erro.message : "Falha na importação."),
  });

  const linhas = useMemo(
    () => registros.map((registro) => ({
      ...registro,
      filial: mapa.get(registro.codigo_filial) ?? NAO_MAPEADA,
    })),
    [registros, mapa],
  );
  const filiais = useMemo(
    () => [...new Set(linhas.map((linha) => linha.filial))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [linhas],
  );
  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return filtrarDiaProcessLog(linhas, dia).filter((linha) =>
      (!classificacao || linha.classificacao === classificacao) &&
      (!filial || linha.filial === filial) &&
      (!termo || [linha.informacao, linha.erro, linha.usuario, linha.codigo_filial, linha.filial, linha.arquivo]
        .some((valor) => valor.toLocaleLowerCase("pt-BR").includes(termo))),
    );
  }, [linhas, classificacao, filial, busca, dia]);
  const agrupados = useMemo(() => agruparErrosProcessLog(filtrados), [filtrados]);
  const registrosDoDia = filtrarDiaProcessLog(registros, dia);
  const totais = contarPorClassificacao(registrosDoDia);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr]">
        <section className="rounded-2xl border border-dhl-red/30 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-extrabold uppercase text-dhl-red">Importar Process log</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Lê A (dia), H (erro), K (usuário) e L (código da filial). Somente os três erros reconhecidos entram no histórico.
          </p>
          <label
            className="mt-3 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-dhl-red/40 bg-dhl-cream/60 px-4 py-6 text-center transition-all hover:border-dhl-red"
            onDragOver={(evento) => evento.preventDefault()}
            onDrop={(evento) => {
              evento.preventDefault();
              void escolher(evento.dataTransfer.files[0]);
            }}
          >
            <UploadCloud className="size-8 text-dhl-red" />
            <span className="text-xs font-bold text-dhl-red">Arraste a planilha ou clique para selecionar</span>
            <span className="text-[11px] text-muted-foreground">xlsx · xls · xlsm · xlsb · csv</span>
            <input ref={inputRef} type="file" accept={ACEITOS} className="hidden" onChange={(evento) => void escolher(evento.target.files?.[0])} />
          </label>

          {arquivo && (
            <div className="mt-3 flex flex-col gap-2 rounded-xl border border-dhl-red/20 bg-dhl-cream/50 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <FileSpreadsheet className="size-4 shrink-0 text-dhl-red" />
                <span className="truncate">{arquivo.nome}</span>
              </div>
              {arquivo.planilha.abas.length > 1 && (
                <select aria-label="Aba da planilha" value={arquivo.aba} onChange={(evento) => setArquivo({ ...arquivo, aba: evento.target.value })} className="rounded-lg border border-dhl-red/40 bg-card px-2 py-1.5 text-xs">
                  {arquivo.planilha.abas.map((aba) => <option key={aba} value={aba}>{aba}</option>)}
                </select>
              )}
              <p className="text-xs text-muted-foreground">
                <strong className="text-dhl-red">{previa?.registros.length ?? 0}</strong> erros reconhecidos
                {previa?.ignoradas ? ` · ${previa.ignoradas} linha(s) com outros erros ignorada(s)` : ""}.
              </p>
              <Button
                className="bg-dhl-red text-dhl-cream hover:bg-dhl-red-dark"
                disabled={!previa?.registros.length || importar.isPending}
                onClick={() => {
                  importar.mutate();
                }}
              >
                {importar.isPending ? <Loader2 className="animate-spin" /> : <UploadCloud />}
                {importar.isPending ? "Importando…" : "Importar erros"}
              </Button>
            </div>
          )}
        </section>

        <section className="grid grid-cols-2 gap-2 rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3 sm:grid-cols-4 lg:grid-cols-2">
          <button type="button" onClick={() => setClassificacao("")} className={`rounded-xl border p-3 text-left transition-all ${!classificacao ? "border-dhl-red bg-dhl-red text-dhl-cream" : "border-dhl-red/20 bg-card text-dhl-red"}`}>
            <span className="block text-[10px] font-bold uppercase">Total de erros</span>
            <strong className="mt-1 block text-2xl tabular-nums">{registrosDoDia.length}</strong>
          </button>
          {CLASSIFICACOES_PROCESS_LOG.map((item) => (
            <button key={item} type="button" onClick={() => setClassificacao(classificacao === item ? "" : item)} className={`rounded-xl border p-3 text-left transition-all ${classificacao === item ? "border-dhl-red bg-dhl-red text-dhl-cream" : "border-dhl-red/20 bg-card text-dhl-red"}`}>
              <span className="block min-h-7 text-[10px] font-bold uppercase">{item}</span>
              <strong className="mt-1 block text-2xl tabular-nums">{totais[item]}</strong>
            </button>
          ))}
        </section>
      </div>

      <section className="rounded-2xl border border-dhl-red/30 bg-card p-3 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-dhl-red">
            Dia
            <Input type="date" aria-label="Filtrar dia do Process log" value={dia} onChange={(evento) => setDia(evento.target.value)} className="w-40 min-w-0 bg-card" />
          </label>
          {dia && <Button variant="outline" size="sm" onClick={() => setDia("")}>Todos os dias</Button>}
          <div className="relative min-w-52 flex-1">
            <Search className="absolute top-2.5 left-3 size-4 text-dhl-red" />
            <Input aria-label="Buscar no Process log" placeholder="Buscar erro, informação, usuário, código ou arquivo" value={busca} onChange={(evento) => setBusca(evento.target.value)} className="bg-dhl-cream/40 pl-9" />
          </div>
          <select aria-label="Filtrar classificação" value={classificacao} onChange={(evento) => setClassificacao(evento.target.value as ClassificacaoProcessLog | "")} className="rounded-xl border border-dhl-red/40 bg-card px-3 py-2 text-xs font-semibold text-dhl-red">
            <option value="">Todas as classificações</option>
            {CLASSIFICACOES_PROCESS_LOG.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select aria-label="Filtrar filial" value={filial} onChange={(evento) => setFilial(evento.target.value)} className="rounded-xl border border-dhl-red/40 bg-card px-3 py-2 text-xs font-semibold text-dhl-red">
            <option value="">Todas as filiais</option>
            {filiais.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>

        {consulta.isLoading ? (
          <Loader2 className="mx-auto my-8 size-7 animate-spin text-dhl-red" />
        ) : consulta.isError ? (
          <p className="flex items-center gap-2 rounded-xl bg-dhl-red/10 p-3 text-xs text-dhl-red"><AlertTriangle className="size-4" /> Não foi possível carregar o Process log.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-dhl-red/20">
            <table className="w-full min-w-[1050px] text-xs">
              <thead className="bg-dhl-red text-dhl-cream">
                <tr>
                  <th className="px-3 py-2 text-left">Dia (A)</th>
                  <th className="px-3 py-2 text-left">Classificação</th>
                  <th className="px-3 py-2 text-left">Erro / informação extraída (H)</th>
                  <th className="px-3 py-2 text-right">Quantidade</th>
                  <th className="px-3 py-2 text-left">Usuário (K)</th>
                  <th className="px-3 py-2 text-left">Código (L)</th>
                  <th className="px-3 py-2 text-left">Filial</th>
                  <th className="px-3 py-2 text-left">Arquivo</th>
                  <th className="px-3 py-2 text-left">Última importação</th>
                </tr>
              </thead>
              <tbody>
                {agrupados.slice(0, 500).map(({ registro: linha, quantidade, registros: ocorrencias }) => (
                  <tr key={linha.id} className="border-t border-dhl-red/10 align-top odd:bg-dhl-cream/30">
                    <td className="max-w-44 px-3 py-2">{valoresDistintos(ocorrencias.map((item) => item.dia?.split("-").reverse().join("/") ?? null))}</td>
                    <td className="px-3 py-2 font-bold whitespace-nowrap text-dhl-red">{linha.classificacao}</td>
                    <td className="max-w-md px-3 py-2">
                      <strong className="block break-words text-dhl-red">{linha.informacao || "Informação não identificada"}</strong>
                      <span className="mt-1 block break-words text-[10px] text-muted-foreground" title={linha.erro}>{linha.erro}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums text-dhl-red">{quantidade}</td>
                    <td className="max-w-44 px-3 py-2 break-words font-semibold">{valoresDistintos(ocorrencias.map((item) => item.usuario))}</td>
                    <td className="max-w-44 px-3 py-2 break-words">{valoresDistintos(ocorrencias.map((item) => item.codigo_filial))}</td>
                    <td className={`max-w-44 px-3 py-2 break-words font-bold ${linha.filial === NAO_MAPEADA ? "text-dhl-red" : ""}`}>{valoresDistintos(ocorrencias.map((item) => item.filial))}</td>
                    <td className="max-w-44 px-3 py-2 break-words text-muted-foreground">{valoresDistintos(ocorrencias.map((item) => item.arquivo))}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{dataHora(ocorrencias.reduce((ultima, item) => item.created_at > ultima ? item.created_at : ultima, linha.created_at))}</td>
                  </tr>
                ))}
                {!filtrados.length && (
                  <tr><td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">Nenhum erro encontrado para os filtros.</td></tr>
                )}
              </tbody>
            </table>
            {agrupados.length > 500 && <p className="border-t border-dhl-red/20 bg-dhl-cream/50 px-3 py-2 text-[11px] text-muted-foreground">Mostrando 500 de {agrupados.length} erros distintos.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
