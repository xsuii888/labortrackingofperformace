import { usePeriodo } from "@/components/farol/PeriodoTabs";
import { useDatasDisponiveis, useFiltros } from "@/lib/farol-data";

const PRESETS = [
  { rotulo: "1 Report", turnos: ["1º TURNO"] },
  { rotulo: "2 Report", turnos: ["1º TURNO", "2º TURNO"] },
] as const;

/** Atalhos de recorte diário: dia mais recente + turnos definidos. */
export function BotoesReport() {
  const { filtros, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const { periodo, setPeriodo } = usePeriodo();
  const dia = datas?.[0];

  const estaAtivo = (turnos: readonly string[]) =>
    periodo === "diario" &&
    filtros.datas.length === 1 &&
    filtros.datas[0] === dia &&
    filtros.turnos.length === turnos.length &&
    turnos.every((t) => filtros.turnos.includes(t));

  const aplicar = (turnos: readonly string[], ativo: boolean) => {
    if (!dia) return;
    setPeriodo("diario");
    setFiltros((p) =>
      ativo ? { ...p, datas: [], turnos: [] } : { ...p, datas: [dia], turnos: [...turnos] },
    );
  };

  return (
    <div className="flex flex-row gap-1">
      {PRESETS.map((p) => {
        const ativo = estaAtivo(p.turnos);
        return (
          <button
            key={p.rotulo}
            type="button"
            disabled={!dia}
            onClick={() => aplicar(p.turnos, ativo)}
            className={`flex flex-1 items-center justify-center rounded-2xl border px-1 py-1.5 text-[11px] font-extrabold uppercase shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95 disabled:opacity-40 ${
              ativo
                ? "border-dhl-green bg-dhl-green text-white"
                : "border-dhl-red/40 bg-dhl-red text-dhl-cream"
            }`}
          >
            {p.rotulo}
          </button>
        );
      })}
    </div>
  );
}
