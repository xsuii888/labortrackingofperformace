import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { decidirSolicitacaoAcesso, listarSolicitacoesAcesso, type SolicitacaoAcesso } from "@/lib/acesso.functions";

export function AprovacoesAdm() {
  const qc = useQueryClient();
  const listar = useServerFn(listarSolicitacoesAcesso);
  const decidir = useServerFn(decidirSolicitacaoAcesso);
  const consulta = useQuery({ queryKey: ["solicitacoes-acesso"], queryFn: () => listar(), retry: false });
  const [niveis, setNiveis] = useState<Record<string, "admin" | "user">>({});
  const [busca, setBusca] = useState("");
  const mutacao = useMutation({
    mutationFn: ({ item, decisao }: { item: SolicitacaoAcesso; decisao: "aprovar" | "recusar" | "remover" }) =>
      decidir({ data: { email: item.email, decisao, nivel: niveis[item.email] ?? item.nivel } }),
    onSuccess: async (r) => {
      toast.success(r.aprovado ? "Acesso e nível atualizados." : "Acesso removido ou recusado.");
      setNiveis({});
      await Promise.all([qc.invalidateQueries({ queryKey: ["solicitacoes-acesso"] }), qc.invalidateQueries({ queryKey: ["sessao-adm"] }), qc.invalidateQueries({ queryKey: ["sessao-site"] })]);
    }, onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível concluir."),
  });
  const itens = consulta.data ?? [];
  const aprovados = itens.filter((i) => i.status === "aprovado").length;
  const pendentes = itens.filter((i) => i.status === "pendente").length;
  return <section className="rounded-2xl border border-dhl-red/30 bg-card p-4 shadow-sm">
    <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-sm font-extrabold text-dhl-red uppercase">Acessos</h2>
        <p className="mt-1 text-xs text-muted-foreground">Veja quem tem acesso ao Farol, aprove solicitações e escolha o nível Farol ou ADM.</p>
        <p className="mt-1 text-xs text-muted-foreground">Os aprovados continuam aprovados ao criar a primeira senha. ADM exige e-mail confirmado e nível ADM ativo.</p></div>
      <p className="rounded-md bg-dhl-yellow px-2 py-1 text-xs font-bold text-dhl-red">{aprovados} aprovados · {pendentes} pendentes</p>
    </header>
    <Input aria-label="Buscar e-mail nos acessos" placeholder="Buscar e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} className="mb-3 max-w-sm" />
    {consulta.isLoading ? <Loader2 className="mx-auto my-8 animate-spin text-dhl-red" /> : consulta.isError
      ? <div role="alert" className="text-destructive">Não foi possível carregar os acessos. <Button variant="outline" onClick={() => consulta.refetch()}>Tentar novamente</Button></div>
      : <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[700px] text-sm">
        <thead className="bg-dhl-red text-dhl-cream"><tr><th className="p-3 text-left">E-mail</th><th className="p-3 text-left">Situação</th><th className="p-3 text-left">Nível de acesso</th><th className="p-3 text-left">Ações</th></tr></thead>
        <tbody>{itens.filter((i) => i.email.includes(busca.trim().toLowerCase())).map((item) => <tr key={item.email} className="border-t border-border">
          <td className="p-3 font-semibold">{item.email}</td>
          <td className="p-3">{item.status === "aprovado" ? "Aprovado" : item.status === "pendente" ? "Pendente" : "Sem acesso"}</td>
          <td className="p-3"><Select value={niveis[item.email] ?? item.nivel} disabled={mutacao.isPending}
            onValueChange={(v) => setNiveis((p) => ({ ...p, [item.email]: v === "admin" ? "admin" : "user" }))}>
            <SelectTrigger aria-label={`Nível de acesso de ${item.email}`} className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="user">Farol</SelectItem><SelectItem value="admin">ADM</SelectItem></SelectContent>
          </Select></td>
          <td className="p-3"><div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={mutacao.isPending} onClick={() => mutacao.mutate({ item, decisao: "aprovar" })}>{item.status === "aprovado" ? "Salvar nível" : "Aprovar acesso"}</Button>
            {item.status !== "recusado" && <Button size="sm" variant="destructive" disabled={mutacao.isPending}
              onClick={() => mutacao.mutate({ item, decisao: item.status === "aprovado" ? "remover" : "recusar" })}>{item.status === "aprovado" ? "Remover acesso" : "Recusar"}</Button>}
          </div></td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
