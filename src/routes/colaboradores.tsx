import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { Layout } from "@/components/farol/Layout";
import { ATIVIDADES, fmtTempo, type ColabRow } from "@/lib/farol";
import { useFarol } from "@/lib/farol-data";

export const Route = createFileRoute("/colaboradores")({
  head: () => ({
    meta: [
      { title: "Farol de Lançamentos por Colaborador | Operação DHL" },
      {
        name: "description",
        content:
          "Detalhamento por colaborador dos lançamentos ISTART, PAUSA, LUNCH e IEND com tempos e ausências justificadas.",
      },
      { property: "og:title", content: "Farol de Lançamentos por Colaborador | Operação DHL" },
      {
        property: "og:description",
        content: "Tabela detalhada de lançamentos e tempos por colaborador da operação.",
      },
    ],
  }),
  component: Colaboradores,
});

type Col = { key: string; label: string; get: (r: ColabRow) => string };

const COLS: Col[] = [
  { key: "filial", label: "Filial", get: (r) => r.filial },
  { key: "matricula", label: "Registro", get: (r) => r.matricula },
  { key: "user_lms", label: "User LMS", get: (r) => r.user_lms },
  { key: "nome", label: "Nome", get: (r) => r.nome },
  { key: "gestor", label: "Gestor", get: (r) => r.gestor },
  { key: "cargo", label: "Cargo", get: (r) => r.cargo },
  { key: "turno", label: "Turno", get: (r) => r.turno },
];

function Colaboradores() {
  const { rows, isLoading } = useFarol();
  const [ordem, setOrdem] = useState<{ key: string; asc: boolean }>({ key: "filial", asc: true });

  const ordenadas = useMemo(() => {
    const col = COLS.find((c) => c.key === ordem.key);
    const val = (r: ColabRow) => {
      if (col) return col.get(r);
      const [tipo, at] = ordem.key.split(":") as [string, (typeof ATIVIDADES)[number]];
      if (tipo === "mark") return r.marcas[at].feito ? "1" : "0";
      return String(r.marcas[at].tempo ?? -1).padStart(8, "0");
    };
    return [...rows].sort((a, b) => (val(a) > val(b) ? 1 : -1) * (ordem.asc ? 1 : -1));
  }, [rows, ordem]);

  const sort = (key: string) =>
    setOrdem((p) => ({ key, asc: p.key === key ? !p.asc : true }));

  return (
    <Layout titulo="Farol de Lançamentos por Colaborador">
      <div className="overflow-hidden rounded-sm border-2 border-dhl-red bg-dhl-cream">
        <h2 className="bg-dhl-red px-2 py-1 text-center text-[11px] font-bold text-dhl-cream uppercase">
          Detalhamento — {ordenadas.length} colaboradores
        </h2>
        <div className="max-h-[calc(100vh-140px)] overflow-auto bg-white">
          <table className="w-full border-collapse text-[10px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-dhl-red text-dhl-cream">
                {COLS.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => sort(c.key)}
                    className="cursor-pointer border border-dhl-red-dark px-1 py-1 text-left font-bold whitespace-nowrap uppercase"
                  >
                    <span className="inline-flex items-center gap-0.5">
                      {c.label} <ArrowUpDown className="size-2.5 opacity-70" />
                    </span>
                  </th>
                ))}
                {ATIVIDADES.map((a) => [
                  <th
                    key={a}
                    onClick={() => sort(`mark:${a}`)}
                    className="cursor-pointer border border-dhl-red-dark px-1 py-1 font-bold whitespace-nowrap uppercase"
                  >
                    {a}
                  </th>,
                  <th
                    key={`${a}-t`}
                    onClick={() => sort(`time:${a}`)}
                    className="cursor-pointer border border-dhl-red-dark px-1 py-1 font-bold whitespace-nowrap uppercase"
                  >
                    Tempo {a}
                  </th>,
                ])}
                <th className="border border-dhl-red-dark px-1 py-1 font-bold uppercase">Motivo</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((r) => (
                <tr
                  key={r.user_lms}
                  className={
                    r.presente
                      ? "hover:bg-dhl-yellow/40"
                      : "bg-dhl-blue-soft font-semibold hover:brightness-95"
                  }
                >
                  {COLS.map((c) => (
                    <td
                      key={c.key}
                      className="border border-neutral-300 px-1 py-0.5 whitespace-nowrap"
                    >
                      {c.get(r)}
                    </td>
                  ))}
                  {ATIVIDADES.map((a) => [
                    <td
                      key={a}
                      className={`border border-neutral-300 px-1 py-0.5 text-center font-bold ${
                        !r.presente
                          ? ""
                          : r.marcas[a].feito
                            ? "bg-dhl-green text-white"
                            : "bg-dhl-red text-white"
                      }`}
                    >
                      {r.presente ? (r.marcas[a].feito ? 1 : 0) : "–"}
                    </td>,
                    <td
                      key={`${a}-t`}
                      className="border border-neutral-300 px-1 py-0.5 text-center whitespace-nowrap"
                    >
                      {fmtTempo(r.marcas[a].tempo)}
                    </td>,
                  ])}
                  <td className="border border-neutral-300 px-1 py-0.5 whitespace-nowrap">
                    {r.motivo ?? ""}
                  </td>
                </tr>
              ))}
              {!ordenadas.length && !isLoading && (
                <tr>
                  <td colSpan={16} className="p-4 text-center font-bold text-dhl-red">
                    Nenhum colaborador para os filtros selecionados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
