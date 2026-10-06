import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CalendarRange, CalendarClock } from "lucide-react";
import { useDatasDisponiveis, useFiltros } from "@/lib/farol-data";

export type Periodo = "diario" | "semanal" | "mensal";

const CARDS: { id: Periodo; titulo: string; desc: string; Icone: typeof CalendarDays }[] = [
  { id: "diario", titulo: "Diário", desc: "Um dia", Icone: CalendarDays },
  { id: "semanal", titulo: "Semanal", desc: "Uma semana", Icone: CalendarRange },
  { id: "mensal", titulo: "Mensal", desc: "Um mês", Icone: CalendarClock },
];

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** Início (segunda-feira) da semana de uma data ISO. */
export function inicioSemana(iso: string) {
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

/** Número da semana no ano (padrão ISO 8601: semana começa na segunda). */
export function numeroSemanaISO(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  const alvo = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dia = (alvo.getUTCDay() + 6) % 7;
  alvo.setUTCDate(alvo.getUTCDate() - dia + 3); // quinta-feira da semana
  const primeiraQuinta = new Date(Date.UTC(alvo.getUTCFullYear(), 0, 4));
  const diaPQ = (primeiraQuinta.getUTCDay() + 6) % 7;
  primeiraQuinta.setUTCDate(primeiraQuinta.getUTCDate() - diaPQ + 3);
  return 1 + Math.round((alvo.getTime() - primeiraQuinta.getTime()) / (7 * 86400000));
}

export function rotuloMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  return `${MESES[(m ?? 1) - 1] ?? mes} ${a ?? ""}`;
}

/** Segunda a sexta-feira, usando a data local para evitar deslocamento de fuso. */
export function ehDiaUtil(iso: string) {
  const dia = new Date(`${iso}T00:00:00`).getDay();
  return dia !== 0 && dia !== 6;
}

export interface Semana {
  ini: string;
  fim: string;
  datas: string[];
  /** Número da semana na lista (1 = mais antiga). */
  numero: number;
}

export interface Mes {
  mes: string;
  datas: string[];
}

/** Recortes de período disponíveis a partir das datas com dados. */
export function useRecortes() {
  const { data: datas } = useDatasDisponiveis();
  const todas = useMemo(() => [...(datas ?? [])].sort(), [datas]);

  const semanas = useMemo<Semana[]>(() => {
    const mapa = new Map<string, string[]>();
    for (const d of todas) {
      if (!ehDiaUtil(d)) continue;
      const ini = inicioSemana(d);
      if (!mapa.has(ini)) mapa.set(ini, []);
      mapa.get(ini)!.push(d);
    }
    return [...mapa.entries()]
      .map(([ini, ds]) => ({
        ini,
        fim: fimSemana(ini),
        datas: ds.sort(),
        numero: numeroSemanaISO(ini),
      }))
      .sort((a, b) => (a.ini < b.ini ? 1 : -1));
  }, [todas]);

  const meses = useMemo<Mes[]>(() => {
    const mapa = new Map<string, string[]>();
    for (const d of todas) {
      if (!ehDiaUtil(d)) continue;
      const mes = d.slice(0, 7);
      if (!mapa.has(mes)) mapa.set(mes, []);
      mapa.get(mes)!.push(d);
    }
    return [...mapa.entries()]
      .map(([mes, ds]) => ({ mes, datas: ds.sort() }))
      .sort((a, b) => (a.mes < b.mes ? 1 : -1));
  }, [todas]);

  return { todas, semanas, meses };
}

const PeriodoContext = createContext<{
  periodo: Periodo;
  setPeriodo: (p: Periodo) => void;
}>({ periodo: "diario", setPeriodo: () => {} });

export function usePeriodo() {
  return useContext(PeriodoContext);
}

export function PeriodoProvider({ children }: { children: React.ReactNode }) {
  const [periodo, setPeriodo] = useState<Periodo>("diario");
  return (
    <PeriodoContext.Provider value={{ periodo, setPeriodo }}>{children}</PeriodoContext.Provider>
  );
}

/**
 * Navegação vertical de visões (Diário / Semanal / Mensal) no canto superior esquerdo.
 * Cada visão tem seu próprio seletor: dia, semana ou mês.
 */
export function PeriodoNav() {
  const { filtros, setFiltros } = useFiltros();
  const { periodo: ativo, setPeriodo: setAtivo } = usePeriodo();
  const { todas, semanas, meses } = useRecortes();
  const inicializado = useRef<Periodo | null>(null);

  const selOrdenadas = [...filtros.datas].sort();
  const ultima = selOrdenadas[selOrdenadas.length - 1] ?? null;

  // Ao trocar de visão, aplica automaticamente o recorte correspondente.
  useEffect(() => {
    if (todas.length === 0) return;
    if (inicializado.current === ativo) return;
    inicializado.current = ativo;
    const ref = ultima ?? todas[todas.length - 1]!;
    if (ativo === "diario") {
      setFiltros((f) => ({ ...f, datas: [ref] }));
    } else if (ativo === "semanal") {
      const s = semanas.find((x) => x.ini === inicioSemana(ref)) ?? semanas[0];
      if (s) setFiltros((f) => ({ ...f, datas: s.datas }));
    } else {
      const m = meses.find((x) => x.mes === ref.slice(0, 7)) ?? meses[0];
      if (m) setFiltros((f) => ({ ...f, datas: m.datas }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo, todas.length]);

  return (
    <aside className="flex w-full shrink-0 flex-col gap-2 lg:w-[190px]">
      <div className="flex flex-row gap-2 lg:flex-col">
        {CARDS.map(({ id, titulo, desc, Icone }) => {
          const on = ativo === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAtivo(id)}
              className={`flex flex-1 items-center gap-2 rounded-2xl border px-3 py-2 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                on
                  ? "border-dhl-red bg-dhl-red text-dhl-cream"
                  : "border-dhl-red/40 bg-dhl-cream text-dhl-red"
              }`}
            >
              <Icone className="size-5 shrink-0" />
              <span className="min-w-0">
                <span className="block text-[12px] font-extrabold uppercase">{titulo}</span>
                <span
                  className={`block truncate text-[10px] font-semibold ${on ? "opacity-80" : "opacity-70"}`}
                >
                  {desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="px-1 text-[9px] font-semibold leading-tight text-dhl-red/70">
        Selecione o recorte no painel de filtros.
      </p>
    </aside>
  );
}
