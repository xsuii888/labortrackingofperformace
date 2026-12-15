import { ATIVIDADES, calcAderencia, siglaFilial, type ColabRow } from "@/lib/farol";
import { avisoTempoIstart } from "@/lib/istart";
import { indicadoresLancamentos } from "@/lib/indicadores-lancamentos";

const NOME_TURNO: Record<string, string> = {
  "1º TURNO": "Primeiro Turno",
  "2º TURNO": "Segundo Turno",
  "3º TURNO": "Terceiro Turno",
};

const pct = (valor: number) => `${Math.round(valor * 100)}%`;

export type TipoReport = "primeiro" | "segundo" | "terceiro";

export function turnosReport(tipo: TipoReport, turnosFixos?: string[]): string[] {
  if (turnosFixos) return turnosFixos;
  if (tipo === "primeiro") return ["1º TURNO"];
  if (tipo === "segundo") return ["1º TURNO", "2º TURNO"];
  return ["2º TURNO", "3º TURNO"];
}

type UnidadeReport = {
  chave: string;
  filial: string;
  gestor: string | undefined;
  linhas: ColabRow[];
  turnosFixos: string[] | undefined;
};

export function unidadesReport(filial: string, tipo: TipoReport, linhas: ColabRow[]): UnidadeReport[] {
  const sigla = siglaFilial(filial);
  if (sigla !== "HUB" && sigla !== "LR") {
    return [{ chave: filial, filial, gestor: undefined, linhas, turnosFixos: undefined }];
  }
  const turno = tipo === "primeiro" ? "1º TURNO" : tipo === "segundo" ? "2º TURNO" : "3º TURNO";
  const base = linhas.filter((linha) => linha.turno === turno);
  const gestores = [...new Set(base.map((linha) => linha.gestor || "SEM GESTOR"))]
    .sort((a, b) => a.localeCompare(b));
  return gestores.map((gestor) => ({
    chave: `${filial}::${gestor}`,
    filial,
    gestor,
    linhas: base.filter((linha) => (linha.gestor || "SEM GESTOR") === gestor),
    turnosFixos: [turno],
  }));
}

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
  tipo: TipoReport,
  linhas: ColabRow[],
  turnosFixos?: string[] | undefined,
) {
  const turnos = turnosReport(tipo, turnosFixos);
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
