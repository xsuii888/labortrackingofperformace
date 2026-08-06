import { fmtPct } from "@/lib/farol";

/** Barra empilhada realizado x pendente por filial, com hover/click animados. */
export function BarrasRealizadoPendente({
  dados,
  selecionadas,
  onToggle,
}: {
  dados: { filial: string; pct: number }[];
  selecionadas: string[];
  onToggle: (f: string) => void;
}) {
  if (!dados.length)
    return (
      <p className="py-4 text-center text-[11px] font-semibold text-neutral-600">
        Sem lançamentos para os filtros selecionados
      </p>
    );

  return (
    <div className="flex h-full min-h-[150px] items-end gap-1.5 overflow-x-auto pb-1">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`group flex min-w-[34px] flex-1 flex-col items-center gap-1 transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${
              dim ? "opacity-35" : ""
            }`}
          >
            <div className="flex h-full max-h-[150px] min-h-[110px] w-full flex-col overflow-hidden rounded-lg border border-dhl-red/40 transition-shadow group-hover:shadow-md">
              {d.pct < 1 && (
                <div
                  className="flex items-start justify-center bg-dhl-red pt-0.5 text-[8px] font-bold text-dhl-cream transition-[height] duration-500 ease-out"
                  style={{ height: `${(1 - d.pct) * 100}%` }}
                >
                  {1 - d.pct > 0.08 ? fmtPct(1 - d.pct) : ""}
                </div>
              )}
              {d.pct > 0 && (
                <div
                  className="flex items-end justify-center bg-dhl-yellow pb-0.5 text-[8px] font-bold text-neutral-900 transition-[height] duration-500 ease-out"
                  style={{ height: `${d.pct * 100}%` }}
                >
                  {d.pct > 0.08 ? fmtPct(d.pct) : ""}
                </div>
              )}
            </div>
            <span className="text-[9px] font-bold text-neutral-800">{d.filial}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Ranking horizontal de filiais. */
export function Ranking({
  dados,
  selecionadas,
  onToggle,
}: {
  dados: { filial: string; pct: number }[];
  selecionadas: string[];
  onToggle: (f: string) => void;
}) {
  const max = Math.max(...dados.map((d) => d.pct), 0.01);
  return (
    <div className="flex h-full flex-col justify-between gap-1 overflow-y-auto">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`flex items-center gap-1.5 transition-all duration-300 hover:translate-x-0.5 active:scale-[0.98] ${
              dim ? "opacity-35" : ""
            }`}
          >
            <span className="w-8 shrink-0 text-left text-[10px] font-bold text-neutral-800">
              {d.filial}
            </span>
            <span className="flex-1">
              <span
                className="flex h-4 items-center justify-center rounded-full bg-dhl-red px-1 text-[9px] font-bold text-dhl-cream transition-[width] duration-500 ease-out"
                style={{ width: `${Math.max((d.pct / max) * 100, 8)}%` }}
              >
                {fmtPct(d.pct)}
              </span>
            </span>
          </button>
        );
      })}
      {!dados.length && (
        <p className="py-4 text-center text-[11px] font-semibold text-neutral-600">Sem dados</p>
      )}
    </div>
  );
}

/** Blocos de indicadores (aderência / tempo médio). */
export function Indicadores({
  itens,
  onClick,
  ativo,
}: {
  itens: { label: string; valor: string }[];
  onClick?: (label: string) => void;
  ativo?: string | null;
}) {
  return (
    <div className="grid h-full grid-cols-2 gap-2 sm:grid-cols-4">
      {itens.map((i) => (
        <button
          key={i.label}
          onClick={() => onClick?.(i.label)}
          className={`flex flex-col overflow-hidden rounded-xl border border-dhl-red/40 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-95 ${
            ativo && ativo !== i.label ? "opacity-40" : ""
          }`}
        >
          <div className="bg-dhl-red px-1 py-1 text-[10px] font-bold text-dhl-cream">
            {i.label}
          </div>
          <div className="flex flex-1 items-center justify-center px-1 py-2 text-base font-extrabold text-dhl-red sm:text-xl">
            {i.valor}
          </div>
        </button>
      ))}
    </div>
  );
}
