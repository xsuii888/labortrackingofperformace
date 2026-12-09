import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILIAIS_HUB_LR, REGIOES } from "@/lib/farol";
import { normalizarCodigoFilial } from "@/lib/process-log";
import { carregarProcessLog, salvarCodigosProcessLog } from "@/lib/process-log.functions";

const FILIAIS = [...new Set([...Object.values(REGIOES).flat(), ...FILIAIS_HUB_LR])];
const WHS_VALIDO = /^([A-Z0-9][A-Z0-9_]*)?$/;

export function ProcessLogFiliais() {
  const qc = useQueryClient();
  const carregar = useServerFn(carregarProcessLog);
  const salvarFn = useServerFn(salvarCodigosProcessLog);
  const consulta = useQuery({ queryKey: ["process-log"], queryFn: () => carregar() });
  const [rascunho, setRascunho] = useState<Record<string, string>>({});

  const salvo = useMemo(() => {
    const m = new Map<string, string>();
    for (const item of consulta.data?.mapeamentos ?? []) if (!m.has(item.filial)) m.set(item.filial, item.codigo);
    return m;
  }, [consulta.data]);

  const normalizar = (v: string) => (v.trim() ? normalizarCodigoFilial(v) : "");
  const valor = (filial: string) => rascunho[filial] ?? salvo.get(filial) ?? "";
  const alterados = FILIAIS.filter((f) => rascunho[f] !== undefined && normalizar(rascunho[f]) !== (salvo.get(f) ?? ""));
  const invalidos = alterados.filter((f) => !WHS_VALIDO.test(normalizar(valor(f))));

  const salvar = useMutation({
    mutationFn: async () => {
      if (!alterados.length) throw new Error("Altere o WHS ID de pelo menos uma filial.");
      if (invalidos.length) throw new Error(`WHS ID inválido: ${invalidos.join(", ")}. Use letras, números e _.`);
      return salvarFn({ data: { mapeamentos: alterados.map((filial) => ({ filial, codigo: normalizar(valor(filial)) })) } });
    },
    onSuccess: async (r) => {
      toast.success(`${r.quantidade} WHS ID(s) salvo(s).`);
      setRascunho({});
      await qc.invalidateQueries({ queryKey: ["process-log"] });
    },
    onError: (erro) => toast.error(erro instanceof Error ? erro.message : "Não foi possível salvar."),
  });

  return (
    <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold uppercase text-dhl-red">Códigos das filiais</h2>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            Informe o WHS ID de cada filial (código da coluna L). É permitido usar _ entre os números ou no final, por exemplo BR_12_ ou 12_34.
          </p>
        </div>
        <Button className="bg-dhl-red text-dhl-cream hover:bg-dhl-red-dark" disabled={!alterados.length || salvar.isPending} onClick={() => salvar.mutate()}>
          {salvar.isPending ? <Loader2 className="animate-spin" /> : <Save />} Salvar códigos
        </Button>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-dhl-red/20 bg-card">
        <table className="w-full min-w-[520px] text-xs">
          <thead className="bg-dhl-red text-dhl-cream">
            <tr><th className="px-3 py-2 text-left">Filial</th><th className="px-3 py-2 text-left">WHS ID</th><th className="px-3 py-2 text-left">Situação</th></tr>
          </thead>
          <tbody>
            {FILIAIS.map((filial) => {
              const v = valor(filial);
              const alterado = alterados.includes(filial);
              const invalido = invalidos.includes(filial);
              return (
                <tr key={filial} className="border-t border-dhl-red/10 odd:bg-dhl-cream/30">
                  <td className="px-3 py-2 text-sm font-bold text-dhl-red">{filial}</td>
                  <td className="px-3 py-2">
                    <Input aria-label={`WHS ID de ${filial}`} placeholder="Ex.: BR_12" value={v}
                      onChange={(e) => setRascunho((a) => ({ ...a, [filial]: e.target.value.toUpperCase().replace(/[^A-Z0-9_ ]/g, "") }))}
                      className={`h-8 max-w-48 bg-dhl-cream/40 font-mono uppercase ${invalido ? "border-destructive" : ""}`} />
                  </td>
                  <td className="px-3 py-2 font-semibold text-muted-foreground">
                    {invalido ? "WHS ID inválido" : alterado ? "Alteração não salva" : v ? "Mapeado" : "Sem WHS ID"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {consulta.isLoading && <Loader2 className="mx-auto my-8 size-7 animate-spin text-dhl-red" />}
      </div>
    </section>
  );
}
