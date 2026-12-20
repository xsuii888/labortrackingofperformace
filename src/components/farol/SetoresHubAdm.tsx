import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SETORES_HUB, TURNOS_HUB, chaveSetorHub, resolverSetorHub, rotuloSetorHub } from "@/lib/hub-setores";
import { carregarSetoresHubAdm, salvarSetoresHubAdm } from "@/lib/hub-setores.functions";

export function SetoresHubAdm() {
  const qc = useQueryClient();
  const carregar = useServerFn(carregarSetoresHubAdm);
  const salvarFn = useServerFn(salvarSetoresHubAdm);
  const consulta = useQuery({ queryKey: ["hub-setores-adm"], queryFn: () => carregar() });
  const [rascunho, setRascunho] = useState<Record<string, string>>({});
  const [turno, setTurno] = useState<string>(TURNOS_HUB[0]);
  const salvar = useMutation({
    mutationFn: () => salvarFn({ data: { configuracao: (consulta.data?.gestores ?? [])
      .filter((g) => rascunho[chaveSetorHub(g.gestor, g.turno)] !== undefined)
      .map((g) => ({ gestor: g.gestor, turno: g.turno as (typeof TURNOS_HUB)[number],
        setor: (rascunho[chaveSetorHub(g.gestor, g.turno)] ?? "") as "" | (typeof SETORES_HUB)[number] })) } }),
    onSuccess: async () => {
      toast.success("Setores HUB salvos."); setRascunho({});
      await Promise.all([qc.invalidateQueries({ queryKey: ["hub-setores-adm"] }), qc.invalidateQueries({ queryKey: ["farol"] })]);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível salvar."),
  });
  return <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-sm font-extrabold text-dhl-red uppercase">Setores HUB por turno</h2>
        <p className="mt-1 text-xs text-muted-foreground">Escolha o setor de cada gestor em cada turno. LR aparece como LR por padrão; HUB sem configuração permanece em Sem setor.</p></div>
      <Button disabled={!Object.keys(rascunho).length || salvar.isPending || consulta.isError} onClick={() => salvar.mutate()}>{salvar.isPending ? "Salvando…" : "Salvar setores"}</Button>
    </div>
    <div className="my-3 flex flex-wrap gap-2">{TURNOS_HUB.map((t) => <Button key={t} variant={turno === t ? "default" : "outline"} onClick={() => setTurno(t)}>{t}</Button>)}</div>
    {consulta.isLoading && <p>Carregando gestores…</p>}
    {consulta.isError && <p role="alert">Não foi possível carregar os setores. <Button variant="outline" onClick={() => consulta.refetch()}>Tentar novamente</Button></p>}
    <div className="overflow-x-auto"><table className="w-full min-w-[500px] text-xs">
      <thead className="bg-dhl-red text-dhl-cream"><tr><th className="p-2 text-left">Gestor</th><th className="p-2 text-left">Filial</th><th className="p-2 text-left">Setor</th></tr></thead>
      <tbody>{(consulta.data?.gestores ?? []).filter((g) => g.turno === turno).map((g) => {
        const chave = chaveSetorHub(g.gestor, g.turno);
        const atual = rascunho[chave] ?? resolverSetorHub(g.filial, g.gestor, g.turno, consulta.data?.configuracao ?? []);
        return <tr key={chave} className="border-b border-dhl-red/10"><td className="p-2 font-semibold">{g.gestor}</td><td className="p-2">{g.filial}</td><td className="p-2">
          <Select value={atual || "Sem setor"} onValueChange={(v) => setRascunho((p) => ({ ...p, [chave]: v === "Sem setor" ? "" : v }))}>
            <SelectTrigger aria-label={`Setor de ${g.gestor} no ${g.turno}`} className="min-w-44 bg-white"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="Sem setor">Sem setor</SelectItem>{SETORES_HUB.map((s) => <SelectItem key={s} value={s}>{rotuloSetorHub(s)}</SelectItem>)}</SelectContent>
          </Select>
        </td></tr>;
      })}</tbody>
    </table></div>
    <p className="mt-2 text-xs text-muted-foreground">As alterações só aparecem no Farol após salvar. Os lançamentos e os reports não são alterados.</p>
  </section>;
}