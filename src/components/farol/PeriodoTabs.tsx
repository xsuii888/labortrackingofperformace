import { useState } from "react";
import { CalendarDays, CalendarRange, CalendarClock } from "lucide-react";
import { useDatasDisponiveis, useFiltros } from "@/lib/farol-data";

export type Periodo = "diario" | "semanal" | "mensal";

const CARDS: { id: Periodo; titulo: string; desc: string; Icone: typeof CalendarDays }[] = [
  { id: "diario", titulo: "Diário", desc: "Somente o dia de referência", Icone: CalendarDays },
  { id: "semanal", titulo: "Semanal", desc: "Semana do dia de referência", Icone: CalendarRange },
  { id: "mensal", titulo: "Mensal", desc: "Mês do dia de referência", Icone: CalendarClock },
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

/** Abas Diário / Semanal / Mensal — mesma visão do farol em períodos diferentes. */
export function PeriodoTabs() {
  const { filtros, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const [ativo, setAtivo] = useState<Periodo>("diario");

  const ref = [...filtros.datas].sort().at(-1) ?? datas?.[0] ?? "";

  const aplicar = (p: Periodo) => {
    setAtivo(p);
    const todas = datas ?? [];
    if (!ref) return;
    if (p === "diario") return setFiltros((f) => ({ ...f, datas: [ref] }));
    if (p === "semanal") {
      const ini = inicioSemana(ref);
      const fim = fimSemana(ref);
      const sel = todas.filter((d) => d >= ini && d <= fim);
      return setFiltros((f) => ({ ...f, datas: sel.length ? sel : [ref] }));
    }
    const mes = ref.slice(0, 7);
    const sel = todas.filter((d) => d.startsWith(mes));
    setFiltros((f) => ({ ...f, datas: sel.length ? sel : [ref] }));
  };

  return (
    <div className="grid grid-cols-3 gap-3">
      {CARDS.map(({ id, titulo, desc, Icone }) => {
        const on = ativo === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => aplicar(id)}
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
  );
}
