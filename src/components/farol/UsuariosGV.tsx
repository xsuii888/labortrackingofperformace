import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { abrirPlanilha, type Planilha } from "@/lib/planilha";
import { analisarUsuariosGV, type UsuarioGV } from "@/lib/usuarios-gv";
import { carregarUsuariosGV, importarUsuariosGV } from "@/lib/usuarios-gv.functions";

function TabelaUsuariosGV({ registros }: { registros: UsuarioGV[] }) {
  async function copiar(email: string) {
    try { await navigator.clipboard.writeText(email); toast.success("E-mail copiado."); }
    catch { toast.error("Não foi possível copiar. Selecione o e-mail e copie manualmente."); }
  }
  return <div className="overflow-x-auto rounded-xl border border-dhl-red/20">
    <table className="w-full min-w-[600px] text-xs">
      <thead className="bg-dhl-red text-dhl-cream"><tr>
        {["Number", "Dia", "Nome", "Email"].map((titulo) => <th key={titulo} className="px-3 py-2 text-left">{titulo}</th>)}
      </tr></thead>
      <tbody>{registros.map((registro, indice) => <tr key={indice} className="border-t border-dhl-red/10 odd:bg-dhl-cream/30">
        <td className="px-3 py-2">{registro.number}</td>
        <td className="px-3 py-2 whitespace-nowrap">{registro.dia.split("-").reverse().join("/")}</td>
        <td className="px-3 py-2 font-semibold">{registro.nome}</td>
        <td className="px-3 py-2"><div className="flex items-center gap-2"><span className="break-all">{registro.email}</span>
          <Button type="button" variant="outline" size="icon" className="size-7 shrink-0" aria-label={`Copiar e-mail de ${registro.nome}`} title="Copiar e-mail" onClick={() => void copiar(registro.email)}><Copy className="size-3.5" /></Button>
        </div></td>
      </tr>)}{!registros.length && <tr><td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">Nenhum usuário GV importado.</td></tr>}</tbody>
    </table>
  </div>;
}

export function UsuariosGV() {
  const qc = useQueryClient();
  const carregar = useServerFn(carregarUsuariosGV);
  const salvar = useServerFn(importarUsuariosGV);
  const input = useRef<HTMLInputElement>(null);
  const [pagina, setPagina] = useState(0);
  const [arquivo, setArquivo] = useState<{ nome: string; planilha: Planilha; aba: string } | null>(null);
  const [lendo, setLendo] = useState(false);
  const consulta = useQuery({ queryKey: ["usuarios-gv", pagina], queryFn: () => carregar({ data: { pagina } }) });
  const previa = useMemo(() => arquivo ? analisarUsuariosGV(arquivo.planilha.ler(arquivo.aba).linhas) : null, [arquivo]);
  async function escolher(file: File | undefined) {
    if (!file) return;
    setLendo(true);
    try { const planilha = await abrirPlanilha(file); setArquivo({ nome: file.name, planilha, aba: planilha.abas[0] ?? "" }); }
    catch (erro) { toast.error(erro instanceof Error ? erro.message : "Não foi possível ler a planilha."); }
    finally { setLendo(false); if (input.current) input.current.value = ""; }
  }
  const importar = useMutation({
    mutationFn: () => salvar({ data: { registros: previa?.registros ?? [] } }),
    onSuccess: async (resultado) => { toast.success(resultado.mensagem); setArquivo(null); setPagina(0); await qc.invalidateQueries({ queryKey: ["usuarios-gv"] }); },
    onError: (erro) => toast.error(erro instanceof Error ? erro.message : "Não foi possível importar."),
  });
  return <div className="flex flex-col gap-3">
    <section className="rounded-2xl border border-dhl-red/30 bg-card p-4 shadow-sm">
      <h2 className="text-sm font-extrabold uppercase text-dhl-red">Usuarios GV</h2>
      <p className="mt-1 text-xs text-muted-foreground">Importe uma planilha com cabeçalho: A (Number), C (Dia), F (Nome) e V (Email). A hora da coluna C é removida.</p>
      <p className="mt-1 text-xs text-muted-foreground">A importação acrescenta registros sem apagar os anteriores. Linhas idênticas não são duplicadas.</p>
      <input ref={input} type="file" aria-label="Planilha Usuarios GV" accept=".xlsx,.xls,.xlsm,.xlsb,.csv,.txt" className="hidden" onChange={(evento) => void escolher(evento.target.files?.[0])} />
      <Button type="button" variant="outline" className="mt-3" disabled={lendo || importar.isPending} onClick={() => input.current?.click()}>{lendo ? <Loader2 className="animate-spin" /> : <UploadCloud />}Selecionar planilha</Button>
      {arquivo && previa && <div className="mt-3 space-y-3">
        <p className="text-xs font-semibold">{arquivo.nome}</p>
        {arquivo.planilha.abas.length > 1 && <select aria-label="Aba da planilha Usuarios GV" value={arquivo.aba} onChange={(evento) => setArquivo({ ...arquivo, aba: evento.target.value })} className="rounded-lg border border-dhl-red/30 bg-card p-2 text-xs">{arquivo.planilha.abas.map((aba) => <option key={aba}>{aba}</option>)}</select>}
        <p className="text-xs">{previa.registros.length} registros válidos · {previa.ignoradas} linhas ignoradas por campos ausentes ou data inválida.</p>
        <TabelaUsuariosGV registros={previa.registros.slice(0, 5)} />
        <Button disabled={!previa.registros.length || previa.registros.length > 20000 || importar.isPending} onClick={() => importar.mutate()}>{importar.isPending && <Loader2 className="animate-spin" />}Importar Usuarios GV</Button>
        {previa.registros.length > 20000 && <p className="text-xs text-dhl-red">Divida a planilha em arquivos de até 20.000 registros.</p>}
      </div>}
    </section>
    <section className="rounded-2xl border border-dhl-red/30 bg-card p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-dhl-red">Usuários importados · {consulta.data?.total ?? 0}</h3>
      {consulta.isLoading ? <Loader2 className="mx-auto my-8 animate-spin text-dhl-red" /> : consulta.isError ? <p role="alert" className="text-sm text-dhl-red">Não foi possível carregar Usuarios GV. <Button variant="outline" onClick={() => void consulta.refetch()}>Tentar novamente</Button></p> : <TabelaUsuariosGV registros={consulta.data?.registros ?? []} />}
      <div className="mt-3 flex items-center justify-end gap-3 text-xs">
        <Button variant="outline" size="sm" disabled={pagina === 0 || consulta.isFetching} onClick={() => setPagina(pagina - 1)}>Anterior</Button>
        <span>Página {pagina + 1}</span>
        <Button variant="outline" size="sm" disabled={consulta.isFetching || (pagina + 1) * 50 >= (consulta.data?.total ?? 0)} onClick={() => setPagina(pagina + 1)}>Próxima</Button>
      </div>
    </section>
  </div>;
}