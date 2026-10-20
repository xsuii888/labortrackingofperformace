import { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";
import {
  ATIVIDADES,
  ehAuxiliar,
  fmtTempo,
  limparAcentos,
  siglaFilial,
  type ColabRow,
} from "@/lib/farol";
import { rotuloEscala } from "@/lib/escala";
import { useFarol } from "@/lib/farol-data";
import { destaqueTempo, motivoDestaque, statusTempo } from "@/lib/istart";

const COM_STATUS = new Set(["ISTART", "PAUSA", "LUNCH"]);

function CelulaStatus({ atividade, tempo }: { atividade: (typeof ATIVIDADES)[number]; tempo: number | null }) {
  const st = statusTempo(atividade, tempo);
  if (!st) return null;
  const cor = st === "saudavel" ? "bg-dhl-green" : st === "fora" ? "bg-dhl-yellow" : "bg-dhl-red";
  return (
    <span className="inline-flex items-center gap-0.5 text-[8px] leading-none">
      <span className={`inline-block size-2 shrink-0 rounded-full ${cor}`} />
      {st === "saudavel" ? "Saudável" : "Fora"}
    </span>
  );
}

type Col = { key: string; label: string; w: string; get: (r: ColabRow) => string };

const COLS: Col[] = [
  { key: "filial", label: "Filial", w: "3.5%", get: (r) => siglaFilial(r.filial) },
  { key: "registro", label: "Registro", w: "5.5%", get: (r) => r.registro },
  { key: "usuario", label: "User LMS", w: "5.5%", get: (r) => r.usuario },
  { key: "nome", label: "Nome", w: "12.5%", get: (r) => r.nome },
  { key: "gestor", label: "Gestor", w: "8.5%", get: (r) => r.gestor },
  { key: "cargo", label: "Cargo", w: "5%", get: (r) => r.cargo },
  { key: "turno", label: "Turno", w: "5%", get: (r) => r.turno },
  { key: "escala", label: "Escala", w: "4.5%", get: (r) => rotuloEscala(r.escala) },
];

type TabelaBaseProps = {
  rows: ColabRow[];
  sectionId: string;
  isLoading?: boolean;
  captura?: boolean;
  busca?: string;
  onBusca?: (valor: string) => void;
  onSort?: (key: string) => void;
};

function TabelaBase({
  rows,
  sectionId,
  isLoading = false,
  captura = false,
  busca = "",
  onBusca,
  onSort,
}: TabelaBaseProps) {
  return (
    <section
      id={sectionId}
      data-capture-table={captura ? "true" : undefined}
      className={`${captura ? "overflow-visible" : "animate-in fade-in-0 slide-in-from-bottom-2 overflow-hidden duration-500"} rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-dhl-red px-3 py-2">
        <h2 className="text-[11px] font-bold text-dhl-cream uppercase">
          Colaboradores — {rows.length}
        </h2>
        {!captura && onBusca && (
          <label className="flex items-center gap-1 rounded-xl bg-white px-2 py-1">
            <Search className="size-3.5 text-dhl-red" />
            <input
              value={busca}
              onChange={(e) => onBusca(e.target.value)}
              placeholder="Buscar colaborador, gestor ou matrícula"
              className="w-52 bg-transparent text-[11px] outline-none sm:w-72"
            />
          </label>
        )}
      </div>
      <div
        className={`${captura ? "overflow-visible" : "max-h-[70vh] overflow-x-hidden overflow-y-auto"} bg-white`}
      >
        <table className="w-full table-fixed border-collapse text-[10px] leading-none font-bold">
          <colgroup>
            {COLS.map((c) => (
              <col key={c.key} style={{ width: c.w }} />
            ))}
            {ATIVIDADES.map((a) => [
              <col key={a} style={{ width: "2.6%" }} />,
              ...(COM_STATUS.has(a) ? [<col key={`${a}-s`} style={{ width: "3.5%" }} />] : []),
              <col key={`${a}-t`} style={{ width: "5.6%" }} />,
            ])}
            <col style={{ width: "6%" }} />
          </colgroup>
          <thead className={captura ? "" : "sticky top-0 z-10"}>
            <tr className="bg-dhl-red text-dhl-cream">
              {COLS.map((c) => (
                <th
                  key={c.key}
                  onClick={() => onSort?.(c.key)}
                  className={`${onSort ? "cursor-pointer hover:bg-dhl-red-dark" : ""} border-r border-dhl-cream/60 px-1 py-1 text-left text-[9px] font-bold uppercase transition-colors`}
                >
                  <span className="inline-flex items-center gap-0.5">
                    {c.label} {onSort && <ArrowUpDown className="size-2.5 opacity-70" />}
                  </span>
                </th>
              ))}
              {ATIVIDADES.map((a) => [
                <th
                  key={a}
                  onClick={() => onSort?.(`mark:${a}`)}
                  className={`${onSort ? "cursor-pointer hover:bg-dhl-red-dark" : ""} border-r border-dhl-cream/60 px-1 py-1 text-center text-[9px] font-bold uppercase transition-colors`}
                >
                  {a}
                </th>,
                ...(COM_STATUS.has(a)
                  ? [<th key={`${a}-s`} className="border-r border-dhl-cream/60 px-0.5 py-1 text-center text-[8px] font-bold uppercase">Status</th>]
                  : []),
                <th
                  key={`${a}-t`}
                  onClick={() => onSort?.(`time:${a}`)}
                  className={`${onSort ? "cursor-pointer hover:bg-dhl-red-dark" : ""} border-r border-dhl-cream/60 px-1 py-1 text-center text-[9px] font-bold uppercase transition-colors`}
                >
                  Tempo de {a}
                </th>,
              ])}
              <th className="px-1 py-1 text-[9px] font-bold uppercase">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, index) => (
              <tr
                key={`${r.dia}-${r.registro}-${index}`}
                className={`transition-colors odd:bg-white even:bg-dhl-cream/40 ${
                  r.ausente
                    ? "bg-dhl-blue-soft font-semibold"
                    : !r.escalado
                      ? "text-neutral-500"
                      : captura
                        ? ""
                        : "hover:bg-dhl-yellow/40"
                }`}
              >
                {COLS.map((c) => (
                  <td
                    key={c.key}
                    className="truncate border-r border-b border-dhl-red/25 px-1 py-0 whitespace-nowrap"
                    title={c.get(r)}
                  >
                    {c.get(r)}
                  </td>
                ))}
                {ATIVIDADES.map((a) => [
                  <td key={a} className="border-r border-b border-dhl-red/25 px-1 py-0 text-center">
                    <span
                      className={`inline-flex size-5 items-center justify-center rounded text-[11px] font-black leading-none shadow-sm ring-1 ring-black/10 ${
                        r.considerado && r.marcas[a].abonado
                          ? "bg-dhl-blue-soft text-neutral-800"
                          : !r.considerado
                          ? "bg-neutral-400 text-white"
                          : r.marcas[a].feito
                            ? "bg-dhl-green text-white"
                            : "bg-dhl-red text-white"
                      }`}
                      title={
                        !r.considerado
                          ? "Não considerado"
                          : r.marcas[a].abonado
                            ? "Abonado"
                            : r.marcas[a].feito
                              ? "Lançado"
                              : "Não lançado"
                      }
                    >
                      {!r.considerado ? "–" : r.marcas[a].feito ? "1" : "0"}
                    </span>
                  </td>,
                  ...(COM_STATUS.has(a)
                    ? [
                        <td key={`${a}-s`} className="truncate border-r border-b border-dhl-red/25 px-0.5 py-0 whitespace-nowrap">
                          {r.considerado && !r.marcas[a].abonado && (r.marcas[a].feito ? <CelulaStatus atividade={a} tempo={r.marcas[a].tempo} /> : (
                            <span className="inline-flex items-center gap-0.5 text-[8px] leading-none">
                              <span className="inline-block size-2 shrink-0 rounded-full bg-dhl-red-dark" />
                              Pendente
                            </span>
                          ))}
                        </td>,
                      ]
                    : []),
                  <td
                    key={`${a}-t`}
                    className={`border-r border-b border-dhl-red/25 px-1 py-0 text-center whitespace-nowrap ${destaqueTempo(a, r.marcas[a].tempo) ? "bg-dhl-yellow font-black text-neutral-900" : ""}`}
                    title={destaqueTempo(a, r.marcas[a].tempo) ? motivoDestaque(a) : undefined}
                  >
                    {fmtTempo(r.marcas[a].tempo)}
                  </td>,
                ])}
                <td className="truncate border-r border-b border-dhl-red/25 px-1 py-0 whitespace-nowrap">
                  {r.motivo ?? (!r.escalado ? "Fora de escala" : "")}
                </td>
              </tr>
            ))}
            {!rows.length && !isLoading && (
              <tr>
                <td colSpan={21} className="p-4 text-center font-bold text-dhl-red">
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

/** Versão completa da tabela usada exclusivamente na captura automática do report. */
export function TabelaColaboradoresCaptura({ rows, id }: { rows: ColabRow[]; id: string }) {
  return <TabelaBase rows={rows} sectionId={id} captura />;
}

/** Tabela detalhada de colaboradores, exibida logo abaixo das aderências. */
export function TabelaColaboradores() {
  const { rows, isLoading } = useFarol();
  const [ordem, setOrdem] = useState<{ key: string; asc: boolean }>({ key: "filial", asc: true });
  const [busca, setBusca] = useState("");

  const ordenadas = useMemo(() => {
    const termo = limparAcentos(busca);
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
    <TabelaBase
      rows={ordenadas}
      sectionId="base-colaboradores"
      isLoading={isLoading}
      busca={busca}
      onBusca={setBusca}
      onSort={sort}
    />
  );
}
