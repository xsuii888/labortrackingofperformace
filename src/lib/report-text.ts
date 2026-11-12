import { ATIVIDADES, calcAderencia, siglaFilial, type ColabRow } from "@/lib/farol";
import { avisoTempoIstart } from "@/lib/istart";
import { indicadoresLancamentos } from "@/lib/indicadores-lancamentos";

const NOME_TURNO: Record<string, string> = {
  "1º TURNO": "Primeiro Turno",
  "2º TURNO": "Segundo Turno",
  "3º TURNO": "Terceiro Turno",
};

const pct = (valor: number) => `${Math.round(valor * 100)}%`;

/**
 * Apresenta os resultados já calculados pelo Farol, sem criar regras paralelas.
 * Quando o turno não tem colaboradores considerados, nenhum percentual é inventado.
 */
export function gerarBlocoReport(filial: string, turno: string, linhas: ColabRow[]) {
  const base = linhas.filter((r) => r.considerado);
  const titulo = `Filial ${siglaFilial(filial)} - Parcial ${NOME_TURNO[turno] ?? turno}`;

  if (!base.length) {
    return [
      titulo,
      "",
      "Aderência:",
      "Sem dados para este turno.",
      "",
      "Detalhes:",
      "Sem colaboradores considerados para este turno.",
      "",
      "Observação: Sem observações.",
    ].join("\n");
  }

  const aderencia = calcAderencia(base);
  const linhasAderencia = ATIVIDADES.map(
    (atividade) => `${atividade}: ${pct(aderencia[atividade].pct)}`,
  );
  const ist = indicadoresLancamentos(base).atividades.ISTART;
  // As contagens do ISTART vêm abaixo das porcentagens, com uma linha em branco antes.
  const resumoIstart = [
    `LOGADOS ESPERADOS: ${ist.esperados}`,
    `LOGADOS: ${ist.esperados - ist.pendentes}`,
    `TEMPO SAUDÁVEL: ${ist.saudaveis}`,
    `FORA DO TEMPO: ${ist.foraDoTempo}`,
    `PENDENTES: ${ist.pendentes}`,
  ];
  const pendentes = aderencia.ISTART.pendente;
  const detalhes = pendentes
    ? `${pendentes} colaboradores estão pendentes de iniciar os lançamentos.`
    : "Todos os colaboradores iniciaram os lançamentos.";
  const aviso = avisoTempoIstart(base);

  return [
    titulo,
    "",
    "Aderência:",
    ...linhasAderencia,
    "",
    ...resumoIstart,
    "",
    "Detalhes:",
    detalhes,
    // Linha em branco separa os detalhes dos colaboradores excedentes.
    ...(aviso ? ["", aviso] : []),
    "",
    "Observação: Sem observações.",
  ].join("\n");
}

export function gerarTextoReport(
  filial: string,
  tipo: "primeiro" | "segundo",
  linhas: ColabRow[],
  turnosFixos?: string[] | undefined,
) {
  const turnos = turnosFixos ?? (tipo === "primeiro" ? ["1º TURNO"] : ["1º TURNO", "2º TURNO"]);
  return turnos
    .map((turno) =>
      gerarBlocoReport(
        filial,
        turno,
        linhas.filter((r) => r.turno === turno),
      ),
    )
    .join("\n\n\n");
}
