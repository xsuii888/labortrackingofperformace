import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { definirAcesso, listarPerfis, recusarAcesso } from "@/lib/acesso";
import { useSessao } from "@/lib/auth";

const STATUS: Record<string, string> = {
  pendente: "bg-dhl-yellow text-dhl-red",
  aprovado: "bg-dhl-green text-white",
  recusado: "bg-dhl-red text-dhl-cream",
};

/** Aba ADM · Aprovações — libera acesso e define o papel de cada conta. */
export function PainelAprovacoes() {
  const qc = useQueryClient();
  const { sessao } = useSessao();
  const perfis = useQuery({ queryKey: ["perfis"], queryFn: listarPerfis });

  const aprovar = useMutation({
    mutationFn: ({ id, papel }: { id: string; papel: "admin" | "leitura" }) =>
      definirAcesso(id, papel, sessao.userId),
    onSuccess: () => {
      toast.success("Acesso atualizado");
      qc.invalidateQueries({ queryKey: ["perfis"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const recusar = useMutation({
    mutationFn: (id: string) => recusarAcesso(id),
    onSuccess: () => {
      toast.success("Acesso recusado");
      qc.invalidateQueries({ queryKey: ["perfis"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!sessao.isAdmin)
    return (
      <p className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-4 text-center text-xs font-bold text-dhl-red uppercase">
        Somente administradores podem gerenciar acessos.
      </p>
    );

  return (
    <section className="overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm">
      <h2 className="flex items-center gap-2 bg-dhl-red px-3 py-2 text-[11px] font-bold text-dhl-cream uppercase">
        <ShieldCheck className="size-3.5" /> Aprovações de acesso
      </h2>
      <div className="max-h-[65vh] overflow-auto bg-white">
        <table className="w-full border-collapse text-[11px]">
          <thead className="sticky top-0 bg-dhl-red text-dhl-cream">
            <tr>
              {["E-mail", "Nome", "Status", "Papel", "Ações"].map((h) => (
                <th key={h} className="border-r border-dhl-cream/25 px-2 py-1.5 text-left font-bold uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(perfis.data ?? []).map((p) => (
              <tr key={p.id} className="odd:bg-white even:bg-dhl-cream/40">
                <td className="border-b border-neutral-200 px-2 py-1.5">{p.email}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">{p.nome}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS[p.status_acesso]}`}>
                    {p.status_acesso}
                  </span>
                </td>
                <td className="border-b border-neutral-200 px-2 py-1.5 font-bold uppercase">{p.papel}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">
                  <div className="flex flex-wrap gap-1">
                    <button
                      onClick={() => aprovar.mutate({ id: p.id, papel: "leitura" })}
                      className="rounded-lg bg-dhl-green px-2 py-1 text-[10px] font-bold text-white uppercase hover:opacity-90"
                    >
                      <Check className="mr-1 inline size-3" />
                      Leitura
                    </button>
                    <button
                      onClick={() => aprovar.mutate({ id: p.id, papel: "admin" })}
                      className="rounded-lg bg-dhl-red px-2 py-1 text-[10px] font-bold text-dhl-cream uppercase hover:opacity-90"
                    >
                      Admin
                    </button>
                    <button
                      onClick={() => recusar.mutate(p.id)}
                      className="rounded-lg border border-dhl-red/40 px-2 py-1 text-[10px] font-bold text-dhl-red uppercase hover:bg-dhl-yellow"
                    >
                      <X className="mr-1 inline size-3" />
                      Recusar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {perfis.isLoading && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-dhl-red">
                  <Loader2 className="inline size-4 animate-spin" />
                </td>
              </tr>
            )}
            {!perfis.isLoading && !(perfis.data ?? []).length && (
              <tr>
                <td colSpan={5} className="p-4 text-center font-bold text-dhl-red">
                  Nenhuma conta cadastrada
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
