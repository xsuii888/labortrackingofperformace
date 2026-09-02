import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ATIVIDADES, ehAuxiliar, fmtPct, limparAcentos, siglaFilial, type ColabRow } from "@/lib/farol";
import { useFarol } from "@/lib/farol-data";
import { Painel } from "@/components/farol/Layout";
import { inicioSemana, numeroSemanaISO, usePeriodo } from "@/components/farol/PeriodoTabs";

const DIAS_CURTOS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];

function rotuloDia(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return `${DIAS_CURTOS[d.getDay()]} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

type Balde = { id: string; rotulo: string };

type Celula = { realizado: number; esperado: number; ausente: boolean };

type LinhaColab = {
  registro: string;
  nome: string;
  filial: string;
  gestor: string;
  turno: string;
  celulas: Record<string, Celula>;
  realizado: number;
  esperado: number;
  pct: number;
};

const cor = (pct: number) => (pct >= 0.85 ? "bg-dhl-green" : pct >= 0.6 ? "bg-dhl-yellow" : "bg-dhl-red");
const texto = (pct: number) => (pct >= 0.6 && pct < 0.85 ? "text-neutral-900" : "text-white");

/**
 * Visão de colaboradores por período (semanal = dias da semana, mensal = semanas do mês).
 * A aderência considera apenas os dias em que o colaborador estava escalado e presente:
 * quem veio 4 dias tem 16 lançamentos esperados, e não 20.
 */
export function TabelaColaboradoresPeriodo() {
  const { rows, isLoading } = useFarol();
  const { periodo } = usePeriodo();
  const [busca, setBusca] = useState("");

  const { baldes, linhas, totaisBalde } = useMemo(() => {
    const base = rows.filter((r) => ehAuxiliar(r.cargo));
    const chaveBalde = (r: ColabRow) =>
      periodo === "mensal" ? inicioSemana(r.dia) : r.dia;

    const ids = [...new Set(base.map(chaveBalde))].sort();
    const baldes: Balde[] = ids.map((id) => ({
      id,
      rotulo: periodo === "mensal" ? `SEMANA ${numeroSemanaISO(id)}` : rotuloDia(id),
    }));

    const mapa = new Map<string, LinhaColab>();
    for (const r of base) {
      const k = r.registro || r.nome;
      let l = mapa.get(k);
      if (!l) {
        l = {
          registro: r.registro,
          nome: r.nome,
          filial: siglaFilial(r.filial),
          gestor: r.gestor,
          turno: r.turno,
          celulas: {},
          realizado: 0,
          esperado: 0,
          pct: 0,
        };
        mapa.set(k, l);
      }
      const b = chaveBalde(r);
      const c = (l.celulas[b] ??= { realizado: 0, esperado: 0, ausente: false });
      if (!r.considerado) {
        if (r.ausente) c.ausente = true;
        continue;
      }
      const feitos = ATIVIDADES.filter((a) => r.marcas[a].feito).length;
      c.realizado += feitos;
      c.esperado += ATIVIDADES.length;
      l.realizado += feitos;
      l.esperado += ATIVIDADES.length;
    }

    const termo = limparAcentos(busca);
    const linhas = [...mapa.values()]
      .map((l) => ({ ...l, pct: l.esperado ? l.realizado / l.esperado : 0 }))
      .filter((l) =>
        termo ? limparAcentos(`${l.nome} ${l.registro} ${l.gestor} ${l.filial}`).includes(termo) : true,
      )
      .sort((a, b) => b.pct - a.pct || a.nome.localeCompare(b.nome));

    const totaisBalde = baldes.map((b) => {
      let ok = 0;
      let esp = 0;
      for (const l of linhas) {
        const c = l.celulas[b.id];
        if (!c) continue;
        ok += c.realizado;
        esp += c.esperado;
      }
      return { ...b, pct: esp ? ok / esp : 0, esperado: esp };
    });

    return { baldes, linhas, totaisBalde };
  }, [rows, periodo, busca]);

  if (isLoading)
    return <div className="h-[320px] animate-pulse rounded-2xl border border-dhl-red/20 bg-dhl-cream/60" />;

  return (
    <div className="flex flex-col gap-3">
      <Painel
        titulo={periodo === "mensal" ? "Aderência por Semana do Mês" : "Aderência por Dia da Semana"}
        bodyClassName="p-3"
      >
        <div className="flex h-[220px] items-end gap-5 overflow-x-auto px-2 pb-1">
          {totaisBalde.map((t) => (
            <div key={t.id} className="flex h-full w-24 shrink-0 flex-col items-center justify-end gap-1">
              <div
                className={`flex w-14 items-end justify-center rounded-t-xl pb-1 transition-[height] duration-700 ease-out ${cor(t.pct)}`}
                style={{ height: `${Math.max(t.pct * 100, 12)}%` }}
              >
                <span className="rounded-full bg-white/95 px-1 text-[11px] font-extrabold text-neutral-800">
                  {fmtPct(t.pct)}
                </span>
              </div>
              <span className="text-center text-[12px] font-bold text-neutral-800">{t.rotulo}</span>
            </div>
          ))}
          {!totaisBalde.length && (
            <p className="py-4 text-center text-[13px] font-semibold text-neutral-600">Sem dados</p>
          )}
        </div>
      </Painel>

      <section className="overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-dhl-red px-4 py-3">
          <h2 className="text-[14px] font-bold text-dhl-cream uppercase">
            Colaboradores ({periodo === "mensal" ? "mensal" : "semanal"}) — {linhas.length}
          </h2>
          <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-1.5">
            <Search className="size-4 text-dhl-red" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar colaborador, gestor ou matrícula"
              className="w-52 bg-transparent text-[13px] outline-none sm:w-72"
            />
          </label>
        </div>
        <div className="max-h-[70vh] overflow-y-auto bg-white">
          <table className="w-full table-fixed border-collapse text-[13px] leading-tight font-bold">
            <thead className="sticky top-0 z-10">
              <tr className="bg-dhl-red text-dhl-cream">
                <th className="w-[4%] border-r border-dhl-cream/60 px-2 py-2 text-left text-[12px] uppercase">
                  Filial
                </th>
                <th className="w-[18%] border-r border-dhl-cream/60 px-2 py-2 text-left text-[12px] uppercase">
                  Nome
                </th>
                <th className="w-[14%] border-r border-dhl-cream/60 px-2 py-2 text-left text-[12px] uppercase">
                  Gestor
                </th>
                {baldes.map((b) => (
                  <th key={b.id} className="border-r border-dhl-cream/60 px-2 py-2 text-center text-[12px] uppercase">
                    {b.rotulo}
                  </th>
                ))}
                <th className="w-[8%] px-2 py-2 text-center text-[12px] uppercase">Período</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.registro || l.nome} className="odd:bg-white even:bg-dhl-cream/40">
                  <td className="truncate border-r border-b border-dhl-red/25 px-2 py-1.5">{l.filial}</td>
                  <td className="truncate border-r border-b border-dhl-red/25 px-2 py-1.5" title={l.nome}>
                    {l.nome}
                  </td>
                  <td className="truncate border-r border-b border-dhl-red/25 px-2 py-1.5" title={l.gestor}>
                    {l.gestor}
                  </td>
                  {baldes.map((b) => {
                    const c = l.celulas[b.id];
                    const pct = c && c.esperado ? c.realizado / c.esperado : null;
                    return (
                      <td key={b.id} className="border-r border-b border-dhl-red/25 px-1 py-1.5 text-center">
                        {pct == null ? (
                          <span
                            className="text-[11px] font-bold text-neutral-400"
                            title={c?.ausente ? "Ausência" : "Fora de escala"}
                          >
                            {c?.ausente ? "AUS" : "–"}
                          </span>
                        ) : (
                          <span
                            className={`inline-block min-w-[46px] rounded px-1.5 py-0.5 text-[11px] font-black ${cor(pct)} ${texto(pct)}`}
                            title={`${c!.realizado} de ${c!.esperado} lançamentos`}
                          >
                            {fmtPct(pct)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className="border-b border-dhl-red/25 px-1 py-1.5 text-center">
                    <span
                      className={`inline-block min-w-[52px] rounded px-1.5 py-0.5 text-[11px] font-black ${cor(l.pct)} ${texto(l.pct)}`}
                      title={`${l.realizado} de ${l.esperado} lançamentos`}
                    >
                      {fmtPct(l.pct)}
                    </span>
                  </td>
                </tr>
              ))}
              {!linhas.length && (
                <tr>
                  <td colSpan={baldes.length + 4} className="p-4 text-center font-bold text-dhl-red">
                    Nenhum colaborador para os filtros selecionados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
