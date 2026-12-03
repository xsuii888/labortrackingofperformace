import type { Atividade, ColabRow } from "./farol";

/** ISTART saudável: até 15 minutos. */
export const LIMITE_ISTART_SEG = 15 * 60;
/** LUNCH saudável: até 1 hora e 20 minutos. */
export const LIMITE_LUNCH_SEG = 80 * 60;
/** PAUSA saudável nos indicadores dos gráficos: até 15 minutos. */
export const LIMITE_PAUSA_SEG = 15 * 60;
/** Destaque amarelo do tempo de PAUSA na tabela: acima de 20 minutos. */
export const LIMITE_DESTAQUE_PAUSA_SEG = 20 * 60;

const ROTULOS: Partial<Record<Atividade, { limite: number; texto: string }>> = {
  ISTART: { limite: LIMITE_ISTART_SEG, texto: "15 minutos" },
  LUNCH: { limite: LIMITE_LUNCH_SEG, texto: "1 hora e 20 minutos" },
  PAUSA: { limite: LIMITE_DESTAQUE_PAUSA_SEG, texto: "20 minutos" },
};

/** Tempo estritamente acima do limite saudável da atividade. */
function excedeLimite(atividade: Atividade, tempo: number | null | undefined) {
  const regra = ROTULOS[atividade];
  return !!regra && tempo != null && tempo > regra.limite;
}

/** Classificação dos gráficos; IEND permanece sem limite. */
export function excedeTempoSaudavel(atividade: Atividade, tempo: number | null | undefined) {
  if (atividade === "PAUSA") return tempo != null && tempo > LIMITE_PAUSA_SEG;
  return excedeLimite(atividade, tempo);
}

export function excedeTempoIstart(tempo: number | null | undefined) {
  return excedeLimite("ISTART", tempo);
}

export function excedeTempoLunch(tempo: number | null | undefined) {
  return excedeLimite("LUNCH", tempo);
}

/** Regra única de destaque em amarelo na base de colaboradores. */
export function destaqueTempo(atividade: Atividade, tempo: number | null | undefined) {
  return excedeLimite(atividade, tempo);
}

/** Texto explicativo do destaque (tooltip). */
export function motivoDestaque(atividade: Atividade) {
  const regra = ROTULOS[atividade];
  return regra ? `Excedeu o tempo saudável de ${atividade} (${regra.texto})` : undefined;
}

/** Uma pessoa por turno, respeitando o escopo e a base considerada do report. */
export function colaboradoresIstartPorTurno(linhas: ColabRow[]) {
  const turnos = new Map<string, Map<string, string>>();
  for (const linha of linhas) {
    if (!linha.considerado || !excedeTempoIstart(linha.marcas.ISTART.tempo)) continue;
    const pessoas = turnos.get(linha.turno) ?? new Map<string, string>();
    pessoas.set(linha.registro || linha.usuario || linha.nome, linha.nome);
    turnos.set(linha.turno, pessoas);
  }
  return [...turnos]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([turno, pessoas]) => ({
      turno,
      nomes: [...pessoas.values()],
    }));
}

export function avisoTempoIstart(linhas: ColabRow[]) {
  return colaboradoresIstartPorTurno(linhas)
    .map(({ nomes }) => {
      if (nomes.length === 1) {
        return `Colaborador(a) ${nomes[0]} excedeu o tempo saudável de ISTART.`;
      }
      const lista = `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
      return `Colaboradores ${lista} excederam o tempo saudável de ISTART.`;
    })
    .join("\n");
}

export type StatusTempo = "saudavel" | "fora" | "muito";

const LIMITES_STATUS: Partial<Record<Atividade, number>> = {
  ISTART: LIMITE_ISTART_SEG,
  PAUSA: LIMITE_PAUSA_SEG,
  LUNCH: LIMITE_LUNCH_SEG,
};

/** Status da coluna fina da base: verde até o limite, amarelo acima, vermelho acima do dobro. */
export function statusTempo(atividade: Atividade, tempo: number | null | undefined): StatusTempo | null {
  const limite = LIMITES_STATUS[atividade];
  if (!limite || tempo == null) return null;
  if (tempo > limite * 2) return "muito";
  if (tempo > limite) return "fora";
  return "saudavel";
}
