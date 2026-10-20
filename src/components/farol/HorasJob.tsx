import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Painel } from "@/components/farol/Layout";
import { fmtHoras, horasPorTipo, type TipoJob } from "@/lib/horas-job";
import type { ColabRow } from "@/lib/farol";

function useJobTypes() {
  return useQuery({
    queryKey: ["job-type"],
    queryFn: async () => {
      const { data, error } = await supabase.from("job_type").select("job,tipo");
      if (error) throw error;
      return new Map((data ?? []).map((d) => [d.job.toUpperCase(), d.tipo as TipoJob]));
    },
  });
}

/** Rosca de horas diretas x indiretas (tempo da coluna M de cada job). */
export function HorasJob({ rows }: { rows: ColabRow[] }) {
  const { data: tipos } = useJobTypes();
  const h = useMemo(() => horasPorTipo(rows, tipos ?? new Map()), [rows, tipos]);
  const total = h.diretas + h.indiretas;
  const pctDir = total ? h.diretas / total : 0;
  const r = 42;
  const c = 2 * Math.PI * r;

  return (
    <Painel titulo="Horas Diretas x Indiretas" bodyClassName="p-2">
      <div className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-3">
        <div className="relative">
          <svg viewBox="0 0 120 120" className="h-24 w-24 -rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" strokeWidth="16" className="stroke-dhl-yellow" />
            <circle
              cx="60"
              cy="60"
              r={r}
              fill="none"
              strokeWidth="16"
              strokeDasharray={`${c * pctDir} ${c}`}
              className="stroke-dhl-red"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-dhl-red">
            {Math.round(pctDir * 100)}%
          </span>
        </div>
        <ul className="flex flex-col gap-1 text-[11px] font-bold">
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-dhl-red" /> Diretas: {fmtHoras(h.diretas)} ({Math.round(pctDir * 100)}%)
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-dhl-yellow" /> Indiretas: {fmtHoras(h.indiretas)} ({total ? Math.round((1 - pctDir) * 100) : 0}%)
          </li>
          {h.semTipo > 0 && (
            <li className="text-[10px] text-neutral-600">Sem classificação no Job Type: {fmtHoras(h.semTipo)}</li>
          )}
        </ul>
      </div>
    </Painel>
  );
}
