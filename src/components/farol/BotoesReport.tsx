import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDatasDisponiveis, useFiltros, useUltimaAtualizacao } from "@/lib/farol-data";

const PRESETS = [
  { rotulo: "1 Turno", turnos: ["1º TURNO"] },
  { rotulo: "2 Turno", turnos: ["2º TURNO"] },
  { rotulo: "3 Turno", turnos: ["3º TURNO"] },
] as const;

function fmtDataHora(iso: string | null | undefined) {
  if (!iso) return "Sem dados";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function RelogioAtualizacao() {
  const { data: ultimaAtualizacao } = useUltimaAtualizacao();

  return (
    <div className="group relative">
      <Button
        type="button"
        aria-label="Horário da última atualização"
        className="h-auto w-full rounded-2xl border border-dhl-red/40 bg-dhl-red py-1.5 text-dhl-cream shadow-sm transition-all hover:-translate-y-0.5 hover:bg-dhl-red hover:shadow-md"
      >
        <Clock size={15} strokeWidth={2.5} />
      </Button>
      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 rounded-lg border border-dhl-red/30 bg-white px-2.5 py-1.5 text-[10px] font-bold whitespace-nowrap text-dhl-red opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
        Atualizado em {fmtDataHora(ultimaAtualizacao)}
      </div>
    </div>
  );
}

/** Atalhos de recorte diário: dia mais recente + turnos definidos (seleção múltipla). */
export function BotoesReport() {
  const { filtros, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const dia = datas?.[0];

  const estaAtivo = (turnos: readonly string[]) => turnos.every((t) => filtros.turnos.includes(t));

  // Cada botão liga/desliga seus turnos, permitindo combinar mais de um.
  const aplicar = (turnos: readonly string[], ativo: boolean) => {
    if (!dia) return;
    setFiltros((p) => ({
      ...p,
      datas: p.datas.length === 1 && p.datas[0] === dia ? p.datas : [dia],
      turnos: ativo
        ? p.turnos.filter((t) => !turnos.includes(t))
        : [...new Set([...p.turnos, ...turnos])],
    }));
  };

  const classe = (ativo: boolean) =>
    `flex flex-1 items-center justify-center rounded-2xl border px-1 py-1.5 text-[11px] font-extrabold uppercase shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95 disabled:opacity-40 ${
      ativo
        ? "border-dhl-green bg-dhl-green text-white"
        : "border-dhl-red/40 bg-dhl-red text-dhl-cream"
    }`;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-row gap-1">
        {PRESETS.map((p) => {
          const ativo = estaAtivo(p.turnos);
          return (
            <button
              key={p.rotulo}
              type="button"
              disabled={!dia}
              onClick={() => aplicar(p.turnos, ativo)}
              className={classe(ativo)}
            >
              {p.rotulo}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setFiltros((p) => ({ ...p, hubLr: !p.hubLr }))}
        className={classe(filtros.hubLr)}
      >
        HUB/LR
      </button>
      <RelogioAtualizacao />
    </div>
  );
}
