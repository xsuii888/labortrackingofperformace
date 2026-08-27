import { useMemo, useState } from "react";
import { CalendarDays, CalendarRange, CalendarClock } from "lucide-react";
import { useDatasDisponiveis, useFiltros } from "@/lib/farol-data";

export type Periodo = "diario" | "semanal" | "mensal";

const CARDS: { id: Periodo; titulo: string; desc: string; Icone: typeof CalendarDays }[] = [
  { id: "diario", titulo: "Diário", desc: "Escolha o dia de referência", Icone: CalendarDays },
  { id: "semanal", titulo: "Semanal", desc: "Escolha a semana", Icone: CalendarRange },
  { id: "mensal", titulo: "Mensal", desc: "Escolha o mês", Icone: CalendarClock },
];

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/** Início (segunda-feira) da semana de uma data ISO. */
function inicioSemana(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  const dia = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dia);
  return d.toISOString().slice(0, 10);
}

function fimSemana(iso: string) {
  const d = new Date(`${inicioSemana(iso)}T00:00:00`);
  d.setDate(d.getDate() + 6);
  return d.toISOString().slice(0, 10);
}

function fmt(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}/${a ?? ""}`;
}

function fmtCurto(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}`;
}

function rotuloMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  return `${MESES[(m ?? 1) - 1] ?? mes} ${a ?? ""}`;
}

/** Abas Diário / Semanal / Mensal com seletor próprio de dia, semana e mês. */
export function PeriodoTabs() {
  const { filtros, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const [ativo, setAtivo] = useState<Periodo>("diario");

  const todas = useMemo(() => datas ?? [], [datas]);

  /** Semanas disponíveis (segunda-feira de cada semana com dados), mais recente primeiro. */
  const semanas = useMemo(() => {
    const mapa = new Map<string, string[]>();
    for (const d of todas) {
      const ini = inicioSemana(d);
      if (!mapa.has(ini)) mapa.set(ini, []);
      mapa.get(ini)!.push(d);
    }
    return [...mapa.entries()]
      .map(([ini, ds]) => ({ ini, fim: fimSemana(ini), datas: ds.sort() }))
      .sort((a, b) => (a.ini < b.ini ? 1 : -1));
  }, [todas]);

  /** Meses disponíveis (AAAA-MM), mais recente primeiro. */
  const meses = useMemo(() => {
    const mapa = new Map<string, string[]>();
    for (const d of todas) {
      const mes = d.slice(0, 7);
      if (!mapa.has(mes)) mapa.set(mes, []);
      mapa.get(mes)!.push(d);
    }
    return [...mapa.entries()]
      .map(([mes, ds]) => ({ mes, datas: ds.sort() }))
      .sort((a, b) => (a.mes < b.mes ? 1 : -1));
  }, [todas]);

  const selecionarSemana = (datasSemana: string[]) =>
    setFiltros((f) => ({ ...f, datas: datasSemana }));

  const selecionarMes = (datasMes: string[]) =>
    setFiltros((f) => ({ ...f, datas: datasMes }));

  // Semana/mês atualmente selecionados (para marcar o chip ativo)
  const selOrdenadas = [...filtros.datas].sort();
  const primeira = selOrdenadas[0] ?? null;
  const semanaAtual = primeira ? inicioSemana(primeira) : null;
  const mesAtual = primeira ? primeira.slice(0, 7) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3">
        {CARDS.map(({ id, titulo, desc, Icone }) => {
          const on = ativo === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAtivo(id)}
              className={`flex items-center gap-3 rounded-2xl border px-3 py-2 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                on
                  ? "border-dhl-red bg-dhl-red text-dhl-cream"
                  : "border-dhl-red/40 bg-dhl-cream text-dhl-red"
              }`}
            >
              <Icone className="size-5 shrink-0" />
              <span className="min-w-0">
                <span className="block text-[12px] font-extrabold uppercase">{titulo}</span>
                <span className={`block truncate text-[10px] font-semibold ${on ? "opacity-80" : "opacity-70"}`}>
                  {desc}
                </span>
              </span>
              <span className="ml-auto text-[10px] font-bold whitespace-nowrap opacity-80">
                {on ? `${filtros.datas.length} dia(s)` : ""}
              </span>
            </button>
          );
        })}
      </div>

      {ativo === "semanal" && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dhl-red/30 bg-dhl-cream/70 px-3 py-2">
          <span className="text-[10px] font-extrabold uppercase text-dhl-red">Semana:</span>
          {semanas.length === 0 && (
            <span className="text-[10px] font-semibold text-dhl-red/70">Nenhuma semana com dados.</span>
          )}
          {semanas.map((s, i) => {
            const on = semanaAtual === s.ini;
            const ini = s.datas[0] ?? s.ini;
            const fim = s.datas[s.datas.length - 1] ?? s.fim;
            return (
              <button
                key={s.ini}
                type="button"
                onClick={() => selecionarSemana(s.datas)}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-all hover:-translate-y-0.5 hover:shadow-sm ${
                  on
                    ? "border-dhl-red bg-dhl-red text-dhl-cream"
                    : "border-dhl-red/40 bg-transparent text-dhl-red"
                }`}
                title={`${fmt(s.ini)} a ${fmt(s.fim)} — ${s.datas.length} dia(s) com dados`}
              >
                Sem {semanas.length - i}: {fmtCurto(ini)} a {fmtCurto(fim)}
              </button>
            );
          })}
        </div>
      )}

      {ativo === "mensal" && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dhl-red/30 bg-dhl-cream/70 px-3 py-2">
          <span className="text-[10px] font-extrabold uppercase text-dhl-red">Mês:</span>
          {meses.length === 0 && (
            <span className="text-[10px] font-semibold text-dhl-red/70">Nenhum mês com dados.</span>
          )}
          {meses.map((m) => {
            const on = mesAtual === m.mes;
            return (
              <button
                key={m.mes}
                type="button"
                onClick={() => selecionarMes(m.datas)}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-all hover:-translate-y-0.5 hover:shadow-sm ${
                  on
                    ? "border-dhl-red bg-dhl-red text-dhl-cream"
                    : "border-dhl-red/40 bg-transparent text-dhl-red"
                }`}
                title={`${m.datas.length} dia(s) com dados`}
              >
                {rotuloMes(m.mes)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
