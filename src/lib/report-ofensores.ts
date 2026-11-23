import { ATIVIDADES, siglaFilial, type Atividade, type ColabRow } from "./farol";
import { rankingOfensores } from "./ofensores";

const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
const curta = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");

export function saudacao(hora: number) {
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

/** Quantidade de colaboradores exibida no report de ofensores. */
export const TOP_OFENSORES = 5;

/** Semanas já encerradas (o último dia da semana é anterior a hoje), da mais recente à mais antiga. */
export function semanasFechadas<T extends { fim: string }>(semanas: T[], hoje: string): T[] {
  return semanas.filter((s) => s.fim < hoje);
}

/** Texto do report semanal de ofensores de uma filial; reutiliza o ranking do Farol. */
export function gerarTextoReportOfensores(
  rows: ColabRow[], filial: string, semana: { numero: number; datas: string[] }, hora: number,
) {
  const base = rows.filter((r) => r.filial === filial);
  const ranking = rankingOfensores(base);
  const sigla = siglaFilial(filial);
  const ini = semana.datas[0] ?? "", fim = semana.datas.at(-1) ?? ini;
  const linhas = [
    `${saudacao(hora)} time, tudo certo?`,
    `Segue o report sobre os colaboradores mais ofensores da semana ${semana.numero} (${curta(ini)} a ${curta(fim)}) - ${sigla}.`,
    "",
  ];
  if (!ranking.length) return [...linhas, "Nenhum colaborador com pendências na semana. 👏"].join("\n");

  // Turno mais ofensor: maior % de lançamentos pendentes sobre os esperados do turno.
  const turnos = new Map<string, { esp: number; pend: number }>();
  for (const t of new Set(base.map((r) => r.turno).filter(Boolean))) {
    const todos = rankingOfensores(base.filter((r) => r.turno === t));
    const esp = todos[0] ? Math.round(todos[0].pendentes / (todos[0].impacto || 1)) : 0;
    turnos.set(t, { esp, pend: todos.reduce((s, r) => s + r.pendentes, 0) });
  }
  const [turno, tv] = [...turnos.entries()].sort((a, b) =>
    (b[1].esp ? b[1].pend / b[1].esp : 0) - (a[1].esp ? a[1].pend / a[1].esp : 0) || b[1].pend - a[1].pend)[0]!;
  linhas.push(`Turno mais ofensor: ${turno} (${tv.pend} pendências - ${pct(tv.esp ? tv.pend / tv.esp : 0)} pendente)`, "");

  const top = ranking.slice(0, TOP_OFENSORES);
  linhas.push(`Top ${top.length} colaboradores mais ofensores:`);
  top.forEach((r, i) => {
    const max = Math.max(...ATIVIDADES.map((a) => r.porAtividade[a]));
    const piores = ATIVIDADES.filter((a) => r.porAtividade[a] === max).join(" + ");
    linhas.push(`${i + 1}. ${r.nome} (${r.turno}) - ${r.pendentes} pendências - impacto ${pct(r.impacto)} - atuar em ${piores}`);
  });
  linhas.push(`Impacto dos ${top.length} no número da semana: ${pct(top.reduce((s, r) => s + r.impacto, 0))}`, "");

  const porAt = Object.fromEntries(ATIVIDADES.map((a) => [a, ranking.reduce((s, r) => s + r.porAtividade[a], 0)])) as Record<Atividade, number>;
  const total = ATIVIDADES.reduce((s, a) => s + porAt[a], 0);
  linhas.push("Lançamentos mais ofensores:");
  for (const a of [...ATIVIDADES].sort((x, y) => porAt[y] - porAt[x]))
    linhas.push(`${a}: ${porAt[a]} pendências (${pct(total ? porAt[a] / total : 0)})`);
  return linhas.join("\n");
}
