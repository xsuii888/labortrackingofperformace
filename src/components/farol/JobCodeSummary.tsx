import { Fragment, useMemo, useState } from "react";
import { Loader2, Minus, Pencil, Plus, Save } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";
import { resumoJobs } from "@/lib/job-summary";
import { fmtHoras } from "@/lib/horas-job";

const sel = "rounded-xl border border-dhl-red/40 bg-white px-2 py-1.5 text-xs font-semibold text-dhl-red";
export const CATEGORIAS_JOB = [
  "AUDITORIA", "CARREGAMENTO DO STAGE", "CONSOLIDAÇÃO", "FIM DE TURNO", "ISTART/ISTOP", "LIMPEZA",
  "OPERAÇÃO", "PAUSAS", "PUXADA/MANOBRA", "RECEBIMENTO PARA STAGE", "REUNIÃO",
];
const SEM_CAT = "SEM CATEGORIA";
type Meta = { tipo: string; categoria: string };
const fmtNum = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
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

  const qc = useQueryClient();
  const { data: metas = new Map<string, Meta>() } = useQuery({
    queryKey: ["job-type-meta"],
    queryFn: async () => {
      const { data, error } = await supabase.from("job_type").select("job,tipo,categoria");
      if (error) throw error;
      return new Map((data ?? []).map((d) => [d.job.toUpperCase(), { tipo: d.tipo, categoria: d.categoria }]));
    },
  });
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState<Map<string, Meta>>(new Map());
  const [salvando, setSalvando] = useState(false);
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const [extras, setExtras] = useState<string[]>([]);
  const [novaCat, setNovaCat] = useState("");
  const categorias = useMemo(
    () => unicos([...CATEGORIAS_JOB, ...extras, ...[...metas.values()].map((m) => m.categoria)]),
    [extras, metas],
  );
  const criarCategoria = () => {
    const c = novaCat.trim().toUpperCase();
    if (!c) return;
    if (!categorias.includes(c)) setExtras((e) => [...e, c]);
    setNovaCat("");
    toast.success(`Categoria "${c}" criada.`);
  };
  const meta = (job: string): Meta => (editando ? rascunho.get(job) : undefined) ?? metas.get(job.toUpperCase()) ?? { tipo: "", categoria: "" };
  const grupos = useMemo(() => {
    const g = new Map<string, typeof jobs>();
    for (const j of jobs) {
      const c = (metas.get(j.job.toUpperCase())?.categoria || SEM_CAT);
      g.set(c, [...(g.get(c) ?? []), j]);
    }
    return [...g].map(([cat, js]) => ({
      cat, js,
      seg: js.reduce((s, j) => s + j.seg, 0),
      logados: js.reduce((s, j) => s + j.logados, 0),
    })).sort((a, b) => (a.cat === SEM_CAT ? 1 : b.cat === SEM_CAT ? -1 : b.seg - a.seg));
  }, [jobs, metas]);
  const mudar = (job: string, campo: keyof Meta, v: string) =>
    setRascunho((r) => new Map(r).set(job, { ...meta(job), [campo]: v }));
  const salvar = async () => {
    const regs = [...rascunho].filter(([, m]) => m.tipo).map(([job, m]) => ({ job: job.toUpperCase(), tipo: m.tipo, categoria: m.categoria }));
    const semTipo = [...rascunho].some(([, m]) => !m.tipo && m.categoria);
    if (semTipo) { toast.error("Escolha DIRETO ou INDIRETO para os jobs com categoria."); return; }
    setSalvando(true);
    const { error } = regs.length ? await supabase.from("job_type").upsert(regs, { onConflict: "job" }) : { error: null };
    setSalvando(false);
    if (error) { toast.error("Não foi possível salvar."); return; }
    await qc.invalidateQueries({ queryKey: ["job-type-meta"] });
    await qc.invalidateQueries({ queryKey: ["job-type"] });
    setRascunho(new Map()); setEditando(false); toast.success("Work type salvo.");
  };
  const alternar = (c: string) => setAbertas((a) => { const n = new Set(a); n.has(c) ? n.delete(c) : n.add(c); return n; });
  const [abertosJobs, setAbertosJobs] = useState<Set<string>>(new Set());
  const alternarJob = (j: string) => setAbertosJobs((a) => { const n = new Set(a); n.has(j) ? n.delete(j) : n.add(j); return n; });
  const td = "px-3 py-1.5 text-right tabular-nums";

  return (
    <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-dhl-red uppercase">Job Code Summary</h2>
        {editando ? (
          <button type="button" onClick={salvar} disabled={salvando} className="flex items-center gap-1 rounded-xl bg-dhl-red px-3 py-1.5 text-xs font-bold text-dhl-cream">
            {salvando ? <Loader2 className="size-3 animate-spin" /> : <Save className="size-3" />} Salvar
          </button>
        ) : (
          <button type="button" onClick={() => { setEditando(true); setAbertas(new Set(grupos.map((g) => g.cat))); }} className="flex items-center gap-1 rounded-xl border border-dhl-red px-3 py-1.5 text-xs font-bold text-dhl-red">
            <Pencil className="size-3" /> Editar
          </button>
        )}
      </div>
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
      {editando && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-dhl-red/40 bg-white p-2">
          <input
            aria-label="Nova categoria"
            className="rounded-xl border border-dhl-red/40 bg-white px-2 py-1.5 text-xs font-semibold uppercase text-dhl-red placeholder:normal-case"
            placeholder="Nome da nova categoria"
            value={novaCat}
            onChange={(e) => setNovaCat(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); criarCategoria(); } }}
          />
          <button type="button" onClick={criarCategoria} className="flex items-center gap-1 rounded-xl bg-dhl-yellow px-3 py-1.5 text-xs font-bold text-dhl-red">
            <Plus className="size-3" /> Criar categoria
          </button>
        </div>
      )}
      {isLoading ? (
        <Loader2 className="mx-auto size-6 animate-spin text-dhl-red" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-dhl-red/30 bg-white">
          <div className="overflow-x-auto"><table className="w-full text-xs">
            <thead className="bg-dhl-red text-dhl-cream">
              <tr>
                <th className="px-3 py-2 text-left">Job</th>
                <th className="px-3 py-2 text-left">Var</th>
                <th className="px-3 py-2 text-left">Work type</th>
                <th className="px-3 py-2 text-right">Num. logados</th>
                <th className="px-3 py-2 text-right">Tempo</th>
                <th className="px-3 py-2 text-right">Units</th>
                <th className="px-3 py-2 text-left">UnitDesc</th>
              </tr>
            </thead>
            {jobs.length === 0 && <tbody><tr><td colSpan={7} className="px-3 py-4 text-center text-muted-foreground">Sem lançamentos para os filtros.</td></tr></tbody>}
            {grupos.map((g) => {
              const aberta = abertas.has(g.cat);
              return (
                <tbody key={g.cat}>
                  <tr className="cursor-pointer border-t border-dhl-red/30 bg-dhl-yellow/40 font-extrabold text-dhl-red" onClick={() => alternar(g.cat)}>
                    <td className="px-3 py-1.5" colSpan={3}>
                      <span className="inline-flex items-center gap-1">{aberta ? <Minus className="size-3" /> : <Plus className="size-3" />}{g.cat}</span>
                    </td>
                    <td className={td}>{g.logados}</td>
                    <td className={td}>{fmtHoras(g.seg)}</td>
                    <td className={td}>{fmtNum(g.js.reduce((s, j) => s + j.units, 0))}</td>
                    <td />
                  </tr>
                  {aberta && g.js.map((j) => {
                    const m = meta(j.job);
                    const verPessoas = abertosJobs.has(j.job);
                    return (
                      <Fragment key={j.job}>
                      <tr className="border-t border-dhl-red/10 even:bg-dhl-cream/50">
                        <td className="px-3 py-1.5 pl-7 font-semibold">{j.job}</td>
                        <td className="px-3 py-1.5">{j.var || "—"}</td>
                        <td className="px-3 py-1.5">
                          {editando ? (
                            <div className="flex flex-wrap gap-1">
                              <select aria-label={`Tipo ${j.job}`} className={sel} value={m.tipo} onChange={(e) => mudar(j.job, "tipo", e.target.value)}>
                                <option value="">Tipo</option><option value="DIRETO">DIRETO</option><option value="INDIRETO">INDIRETO</option>
                              </select>
                              <select aria-label={`Categoria ${j.job}`} className={sel} value={m.categoria} onChange={(e) => mudar(j.job, "categoria", e.target.value)}>
                                <option value="">Categoria</option>
                                {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">{m.tipo || "—"}</span>
                          )}
                        </td>
                        <td className={td}>
                          <span className="inline-flex items-center justify-end gap-1">
                            {j.logados}
                            <button type="button" aria-label={`Ver usuários de ${j.job}`} onClick={() => alternarJob(j.job)} className="rounded-full border border-dhl-red/50 p-0.5 text-dhl-red">
                              {verPessoas ? <Minus className="size-3" /> : <Plus className="size-3" />}
                            </button>
                          </span>
                        </td>
                        <td className={td}>{fmtHoras(j.seg)}</td>
                        <td className={td}>{fmtNum(j.units)}</td>
                        <td className="px-3 py-1.5">{j.unitDesc || "—"}</td>
                      </tr>
                      {verPessoas && j.pessoas.map((p) => (
                        <tr key={`${j.job}-${p.usuario}-${p.nome}`} className="bg-dhl-yellow/10 text-muted-foreground">
                          <td className="px-3 py-1 pl-12" colSpan={4}>{p.nome} <span className="text-[10px]">({p.usuario || "—"})</span></td>
                          <td className="px-3 py-1 text-right tabular-nums">{fmtHoras(p.seg)}</td>
                          <td colSpan={2} />
                        </tr>
                      ))}
                      </Fragment>
                    );
                  })}
                </tbody>
              );
            })}
            <tfoot className="bg-dhl-yellow font-extrabold text-dhl-red">
              <tr><td className="px-3 py-2 uppercase" colSpan={3}>Total hours</td><td className={td}>{logados}</td><td className={td}>{fmtHoras(total)}</td><td className={td}>{fmtNum(jobs.reduce((s, j) => s + j.units, 0))}</td><td /></tr>
            </tfoot>
          </table></div>
        </div>
      )}
    </section>
  );
}
