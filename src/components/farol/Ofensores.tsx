import { useMemo, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFarolData, useFiltros } from "@/lib/farol-data";
import { ATIVIDADES, ehHubLr, fmtPct, siglaFilial } from "@/lib/farol";
import { rankingFiliaisOfensoras, rankingOfensores } from "@/lib/ofensores";
import { inicioSemana, useRecortes } from "./PeriodoTabs";

export function Ofensores() {
  const [aberto, setAberto] = useState(false);
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button className="w-full border border-dhl-red/40 bg-dhl-red text-dhl-cream hover:bg-dhl-red-dark">
          <TriangleAlert /> Ofensores
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="flex max-h-[90vh] w-[calc(100%-2rem)] max-w-6xl flex-col gap-3 overflow-hidden border-2 border-dhl-red bg-dhl-cream p-0">
        <DialogHeader className="border-b-4 border-dhl-red bg-dhl-yellow px-5 py-3"><DialogTitle className="flex items-center gap-2 text-xl font-black uppercase italic tracking-tight text-dhl-red"><TriangleAlert className="size-6" /> Ofensores<span className="ml-2 text-xs font-bold not-italic normal-case text-dhl-red-dark">Pendências da semana nos 4 lançamentos</span></DialogTitle></DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 sm:px-5">
        {aberto && <RankingOfensores />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function dataCurta(iso: string) {
  return iso.split("-").reverse().join("/");
}

function RankingOfensores() {
  const { filtros } = useFiltros();
  const { semanas } = useRecortes();
  const [semanaSel, setSemana] = useState(() => filtros.datas[0] ? inicioSemana(filtros.datas[0]) : "");
  const [filial, setFilial] = useState(filtros.filiais.length === 1 ? filtros.filiais[0] ?? "" : "");
  const [turno, setTurno] = useState(filtros.turnos.length === 1 ? filtros.turnos[0] ?? "" : "");
  const semana = semanas.find((s) => s.ini === semanaSel) ?? semanas[0];
  const query = useFarolData(semana?.datas ?? []);
  const base = useMemo(() => (query.data ?? []).filter((r) => ehHubLr(r.filial) === filtros.hubLr), [query.data, filtros.hubLr]);
  const filiais = useMemo(() => [...new Set(base.map((r) => r.filial))].sort(), [base]);
  const turnos = useMemo(() => [...new Set(base.filter((r) => !filial || r.filial === filial).map((r) => r.turno))].filter(Boolean).sort(), [base, filial]);
  const ranking = useMemo(() => rankingOfensores(base.filter((r) => (!filial || r.filial === filial) && (!turno || r.turno === turno))), [base, filial, turno]);
  const [visao, setVisao] = useState<"filial" | "colaborador">("filial");
  const filiaisRank = useMemo(() => rankingFiliaisOfensoras(base.filter((r) => (!filial || r.filial === filial) && (!turno || r.turno === turno))), [base, filial, turno]);
  const pendentes = ranking.reduce((s, r) => s + r.pendentes, 0);
  const seletor = "h-9 w-full min-w-0 rounded-md border border-dhl-red/30 bg-background px-2 text-xs text-foreground focus-visible:outline-dhl-red";

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-dhl-red">Filial
          <select aria-label="Filial dos ofensores" className={seletor} value={filial} onChange={(e) => { setFilial(e.target.value); setTurno(""); }}>
            <option value="">Todas as filiais</option>
            {filiais.map((f) => <option key={f} value={f}>{siglaFilial(f)}</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-dhl-red">Semana
          <select aria-label="Semana dos ofensores" className={seletor} value={semana?.ini ?? ""} onChange={(e) => setSemana(e.target.value)}>
            {!semanas.length && <option value="">Sem semanas disponíveis</option>}
            {semanas.map((s) => <option key={s.ini} value={s.ini}>Semana {s.numero} · {dataCurta(s.ini)} – {dataCurta(s.datas.at(-1) ?? s.ini)}</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-dhl-red">Turno
          <select aria-label="Turno dos ofensores" className={seletor} value={turno} onChange={(e) => setTurno(e.target.value)}>
            <option value="">Todos os turnos</option>
            {turnos.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border-l-4 border-dhl-red bg-background px-3 py-2 text-xs font-bold text-dhl-red shadow-sm" aria-live="polite">
        <span>{ranking.length} colaboradores com pendências</span>
        <Button size="sm" variant="outline" className="h-7 border-dhl-red/40 text-dhl-red" onClick={() => setVisao(visao === "filial" ? "colaborador" : "filial")}>
          {visao === "filial" ? "Ver por colaborador" : "Ver por filial"}
        </Button>
        <span>{pendentes} lançamentos pendentes</span>
      </div>
      <div className="min-h-0 overflow-auto rounded-md border border-dhl-red/30 bg-background shadow-sm">
        {query.isError ? <p role="alert" className="py-6 text-center text-sm text-dhl-red">Não foi possível carregar os ofensores. <Button variant="outline" size="sm" onClick={() => query.refetch()}>Tentar novamente</Button></p> :
          query.isPending && semana ? <p role="status" className="py-6 text-center text-sm text-muted-foreground">Carregando ofensores…</p> :
          visao === "filial" ? <TabelaFiliais dados={filiaisRank} /> :
          <TabelaColaboradoresOfensores ranking={ranking} />}
      </div>
    </>
  );
}
function FocoMelhoria({ porAtividade, dias }: { porAtividade: Record<(typeof ATIVIDADES)[number], number>; dias: number }) {
  const max = Math.max(...ATIVIDADES.map((a) => porAtividade[a]));
  const piores = ATIVIDADES.filter((a) => porAtividade[a] === max && max > 0);
  return (
    <div className="min-w-[170px]">
      <span className="inline-block rounded bg-dhl-red px-1.5 py-0.5 text-[11px] font-bold text-dhl-cream">{piores.join(" + ")}</span>
      <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
        Faltou {max} de {dias} {dias === 1 ? "dia" : "dias"} — reforçar {piores.length > 1 ? "esses lançamentos" : "esse lançamento"}
      </p>
    </div>
  );
}

function TabelaFiliais({ dados }: { dados: ReturnType<typeof rankingFiliaisOfensoras> }) {
  const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
  return (
    <table className="w-full min-w-[850px] border-collapse text-xs">
      <thead className="sticky top-0 bg-dhl-red text-dhl-cream">
        <tr>{["#", "Filial", "Colab. com pendência", ...ATIVIDADES, "Pendentes", "% pendente", "Lançamento mais precário"].map((t) => <th key={t} className="px-2 py-2 text-left font-black uppercase tracking-wide">{t}</th>)}</tr>
      </thead>
      <tbody>
        {dados.map((f, i) => <tr key={f.filial} className="border-b border-dhl-red/15 even:bg-dhl-cream/60 hover:bg-dhl-yellow/30">
          <td className="px-2 py-2"><span className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-black ${i < 3 ? "bg-dhl-red text-dhl-cream" : "bg-dhl-yellow text-dhl-red"}`}>{i + 1}</span></td>
          <td className="px-2 py-2 font-bold">{siglaFilial(f.filial)}</td>
          <td className="px-2 py-2 text-center">{f.colaboradores}</td>
          {ATIVIDADES.map((a) => <td key={a} className={`px-2 py-2 text-center ${f.piores.includes(a) ? "font-bold text-dhl-red-dark" : "text-muted-foreground"}`}>{f.porAtividade[a]} <span className="text-[10px]">({pct(f.dias ? f.porAtividade[a] / f.dias : 0)})</span></td>)}
          <td className="px-2 py-2 text-center font-bold text-dhl-red-dark">{f.pendentes}</td>
          <td className="px-2 py-2 text-center font-bold">{pct(f.esperados ? f.pendentes / f.esperados : 0)}</td>
          <td className="px-2 py-2">{f.piores.length ? <span className="inline-block rounded bg-dhl-red px-1.5 py-0.5 text-[11px] font-bold text-dhl-cream">{f.piores.join(" + ")}</span> : <span className="text-muted-foreground">Sem pendências</span>}</td>
        </tr>)}
        {!dados.length && <tr><td colSpan={11} className="py-8 text-center text-muted-foreground">Sem dados para os filtros selecionados.</td></tr>}
      </tbody>
    </table>
  );
}

export function TabelaColaboradoresOfensores({ ranking }: { ranking: ReturnType<typeof rankingOfensores> }) {
  return (
          <table className="w-full min-w-[850px] border-collapse text-xs">
            <thead className="sticky top-0 bg-dhl-red text-dhl-cream">
              <tr>
                {["#", "Colaborador", "Registro", "Filial", "Turno", "Dias", ...ATIVIDADES, "Pendentes", "Impacto na semana", "Onde atuar"].map((titulo) => <th key={titulo} className="px-2 py-2 text-left font-black uppercase tracking-wide">{titulo}</th>)}
              </tr>
            </thead>
            <tbody>
              {ranking.map((r, i) => <tr key={JSON.stringify([r.filial, r.registro, r.turno])} className="border-b border-dhl-red/15 even:bg-dhl-cream/60 hover:bg-dhl-yellow/30">
                <td className="px-2 py-2"><span className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-black ${i < 3 ? "bg-dhl-red text-dhl-cream" : "bg-dhl-yellow text-dhl-red"}`}>{i + 1}</span></td>
                <td className="max-w-[240px] px-2 py-2 font-bold" title={r.gestor}>{r.nome}</td>
                <td className="px-2 py-2">{r.registro}</td>
                <td className="px-2 py-2">{siglaFilial(r.filial)}</td>
                <td className="px-2 py-2 whitespace-nowrap">{r.turno}</td>
                <td className="px-2 py-2 text-center">{r.dias}</td>
                {ATIVIDADES.map((a) => <td key={a} className={`px-2 py-2 text-center ${r.porAtividade[a] ? "font-bold text-dhl-red-dark" : "text-muted-foreground"}`}>{r.porAtividade[a]}</td>)}
                <td className="px-2 py-2 text-center font-bold text-dhl-red-dark">{r.pendentes}</td>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-2" title={`${r.pendentes} de ${ranking.length ? Math.round(r.pendentes / (r.impacto || 1)) : 0} lançamentos esperados na semana`}>
                    <div className="h-2.5 w-24 overflow-hidden rounded-full bg-dhl-cream" role="progressbar" aria-valuenow={Math.round(r.impacto * 1000) / 10} aria-valuemin={0} aria-valuemax={100} aria-label={`Impacto de ${r.nome}`}>
                      <div className="h-full rounded-full bg-dhl-red" style={{ width: `${Math.max(4, (r.impacto / (ranking[0]?.impacto || 1)) * 100)}%` }} />
                    </div>
                    <span className="w-12 text-right font-bold text-dhl-red-dark">{(r.impacto * 100).toFixed(1).replace(".", ",")}%</span>
                  </div>
                </td>
                <td className="px-2 py-2"><FocoMelhoria porAtividade={r.porAtividade} dias={r.dias} /></td>
              </tr>)}
              {!ranking.length && <tr><td colSpan={13} className="py-8 text-center text-muted-foreground">Nenhum colaborador com pendências para os filtros selecionados.</td></tr>}
            </tbody>
          </table>
  );
}
