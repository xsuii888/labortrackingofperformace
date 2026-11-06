import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { siglaFilial } from "@/lib/farol";

const sel =
  "rounded-xl border border-dhl-red/40 bg-white px-2 py-1.5 text-xs font-semibold text-dhl-red";

type Colab = { registro: string; nome: string; filial: string };

export function ExternosAdm() {
  const qc = useQueryClient();
  const [filial, setFilial] = useState("");
  const [registro, setRegistro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const hc = useQuery({
    queryKey: ["externos-hc"],
    queryFn: async () => {
      const todos: Colab[] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await supabase
          .from("abs_head_count")
          .select("registro,nome,filial")
          .order("nome")
          .range(de, de + 999);
        if (error) throw error;
        todos.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return todos;
    },
  });
  const ext = useQuery({
    queryKey: ["externos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("externos")
        .select("id,registro,nome,filial")
        .order("nome");
      if (error) throw error;
      return data ?? [];
    },
  });

  const cadastrados = new Set((ext.data ?? []).map((e) => e.registro));
  const filiais = useMemo(
    () => [...new Set((hc.data ?? []).map((c) => c.filial))].filter(Boolean).sort(),
    [hc.data],
  );
  const opcoes = (hc.data ?? []).filter(
    (c) => (!filial || c.filial === filial) && !cadastrados.has(c.registro),
  );

  async function atualizar() {
    await qc.invalidateQueries({ queryKey: ["externos"] });
    await qc.invalidateQueries({ queryKey: ["farol"] });
  }

  async function adicionar() {
    const c = opcoes.find((o) => o.registro === registro);
    if (!c) return;
    setSalvando(true);
    const { error } = await supabase.from("externos").insert(c);
    setSalvando(false);
    if (error) { toast.error("Não foi possível adicionar."); return; }
    toast.success(`${c.nome} adicionado aos externos.`);
    setRegistro("");
    await atualizar();
  }

  async function remover(id: string) {
    const { error } = await supabase.from("externos").delete().eq("id", id);
    if (error) { toast.error("Não foi possível remover."); return; }
    toast.success("Removido dos externos.");
    await atualizar();
  }

  return (
    <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3">
      <h2 className="text-sm font-extrabold text-dhl-red uppercase">Externos</h2>
      <p className="mb-3 text-xs text-neutral-600">
        Colaboradores desta base têm a PAUSA abonada em todos os dias, desde que tenham CLMANU no histórico.
      </p>
      <div className="mb-3 flex flex-wrap gap-2">
        <select aria-label="Filial" className={sel} value={filial} onChange={(e) => { setFilial(e.target.value); setRegistro(""); }}>
          <option value="">Todas as filiais</option>
          {filiais.map((f) => <option key={f} value={f}>{siglaFilial(f)}</option>)}
        </select>
        <select aria-label="Colaborador" className={`${sel} min-w-64`} value={registro} onChange={(e) => setRegistro(e.target.value)}>
          <option value="">Escolha o colaborador</option>
          {opcoes.map((c) => <option key={c.registro} value={c.registro}>{c.nome} · {siglaFilial(c.filial)}</option>)}
        </select>
        <button type="button" disabled={!registro || salvando} onClick={adicionar} className="rounded-xl bg-dhl-red px-3 py-1.5 text-xs font-bold text-dhl-cream disabled:opacity-50">
          Adicionar
        </button>
      </div>
      {ext.isLoading || hc.isLoading ? (
        <Loader2 className="mx-auto size-6 animate-spin text-dhl-red" />
      ) : !ext.data?.length ? (
        <p className="text-xs text-neutral-600">Nenhum externo cadastrado.</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-dhl-red text-dhl-cream">
              <th className="p-1.5 text-left">Nome</th>
              <th className="p-1.5 text-left">Matrícula</th>
              <th className="p-1.5 text-left">Filial</th>
              <th className="p-1.5" />
            </tr>
          </thead>
          <tbody>
            {ext.data.map((e) => (
              <tr key={e.id} className="border-b border-dhl-red/10 bg-white">
                <td className="p-1.5 font-semibold">{e.nome}</td>
                <td className="p-1.5">{e.registro}</td>
                <td className="p-1.5">{siglaFilial(e.filial)}</td>
                <td className="p-1.5 text-center">
                  <button type="button" aria-label={`Remover ${e.nome}`} onClick={() => remover(e.id)} className="text-dhl-red">
                    <Trash2 className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
