/**
 * Leitura universal de planilhas: .xlsx, .xls, .xlsm, .xlsb e .csv
 * (vírgula, ponto e vírgula ou tabulação). O conteúdo é sempre devolvido em
 * formato posicional (coluna A = índice 0), preservando acentuação.
 */
import * as XLSX from "xlsx";
import type { LinhaBruta } from "./import-utils";

export type Planilha = {
  abas: string[];
  ler: (aba: string) => { cabecalho: string[]; linhas: LinhaBruta[] };
};

const EXTENSOES = [".xlsx", ".xls", ".xlsm", ".xlsb", ".csv", ".txt"];

export function extensaoSuportada(nome: string) {
  const n = nome.toLowerCase();
  return EXTENSOES.some((e) => n.endsWith(e));
}

/** Identificador do conteúdo do arquivo — usado para detectar reimportações. */
export async function hashArquivo(file: File) {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

function matriz(ws: XLSX.WorkSheet): string[][] {
  const linhas = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: false,
    dateNF: "yyyy-mm-dd",
  });
  return linhas.map((l) => l.map((c) => (c == null ? "" : String(c).trim())));
}

/** Abre o arquivo e devolve as abas disponíveis + leitor posicional. */
export async function abrirPlanilha(file: File): Promise<Planilha> {
  if (!extensaoSuportada(file.name))
    throw new Error(
      "Formato não suportado. Use .xlsx, .xls, .xlsm, .xlsb ou .csv.",
    );

  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", cellDates: true, codepage: 65001, raw: false });

  return {
    abas: wb.SheetNames,
    ler: (aba: string) => {
      const ws = wb.Sheets[aba] ?? wb.Sheets[wb.SheetNames[0] as string];
      if (!ws) return { cabecalho: [], linhas: [] };
      const todas = matriz(ws).filter((l) => l.some((c) => c !== ""));
      if (!todas.length) return { cabecalho: [], linhas: [] };

      // Cabeçalho = primeira linha com mais colunas preenchidas nas 10 iniciais.
      let iCab = 0;
      let melhor = -1;
      todas.slice(0, 10).forEach((l, i) => {
        const preenchidas = l.filter((c) => c !== "").length;
        if (preenchidas > melhor) {
          melhor = preenchidas;
          iCab = i;
        }
      });

      return {
        cabecalho: todas[iCab] ?? [],
        linhas: todas.slice(iCab + 1),
      };
    },
  };
}

/**
 * Confere se as colunas obrigatórias (por letra) trazem conteúdo.
 * Devolve a lista dos rótulos ausentes para uma mensagem de erro clara.
 */
export function colunasAusentes(
  linhas: LinhaBruta[],
  obrigatorias: { letra: string; rotulo: string }[],
) {
  const amostra = linhas.slice(0, 50);
  if (!amostra.length) return obrigatorias.map((o) => `${o.letra} (${o.rotulo})`);
  return obrigatorias
    .filter((o) => {
      const i = o.letra.toUpperCase().charCodeAt(0) - 65;
      return !amostra.some((l) => (l[i] ?? "").trim() !== "");
    })
    .map((o) => `${o.letra} (${o.rotulo})`);
}
