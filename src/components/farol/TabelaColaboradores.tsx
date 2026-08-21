import { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";
import { ATIVIDADES, ehAuxiliar, fmtTempo, limparAcentos, type ColabRow } from "@/lib/farol";
import { rotuloEscala } from "@/lib/escala";
import { useFarol } from "@/lib/farol-data";

/** Mostra apenas a sigla da filial (remove "FILIAL", "CD", códigos etc.). */
function siglaFilial(v: string) {
  const limpo = (v ?? "")
    .replace(/\bFILIA(?:L|IS)\b/gi, "")
    .replace(/[-–—]/g, " ")
    .trim();
  const partes = limpo.split(/\s+/).filter(Boolean);
  return (partes[0] ?? "").toUpperCase();
}

type Col = { key: string; label: string; w: string; get: (r: ColabRow) => string };

const COLS: Col[] = [
  { key: "filial", label: "Filial", w: "3.5%", get: (r) => siglaFilial(r.filial) },
  { key: "registro", label: "Registro", w: "5.5%", get: (r) => r.registro },
  { key: "usuario", label: "User LMS", w: "6.5%", get: (r) => r.usuario },
  { key: "nome", label: "Nome", w: "15%", get: (r) => r.nome },
  { key: "gestor", label: "Gestor", w: "11%", get: (r) => r.gestor },
  { key: "cargo", label: "Cargo", w: "5%", get: (r) => r.cargo },
  { key: "turno", label: "Turno", w: "5%", get: (r) => r.turno },
  { key: "escala", label: "Escala", w: "5.5%", get: (r) => rotuloEscala(r.escala) },
];

/** Tabela detalhada de colaboradores, exibida logo abaixo das aderências. */
export function TabelaColaboradores() {
  const { rows, isLoading } = useFarol();
  const [ordem, setOrdem] = useState<{ key: string; asc: boolean }>({ key: "filial", asc: true });
  const [busca, setBusca] = useState("");

  const ordenadas = useMemo(() => {
    const termo = limparAcentos(busca);
    // O cálculo de aderência considera todos os cargos; a tabela mostra só AUX LOG I e II.
    const base = rows.filter((r) => ehAuxiliar(r.cargo));
    const filtradas = termo
      ? base.filter((r) =>
          limparAcentos(`${r.nome} ${r.usuario} ${r.registro} ${r.gestor}`).includes(termo),
        )
      : base;

    const col = COLS.find((c) => c.key === ordem.key);
    const val = (r: ColabRow) => {
      if (col) return col.get(r);
      const [tipo, at] = ordem.key.split(":") as [string, (typeof ATIVIDADES)[number]];
      if (tipo === "mark") return r.marcas[at].feito ? "1" : "0";
      return String(r.marcas[at].tempo ?? -1).padStart(8, "0");
    };
    return [...filtradas].sort((a, b) => (val(a) > val(b) ? 1 : -1) * (ordem.asc ? 1 : -1));
  }, [rows, ordem, busca]);

  const sort = (key: string) => setOrdem((p) => ({ key, asc: p.key === key ? !p.asc : true }));

  return (
    <section className="animate-in fade-in-0 slide-in-from-bottom-2 overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm duration-500">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-dhl-red px-3 py-2">
        <h2 className="text-[11px] font-bold text-dhl-cream uppercase">
          Colaboradores — {ordenadas.length}
        </h2>
        <label className="flex items-center gap-1 rounded-xl bg-white px-2 py-1">
          <Search className="size-3.5 text-dhl-red" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar colaborador, gestor ou matrícula"
            className="w-52 bg-transparent text-[11px] outline-none sm:w-72"
          />
        </label>
      </div>
      <div className="max-h-[70vh] overflow-x-hidden overflow-y-auto bg-white">
        <table className="w-full table-fixed border-collapse text-[10px] leading-none font-bold">
          <colgroup>
            {COLS.map((c) => (
              <col key={c.key} style={{ width: c.w }} />
            ))}
            {ATIVIDADES.map((a) => [
              <col key={a} style={{ width: "2.6%" }} />,
              <col key={`${a}-t`} style={{ width: "5.6%" }} />,
            ])}
            <col style={{ width: "6%" }} />
          </colgroup>
          <thead className="sticky top-0 z-10">
            <tr className="bg-dhl-red text-dhl-cream">
              {COLS.map((c) => (
                <th
                  key={c.key}
                  onClick={() => sort(c.key)}
                  className="cursor-pointer border-r border-dhl-cream/25 px-1 py-1 text-left text-[9px] font-bold uppercase transition-colors hover:bg-dhl-red-dark"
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
                  className="cursor-pointer border-r border-dhl-cream/25 px-1 py-1 text-center text-[9px] font-bold uppercase transition-colors hover:bg-dhl-red-dark"
                >
                  {a}
                </th>,
                <th
                  key={`${a}-t`}
                  onClick={() => sort(`time:${a}`)}
                  className="cursor-pointer border-r border-dhl-cream/25 px-1 py-1 text-center text-[9px] font-bold uppercase transition-colors hover:bg-dhl-red-dark"
                >
                  Tempo de {a}
                </th>,
              ])}
              <th className="px-1 py-1 text-[9px] font-bold uppercase">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((r) => (
              <tr
                key={`${r.dia}-${r.registro}`}
                className={`transition-colors odd:bg-white even:bg-dhl-cream/40 ${
                  r.ausente
                    ? "bg-dhl-blue-soft font-semibold"
                    : !r.escalado
                      ? "text-neutral-500"
                      : "hover:bg-dhl-yellow/40"
                }`}
              >
                {COLS.map((c) => (
                  <td
                    key={c.key}
                    className="truncate border-r border-b border-neutral-200 px-1 py-0 whitespace-nowrap"
                    title={c.get(r)}
                  >
                    {c.get(r)}
                  </td>
                ))}
                {ATIVIDADES.map((a) => [
                  <td key={a} className="border-r border-b border-neutral-200 px-1 py-0 text-center">
                    <span
                      className={`inline-flex size-5 items-center justify-center rounded text-[11px] font-black leading-none text-white shadow-sm ring-1 ring-black/10 ${
                        !r.considerado
                          ? "bg-neutral-400"
                          : r.marcas[a].feito
                            ? "bg-dhl-green"
                            : "bg-dhl-red"
                      }`}
                      title={r.considerado ? (r.marcas[a].feito ? "Lançado" : "Não lançado") : "Não considerado"}
                    >
                      {!r.considerado ? "–" : r.marcas[a].feito ? "1" : "0"}
                    </span>
                  </td>,
                  <td
                    key={`${a}-t`}
                    className="border-r border-b border-neutral-200 px-1 py-0 text-center whitespace-nowrap"
                  >
                    {fmtTempo(r.marcas[a].tempo)}
                  </td>,
                ])}
                <td className="truncate border-r border-b border-neutral-200 px-1 py-0 whitespace-nowrap">
                  {r.motivo ?? (!r.escalado ? "Fora de escala" : "")}
                </td>
              </tr>
            ))}
            {!ordenadas.length && !isLoading && (
              <tr>
                <td colSpan={18} className="p-4 text-center font-bold text-dhl-red">
                  Nenhum colaborador para os filtros selecionados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
