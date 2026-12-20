import { fmtPct, siglaFilial, type LinhaTurno } from "@/lib/farol";
import { rotuloSetorHub } from "@/lib/hub-setores";

/** Acima de 85% o gráfico passa a ser verde. */
const META = 0.85;
const bom = (p: number) => p > META;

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
      <p className="py-4 text-center text-[12px] font-semibold text-neutral-600">
        Sem lançamentos para os filtros selecionados
      </p>
    );

  return (
    <div className="grid h-full min-h-[150px] auto-cols-fr grid-flow-col gap-2 overflow-x-auto">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        const pend = 1 - d.pct;
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`group flex h-full min-w-[56px] flex-col items-center gap-1 transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${
              dim ? "opacity-60" : ""
            }`}
          >
            <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg border border-dhl-red/40 transition-shadow group-hover:shadow-md">
              {pend > 0 && (
                <div
                  className="flex min-h-0 items-center justify-center bg-dhl-red text-[12px] font-bold text-dhl-cream transition-[height] duration-700 ease-out"
                  style={{ height: `${pend * 100}%` }}
                >
                  {pend > 0.06 ? fmtPct(pend) : ""}
                </div>
              )}
              {d.pct > 0 && (
                <div
                  className={`flex min-h-0 items-center justify-center text-[12px] font-bold transition-[height] duration-700 ease-out ${
                    bom(d.pct) ? "bg-dhl-green text-white" : "bg-dhl-yellow text-neutral-900"
                  }`}
                  style={{ height: `${d.pct * 100}%` }}
                >
                  {d.pct > 0.06 ? fmtPct(d.pct) : ""}
                </div>
              )}
            </div>
            <span className="text-[13px] font-bold text-neutral-800">{rotuloSetorHub(siglaFilial(d.filial))}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Barras verticais arredondadas (resultado por filial em um turno). */
export function BarrasVerticais({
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
      <p className="py-4 text-center text-[12px] font-semibold text-neutral-600">Sem dados</p>
    );

  return (
    <div className="flex h-full min-h-[150px] items-end gap-3 overflow-x-auto px-1 pb-1">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`flex h-full w-12 shrink-0 flex-col items-center justify-end gap-1 transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${
              dim ? "opacity-60" : ""
            }`}
          >
            <div
              className={`flex w-8 items-end justify-center rounded-full pb-1 transition-[height] duration-700 ease-out ${
                bom(d.pct) ? "bg-dhl-green" : "bg-dhl-red"
              }`}
              style={{ height: `${Math.max(d.pct * 100, 14)}%` }}
            >
              <span className="rounded-full bg-white/95 px-1 text-[11px] font-extrabold text-neutral-800">
                {fmtPct(d.pct)}
              </span>
            </div>
            <span className="text-[12px] font-bold text-neutral-800">{d.filial === "Sem setor" ? d.filial : rotuloSetorHub(siglaFilial(d.filial))}</span>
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
    <div className="flex h-full flex-col items-stretch gap-3 overflow-y-auto">
      {dados.map((d) => {
        const dim = selecionadas.length && !selecionadas.includes(d.filial);
        return (
          <button
            key={d.filial}
            onClick={() => onToggle(d.filial)}
            className={`flex w-full shrink-0 items-center gap-3 transition-all duration-300 hover:translate-x-0.5 active:scale-[0.98] ${
              dim ? "opacity-60" : ""
            }`}
          >
            <span className={`shrink-0 text-left font-bold text-neutral-800 ${["INBOUND", "OUTBOUND", "AUTOMOTIVO", "Sem setor"].includes(d.filial) ? "w-24 break-words text-[12px]" : "w-16 text-[15px]"}`}>
              {d.filial === "Sem setor" ? d.filial : rotuloSetorHub(siglaFilial(d.filial))}
            </span>
            <span className="flex-1">
              <span
                className={`flex h-9 items-center justify-center rounded-full px-3 text-[14px] font-bold text-dhl-cream transition-[width] duration-500 ease-out ${
                  bom(d.pct) ? "bg-dhl-green" : "bg-dhl-red"
                }`}
                style={{ width: `${Math.max((d.pct / max) * 100, 12)}%` }}
              >
                {fmtPct(d.pct)}
              </span>
            </span>
          </button>
        );
      })}

      {!dados.length && (
        <p className="py-4 text-center text-[12px] font-semibold text-neutral-600">Sem dados</p>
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
  itens: { label: string; valor: string; pct?: number }[];
  onClick?: (label: string) => void;
  ativo?: string | null;
}) {
  return (
    <div className="grid h-full grid-cols-2 gap-2 sm:grid-cols-4">
      {itens.map((i) => {
        const preenche = Math.max(0, Math.min(1, i.pct ?? 0));
        return (
          <button
            key={i.label}
            onClick={() => onClick?.(i.label)}
            className={`flex flex-col overflow-hidden rounded-xl border border-dhl-red/40 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-95 ${
              ativo && ativo !== i.label ? "opacity-40" : ""
            }`}
          >
            <div className="bg-dhl-red px-1 py-1 text-[12px] font-bold text-dhl-cream">
              {i.label}
            </div>
            <div className="relative flex flex-1 items-end justify-center overflow-hidden">
              {i.pct !== undefined && (
                <div
                  className={`absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out ${
                    bom(i.pct) ? "bg-dhl-green/70" : "bg-dhl-yellow/70"
                  }`}
                  style={{ height: `${preenche * 100}%` }}
                />
              )}
              <div
                className={`relative flex h-full w-full items-center justify-center px-1 py-2 text-base font-extrabold sm:text-xl ${
                  i.pct !== undefined && bom(i.pct) ? "text-dhl-green" : "text-dhl-red"
                }`}
              >
                {i.valor}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/** Aderência média por turno — barras horizontais com detalhamento no hover. */
export function AderenciaTurno({ dados }: { dados: LinhaTurno[] }) {
  if (!dados.length)
    return (
      <p className="py-6 text-center text-[12px] font-semibold text-neutral-600">
        Sem dados de turno para os filtros selecionados
      </p>
    );

  const max = Math.max(...dados.map((d) => d.pct), 0.01);

  return (
    <div className="flex flex-col gap-2">
      {dados.map((d, i) => (
        <div
          key={d.turno}
          title={`${d.turno} · ${d.pessoas} colaborador(es) · ${fmtPct(d.pct)} · ${d.realizado} realizados · ${d.pendente} pendências`}
          className="group animate-in fade-in-0 slide-in-from-left-4 grid grid-cols-[7rem_1fr_auto] items-center gap-2 duration-500"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-neutral-800">{d.turno}</p>
            <p className="text-[12px] text-neutral-500">{d.pessoas} colab.</p>
          </div>
          <div className="h-6 overflow-hidden rounded-full bg-dhl-cream ring-1 ring-dhl-red/20">
            <div
              className={`flex h-full items-center justify-end rounded-full pr-2 text-[12px] font-bold text-dhl-cream transition-all duration-700 ease-out group-hover:brightness-110 ${
                bom(d.pct) ? "bg-dhl-green" : "bg-dhl-red"
              }`}
              style={{ width: `${Math.max((d.pct / max) * 100, 6)}%` }}
            >
              {d.pct > 0.12 ? fmtPct(d.pct) : ""}
            </div>
          </div>
          <div className="w-24 text-right">
            <span
              className={`text-sm font-extrabold ${bom(d.pct) ? "text-dhl-green" : "text-dhl-red"}`}
            >
              {fmtPct(d.pct)}
            </span>
            <p className="text-[12px] text-neutral-500">
              {d.realizado} ok · {d.pendente} pend.
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
