import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  BASES,
  importarBase,
  registrarImportacao,
  ultimasImportacoes,
  type BaseAdm,
  type Importacao,
} from "@/lib/adm-import";
import { abrirPlanilha, hashArquivo, type Planilha } from "@/lib/planilha";
import type { LinhaBruta } from "@/lib/import-utils";
import { AusenciaManual } from "@/components/farol/AusenciaManual";

const ACEITOS = ".xlsx,.xls,.xlsm,.xlsb,.csv,.txt";

function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

type Arquivo = {
  nome: string;
  hash: string;
  planilha: Planilha;
  aba: string;
};

export function PainelBaseAdm({ base }: { base: BaseAdm }) {
  const def = BASES.find((b) => b.id === base)!;
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<Arquivo | null>(null);
  const [pct, setPct] = useState(0);
  const [substituir, setSubstituir] = useState(false);
  const podeSubstituir =
    base === "user_maintenance" ||
    base === "abs_head_count" ||
    base === "cultura_pd" ||
    base === "cultura_pc" ||
    base === "job_type";

  const historico = useQuery({ queryKey: ["importacoes-adm"], queryFn: ultimasImportacoes });
  const ultima = useMemo<Importacao | undefined>(
    () => (historico.data ?? []).find((i) => i.base === base),
    [historico.data, base],
  );

  const previa = useMemo(() => {
    if (!arquivo) return null;
    try {
      const { cabecalho, linhas } = arquivo.planilha.ler(arquivo.aba);
      return { cabecalho, linhas };
    } catch {
      return null;
    }
  }, [arquivo]);

  async function escolher(file: File | undefined) {
    if (!file) return;
    try {
      const [planilha, hash] = await Promise.all([abrirPlanilha(file), hashArquivo(file)]);
      setArquivo({ nome: file.name, hash, planilha, aba: planilha.abas[0] ?? "" });
      setPct(0);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível ler o arquivo");
    }
  }

  const importar = useMutation({
    mutationFn: async () => {
      if (!arquivo || !previa) throw new Error("Selecione um arquivo");
      setPct(1);
      const r = await importarBase(base, previa.cabecalho, previa.linhas as LinhaBruta[], {
        onProgresso: setPct,
        substituir: podeSubstituir && substituir,
      });
      await registrarImportacao({
        base,
        arquivo: arquivo.nome,
        arquivo_hash: arquivo.hash,
        aba: arquivo.aba,
        linhas: r.linhas,
        status: "sucesso",
        mensagem: r.mensagem,
      });
      return r;
    },
    onSuccess: async (r) => {
      setPct(100);
      toast.success(r.mensagem);
      setArquivo(null);
      if (inputRef.current) inputRef.current.value = "";
      await qc.invalidateQueries();
    },
    onError: async (e) => {
      setPct(0);
      const msg = e instanceof Error ? e.message : "Falha na importação";
      toast.error(msg);
      if (arquivo)
        await registrarImportacao({
          base,
          arquivo: arquivo.nome,
          arquivo_hash: arquivo.hash,
          aba: arquivo.aba,
          linhas: 0,
          status: "erro",
          mensagem: msg,
        });
      await qc.invalidateQueries({ queryKey: ["importacoes-adm"] });
    },
  });

  const ok = ultima?.status === "sucesso";

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-2 grid gap-3 duration-300 lg:grid-cols-[1.2fr_1fr]">
      {/* Upload */}
      <section className="flex flex-col gap-3 rounded-2xl border border-dhl-red/30 bg-white p-4 shadow-sm">
        <header>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-dhl-red uppercase">{def.titulo}</h3>
              <p className="text-xs text-neutral-600">{def.descricao}</p>
            </div>
            {base === "abs_ausencia" && <AusenciaManual />}
          </div>
        </header>

        <label
          className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-dhl-red/40 bg-dhl-cream/60 px-4 py-7 text-center transition-all hover:-translate-y-0.5 hover:border-dhl-red hover:shadow-md"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void escolher(e.dataTransfer.files[0]);
          }}
        >
          <UploadCloud className="size-8 text-dhl-red transition-transform group-hover:scale-110" />
          <span className="text-xs font-bold text-dhl-red">
            Arraste a planilha ou clique para selecionar
          </span>
          <span className="text-[11px] text-neutral-500">xlsx · xls · xlsm · xlsb · csv</span>
          <input
            ref={inputRef}
            type="file"
            accept={ACEITOS}
            className="hidden"
            onChange={(e) => void escolher(e.target.files?.[0])}
          />
        </label>

        {arquivo && (
          <div className="animate-in fade-in-0 flex flex-col gap-2 rounded-xl border border-dhl-red/20 bg-dhl-cream/50 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800">
              <FileSpreadsheet className="size-4 shrink-0 text-dhl-red" />
              <span className="truncate">{arquivo.nome}</span>
              <span className="ml-auto shrink-0 rounded-full bg-dhl-red px-2 py-0.5 text-[10px] font-bold text-dhl-cream">
                {previa?.linhas.length ?? 0} linhas
              </span>
            </div>

            {arquivo.planilha.abas.length > 1 && (
              <label className="flex items-center gap-2 text-[11px] font-semibold text-neutral-700">
                Aba:
                <select
                  value={arquivo.aba}
                  onChange={(e) => setArquivo({ ...arquivo, aba: e.target.value })}
                  className="flex-1 rounded-lg border border-dhl-red/40 bg-white px-2 py-1 text-[11px]"
                >
                  {arquivo.planilha.abas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {podeSubstituir && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dhl-red/30 bg-white px-2 py-1.5 text-[11px] font-bold text-dhl-red">
                <input
                  type="checkbox"
                  checked={substituir}
                  onChange={(e) => setSubstituir(e.target.checked)}
                  className="size-3.5 accent-[hsl(var(--dhl-red))]"
                />
                Substituir dados existentes
              </label>
            )}

            <p className="text-[11px] text-neutral-600">
              {podeSubstituir && substituir
                ? `Toda a base ${def.titulo} será apagada e recriada com o arquivo importado.`
                : "Dados do mesmo dia são atualizados automaticamente pela importação mais recente."}
            </p>
          </div>
        )}

        {importar.isPending && (
          <div className="h-2 overflow-hidden rounded-full bg-dhl-cream">
            <div
              className="h-full rounded-full bg-dhl-red transition-[width] duration-300"
              style={{ width: `${Math.max(pct, 4)}%` }}
            />
          </div>
        )}

        <button
          disabled={!arquivo || importar.isPending}
          onClick={() => {
            if (
              podeSubstituir &&
              substituir &&
              !window.confirm(
                `Atenção: esta ação substituirá todos os dados atuais da ${def.titulo.toUpperCase()} pelos dados do arquivo importado. Deseja continuar?`,
              )
            )
              return;
            importar.mutate();
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-dhl-red px-4 py-2 text-xs font-bold text-dhl-cream uppercase transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {importar.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Importando… {pct}%
            </>
          ) : (
            "Importar"
          )}
        </button>

        <div className="rounded-xl bg-dhl-cream/60 p-2">
          <p className="mb-1 text-[10px] font-bold text-dhl-red uppercase">Mapeamento</p>
          <ul className="grid gap-0.5 text-[11px] text-neutral-700 sm:grid-cols-2">
            {def.colunas.map((c) => (
              <li key={c.letra}>
                <span className="font-bold text-dhl-red">{c.letra}</span> → {c.rotulo}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Status */}
      <section className="flex flex-col gap-3 rounded-2xl border border-dhl-red/30 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-extrabold text-dhl-red uppercase">Última importação</h3>

        {!ultima && (
          <p className="flex items-center gap-2 rounded-xl bg-dhl-cream/60 p-3 text-xs font-semibold text-neutral-600">
            <AlertTriangle className="size-4 text-dhl-red" /> Nenhuma importação registrada.
          </p>
        )}

        {ultima && (
          <div
            className={`flex flex-col gap-2 rounded-xl border p-3 ${
              ok ? "border-dhl-green/40 bg-dhl-green/10" : "border-dhl-red/40 bg-dhl-red/10"
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-extrabold uppercase">
              {ok ? (
                <CheckCircle2 className="size-4 text-dhl-green" />
              ) : (
                <XCircle className="size-4 text-dhl-red" />
              )}
              {ok ? "Sucesso" : "Erro"}
            </span>
            <span className="flex items-center gap-2 text-xs font-semibold break-all text-neutral-800">
              <FileSpreadsheet className="size-3.5 shrink-0 text-dhl-red" />
              {ultima.arquivo || "—"}
              {ultima.aba ? ` · ${ultima.aba}` : ""}
            </span>
            <span className="flex items-center gap-2 text-xs text-neutral-700">
              <CalendarClock className="size-3.5 text-dhl-red" /> {dataHora(ultima.created_at)}
            </span>
            <span className="text-xs text-neutral-700">
              <strong className="text-dhl-red">{ultima.linhas}</strong> registros importados
            </span>
            <span className="text-[11px] text-neutral-600">{ultima.mensagem}</span>
          </div>
        )}

        <h4 className="text-[11px] font-bold text-dhl-red uppercase">Histórico</h4>
        <div className="max-h-64 overflow-auto rounded-xl border border-dhl-red/20">
          <table className="w-full text-[11px]">
            <tbody>
              {(historico.data ?? [])
                .filter((i) => i.base === base)
                .slice(0, 20)
                .map((i) => (
                  <tr key={i.id} className="border-b border-neutral-100 last:border-0">
                    <td className="px-2 py-1 whitespace-nowrap">
                      {i.status === "sucesso" ? (
                        <CheckCircle2 className="size-3.5 text-dhl-green" />
                      ) : (
                        <XCircle className="size-3.5 text-dhl-red" />
                      )}
                    </td>
                    <td className="max-w-[9rem] truncate px-2 py-1">{i.arquivo}</td>
                    <td className="px-2 py-1 whitespace-nowrap">{dataHora(i.created_at)}</td>
                    <td className="px-2 py-1 text-right font-bold">{i.linhas}</td>
                  </tr>
                ))}
              {!(historico.data ?? []).some((i) => i.base === base) && (
                <tr>
                  <td className="p-3 text-center text-neutral-500" colSpan={4}>
                    Sem histórico
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
