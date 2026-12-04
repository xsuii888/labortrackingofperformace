import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILIAIS_HUB_LR, REGIOES } from "@/lib/farol";
import { mapaFiliaisProcessLog, normalizarCodigoFilial } from "@/lib/process-log";
import { carregarProcessLog, salvarCodigosProcessLog } from "@/lib/process-log.functions";

const FILIAIS = [...Object.values(REGIOES).flat(), ...FILIAIS_HUB_LR];

export function ProcessLogFiliais() {
  const qc = useQueryClient();
  const carregar = useServerFn(carregarProcessLog);
  const salvarFn = useServerFn(salvarCodigosProcessLog);
  const consulta = useQuery({ queryKey: ["process-log"], queryFn: () => carregar() });
  const [rascunho, setRascunho] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<string[]>([]);
  const [novoCodigo, setNovoCodigo] = useState("");

  const mapa = useMemo(() => mapaFiliaisProcessLog(consulta.data?.mapeamentos ?? []), [consulta.data]);
  const codigos = useMemo(() => [...new Set([
    ...(consulta.data?.registros.map((registro) => registro.codigo_filial) ?? []),
    ...(consulta.data?.mapeamentos.map((item) => item.codigo) ?? []),
    ...extras,
  ].map(normalizarCodigoFilial).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })), [consulta.data, extras]);

  const valor = (codigo: string) => rascunho[codigo] ?? mapa.get(codigo) ?? "";
  const alterados = codigos.filter((codigo) => rascunho[codigo] && rascunho[codigo] !== mapa.get(codigo));

  function adicionar() {
    const codigo = normalizarCodigoFilial(novoCodigo);
    if (!/^BR_\d+$/.test(codigo)) {
      toast.error("Informe BR_ seguido do número, por exemplo BR_12.");
      return;
    }
    if (codigos.includes(codigo)) {
      toast.info("Este código já está na lista.");
      return;
    }
    setExtras((atuais) => [...atuais, codigo]);
    setNovoCodigo("");
  }

  const salvar = useMutation({
    mutationFn: async () => {
      if (!alterados.length) throw new Error("Selecione ou altere a filial de pelo menos um código.");
      return salvarFn({ data: { mapeamentos: alterados.map((codigo) => ({ codigo, filial: valor(codigo) })) } });
    },
    onSuccess: async (resultado) => {
      toast.success(`${resultado.quantidade} código(s) de filial salvo(s).`);
      setRascunho({});
      setExtras([]);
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
            Associe cada código BR_ encontrado na coluna L à filial correspondente. A associação atualiza também os registros já importados.
          </p>
        </div>
        <Button className="bg-dhl-red text-dhl-cream hover:bg-dhl-red-dark" disabled={!alterados.length || salvar.isPending} onClick={() => salvar.mutate()}>
          {salvar.isPending ? <Loader2 className="animate-spin" /> : <Save />} Salvar códigos
        </Button>
      </div>

      <div className="mt-4 flex max-w-xl flex-wrap items-center gap-2 rounded-xl border border-dhl-red/20 bg-card p-3">
        <Input aria-label="Novo código de filial" placeholder="Ex.: BR_12" value={novoCodigo} onChange={(evento) => setNovoCodigo(evento.target.value)} onKeyDown={(evento) => { if (evento.key === "Enter") { evento.preventDefault(); adicionar(); } }} className="max-w-48 bg-dhl-cream/40 uppercase" />
        <Button type="button" variant="outline" className="border-dhl-red/40 text-dhl-red" onClick={adicionar}><Plus /> Adicionar código</Button>
        <span className="text-[11px] text-muted-foreground">Os códigos dos arquivos importados também aparecem automaticamente.</span>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-dhl-red/20 bg-card">
        <table className="w-full min-w-[520px] text-xs">
          <thead className="bg-dhl-red text-dhl-cream">
            <tr><th className="px-3 py-2 text-left">Código da coluna L</th><th className="px-3 py-2 text-left">Filial correspondente</th><th className="px-3 py-2 text-left">Situação</th></tr>
          </thead>
          <tbody>
            {codigos.map((codigo) => (
              <tr key={codigo} className="border-t border-dhl-red/10 odd:bg-dhl-cream/30">
                <td className="px-3 py-2 font-mono text-sm font-bold text-dhl-red">{codigo}</td>
                <td className="px-3 py-2">
                  <select aria-label={`Filial de ${codigo}`} value={valor(codigo)} onChange={(evento) => setRascunho((atual) => ({ ...atual, [codigo]: evento.target.value }))} className="w-full max-w-64 rounded-lg border border-dhl-red/40 bg-card px-2 py-1.5 text-xs font-semibold text-dhl-red">
                    <option value="">Selecione a filial</option>
                    {FILIAIS.map((filial) => <option key={filial} value={filial}>{filial}</option>)}
                  </select>
                </td>
                <td className="px-3 py-2 font-semibold text-muted-foreground">{valor(codigo) ? (rascunho[codigo] && rascunho[codigo] !== mapa.get(codigo) ? "Alteração não salva" : "Mapeado") : "Não mapeada"}</td>
              </tr>
            ))}
            {!codigos.length && !consulta.isLoading && (
              <tr><td colSpan={3} className="px-3 py-8 text-center text-muted-foreground">Nenhum código encontrado. Importe um Process log ou adicione um código acima.</td></tr>
            )}
          </tbody>
        </table>
        {consulta.isLoading && <Loader2 className="mx-auto my-8 size-7 animate-spin text-dhl-red" />}
      </div>
    </section>
  );
}
