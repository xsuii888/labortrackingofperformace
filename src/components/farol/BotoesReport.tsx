import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFiltros, useUltimaAtualizacao } from "@/lib/farol-data";
import { SETORES_HUB, rotuloSetorHub } from "@/lib/hub-setores";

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

  const estaAtivo = (turnos: readonly string[]) => turnos.every((t) => filtros.turnos.includes(t));

  // Cada botão liga/desliga seus turnos, permitindo combinar mais de um.
  // Mantém as datas e a visão atuais; só liga/desliga os turnos.
  const aplicar = (turnos: readonly string[], ativo: boolean) => {
    setFiltros((p) => ({
      ...p,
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
        onClick={() => setFiltros((p) => ({ ...p, hubLr: !p.hubLr, regioes: [], filiais: [], gestores: [], setoresHub: [] }))}
        className={classe(filtros.hubLr)}
      >
        HUB
      </button>
      {filtros.hubLr && <div className="grid grid-cols-2 gap-1" aria-label="Setores HUB">
        {SETORES_HUB.map((setor) => <button key={setor} type="button" className={classe(filtros.setoresHub?.includes(setor) ?? false)}
          onClick={() => setFiltros((p) => ({ ...p, setoresHub: p.setoresHub?.includes(setor)
            ? p.setoresHub.filter((s) => s !== setor) : [...(p.setoresHub ?? []), setor] }))}>{rotuloSetorHub(setor)}</button>)}
      </div>}
      <RelogioAtualizacao />
    </div>
  );
}
