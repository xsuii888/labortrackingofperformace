import { useMemo, useState } from "react";
import { ChevronDown, Eraser, X } from "lucide-react";
import { SheetClose } from "@/components/ui/sheet";
import { Calendar } from "@/components/ui/calendar";
import { REGIOES, ehHubLr, filialNoPainel, regiaoDaFilial, siglaFilial } from "@/lib/farol";
import { useDatasDisponiveis, useFarol, useFiltros } from "@/lib/farol-data";
import {
  ehDiaUtil,
  usePeriodo,
  useRecortes,
  inicioSemana,
  rotuloMes,
} from "@/components/farol/PeriodoTabs";

/** "YYYY-MM-DD" ↔ Date local (evita deslocamento de fuso). */
const paraDate = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a ?? 1970, (m ?? 1) - 1, d ?? 1);
};
const paraISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const DIAS_CURTOS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];
const rotuloDia = (iso: string) =>
  `${DIAS_CURTOS[paraDate(iso).getDay()]} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function Bloco({
  titulo,
  resumo,
  children,
}: {
  titulo: string;
  resumo?: string;
  children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between gap-2 rounded-lg bg-dhl-red px-2 py-1.5 text-[11px] font-bold text-dhl-cream uppercase transition-all active:scale-[0.99]"
      >
        <span className="flex-1 text-left">{titulo}</span>
        {resumo && (
          <span className="truncate text-[10px] font-semibold normal-case opacity-90">
            {resumo}
          </span>
        )}
        <ChevronDown
          className={`size-3.5 shrink-0 transition-transform ${aberto ? "rotate-180" : ""}`}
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

const resumoDe = (sel: string[]) =>
  !sel.length ? "todos" : sel.length === 1 ? (sel[0] as string) : `${sel.length} selecionados`;

export function FiltrosPanel() {
  const { filtros, setFiltros, toggle, toggleFilial, limpar } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const { todas } = useFarol();
  const { periodo } = usePeriodo();
  const { semanas, meses } = useRecortes();

  const disponiveis = useMemo(() => new Set(datas ?? []), [datas]);
  const mesInicial = paraDate(filtros.datas[0] ?? datas?.[0] ?? paraISO(new Date()));

  const selOrdenadas = [...filtros.datas].sort();
  const primeiraSel = selOrdenadas[0] ?? null;
  const semanaAtual = primeiraSel ? inicioSemana(primeiraSel) : null;
  const mesAtual = primeiraSel ? primeiraSel.slice(0, 7) : null;
  const semanaSel = semanas.find(
    (s) => s.ini === semanaAtual && filtros.datas.length === s.datas.length,
  );
  const mesSel = meses.find((m) => m.mes === mesAtual && filtros.datas.length === m.datas.length);
  const semanaBase = semanas.find((s) => s.ini === semanaAtual);
  const mesBase = meses.find((m) => m.mes === mesAtual);
  const semanasDoMes = useMemo(
    () =>
      mesBase
        ? semanas
            .map((s) => ({
              ...s,
              datas: s.datas.filter((d) => d.startsWith(mesBase.mes) && ehDiaUtil(d)),
            }))
            .filter((s) => s.datas.length)
            .sort((a, b) => (a.ini < b.ini ? -1 : 1))
        : [],
    [semanas, mesBase],
  );
  const resumoData =
    periodo === "semanal"
      ? semanaSel
        ? `Semana ${semanaSel.numero}`
        : "todas"
      : periodo === "mensal"
        ? mesSel
          ? rotuloMes(mesSel.mes)
          : "todos"
        : resumoDe(filtros.datas);

  // Só aparecem as filiais realmente reconhecidas na lista de colaboradores.
  // No principal, HUB agrega LR; na visão HUB as filiais são preservadas.
  const filiais = useMemo(() => {
    const lista = [...new Set(todas.map((r) => filialNoPainel(r.filial, filtros)))]
      .filter(Boolean)
      .filter((f) => (filtros.hubLr ? ehHubLr(f) : filtros.incluirHubPrincipal || !ehHubLr(f)))
      .sort();
    return filtros.regioes.length
      ? lista.filter((f) => filtros.regioes.includes(regiaoDaFilial(f)))
      : lista;
  }, [todas, filtros]);

  const unicos = (get: (r: (typeof todas)[number]) => string) =>
    [...new Set(todas.map(get))].filter(Boolean).sort();

  const turnos = useMemo(() => unicos((r) => r.turno), [todas]);
  // Gestores só aparecem com filial selecionada, e apenas da filial/turno escolhidos.
  const gestores = useMemo(
    () =>
      filtros.filiais.length
        ? [
            ...new Set(
              todas
                .filter(
                  (r) =>
                    filtros.filiais.includes(filialNoPainel(r.filial, filtros)) &&
                    (!filtros.turnos.length || filtros.turnos.includes(r.turno)),
                )
                .map((r) => r.gestor),
            ),
          ]
            .filter(Boolean)
            .sort()
        : [],
    [todas, filtros.filiais, filtros.turnos],
  );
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
        {periodo === "diario" && (
          <Bloco titulo="Data" resumo={resumoData}>
            <p className="mb-1 px-1 text-[10px] font-semibold text-neutral-600">
              Escolha um ou mais dias no calendário
            </p>
            <Calendar
              mode="multiple"
              selected={filtros.datas.map(paraDate)}
              onSelect={(dias: Date[] | undefined) =>
                setFiltros((p) => ({ ...p, datas: (dias ?? []).map(paraISO).sort() }))
              }
              disabled={(d: Date) => !disponiveis.has(paraISO(d))}
              defaultMonth={mesInicial}

              className="pointer-events-auto rounded-xl border border-dhl-red/30 bg-white p-2"
            />
          </Bloco>
        )}

        {periodo === "semanal" && (
          <>
            <Bloco titulo="Semana" resumo={resumoData}>
              <div className="flex flex-wrap">
                {semanas.length === 0 && (
                  <span className="px-1 text-[10px] font-semibold text-neutral-600">
                    Sem dados.
                  </span>
                )}
                {semanas.map((s) => (
                  <Opcao
                    key={s.ini}
                    ativo={semanaAtual === s.ini}
                    onClick={() => setFiltros((p) => ({ ...p, datas: s.datas }))}
                  >
                    Semana {s.numero}
                  </Opcao>
                ))}
              </div>
            </Bloco>

            {!!semanaBase && (
              <Bloco
                titulo="Dia da semana"
                resumo={
                  filtros.datas.length === semanaBase.datas.length
                    ? "todos"
                    : resumoDe(filtros.datas)
                }
              >
                <div className="flex flex-wrap">
                  <Opcao
                    ativo={filtros.datas.length === semanaBase.datas.length}
                    onClick={() => setFiltros((p) => ({ ...p, datas: semanaBase.datas }))}
                  >
                    Todos
                  </Opcao>
                  {semanaBase.datas.map((d) => (
                    <Opcao
                      key={d}
                      ativo={filtros.datas.includes(d)}
                      onClick={() =>
                        setFiltros((p) => ({
                          ...p,
                          datas: p.datas.includes(d)
                            ? p.datas.filter((x) => x !== d)
                            : [...p.datas, d].sort(),
                        }))
                      }
                    >
                      {rotuloDia(d)}
                    </Opcao>
                  ))}
                </div>
              </Bloco>
            )}
          </>
        )}

        {periodo === "mensal" && (
          <>
            <Bloco titulo="Mês" resumo={resumoData}>
              <div className="flex flex-wrap">
                {meses.length === 0 && (
                  <span className="px-1 text-[10px] font-semibold text-neutral-600">
                    Sem dados.
                  </span>
                )}
                {meses.map((m) => (
                  <Opcao
                    key={m.mes}
                    ativo={mesAtual === m.mes}
                    onClick={() => setFiltros((p) => ({ ...p, datas: m.datas }))}
                  >
                    {rotuloMes(m.mes)}
                  </Opcao>
                ))}
              </div>
            </Bloco>

            {!!semanasDoMes.length && (
              <Bloco
                titulo="Semana do mês"
                resumo={
                  mesBase && filtros.datas.length === mesBase.datas.length
                    ? "todas"
                    : `${filtros.datas.length} dias`
                }
              >
                <div className="flex flex-wrap">
                  <Opcao
                    ativo={!!mesBase && filtros.datas.length === mesBase.datas.length}
                    onClick={() => mesBase && setFiltros((p) => ({ ...p, datas: mesBase.datas }))}
                  >
                    Todas
                  </Opcao>
                  {semanasDoMes.map((s) => {
                    const mesInteiro = !!mesBase && filtros.datas.length === mesBase.datas.length;
                    const ativa = !mesInteiro && s.datas.every((d) => filtros.datas.includes(d));
                    return (
                      <Opcao
                        key={s.ini}
                        ativo={ativa}
                        onClick={() =>
                          setFiltros((p) => {
                            if (mesInteiro) return { ...p, datas: s.datas };
                            const datas = ativa
                              ? p.datas.filter((d) => !s.datas.includes(d))
                              : [...new Set([...p.datas, ...s.datas])].sort();
                            return { ...p, datas: datas.length ? datas : (mesBase?.datas ?? []) };
                          })
                        }
                      >
                        Semana {s.numero}
                      </Opcao>
                    );
                  })}
                </div>
              </Bloco>
            )}
          </>
        )}

        <Bloco titulo="Região" resumo={resumoDe(filtros.regioes)}>
          <div className="flex flex-wrap">
            {Object.keys(REGIOES).map((r) => (
              <Opcao
                key={r}
                ativo={filtros.regioes.includes(r)}
                onClick={() => toggle("regioes", r)}
              >
                {r}
              </Opcao>
            ))}
          </div>
        </Bloco>

        <Bloco titulo="Filial" resumo={resumoDe(filtros.filiais.map(siglaFilial))}>
          <div className="flex flex-wrap">
            {filiais.map((f) => (
              <Opcao key={f} ativo={filtros.filiais.includes(f)} onClick={() => toggleFilial(f)}>
                {siglaFilial(f)}
              </Opcao>
            ))}
          </div>
        </Bloco>

        <Bloco titulo="Turno" resumo={resumoDe(filtros.turnos)}>
          <div className="flex flex-wrap">
            {turnos.map((t) => (
              <Opcao key={t} ativo={filtros.turnos.includes(t)} onClick={() => toggle("turnos", t)}>
                {t}
              </Opcao>
            ))}
          </div>
        </Bloco>

        {!!status.length && (
          <Bloco titulo="Status" resumo={resumoDe(filtros.status)}>
            <div className="flex flex-wrap">
              {status.map((s) => (
                <Opcao
                  key={s}
                  ativo={filtros.status.includes(s)}
                  onClick={() => toggle("status", s)}
                >
                  {s}
                </Opcao>
              ))}
            </div>
          </Bloco>
        )}

        {!!gestores.length && (
          <Bloco titulo="Gestor" resumo={resumoDe(filtros.gestores)}>
            <div className="flex flex-wrap">
              {gestores.map((g) => (
                <Opcao
                  key={g}
                  ativo={filtros.gestores.includes(g)}
                  onClick={() => toggle("gestores", g)}
                >
                  {g}
                </Opcao>
              ))}
            </div>
          </Bloco>
        )}
      </div>
    </div>
  );
}
