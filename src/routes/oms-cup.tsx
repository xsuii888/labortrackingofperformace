import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, Loader2, Pencil, Save, Shield, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { readCup, saveCup } from "@/lib/oms-cup.functions";
import { entrarAdm, verificarSessaoAdm } from "@/lib/acesso.functions";
import { GROUPS, STAGES, goalDifference, rankTeams, type Cup, type CupTeam } from "@/lib/oms-cup";

const cupOptions = queryOptions({ queryKey: ["oms-cup"], queryFn: () => readCup(), staleTime: 30_000 });
export const Route = createFileRoute("/oms-cup")({
  head: () => ({ meta: [
    { title: "OMS CUP · Grupos e Eliminatórias | DHL" },
    { name: "description", content: "Tabela da OMS CUP: classificação dos quatro grupos, estatísticas e confrontos das preliminares à final." },
    { property: "og:title", content: "OMS CUP · Grupos e Eliminatórias | DHL" },
    { property: "og:description", content: "Acompanhe a classificação e os resultados da copa OMS." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(cupOptions),
  component: OmsCup,
});

const columns: { key: keyof CupTeam; label: string; title: string }[] = [
  { key: "wins", label: "V", title: "Vitórias" }, { key: "draws", label: "E", title: "Empates" },
  { key: "losses", label: "D", title: "Derrotas" }, { key: "goalsFor", label: "G/P", title: "Gols pontuados" },
  { key: "goalsAgainst", label: "G/S", title: "Gols sofridos" }, { key: "cards", label: "Cart", title: "Cartões" },
  { key: "points", label: "Pts", title: "Pontos" },
];

function OmsCup() {
  const { data } = useSuspenseQuery(cupOptions);
  const qc = useQueryClient();
  const verify = useServerFn(verificarSessaoAdm);
  const signIn = useServerFn(entrarAdm);
  const save = useServerFn(saveCup);
  const [draft, setDraft] = useState<Cup | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cup = draft ?? data.cup;
  const editing = draft !== null;

  async function startEdit() {
    setBusy(true);
    try {
      if ((await verify()).autorizado) setDraft(structuredClone(data.cup));
      else { setError(""); setPinOpen(true); }
    } catch { toast.error("Não foi possível verificar o acesso."); }
    finally { setBusy(false); }
  }
  async function authenticate(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      await signIn({ data: { pin } });
      setPin(""); setPinOpen(false); setDraft(structuredClone(data.cup));
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }
  async function persist() {
    if (!draft) return;
    setBusy(true);
    try {
      const result = await save({ data: { cup: draft, version: data.version } });
      qc.setQueryData(cupOptions.queryKey, result);
      setDraft(null); toast.success("Tabela da copa salva.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  }
  function updateTeam(group: number, index: number, key: keyof CupTeam, value: string) {
    setDraft(current => {
      if (!current) return current;
      const next = structuredClone(current);
      const team = next.groups[group]?.[index];
      if (!team) return current;
      if (key === "name") team.name = value;
      else team[key] = Math.min(9999, Math.max(0, Math.floor(Number(value) || 0)));
      return next;
    });
  }
  function updateMatch(stage: number, match: number, key: "home" | "away" | "homeScore" | "awayScore", value: string) {
    setDraft(current => {
      if (!current) return current;
      const next = structuredClone(current);
      const item = next.stages[stage]?.[match];
      if (!item) return current;
      if (key === "home" || key === "away") item[key] = value;
      else item[key] = value === "" ? null : Math.min(9999, Math.max(0, Math.floor(Number(value) || 0)));
      return next;
    });
  }

  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b-4 border-dhl-red bg-dhl-yellow">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-8">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline" size="icon" className="rounded-full border-dhl-red/30 bg-background text-dhl-red"><Link to="/" aria-label="Voltar à tela inicial"><ArrowLeft /></Link></Button>
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-background bg-dhl-red text-primary-foreground"><Trophy className="size-8" /></div>
          <div><h1 className="text-3xl font-black italic text-dhl-red"><span className="underline decoration-2 underline-offset-4">OMS</span> CUP</h1><p className="mt-1 text-sm font-semibold text-dhl-red-dark">Tabela da copa</p></div>
        </div>
        <div className="flex items-center gap-2">
          {editing ? <><Button variant="outline" disabled={busy} onClick={async () => { setDraft(null); await qc.invalidateQueries({ queryKey: cupOptions.queryKey }); }}><X /> Cancelar</Button><Button disabled={busy} onClick={persist} className="bg-dhl-red text-primary-foreground hover:bg-dhl-red-dark">{busy ? <Loader2 className="animate-spin" /> : <Save />} Salvar</Button></> : <Button variant="outline" disabled={busy} onClick={startEdit} className="border-dhl-red/30 text-dhl-red">{busy ? <Loader2 className="animate-spin" /> : <Pencil />} Editar</Button>}
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
      {editing && <p className="mb-4 flex items-center gap-2 text-sm font-medium text-dhl-red"><Pencil className="size-4" /> Alterações não salvas</p>}
      <Tabs defaultValue="groups">
        <TabsList className="mb-6 h-11 bg-muted"><TabsTrigger value="groups" className="px-5 data-[state=active]:bg-dhl-red data-[state=active]:text-primary-foreground"><Shield className="mr-2 size-4" /> Fase de grupos</TabsTrigger><TabsTrigger value="bracket" className="px-5 data-[state=active]:bg-dhl-red data-[state=active]:text-primary-foreground"><Trophy className="mr-2 size-4" /> Eliminatórias</TabsTrigger></TabsList>
        <TabsContent value="groups">
          <div className="grid gap-6 xl:grid-cols-2">
            {cup.groups.map((teams, group) => <section key={group} className="overflow-hidden rounded-lg border border-border bg-card">
              <h2 className="flex items-center justify-between border-b border-border bg-dhl-yellow px-5 py-3 text-lg font-black text-dhl-red">GRUPO {GROUPS[group]}<span className="text-xs font-semibold">4 EQUIPES</span></h2>
              <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm tabular-nums">
                <thead className="bg-muted text-xs text-muted-foreground"><tr><th className="w-8 py-3">#</th><th className="min-w-36 px-2 text-left">Equipe</th>{columns.map(c => <th key={c.key} title={c.title} className="w-11 px-1">{c.label}</th>)}<th title="Saldo de gols" className="w-11 px-1">S/G</th></tr></thead>
                <tbody>{(editing ? teams.map((team, index) => ({ team, index })) : rankTeams(teams)).map(({ team, index }, position) => <tr key={index} className="h-16 border-t border-border even:bg-muted/40">
                  <td className="text-center font-bold text-muted-foreground">{position + 1}</td>
                  <td className="px-2 font-semibold">{editing ? <Input aria-label={`Grupo ${GROUPS[group]} equipe ${index + 1}`} maxLength={80} value={team.name} onChange={e => updateTeam(group, index, "name", e.target.value)} className="min-w-36" /> : <span className="block max-w-52 break-words">{team.name || "A definir"}</span>}</td>
                  {columns.map(c => <td key={c.key} className={`px-1 text-center ${c.key === "points" ? "font-extrabold text-dhl-red" : ""}`}>{editing ? <Input aria-label={`${GROUPS[group]} equipe ${index + 1} ${c.title}`} type="number" min={0} max={9999} value={team[c.key]} onChange={e => updateTeam(group, index, c.key, e.target.value)} className="h-8 w-12 px-1 text-center" /> : team[c.key]}</td>)}
                  <td className="px-1 text-center font-semibold">{goalDifference(team)}</td>
                </tr>)}</tbody>
              </table></div>
            </section>)}
          </div>
          <dl className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">{columns.map(c => <div key={c.key} className="flex gap-1"><dt className="font-bold">{c.label}:</dt><dd>{c.title}</dd></div>)}<div className="flex gap-1"><dt className="font-bold">S/G:</dt><dd>Saldo de gols</dd></div></dl>
        </TabsContent>
        <TabsContent value="bracket">
          <div className="overflow-x-auto pb-4"><div className="grid min-w-[1100px] grid-cols-4 gap-6">
            {cup.stages.map((matches, stage) => <section key={stage}>
              <h2 className={`mb-4 border-b-4 border-dhl-yellow pb-3 text-base font-black uppercase ${stage === 3 ? "text-dhl-red" : "text-foreground"}`}>{STAGES[stage]} <span className="ml-1 text-xs font-normal text-muted-foreground">{matches.length} {matches.length === 1 ? "jogo" : "jogos"}</span></h2>
              <div className="flex min-h-[440px] flex-col justify-around gap-4">{matches.map((match, index) => <article key={index} className={`rounded-lg border bg-card ${stage === 3 ? "border-dhl-yellow border-2" : "border-border"}`}>
                <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground">{stage === 3 && <Trophy className="size-4 text-dhl-red" />}{stage === 3 ? "GRANDE FINAL" : `CONFRONTO ${index + 1}`}</div>
                {(["home", "away"] as const).map(side => {
                  const scoreKey = side === "home" ? "homeScore" : "awayScore";
                  const otherScore = side === "home" ? match.awayScore : match.homeScore;
                  const score = match[scoreKey];
                  const winner = score !== null && otherScore !== null && score > otherScore;
                  return <div key={side} className="flex min-h-14 items-center gap-2 px-3 py-2">
                    {editing ? <Input aria-label={`${STAGES[stage]} ${index + 1} ${side === "home" ? "equipe 1" : "equipe 2"}`} maxLength={80} list="cup-teams" value={match[side]} onChange={e => updateMatch(stage,index,side,e.target.value)} className="min-w-0 flex-1" /> : <span className={`min-w-0 flex-1 break-words text-sm ${winner ? "font-bold" : "font-medium"}`}>{match[side] || "A definir"}</span>}
                    {winner && !editing && <Check className="size-4 shrink-0 text-dhl-green" />}
                    {editing ? <Input aria-label={`${STAGES[stage]} ${index + 1} gols ${side === "home" ? "equipe 1" : "equipe 2"}`} type="number" min={0} max={9999} value={score ?? ""} onChange={e => updateMatch(stage,index,scoreKey,e.target.value)} className="w-14 px-1 text-center" /> : <span className={`flex size-8 shrink-0 items-center justify-center rounded font-bold tabular-nums ${winner ? "bg-dhl-yellow text-dhl-red" : "bg-muted text-foreground"}`}>{score ?? "—"}</span>}
                  </div>;
                })}
              </article>)}</div>
            </section>)}
          </div></div>
          <datalist id="cup-teams">{cup.groups.flat().filter(t => t.name).map((t,i) => <option key={i} value={t.name} />)}</datalist>
        </TabsContent>
      </Tabs>
    </div>
    <Dialog open={pinOpen} onOpenChange={open => { setPinOpen(open); if (!open) setPin(""); }}><DialogContent className="max-w-sm"><DialogHeader><DialogTitle>Editar OMS CUP</DialogTitle><DialogDescription>Informe o PIN administrativo.</DialogDescription></DialogHeader><form onSubmit={authenticate} className="space-y-4"><Input aria-label="PIN administrativo" type="password" inputMode="numeric" autoComplete="off" required value={pin} onChange={e => setPin(e.target.value)} />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" disabled={busy} className="w-full bg-dhl-red text-primary-foreground hover:bg-dhl-red-dark">{busy && <Loader2 className="animate-spin" />} Entrar</Button></form></DialogContent></Dialog>
  </main>;
}