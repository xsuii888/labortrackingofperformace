import { fmtPct } from "@/lib/farol";

/** Rosca de aderência: cinza = pendente, vermelho/verde = realizado. */
export function Donut({
  realizado,
  tamanho = "lg",
  legenda = false,
  onClick,
  ativo,
}: {
  realizado: number;
  tamanho?: "lg" | "sm";
  legenda?: boolean;
  onClick?: (parte: "realizado" | "pendente") => void;
  ativo?: "realizado" | "pendente" | null;
}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const dash = c * realizado;
  const bom = realizado > 0.85;
  const box = tamanho === "lg" ? "h-44 w-44" : "h-24 w-24";

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2">
      {legenda && (
        <ul className="flex items-center gap-3 text-[9px] font-bold text-neutral-700 uppercase">
          <li className="flex items-center gap-1">
            <span className={`inline-block size-2 rounded-full ${bom ? "bg-dhl-green" : "bg-dhl-red"}`} />
            Realizado
          </li>
          <li className="flex items-center gap-1">
            <span className="inline-block size-2 rounded-full bg-dhl-gray" /> Pendente
          </li>
        </ul>
      )}
      <div className="relative">
        <svg viewBox="0 0 120 120" className={`${box} -rotate-90 transition-transform duration-500 hover:scale-105`}>
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="24"
            className={`cursor-pointer stroke-dhl-gray ${ativo === "realizado" ? "opacity-30" : ""}`}
            onClick={() => onClick?.("pendente")}
          />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="24"
            strokeDasharray={`${dash} ${c - dash}`}
            className={`cursor-pointer transition-all duration-700 ${bom ? "stroke-dhl-green" : "stroke-dhl-red"} ${ativo === "pendente" ? "opacity-30" : ""}`}
            onClick={() => onClick?.("realizado")}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            className={`rounded-full px-2 py-0.5 font-extrabold text-white shadow-sm ${
              bom ? "bg-dhl-green" : "bg-dhl-red"
            } ${tamanho === "lg" ? "text-sm" : "text-[10px]"}`}
          >
            {fmtPct(realizado)}
          </span>
        </div>
      </div>
    </div>
  );
}
