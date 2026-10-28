import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  Home,
  MapPin,
  Target,
  Trophy,
  User,
  AlertCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LogoDHL } from "@/components/farol/Layout";
import { DecoracoesHalloween, EnfeitesCabecalho } from "@/components/farol/DecoracoesHalloween";
import { useCultura, useTurnoPorGestor } from "@/lib/cultura-data";
import {
  FILTROS_VAZIOS,
  META,
  MESES_CURTOS,
  aplicaFiltros,
  ehValido,
  gestoresDaLinha,
  periodoDaLinha,
  porMes,
  porSemana,
  rankingOperacoes,
  realizadosXPendentes,
  resumo,
  topJobs,
  type CulturaRow,
  type Filtros,
  type JobOfensor,
} from "@/lib/cultura";
import { limpaTexto } from "@/lib/import-utils";
import { regiaoDaFilial } from "@/lib/farol";

const pct = (v: number) => `${Math.round(v)}%`;

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-neutral-100 p-3 shadow-sm ${className}`}>{children}</section>
  );
}

function Titulo({ children, meta = false }: { children: React.ReactNode; meta?: boolean }) {
  return (
    <div className="mb-2 flex items-center justify-center gap-2">
      {meta && (
        <span className="flex items-center gap-1 text-[10px] font-extrabold text-dhl-red">
          <Target className="size-4" /> {`> = ${META}%`}
        </span>
      )}
      <h2 className="text-center text-sm font-black tracking-wide text-neutral-800 uppercase">
        {children}
      </h2>
    </div>
  );
}

function GrupoFiltro({
  id,
  titulo,
  Icone,
  opcoes,
  selecionadas,
  onToggle,
}: {
  id: string;
  titulo: string;
  Icone: typeof MapPin;
  opcoes: string[];
  selecionadas: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <AccordionItem value={id} className="border-none">
      <AccordionTrigger className="flex-col gap-1 py-2 hover:no-underline">
        <Icone className="size-6 text-neutral-900" />
        <span className="text-[10px] font-black tracking-wide text-neutral-900 uppercase">
          {titulo}
        </span>
      </AccordionTrigger>
      <AccordionContent className="max-h-52 space-y-1 overflow-y-auto pb-2">
        {opcoes.length === 0 && (
          <p className="text-center text-[10px] font-bold text-neutral-700">Sem dados</p>
        )}
        {opcoes.map((o) => {
          const on = selecionadas.includes(o);
          return (
            <button
              key={o}
              type="button"
              onClick={() => onToggle(o)}
              className={`block w-full truncate rounded-lg px-2 py-1 text-left text-[10px] font-bold transition-colors ${
                on ? "bg-dhl-red text-dhl-cream" : "bg-white/70 text-neutral-800 hover:bg-white"
              }`}
              title={o}
            >
              {o}
            </button>
          );
        })}
      </AccordionContent>
    </AccordionItem>
  );
}

function Barra({ valor }: { valor: number }) {
  const ok = valor >= META;
  return (
    <div className="h-4 flex-1 overflow-hidden rounded-full bg-neutral-300">
      <div
        className={`flex h-full items-center justify-end rounded-full px-2 text-[10px] font-black text-white transition-all ${
          ok ? "bg-dhl-green" : "bg-dhl-red"
        }`}
        style={{ width: `${Math.max(valor, 8)}%` }}
      >
        {pct(valor)}
      </div>
    </div>
  );
}

function BarrasHorizontais({ dados }: { dados: JobOfensor[] }) {
  if (!dados.length)
    return (
      <p className="py-6 text-center text-[11px] font-bold text-neutral-600">
        Importe a base PC para ver os jobs mais recomendados
      </p>
    );
  return (
    <div className="h-[210px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={dados}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 8, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#ddd" />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="job"
            width={120}
            tick={{ fontSize: 10, fontWeight: 800, fill: "#333" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            formatter={(v: number) => [`${v} recomendações`, ""]}
            labelStyle={{ fontWeight: 800 }}
          />
          <Bar dataKey="count" radius={[0, 8, 8, 0]}>
            {dados.map((_, i) => (
              <Cell key={`cell-${i}`} fill={i === 0 ? "#D40511" : i === 1 ? "#FF6B00" : "#F9D026"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Linha({
  dados,
  chave,
}: {
  dados: { rotulo: string; pct: number | null }[];
  chave: string;
}) {
  return (
    <div className="h-[210px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 18, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid stroke="transparent" />
          <XAxis
            dataKey="rotulo"
            tick={{ fontSize: 10, fontWeight: 800, fill: "#333" }}
            axisLine={{ stroke: "#999" }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 20, 40, 60, 80, 100]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 10, fontWeight: 800, fill: "#333" }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip formatter={(v: number) => pct(v)} />
          <ReferenceLine y={META} stroke="#999" strokeDasharray="6 6" />
          <Line
            key={chave}
            type="linear"
            dataKey="pct"
            stroke="var(--dhl-red)"
            strokeWidth={3}
            connectNulls
            dot={{ r: 5, fill: "var(--dhl-red)" }}
            label={{
              position: "top",
              fontSize: 11,
              fontWeight: 800,
              formatter: (v: number) => (v || v === 0 ? pct(v) : ""),
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DashboardCultura({ base }: { base: "PD" | "PC" }) {
  const { data: rowsBrutas, isLoading } = useCultura(base);
  const { data: turnoPorGestor } = useTurnoPorGestor();
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VAZIOS);
  const [verRanking, setVerRanking] = useState(false);
  const [verLista, setVerLista] = useState(false);

  const todas = useMemo(() => rowsBrutas ?? [], [rowsBrutas]);
  const turnos = useMemo(() => turnoPorGestor ?? new Map<string, string>(), [turnoPorGestor]);
  const rows = useMemo(() => aplicaFiltros(todas, filtros, turnos), [todas, filtros, turnos]);

  const opcoes = useMemo(() => {
    const semanasPorMes = new Map<number, Set<number>>();
    const semanas = new Set<number>();
    const meses = new Set<number>();
    const filiais = new Set<string>();
    const gestores = new Set<string>();
    const listaTurnos = new Set<string>();
    for (const r of todas) {
      const p = periodoDaLinha(r);
      if (p.semana !== null) semanas.add(p.semana);
      if (p.mes !== null) meses.add(p.mes);
      if (p.semana !== null && p.mes !== null) {
        if (!semanasPorMes.has(p.mes)) semanasPorMes.set(p.mes, new Set());
        semanasPorMes.get(p.mes)!.add(p.semana);
      }
      filiais.add(r.filial || r.operacao);
      for (const g of gestoresDaLinha(r)) {
        gestores.add(g);
        const t = turnos.get(limpaTexto(g));
        if (t) listaTurnos.add(t);
      }
    }
    return {
      semanas: [...semanas].sort((a, b) => a - b),
      semanasPorMes,
      meses: [...meses].sort((a, b) => a - b),
      filiais: [...filiais].filter(Boolean).sort(),
      gestores: [...gestores].sort(),
      turnos: [...listaTurnos].sort(),
    };
  }, [todas, turnos]);

  /** Semanas do calendário exibidas: só as dos meses selecionados. */
  const semanasDisponiveis = useMemo(() => {
    if (!filtros.meses.length) return opcoes.semanas;
    const s = new Set<number>();
    for (const m of filtros.meses) for (const w of opcoes.semanasPorMes.get(m) ?? []) s.add(w);
    return [...s].sort((a, b) => a - b);
  }, [filtros.meses, opcoes]);

  const geral = useMemo(() => resumo(rows), [rows]);
  const ranking = useMemo(() => rankingOperacoes(rows), [rows]);
  const tabela = useMemo(() => realizadosXPendentes(rows), [rows]);
  const semanal = useMemo(() => porSemana(rows), [rows]);
  const anual = useMemo(() => porMes(rows), [rows]);
  const jobsOfensores = useMemo(() => (base === "PC" ? topJobs(rows) : []), [rows, base]);

  const toggle = <K extends keyof Filtros>(campo: K, valor: Filtros[K][number]) =>
    setFiltros((p) => ({
      ...p,
      [campo]: (p[campo] as (typeof valor)[]).includes(valor)
        ? (p[campo] as (typeof valor)[]).filter((x) => x !== valor)
        : [...(p[campo] as (typeof valor)[]), valor],
    }));

  /** Ao mudar o mês, mantém apenas as semanas que pertencem aos meses escolhidos. */
  const toggleMes = (mes: number) =>
    setFiltros((p) => {
      const meses = p.meses.includes(mes) ? p.meses.filter((m) => m !== mes) : [...p.meses, mes];
      const validas = new Set<number>();
      for (const m of meses) for (const w of opcoes.semanasPorMes.get(m) ?? []) validas.add(w);
      return {
        ...p,
        meses,
        semanas: meses.length ? p.semanas.filter((s) => validas.has(s)) : p.semanas,
      };
    });


  return (
    <div className="relative min-h-screen w-full bg-white">
      <DecoracoesHalloween />
      {/* Faixa superior amarela */}
      <header className="relative flex items-center justify-between overflow-hidden bg-dhl-yellow px-4 py-3">
        <EnfeitesCabecalho escuro />
        <Link
          to="/"
          className="flex items-center gap-1 rounded-xl bg-white/70 px-3 py-2 text-dhl-red transition-colors hover:bg-white"
          aria-label="Hub"
        >
          <Home className="size-4" />
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-neutral-900 uppercase sm:text-3xl">
          {base === "PD" ? "PD Formal" : "Process Conf."}
        </h1>
        <div className="text-right">
          <LogoDHL className="text-2xl sm:text-3xl" />
          <p className="text-[8px] font-bold tracking-wide text-dhl-red uppercase">
            Excellence. Simply Delivered.
          </p>
        </div>
      </header>

      <div className="relative z-10 grid grid-cols-1 gap-3 p-3 lg:grid-cols-[120px_1fr]">
        {/* Barra lateral de filtros */}
        <aside className="rounded-2xl bg-dhl-yellow p-2">
          <Accordion type="multiple" className="w-full">
            <GrupoFiltro
              id="mes"
              titulo="Mês"
              Icone={CalendarDays}
              opcoes={opcoes.meses.map((m) => MESES_CURTOS[m - 1] ?? String(m))}
              selecionadas={filtros.meses.map((m) => MESES_CURTOS[m - 1] ?? String(m))}
              onToggle={(v) => toggleMes(MESES_CURTOS.indexOf(v) + 1)}
            />
            <GrupoFiltro
              id="semana"
              titulo="Semana"
              Icone={CalendarRange}
              opcoes={semanasDisponiveis.map((s) => `Semana ${s}`)}
              selecionadas={filtros.semanas.map((s) => `Semana ${s}`)}
              onToggle={(v) => toggle("semanas", Number(v.replace(/\D/g, "")))}
            />
            <GrupoFiltro
              id="filial"
              titulo="Região | Filial"
              Icone={MapPin}
              opcoes={opcoes.filiais}
              selecionadas={filtros.filiais}
              onToggle={(v) => toggle("filiais", v)}
            />
            <GrupoFiltro
              id="gestor"
              titulo="Gestor"
              Icone={User}
              opcoes={opcoes.gestores}
              selecionadas={filtros.gestores}
              onToggle={(v) => toggle("gestores", v)}
            />
            <GrupoFiltro
              id="turno"
              titulo="Turno"
              Icone={Clock}
              opcoes={opcoes.turnos}
              selecionadas={filtros.turnos}
              onToggle={(v) => toggle("turnos", v)}
            />
          </Accordion>
          {(filtros.meses.length ||
            filtros.semanas.length ||
            filtros.filiais.length ||
            filtros.gestores.length ||
            filtros.turnos.length) > 0 && (
            <button
              type="button"
              onClick={() => setFiltros(FILTROS_VAZIOS)}
              className="mt-2 w-full rounded-lg bg-dhl-red px-2 py-1 text-[10px] font-black text-dhl-cream uppercase"
            >
              Limpar
            </button>
          )}
        </aside>

        <main className="flex flex-col gap-3">
          {/* KPIs + navegação PD / PC */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_190px]">
            <Card className="flex items-center gap-3">
              <Target className="size-12 shrink-0 text-amber-500" />
              <div className="min-w-0 flex-1 text-center">
                <Titulo meta>Aderência</Titulo>
                <span
                  className={`inline-block rounded-full px-6 py-2 text-2xl font-black text-white ${
                    geral.pct >= META ? "bg-dhl-green" : "bg-dhl-red"
                  }`}
                >
                  {pct(geral.pct)}
                </span>
              </div>
            </Card>
            <Card className="flex items-center gap-3">
              <CheckCircle2 className="size-12 shrink-0 text-dhl-green" />
              <div className="min-w-0 flex-1 text-center">
                <Titulo>Total Realizado</Titulo>
                <span className="inline-block rounded-full bg-neutral-300 px-8 py-2 text-2xl font-black text-neutral-800">
                  {geral.realizado}
                </span>
              </div>
            </Card>
            <Card className="flex items-center gap-3">
              <AlertCircle className="size-12 shrink-0 text-dhl-red" />
              <div className="min-w-0 flex-1 text-center">
                <Titulo>Total Pendente</Titulo>
                <span className="inline-block rounded-full bg-neutral-300 px-8 py-2 text-2xl font-black text-neutral-800">
                  {geral.pendente}
                </span>
              </div>
            </Card>
            <nav className="flex flex-col gap-2">
              <Link
                to="/pdpc"
                search={{ base: "PD" } as never}
                className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-black uppercase transition-all hover:scale-[1.02] ${
                  base === "PD"
                    ? "bg-dhl-yellow text-neutral-900 shadow"
                    : "bg-neutral-200 text-neutral-700"
                }`}
              >
                PD Formal
              </Link>
              <Link
                to="/pdpc"
                search={{ base: "PC" } as never}
                className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-black uppercase transition-all hover:scale-[1.02] ${
                  base === "PC"
                    ? "bg-dhl-yellow text-neutral-900 shadow"
                    : "bg-neutral-200 text-neutral-700"
                }`}
              >
                Process Conf.
              </Link>
            </nav>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <div className="flex flex-col gap-3">
              <Card>
                <Titulo>Melhores Operações</Titulo>
                <div className="space-y-1">
                  {ranking.slice(0, 7).map((r, i) => (
                    <div key={r.filial} className="flex items-center gap-2">
                      <span className="w-6 text-[11px] font-black text-neutral-800">{i + 1}º</span>
                      <span className="w-24 truncate text-[11px] font-black text-neutral-800 uppercase">
                        Filial {r.filial}
                      </span>
                      <Barra valor={r.pct} />
                    </div>
                  ))}
                  {!ranking.length && !isLoading && (
                    <p className="py-6 text-center text-[11px] font-bold text-neutral-600">
                      Importe a base {base} para ver os resultados
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setVerRanking(true)}
                  className="mx-auto mt-3 flex items-center gap-2 rounded-xl border-2 border-dhl-red px-4 py-2 text-sm font-black text-dhl-red uppercase transition-colors hover:bg-dhl-red hover:text-dhl-cream"
                >
                  <Trophy className="size-5" /> Ranking Completo
                </button>
              </Card>

              <Card>
                <Titulo>Realizados x Pendentes</Titulo>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] font-bold">
                    <thead>
                      <tr className="text-neutral-800 uppercase">
                        <th className="px-2 py-1 text-left">Filial</th>
                        <th className="px-2 py-1 text-left">Gestor</th>
                        <th className="px-2 py-1">Realizado</th>
                        <th className="px-2 py-1">Pendente</th>
                        <th className="px-2 py-1">Aderência</th>
                        <th className="px-2 py-1">Avanço</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tabela.slice(0, 6).map((l) => (
                        <tr key={`${l.filial}-${l.gestor}`} className="bg-neutral-300/70">
                          <td className="px-2 py-1 uppercase">Filial {l.filial}</td>
                          <td className="max-w-[160px] truncate px-2 py-1 uppercase">{l.gestor}</td>
                          <td className="px-2 py-1 text-center text-dhl-green">{l.realizado}</td>
                          <td className="px-2 py-1 text-center text-dhl-red">{l.pendente}</td>
                          <td className="px-2 py-1 text-center">{pct(l.pct)}</td>
                          <td className="px-2 py-1 text-center">{pct(l.avanco)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  onClick={() => setVerLista(true)}
                  className="mx-auto mt-3 flex items-center gap-2 rounded-xl border-2 border-dhl-red px-4 py-2 text-sm font-black text-dhl-red uppercase transition-colors hover:bg-dhl-red hover:text-dhl-cream"
                >
                  <ClipboardList className="size-5" /> Lista Completa
                </button>
              </Card>
            </div>

            <div className="flex flex-col gap-3">
              {base === "PC" ? (
                <Card>
                  <Titulo>Top 5 Jobs mais Ofensores</Titulo>
                  <BarrasHorizontais dados={jobsOfensores} />
                </Card>
              ) : (
                <Card>
                  <Titulo meta>Aderência Semanal</Titulo>
                  <Linha dados={semanal} chave="semanal" />
                </Card>
              )}
              <Card>
                <Titulo meta>Histórico Anual</Titulo>
                <Linha dados={anual} chave="anual" />
              </Card>
            </div>
          </div>
        </main>
      </div>

      <Dialog open={verRanking} onOpenChange={setVerRanking}>
        <DialogContent className="max-h-[80vh] overflow-y-auto bg-neutral-100 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-center font-black uppercase">Ranking Completo</DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            {ranking.map((r, i) => (
              <div key={r.filial} className="flex items-center gap-2">
                <span className="w-6 text-[11px] font-black">{i + 1}º</span>
                <span className="w-28 truncate text-[11px] font-black uppercase">
                  {r.regiao ? `${r.regiao} · ` : ""}
                  {r.filial}
                </span>
                <Barra valor={r.pct} />
                <span className="w-20 text-right text-[10px] font-bold text-neutral-700">
                  {r.realizado}/{r.total}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={verLista} onOpenChange={setVerLista}>
        <DialogContent className="max-h-[80vh] overflow-y-auto bg-neutral-100 sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-center font-black uppercase">
              Lista Completa — Realizados x Pendentes
            </DialogTitle>
          </DialogHeader>
          <table className="w-full text-[11px] font-bold">
            <thead className="sticky top-0 bg-dhl-red text-dhl-cream uppercase">
              <tr>
                <th className="px-2 py-1 text-left">Filial</th>
                <th className="px-2 py-1 text-left">Usuário LMS</th>
                <th className="px-2 py-1 text-left">Gestor</th>
                <th className="px-2 py-1">Semana</th>
                <th className="px-2 py-1">Situação</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r: CulturaRow, i) => (
                <tr key={`${r.user_norm}-${i}`} className={i % 2 ? "bg-white" : "bg-neutral-200/70"}>
                  <td className="px-2 py-1 uppercase">{r.filial || regiaoDaFilial(r.filial)}</td>
                  <td className="px-2 py-1 uppercase">{r.usuario_lms}</td>
                  <td className="px-2 py-1 uppercase">{r.gestor || r.completed_by}</td>
                  <td className="px-2 py-1 text-center">{periodoDaLinha(r).semana ?? "—"}</td>
                  <td
                    className={`px-2 py-1 text-center font-black ${
                      ehValido(r.valido, r.base) ? "text-dhl-green" : "text-dhl-red"
                    }`}
                  >
                    {ehValido(r.valido, r.base) ? "Realizado" : "Pendente"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DialogContent>
      </Dialog>
    </div>
  );
}
