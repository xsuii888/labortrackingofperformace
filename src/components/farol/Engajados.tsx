import { useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFarolData, useFiltros } from "@/lib/farol-data";
import { ATIVIDADES, ehHubLr, fmtPct, siglaFilial } from "@/lib/farol";
import { rankingEngajados } from "@/lib/engajados";
import { inicioSemana, rotuloMes, usePeriodo, useRecortes, type Periodo } from "./PeriodoTabs";

export function Engajados() {
  const [aberto, setAberto] = useState(false);
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button className="w-full border border-dhl-green/40 bg-dhl-green text-primary-foreground hover:bg-dhl-green/90">
          <Trophy /> Engajados
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="flex max-h-[90vh] w-[calc(100%-2rem)] max-w-6xl flex-col gap-3 overflow-hidden border-2 border-dhl-red bg-dhl-cream p-0">
        <DialogHeader className="border-b-4 border-dhl-red bg-dhl-yellow px-5 py-3"><DialogTitle className="flex items-center gap-2 text-xl font-black uppercase italic tracking-tight text-dhl-red"><Trophy className="size-6" /> Engajados<span className="ml-2 text-xs font-bold not-italic normal-case text-dhl-red-dark">Colaboradores mais aderentes</span></DialogTitle></DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 sm:px-5">
        {aberto && <RankingEngajados />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const dataCurta = (iso: string) => iso.split("-").reverse().join("/");

function RankingEngajados() {
  const { filtros } = useFiltros();
  const { periodo: periodoFarol } = usePeriodo();
  const { todas, semanas, meses } = useRecortes();
  const [periodo, setPeriodo] = useState<Periodo>(periodoFarol);
  const [diaSel, setDia] = useState([...filtros.datas].sort().at(-1) ?? "");
  const [semanaSel, setSemana] = useState(diaSel ? inicioSemana(diaSel) : "");
  const [mesSel, setMes] = useState(diaSel.slice(0, 7));
  const [filialSel, setFilial] = useState(filtros.filiais.length === 1 ? filtros.filiais[0] ?? "" : "");
  const [turnoSel, setTurno] = useState(filtros.turnos.length === 1 ? filtros.turnos[0] ?? "" : "");
  const [hubLr] = useState(filtros.hubLr);
  const dia = todas.includes(diaSel) ? diaSel : todas.at(-1) ?? "";
  const semana = semanas.find((s) => s.ini === semanaSel) ?? semanas[0];
  const mes = meses.find((m) => m.mes === mesSel) ?? meses[0];
  const datas = periodo === "diario" ? (dia ? [dia] : []) : periodo === "semanal" ? semana?.datas ?? [] : mes?.datas ?? [];
  const query = useFarolData(datas);
  const base = useMemo(() => (query.data ?? []).filter((r) => ehHubLr(r.filial) === hubLr), [query.data, hubLr]);
  const filiais = useMemo(() => [...new Set(base.map((r) => r.filial))].sort(), [base]);
  const filial = filiais.includes(filialSel) ? filialSel : "";
  const turnos = useMemo(() => [...new Set(base.filter((r) => !filial || r.filial === filial).map((r) => r.turno))].filter(Boolean).sort(), [base, filial]);
  const turno = turnos.includes(turnoSel) ? turnoSel : "";
  const ranking = useMemo(() => rankingEngajados(base.filter((r) => (!filial || r.filial === filial) && (!turno || r.turno === turno))), [base, filial, turno]);
  const seletor = "h-9 w-full min-w-0 rounded-md border border-dhl-red/30 bg-background px-2 text-xs text-foreground focus-visible:outline-dhl-red";

  return (
    <>
      <Tabs value={periodo} onValueChange={(v) => { if (v === "diario" || v === "semanal" || v === "mensal") setPeriodo(v); }}>
        <TabsList className="grid w-full grid-cols-3 bg-dhl-yellow/60">
          <TabsTrigger className="font-bold data-[state=active]:bg-dhl-red data-[state=active]:text-dhl-cream" value="diario">Dia</TabsTrigger>
          <TabsTrigger className="font-bold data-[state=active]:bg-dhl-red data-[state=active]:text-dhl-cream" value="semanal">Semana</TabsTrigger>
          <TabsTrigger className="font-bold data-[state=active]:bg-dhl-red data-[state=active]:text-dhl-cream" value="mensal">Mês</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-dhl-red">Filial
          <select aria-label="Filial dos engajados" className={seletor} value={filial} onChange={(e) => { setFilial(e.target.value); setTurno(""); }}>
            <option value="">Todas as filiais</option>
            {filiais.map((f) => <option key={f} value={f}>{siglaFilial(f)}</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-dhl-red">{periodo === "diario" ? "Dia" : periodo === "semanal" ? "Semana" : "Mês"}
          {periodo === "diario" ? <select aria-label="Dia dos engajados" className={seletor} value={dia} onChange={(e) => setDia(e.target.value)}>
            {!todas.length && <option value="">Sem dias disponíveis</option>}
            {[...todas].reverse().map((d) => <option key={d} value={d}>{dataCurta(d)}</option>)}
          </select> : periodo === "semanal" ? <select aria-label="Semana dos engajados" className={seletor} value={semana?.ini ?? ""} onChange={(e) => setSemana(e.target.value)}>
            {!semanas.length && <option value="">Sem semanas disponíveis</option>}
            {semanas.map((s) => <option key={s.ini} value={s.ini}>Semana {s.numero} · {dataCurta(s.ini)} – {dataCurta(s.datas.at(-1) ?? s.ini)}</option>)}
          </select> : <select aria-label="Mês dos engajados" className={seletor} value={mes?.mes ?? ""} onChange={(e) => setMes(e.target.value)}>
            {!meses.length && <option value="">Sem meses disponíveis</option>}
            {meses.map((m) => <option key={m.mes} value={m.mes}>{rotuloMes(m.mes)}</option>)}
          </select>}
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-dhl-red">Turno
          <select aria-label="Turno dos engajados" className={seletor} value={turno} onChange={(e) => setTurno(e.target.value)}>
            <option value="">Todos os turnos</option>
            {turnos.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border-l-4 border-dhl-green bg-background px-3 py-2 text-xs font-bold text-dhl-green shadow-sm" aria-live="polite">
        <span>{ranking.length} colaboradores</span>
        <span>{ranking.filter((r) => r.aderencia === 1).length} com 100% de aderência</span>
      </div>
      <div className="min-h-0 overflow-auto rounded-md border border-dhl-red/30 bg-background shadow-sm">
        {query.isError ? <p role="alert" className="py-6 text-center text-sm text-dhl-red">Não foi possível carregar os engajados. <Button variant="outline" size="sm" onClick={() => query.refetch()}>Tentar novamente</Button></p> :
          query.isPending && datas.length > 0 ? <p role="status" className="py-6 text-center text-sm text-muted-foreground">Carregando engajados…</p> :
          <table className="w-full min-w-[900px] border-collapse text-xs">
            <thead className="sticky top-0 bg-dhl-red text-dhl-cream">
              <tr>{["#", "Colaborador", "Registro", "Filial", "Turno", "Dias", ...ATIVIDADES, "Realizados", "Esperados", "Pendentes", "Aderência"].map((t) => <th key={t} className="px-2 py-2 text-left font-black uppercase tracking-wide">{t}</th>)}</tr>
            </thead>
            <tbody>
              {ranking.map((r, i) => <tr key={JSON.stringify([r.filial, r.registro, r.nome, r.turno])} className="border-b border-dhl-red/10 even:bg-dhl-cream/60 hover:bg-dhl-yellow/30">
                <td className="px-2 py-2"><span className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-black ${i < 3 ? "bg-dhl-yellow text-dhl-red ring-2 ring-dhl-red" : "bg-dhl-cream text-dhl-red"}`}>{i + 1}</span></td>
                <td className="max-w-[240px] px-2 py-2 font-bold" title={r.gestor}>{r.nome}</td>
                <td className="px-2 py-2">{r.registro}</td>
                <td className="px-2 py-2">{siglaFilial(r.filial)}</td>
                <td className="px-2 py-2 whitespace-nowrap">{r.turno}</td>
                <td className="px-2 py-2 text-center">{r.dias}</td>
                {ATIVIDADES.map((a) => <td key={a} className="px-2 py-2 text-center whitespace-nowrap"><span className={r.atividades[a].pct === 1 ? "font-bold text-dhl-green" : ""}>{fmtPct(r.atividades[a].pct)}</span><span className="block text-[10px] text-muted-foreground">{r.atividades[a].realizado}/{r.dias}</span></td>)}
                <td className="px-2 py-2 text-center font-bold text-dhl-green">{r.realizados}</td>
                <td className="px-2 py-2 text-center">{r.esperados}</td>
                <td className="px-2 py-2 text-center">{r.pendentes}</td>
                <td className="px-2 py-2"><div className="flex items-center gap-2">
                  <div className="h-2.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Aderência de ${r.nome}`} aria-valuenow={Math.round(r.aderencia * 1000) / 10} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full rounded-full bg-dhl-green" style={{ width: `${r.aderencia * 100}%` }} />
                  </div>
                  <span className="w-14 text-right font-bold text-dhl-green">{fmtPct(r.aderencia)}</span>
                </div></td>
              </tr>)}
              {!ranking.length && <tr><td colSpan={14} className="py-8 text-center text-muted-foreground">Sem colaboradores para os filtros selecionados.</td></tr>}
            </tbody>
          </table>}
      </div>
    </>
  );
}