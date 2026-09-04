import { usePeriodo } from "@/components/farol/PeriodoTabs";
import { useDatasDisponiveis, useFarol, useFiltros } from "@/lib/farol-data";
import { filiaisComDados, siglaFilial } from "@/lib/farol";

const PRESETS = [
  { rotulo: "1 Report", turnos: ["1º TURNO"] },
  { rotulo: "2 Report", turnos: ["1º TURNO", "2º TURNO"] },
] as const;

/** Atalhos de recorte diário: dia mais recente + turnos definidos. */
export function BotoesReport() {
  const { filtros, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const { todas } = useFarol();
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

  // Teams: todas as filiais reconhecidas no conjunto completo, exceto o HUB.
  const comDadosTodas = filiaisComDados(todas);
  const semHub = [...comDadosTodas].filter((f) => siglaFilial(f) !== "HUB").sort();
  const teamsAtivo =
    semHub.length > 0 &&
    filtros.filiais.length === semHub.length &&
    semHub.every((f) => filtros.filiais.includes(f));

  const aplicarTeams = () =>
    setFiltros((p) => ({ ...p, filiais: teamsAtivo ? [] : semHub }));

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
        disabled={!semHub.length}
        onClick={aplicarTeams}
        className={classe(teamsAtivo)}
      >
        Teams
      </button>
    </div>
  );
}
