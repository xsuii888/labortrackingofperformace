import { useMemo, useState } from "react";
import { ChevronDown, Eraser, X } from "lucide-react";
import { SheetClose } from "@/components/ui/sheet";
import { REGIOES } from "@/lib/farol";
import { useDatasDisponiveis, useFarol, useFiltros } from "@/lib/farol-data";

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between rounded-lg bg-dhl-red px-2 py-1.5 text-[11px] font-bold text-dhl-cream uppercase transition-all active:scale-[0.99]"
      >
        {titulo}
        <ChevronDown
          className={`size-3.5 transition-transform ${aberto ? "rotate-180" : ""}`}
        />
      </button>
      {aberto && <div className="px-1 pt-1">{children}</div>}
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
      type="button"
      onClick={onClick}
      className={`m-0.5 rounded-xl border border-dhl-red px-2 py-1 text-[11px] font-semibold transition-all hover:-translate-y-0.5 active:scale-95 ${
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

  const filiais = useMemo(
    () => (filtros.regiao ? (REGIOES[filtros.regiao] ?? []) : Object.values(REGIOES).flat()),
    [filtros.regiao],
  );

  const unicos = (get: (r: (typeof todas)[number]) => string) =>
    [...new Set(todas.map(get))].filter(Boolean).sort();

  const turnos = useMemo(() => unicos((r) => r.turno), [todas]);
  const gestores = useMemo(() => unicos((r) => r.gestor), [todas]);
  const cargos = useMemo(() => unicos((r) => r.cargo), [todas]);
  const status = useMemo(() => unicos((r) => r.status), [todas]);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-dhl-red/20 bg-dhl-cream px-3 py-2">
        <h2 className="flex-1 text-sm font-extrabold text-dhl-red uppercase">Filtros</h2>
        <button
          type="button"
          onClick={limpar}
          title="Limpar todos os filtros"
          className="flex items-center gap-1 rounded-xl border border-dhl-red bg-white px-2 py-1 text-[11px] font-bold text-dhl-red transition-all hover:-translate-y-0.5 hover:bg-dhl-yellow active:scale-95"
        >
          <Eraser className="size-3.5" /> Limpar
        </button>
        <SheetClose
          aria-label="Fechar filtros"
          className="flex size-7 items-center justify-center rounded-xl border border-dhl-red bg-white text-dhl-red transition-all hover:bg-dhl-red hover:text-dhl-cream active:scale-95"
        >
          <X className="size-4" />
        </SheetClose>
      </header>

      <div className="flex-1 overflow-y-auto p-3">
        <Bloco titulo="Data">
          <input
            type="date"
            value={filtros.data}
            list="datas-disponiveis"
            onChange={(e) => setFiltros((p) => ({ ...p, data: e.target.value }))}
            className="w-full rounded-xl border border-dhl-red bg-white px-2 py-1.5 text-sm"
          />
          <datalist id="datas-disponiveis">
            {(datas ?? []).map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </Bloco>

        <Bloco titulo="Região">
          <div className="flex flex-wrap">
            {Object.keys(REGIOES).map((r) => (
              <Opcao
                key={r}
                ativo={filtros.regiao === r}
                onClick={() =>
                  setFiltros((p) => ({ ...p, regiao: p.regiao === r ? null : r, filiais: [] }))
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

        <Bloco titulo="Cargo">
          <div className="flex flex-wrap">
            {cargos.map((c) => (
              <Opcao
                key={c}
                ativo={filtros.cargo === c}
                onClick={() => setFiltros((p) => ({ ...p, cargo: p.cargo === c ? null : c }))}
              >
                {c}
              </Opcao>
            ))}
          </div>
        </Bloco>

        {!!status.length && (
          <Bloco titulo="Status">
            <div className="flex flex-wrap">
              {status.map((s) => (
                <Opcao
                  key={s}
                  ativo={filtros.status === s}
                  onClick={() => setFiltros((p) => ({ ...p, status: p.status === s ? null : s }))}
                >
                  {s}
                </Opcao>
              ))}
            </div>
          </Bloco>
        )}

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
    </div>
  );
}
