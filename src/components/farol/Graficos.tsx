import { fmtPct } from "@/lib/farol";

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
    <div className="flex h-full min-h-[130px] items-end gap-1 overflow-x-auto pb-1">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`flex min-w-[34px] flex-1 flex-col items-center gap-0.5 transition-opacity ${
              dim ? "opacity-35" : ""
            }`}
          >
            <div className="flex h-[110px] w-full flex-col overflow-hidden rounded-[2px] border border-dhl-red">
              {d.pct < 1 && (
                <div
                  className="flex items-start justify-center bg-dhl-red pt-0.5 text-[8px] font-bold text-dhl-cream"
                  style={{ height: `${(1 - d.pct) * 100}%` }}
                >
                  {1 - d.pct > 0.08 ? fmtPct(1 - d.pct) : ""}
                </div>
              )}
              {d.pct > 0 && (
                <div
                  className="flex items-end justify-center bg-dhl-yellow pb-0.5 text-[8px] font-bold text-neutral-900"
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
    <div className="flex h-full flex-col justify-between gap-1">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`flex items-center gap-1 transition-opacity ${dim ? "opacity-35" : ""}`}
          >
            <span className="w-8 shrink-0 text-left text-[10px] font-bold text-neutral-800">
              {d.filial}
            </span>
            <span className="flex-1">
              <span
                className="flex h-4 items-center justify-center rounded-[2px] bg-dhl-red px-1 text-[9px] font-bold text-dhl-cream"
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
    <div className="grid grid-cols-4 gap-1">
      {itens.map((i) => (
        <button
          key={i.label}
          onClick={() => onClick?.(i.label)}
          className={`overflow-hidden rounded-[2px] border border-dhl-red bg-white ${
            ativo && ativo !== i.label ? "opacity-40" : ""
          }`}
        >
          <div className="bg-dhl-red px-1 py-0.5 text-[10px] font-bold text-dhl-cream">
            {i.label}
          </div>
          <div className="px-1 py-2 text-base font-extrabold text-dhl-red sm:text-xl">
            {i.valor}
          </div>
        </button>
      ))}
    </div>
  );
}
