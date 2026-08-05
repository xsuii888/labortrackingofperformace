import { useMemo } from "react";
import { REGIOES } from "@/lib/farol";
import { useDatasDisponiveis, useFarol, useFiltros } from "@/lib/farol-data";

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <div className="mb-1 bg-dhl-red px-2 py-1 text-[11px] font-bold text-dhl-cream uppercase">
        {titulo}
      </div>
      <div className="px-1">{children}</div>
    </div>
  );
}

function Opcao({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`m-0.5 rounded-sm border border-dhl-red px-2 py-1 text-[11px] font-semibold transition-colors ${
        ativo ? "bg-dhl-red text-dhl-cream" : "bg-white text-dhl-red hover:bg-dhl-yellow"
      }`}
    >
      {children}
    </button>
  );
}

export function FiltrosPanel() {
  const { filtros, setFiltros, toggleFilial, limpar } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const { todas } = useFarol();

  const filiais = useMemo(() => {
    const base = filtros.regiao ? (REGIOES[filtros.regiao] ?? []) : Object.values(REGIOES).flat();
    return base;
  }, [filtros.regiao]);

  const turnos = useMemo(
    () => [...new Set(todas.map((r) => r.turno))].filter(Boolean).sort(),
    [todas],
  );
  const gestores = useMemo(
    () => [...new Set(todas.map((r) => r.gestor))].filter(Boolean).sort(),
    [todas],
  );

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-dhl-red uppercase">Filtros</h2>
        <button
          onClick={limpar}
          className="rounded-sm border border-dhl-red px-2 py-1 text-[11px] font-bold text-dhl-red hover:bg-dhl-yellow"
        >
          Limpar
        </button>
      </div>

      <Bloco titulo="Data">
        <input
          type="date"
          value={filtros.data}
          onChange={(e) => setFiltros((p) => ({ ...p, data: e.target.value }))}
          className="w-full rounded-sm border border-dhl-red bg-white px-2 py-1 text-sm"
        />
        {!!datas?.length && (
          <div className="mt-1 flex flex-wrap">
            {datas.slice(0, 8).map((d) => (
              <Opcao
                key={d}
                ativo={filtros.data === d}
                onClick={() => setFiltros((p) => ({ ...p, data: d }))}
              >
                {d.split("-").reverse().join("/")}
              </Opcao>
            ))}
          </div>
        )}
      </Bloco>

      <Bloco titulo="Região">
        <div className="flex flex-wrap">
          {Object.keys(REGIOES).map((r) => (
            <Opcao
              key={r}
              ativo={filtros.regiao === r}
              onClick={() =>
                setFiltros((p) => ({
                  ...p,
                  regiao: p.regiao === r ? null : r,
                  filiais: [],
                }))
              }
            >
              {r}
            </Opcao>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Filial">
        <div className="flex flex-wrap">
          {filiais.map((f) => (
            <Opcao key={f} ativo={filtros.filiais.includes(f)} onClick={() => toggleFilial(f)}>
              {f}
            </Opcao>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Turno">
        <div className="flex flex-wrap">
          {turnos.map((t) => (
            <Opcao
              key={t}
              ativo={filtros.turno === t}
              onClick={() => setFiltros((p) => ({ ...p, turno: p.turno === t ? null : t }))}
            >
              {t}
            </Opcao>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Gestor">
        <div className="flex flex-wrap">
          {gestores.map((g) => (
            <Opcao
              key={g}
              ativo={filtros.gestor === g}
              onClick={() => setFiltros((p) => ({ ...p, gestor: p.gestor === g ? null : g }))}
            >
              {g}
            </Opcao>
          ))}
        </div>
      </Bloco>
    </div>
  );
}
