import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Search } from "lucide-react";
import { Layout } from "@/components/farol/Layout";
import { ATIVIDADES, fmtPct, limparAcentos } from "@/lib/farol";
import { useFarol } from "@/lib/farol-data";

export const Route = createFileRoute("/span")({
  head: () => ({
    meta: [
      { title: "Span of Control | Head Count AUX LOG DHL" },
      {
        name: "description",
        content:
          "Head count dos auxiliares logísticos I e II do ABS, com filial, nome, cargo e a aderência individual de lançamentos.",
      },
      { property: "og:title", content: "Span of Control | Head Count AUX LOG DHL" },
      {
        property: "og:description",
        content: "Head count AUX LOG I e II com aderência individual por colaborador.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SpanOfControl,
});

type Linha = { filial: string; nome: string; cargo: string; gestor: string; pct: number };

function SpanOfControl() {
  const { rows, isLoading } = useFarol();
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<{ key: keyof Linha; asc: boolean }>({
    key: "filial",
    asc: true,
  });

  const linhas = useMemo(() => {
    // Soma dos lançamentos de cada colaborador em todos os dias selecionados.
    const map = new Map<string, { filial: string; nome: string; cargo: string; gestor: string; ok: number; total: number }>();
    for (const r of rows) {
      const cur =
        map.get(r.registro) ?? { filial: r.filial, nome: r.nome, cargo: r.cargo, gestor: r.gestor, ok: 0, total: 0 };
      if (r.considerado) {
        for (const a of ATIVIDADES) {
          cur.total += 1;
          if (r.marcas[a].feito) cur.ok += 1;
        }
      }
      map.set(r.registro, cur);
    }
    const termo = limparAcentos(busca);
    const base: Linha[] = [...map.values()]
      .map((v) => ({ filial: v.filial, nome: v.nome, cargo: v.cargo, gestor: v.gestor, pct: v.total ? v.ok / v.total : 0 }))
      .filter((l) => !termo || limparAcentos(`${l.nome} ${l.filial} ${l.cargo} ${l.gestor}`).includes(termo));

    return base.sort((a, b) => {
      const x = a[ordem.key];
      const y = b[ordem.key];
      return (x > y ? 1 : x < y ? -1 : 0) * (ordem.asc ? 1 : -1);
    });
  }, [rows, busca, ordem]);

  const sort = (key: keyof Linha) =>
    setOrdem((p) => ({ key, asc: p.key === key ? !p.asc : true }));

  const COLS: { key: keyof Linha; label: string }[] = [
    { key: "filial", label: "Filial" },
    { key: "nome", label: "Colaborador" },
    { key: "cargo", label: "Cargo" },
    { key: "gestor", label: "Gestor" },
    { key: "pct", label: "Aderência" },
  ];

  return (
    <Layout titulo="Span of Control">
      <section className="overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-dhl-red px-3 py-2">
          <h2 className="text-[11px] font-bold text-dhl-cream uppercase">
            Head Count AUX LOG I e II — {linhas.length}
          </h2>
          <label className="flex items-center gap-1 rounded-xl bg-white px-2 py-1">
            <Search className="size-3.5 text-dhl-red" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar colaborador, filial ou gestor"
              className="w-52 bg-transparent text-[11px] outline-none sm:w-72"
            />
          </label>
        </div>
        <div className="max-h-[75vh] overflow-auto bg-white">
          <table className="w-full border-collapse text-[11px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-dhl-red text-dhl-cream">
                {COLS.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => sort(c.key)}
                    className="cursor-pointer border-r border-dhl-cream/25 px-2 py-1.5 text-left font-bold uppercase transition-colors hover:bg-dhl-red-dark"
                  >
                    <span className="inline-flex items-center gap-0.5">
                      {c.label} <ArrowUpDown className="size-2.5 opacity-70" />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={`${l.filial}-${l.nome}`} className="odd:bg-white even:bg-dhl-cream/40">
                  <td className="border-r border-b border-neutral-200 px-2 py-1 font-bold whitespace-nowrap">
                    {l.filial}
                  </td>
                  <td className="border-r border-b border-neutral-200 px-2 py-1 whitespace-nowrap">
                    {l.nome}
                  </td>
                  <td className="border-r border-b border-neutral-200 px-2 py-1 whitespace-nowrap">
                    {l.cargo}
                  </td>
                  <td className="border-r border-b border-neutral-200 px-2 py-1 whitespace-nowrap">
                    {l.gestor || "—"}
                  </td>
                  <td className="border-b border-neutral-200 px-2 py-1">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            l.pct >= 0.85 ? "bg-dhl-green" : "bg-dhl-red"
                          }`}
                          style={{ width: `${Math.round(l.pct * 100)}%` }}
                        />
                      </div>
                      <span className="w-14 text-right font-extrabold text-neutral-800">
                        {fmtPct(l.pct)}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
              {!linhas.length && !isLoading && (
                <tr>
                  <td colSpan={5} className="p-4 text-center font-bold text-dhl-red">
                    Nenhum colaborador para os filtros selecionados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  );
}
