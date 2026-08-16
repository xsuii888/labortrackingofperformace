import { fmtPct } from "@/lib/farol";

export function Donut({
  realizado,
  onClick,
  ativo,
}: {
  realizado: number;
  onClick?: (parte: "realizado" | "pendente") => void;
  ativo?: "realizado" | "pendente" | null;
}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const dash = c * realizado;
  const bom = realizado > 0.85;

  return (
    <div className="flex h-full w-full items-center justify-center gap-3">
      <div className="relative">
        <svg viewBox="0 0 120 120" className="h-40 w-40 -rotate-90 transition-transform duration-500 hover:scale-105">
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="22"
            className={`cursor-pointer stroke-dhl-gray ${ativo === "realizado" ? "opacity-30" : ""}`}
            onClick={() => onClick?.("pendente")}
          />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="22"
            strokeDasharray={`${dash} ${c - dash}`}
            className={`cursor-pointer ${bom ? "stroke-dhl-green" : "stroke-dhl-yellow"} ${ativo === "pendente" ? "opacity-30" : ""}`}
            onClick={() => onClick?.("realizado")}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-lg font-extrabold ${bom ? "text-dhl-green" : "text-dhl-red"}`}>
            {fmtPct(realizado)}
          </span>
          <span className="text-[9px] font-bold text-neutral-600 uppercase">realizado</span>
        </div>
      </div>
      <ul className="space-y-1 text-[11px] font-semibold">
        <li className="flex items-center gap-1">
          <span
            className={`inline-block size-3 rounded-full ${bom ? "bg-dhl-green" : "bg-dhl-yellow"}`}
          />{" "}
          REALIZADO {fmtPct(realizado)}
        </li>
        <li className="flex items-center gap-1">
          <span className="inline-block size-3 rounded-full bg-dhl-gray" /> PENDENTE{" "}
          {fmtPct(1 - realizado)}
        </li>
      </ul>
      </ul>
    </div>
  );
}
