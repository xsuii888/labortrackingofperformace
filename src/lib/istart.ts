import type { ColabRow } from "./farol";

export function excedeTempoIstart(tempo: number | null | undefined) {
  return tempo != null && tempo > 15 * 60;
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
