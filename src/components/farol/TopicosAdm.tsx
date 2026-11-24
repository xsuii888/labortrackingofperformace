import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, CornerDownRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { criarTopico, excluirTopico } from "@/lib/topicos.functions";

export type Topico = { id: string; parent_id: string | null; titulo: string; resposta: string; ordem: number; created_at: string };

export const topicosQuery = {
  queryKey: ["topicos"],
  queryFn: async (): Promise<Topico[]> => {
    const { data, error } = await supabase.from("topicos").select("*").order("ordem").order("created_at");
    if (error) throw error;
    return ((data ?? []) as Topico[]).sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR", { sensitivity: "base" }));
  },
};

function NovoTopico({ parentId, onDone }: { parentId: string | null; onDone?: () => void }) {
  const qc = useQueryClient();
  const [titulo, setTitulo] = useState("");
  const [resposta, setResposta] = useState("");
  const [salvando, setSalvando] = useState(false);
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return;
    setSalvando(true);
    const error = await criarTopico({ data: { parent_id: parentId, titulo: titulo.trim(), resposta: resposta.trim() } }).then(() => null, (e) => e);
    setSalvando(false);
    if (error) { toast.error("Não foi possível salvar."); return; }
    setTitulo(""); setResposta("");
    await qc.invalidateQueries({ queryKey: ["topicos"] });
    toast.success(parentId ? "Subtópico criado." : "Tópico criado.");
    onDone?.();
  }
  return (
    <form onSubmit={salvar} className="space-y-2">
      <Input placeholder={parentId ? "Título do subtópico" : "Título do tópico"} value={titulo} onChange={(e) => setTitulo(e.target.value)} className="bg-white" required />
      <Textarea placeholder="Resposta" value={resposta} onChange={(e) => setResposta(e.target.value)} className="bg-white" rows={3} />
      <Button type="submit" size="sm" disabled={salvando}><Plus /> {parentId ? "Adicionar subtópico" : "Criar tópico"}</Button>
    </form>
  );
}

function ItemTopico({ t, todos, nivel }: { t: Topico; todos: Topico[]; nivel: number }) {
  const qc = useQueryClient();
  const [addSub, setAddSub] = useState(false);
  const filhos = todos.filter((x) => x.parent_id === t.id);
  async function excluir() {
    if (!confirm(`Excluir "${t.titulo}" e seus subtópicos?`)) return;
    const error = await excluirTopico({ data: { id: t.id } }).then(() => null, (e) => e);
    if (error) { toast.error("Não foi possível excluir."); return; }
    await qc.invalidateQueries({ queryKey: ["topicos"] });
  }
  return (
    <div className={nivel ? "ml-5 border-l-2 border-dhl-red/20 pl-3" : ""}>
      <div className="rounded-xl border border-dhl-red/20 bg-white p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-1 font-bold text-dhl-red">{nivel > 0 && <CornerDownRight className="size-4" />}{t.titulo}</p>
            {t.resposta && <p className="mt-1 text-sm whitespace-pre-wrap text-neutral-700">{t.resposta}</p>}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="outline" onClick={() => setAddSub((v) => !v)}><Plus /> Subtópico</Button>
            <Button size="icon" variant="ghost" aria-label="Excluir" onClick={excluir}><Trash2 className="text-dhl-red" /></Button>
          </div>
        </div>
        {addSub && <div className="mt-3"><NovoTopico parentId={t.id} onDone={() => setAddSub(false)} /></div>}
      </div>
      {filhos.length > 0 && <div className="mt-2 space-y-2">{filhos.map((f) => <ItemTopico key={f.id} t={f} todos={todos} nivel={nivel + 1} />)}</div>}
    </div>
  );
}

export function TopicosAdm() {
  const { data = [], isLoading } = useQuery(topicosQuery);
  const raiz = data.filter((t) => !t.parent_id);
  return (
    <div className="grid gap-3 md:grid-cols-[320px_1fr]">
      <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-4">
        <h2 className="mb-3 font-extrabold text-dhl-red uppercase">Novo tópico</h2>
        <NovoTopico parentId={null} />
      </section>
      <section className="space-y-2 rounded-2xl border border-dhl-red/30 bg-dhl-cream p-4">
        <h2 className="font-extrabold text-dhl-red uppercase">Tópicos do L.E.E</h2>
        {isLoading ? <p className="text-sm">Carregando…</p> : raiz.length === 0 ? <p className="text-sm text-neutral-600">Nenhum tópico criado.</p> : raiz.map((t) => <ItemTopico key={t.id} t={t} todos={data} nivel={0} />)}
      </section>
    </div>
  );
}
