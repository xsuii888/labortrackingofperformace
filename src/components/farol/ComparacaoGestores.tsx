import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { statusGestor, type ComparacaoGestor, type StatusComparacao } from "@/lib/import-utils";
import { limparAcentos } from "@/lib/farol";

const ESTILO: Record<StatusComparacao, { cls: string; rotulo: string }> = {
  igual: { cls: "bg-dhl-green/20", rotulo: "Iguais" },
  divergente: { cls: "bg-dhl-yellow/50", rotulo: "Divergentes" },
  faltando: { cls: "bg-dhl-red/20", rotulo: "Faltando" },
};

const FILTROS: (StatusComparacao | "todos")[] = ["todos", "igual", "divergente", "faltando"];

function useComparacao() {
  return useQuery({
    queryKey: ["gestores_base"],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = supabase as any;
      const { data, error } = await client
        .from("gestores_base")
        .select("user_norm,usuario,matricula,nome,gestor_hc,gestor_lms,gestor_abs,dia_ausente")
        .order("usuario");
      if (error) throw error;
      return (data ?? []) as ComparacaoGestor[];
    },
  });
}

/** Comparativo de gestores entre as bases LMS e ABS, com busca e filtros. */
export function ComparacaoGestores() {
  const { data = [], isLoading } = useComparacao();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<StatusComparacao | "todos">("todos");

  const linhas = useMemo(() => {
    const termo = limparAcentos(busca);
    return data
      .map((r) => ({ ...r, status: statusGestor(r) }))
      .filter((r) => (filtro === "todos" ? true : r.status === filtro))
      .filter((r) =>
        termo
          ? limparAcentos(
              `${r.usuario} ${r.nome ?? ""} ${r.gestor_lms ?? ""} ${r.gestor_abs ?? ""}`,
            ).includes(termo)
          : true,
      );
  }, [data, busca, filtro]);

  const totais = useMemo(() => {
    const t = { igual: 0, divergente: 0, faltando: 0 } as Record<StatusComparacao, number>;
    for (const r of data) t[statusGestor(r)] += 1;
    return t;
  }, [data]);

  return (
    <section className="animate-in fade-in-0 slide-in-from-bottom-2 overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm duration-500">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-dhl-red px-3 py-2">
        <h2 className="text-[11px] font-bold text-dhl-cream uppercase">
          Comparação de gestores entre bases — {linhas.length} usuários
        </h2>
        <label className="flex items-center gap-1 rounded-xl bg-white px-2 py-1">
          <Search className="size-3.5 text-dhl-red" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar usuário ou gestor"
            className="w-48 bg-transparent text-[11px] outline-none sm:w-64"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5 px-3 py-2">
        {FILTROS.map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`rounded-full border border-dhl-red/40 px-3 py-1 text-[11px] font-bold transition-all hover:-translate-y-0.5 active:scale-95 ${
              filtro === f ? "bg-dhl-red text-dhl-cream" : "bg-white text-dhl-red"
            }`}
          >
            {f === "todos" ? `Todos (${data.length})` : `${ESTILO[f].rotulo} (${totais[f]})`}
          </button>
        ))}
      </div>

      <div className="max-h-[60vh] overflow-auto bg-white">
        <table className="w-full border-collapse text-[11px]">
          <thead className="sticky top-0 z-10 bg-dhl-red text-dhl-cream">
            <tr>
              {["Usuário", "Nome", "Gestor no LMS", "Gestor no ABS", "Situação"].map((h) => (
                <th key={h} className="px-2 py-1.5 text-left font-bold uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((r) => (
              <tr
                key={r.user_norm}
                className={`transition-colors ${ESTILO[r.status].cls} hover:brightness-95`}
              >
                <td className="border-b border-neutral-200 px-2 py-1 font-semibold">{r.usuario}</td>
                <td className="border-b border-neutral-200 px-2 py-1">{r.nome ?? "—"}</td>
                <td className="border-b border-neutral-200 px-2 py-1">{r.gestor_lms ?? "—"}</td>
                <td className="border-b border-neutral-200 px-2 py-1">{r.gestor_abs ?? "—"}</td>
                <td className="border-b border-neutral-200 px-2 py-1 font-bold">
                  {ESTILO[r.status].rotulo}
                </td>
              </tr>
            ))}
            {!linhas.length && (
              <tr>
                <td colSpan={5} className="p-4 text-center font-bold text-dhl-red">
                  {isLoading ? "Carregando comparação…" : "Nenhum usuário encontrado"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
