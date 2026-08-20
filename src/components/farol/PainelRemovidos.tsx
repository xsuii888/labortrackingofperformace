import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { listarRemovidos, restaurarColaborador } from "@/lib/acesso";
import { useSessao } from "@/lib/auth";

/** Aba ADM · Removidos — colaboradores ocultos do Farol, prontos para retornar. */
export function PainelRemovidos() {
  const qc = useQueryClient();
  const { sessao } = useSessao();
  const q = useQuery({ queryKey: ["removidos"], queryFn: listarRemovidos });

  const restaurar = useMutation({
    mutationFn: (registro: string) => restaurarColaborador(registro),
    onSuccess: () => {
      toast.success("Colaborador restaurado");
      qc.invalidateQueries({ queryKey: ["removidos"] });
      qc.invalidateQueries({ queryKey: ["registros-removidos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm">
      <h2 className="flex items-center gap-2 bg-dhl-red px-3 py-2 text-[11px] font-bold text-dhl-cream uppercase">
        <Trash2 className="size-3.5" /> Colaboradores removidos — {(q.data ?? []).length}
      </h2>
      <div className="max-h-[65vh] overflow-auto bg-white">
        <table className="w-full border-collapse text-[11px]">
          <thead className="sticky top-0 bg-dhl-red text-dhl-cream">
            <tr>
              {["Registro", "Nome", "Filial", "Cargo", "Removido por", "Ação"].map((h) => (
                <th key={h} className="border-r border-dhl-cream/25 px-2 py-1.5 text-left font-bold uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(q.data ?? []).map((r) => (
              <tr key={r.id} className="odd:bg-white even:bg-dhl-cream/40">
                <td className="border-b border-neutral-200 px-2 py-1.5">{r.registro}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">{r.nome}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">{r.filial}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">{r.cargo}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">{r.removido_email}</td>
                <td className="border-b border-neutral-200 px-2 py-1.5">
                  <button
                    disabled={!sessao.isAdmin}
                    onClick={() => restaurar.mutate(r.registro)}
                    className="rounded-lg bg-dhl-green px-2 py-1 text-[10px] font-bold text-white uppercase hover:opacity-90 disabled:opacity-40"
                  >
                    <RotateCcw className="mr-1 inline size-3" />
                    Restaurar
                  </button>
                </td>
              </tr>
            ))}
            {q.isLoading && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-dhl-red">
                  <Loader2 className="inline size-4 animate-spin" />
                </td>
              </tr>
            )}
            {!q.isLoading && !(q.data ?? []).length && (
              <tr>
                <td colSpan={6} className="p-4 text-center font-bold text-dhl-red">
                  Nenhum colaborador removido
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
