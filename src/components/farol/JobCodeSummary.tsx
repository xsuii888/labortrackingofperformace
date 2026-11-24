import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";
import { resumoJobs } from "@/lib/job-summary";
import { fmtHoras } from "@/lib/horas-job";

const sel = "rounded-xl border border-dhl-red/40 bg-white px-2 py-1.5 text-xs font-semibold text-dhl-red";
const unicos = (v: string[]) => [...new Set(v)].filter(Boolean).sort();

export function JobCodeSummary() {
  const { data: datas } = useDatasDisponiveis();
  const [dia, setDia] = useState("");
  const diaAtivo = dia || datas?.[0] || "";
  const [filial, setFilial] = useState("");
  const [turno, setTurno] = useState("");
  const [gestor, setGestor] = useState("");
  const { data: rows = [], isLoading } = useFarolData(diaAtivo ? [diaAtivo] : []);

  const filiais = useMemo(() => unicos(rows.map((r) => r.filial)), [rows]);
  const turnos = useMemo(() => unicos(rows.filter((r) => !filial || r.filial === filial).map((r) => r.turno)), [rows, filial]);
  const gestores = useMemo(
    () => unicos(rows.filter((r) => (!filial || r.filial === filial) && (!turno || r.turno === turno)).map((r) => r.gestor)),
    [rows, filial, turno],
  );
  const { jobs, total, logados } = useMemo(
    () => resumoJobs(rows.filter((r) => (!filial || r.filial === filial) && (!turno || r.turno === turno) && (!gestor || r.gestor === gestor))),
    [rows, filial, turno, gestor],
  );

  return (
    <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3">
      <h2 className="mb-2 text-sm font-extrabold text-dhl-red uppercase">Job Code Summary</h2>
      <div className="mb-3 flex flex-wrap gap-2">
        <select aria-label="Data" className={sel} value={diaAtivo} onChange={(e) => setDia(e.target.value)}>
          {(datas ?? []).map((d) => <option key={d} value={d}>{d.split("-").reverse().join("/")}</option>)}
        </select>
        <select aria-label="Filial" className={sel} value={filial} onChange={(e) => { setFilial(e.target.value); setTurno(""); setGestor(""); }}>
          <option value="">Todas as filiais</option>
          {filiais.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
        <select aria-label="Turno" className={sel} value={turno} onChange={(e) => { setTurno(e.target.value); setGestor(""); }}>
          <option value="">Todos os turnos</option>
          {turnos.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select aria-label="Gestor" className={sel} value={gestor} onChange={(e) => setGestor(e.target.value)}>
          <option value="">Todos os gestores</option>
          {gestores.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>
      {isLoading ? (
        <Loader2 className="mx-auto size-6 animate-spin text-dhl-red" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-dhl-red/30 bg-white">
          <table className="w-full text-xs">
            <thead className="bg-dhl-red text-dhl-cream">
              <tr><th className="px-3 py-2 text-left">Job</th><th className="px-3 py-2 text-right">Num. logados</th><th className="px-3 py-2 text-right">Tempo</th></tr>
            </thead>
            <tbody>
              {jobs.length === 0 && <tr><td colSpan={3} className="px-3 py-4 text-center text-muted-foreground">Sem lançamentos para os filtros.</td></tr>}
              {jobs.map((j) => (
                <tr key={j.job} className="border-t border-dhl-red/10 even:bg-dhl-cream/50">
                  <td className="px-3 py-1.5 font-semibold">{j.job}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{j.logados}</td><td className="px-3 py-1.5 text-right tabular-nums">{fmtHoras(j.seg)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-dhl-yellow font-extrabold text-dhl-red">
              <tr><td className="px-3 py-2 uppercase">Total hours</td><td className="px-3 py-2 text-right tabular-nums">{logados}</td><td className="px-3 py-2 text-right tabular-nums">{fmtHoras(total)}</td></tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
