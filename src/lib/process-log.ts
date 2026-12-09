import { col, paraData, type LinhaBruta } from "./import-utils";

export const CLASSIFICACOES_PROCESS_LOG = [
  "Jobcode mapping erro",
  "User erro",
  "Schedule erro",
] as const;

export type ClassificacaoProcessLog = (typeof CLASSIFICACOES_PROCESS_LOG)[number];

export type ProcessLogEntrada = {
  linha: number;
  dia: string | null;
  classificacao: ClassificacaoProcessLog;
  erro: string;
  informacao: string;
  usuario: string;
  codigo_filial: string;
};

export type ProcessLogRegistro = ProcessLogEntrada & {
  id: string;
  arquivo: string;
  arquivo_hash: string;
  created_at: string;
};

export type ProcessLogFilial = {
  codigo: string;
  filial: string;
};

function limparValor(valor: string) {
  let limpo = valor.trim();
  if (
    (limpo.startsWith("[") && limpo.endsWith("]")) ||
    (limpo.startsWith('"') && limpo.endsWith('"')) ||
    (limpo.startsWith("'") && limpo.endsWith("'"))
  ) {
    limpo = limpo.slice(1, -1);
  }
  return limpo.replace(/[;,]+$/, "").trim();
}

/** Reconhece o erro da coluna H e extrai somente a informação útil da mesma célula. */
export function interpretarErroProcessLog(erroOriginal: string) {
  const erro = erroOriginal.trim();
  if (!erro) return null;

  if (/no\s+jobcode\s+mapping\s+found\s+for/i.test(erro)) {
    const valor = erro.match(/work\s*type\s*id\s*[:=]?\s*(\[[^\]]*\]|"[^"]*"|'[^']*'|.+)$/i)?.[1] ?? "";
    return {
      classificacao: "Jobcode mapping erro" as const,
      informacao: limparValor(valor).toLocaleLowerCase("pt-BR"),
    };
  }

  if (/invalid\s+wms\s+record\s+user\s+id\s+field/i.test(erro)) {
    const valor = erro.match(/value\s+receiv(?:ed|e)\s*[:=]?\s*(\[[^\]]*\]|"[^"]*"|'[^']*'|.+)$/i)?.[1] ?? "";
    return {
      classificacao: "User erro" as const,
      informacao: limparValor(valor),
    };
  }

  if (/could\s+not\s+loca(?:ce|te)\s+a\s+schedule\s+for\s+user/i.test(erro)) {
    const valor = erro.match(/could\s+not\s+loca(?:ce|te)\s+a\s+schedule\s+for\s+user\s*[:=]?\s*(\[[^\]]*\]|"[^"]*"|'[^']*'|.+)$/i)?.[1] ?? "";
    return {
      classificacao: "Schedule erro" as const,
      informacao: limparValor(valor),
    };
  }

  return null;
}

/** Normaliza o dia de origem sem deslocar datas por horário ou fração do Excel. */
export function diaProcessLog(valor: string): string | null {
  const texto = valor.trim();
  const dia = /^\d{5}(\.\d+)?$/.test(texto)
    ? new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(texto)) * 86400000).toISOString().slice(0, 10)
    : paraData(texto);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return null;
  const data = new Date(`${dia}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === dia ? dia : null;
}

export function filtrarDiaProcessLog<T extends { dia: string | null }>(registros: T[], dia: string): T[] {
  return dia ? registros.filter((registro) => registro.dia === dia) : registros;
}

/** Agrupa erros iguais após os filtros, sem remover ocorrências do histórico. */
export function agruparErrosProcessLog<T extends ProcessLogEntrada>(registros: T[]) {
  const grupos = new Map<string, { registro: T; quantidade: number; registros: T[] }>();
  for (const registro of registros) {
    const chave = JSON.stringify([registro.classificacao, registro.erro.trim(), registro.informacao.trim()]);
    const grupo = grupos.get(chave);
    if (grupo) {
      grupo.quantidade += 1;
      grupo.registros.push(registro);
    } else {
      grupos.set(chave, { registro, quantidade: 1, registros: [registro] });
    }
  }
  return [...grupos.values()];
}

/** Lê A (dia), H (erro), K (usuário) e L (código BR_ da filial). */
export function analisarProcessLog(linhas: LinhaBruta[]) {
  const registros: ProcessLogEntrada[] = [];
  let ignoradas = 0;

  linhas.forEach((linha, indice) => {
    const erro = col(linha, "H");
    const interpretado = interpretarErroProcessLog(erro);
    if (!interpretado) {
      if (erro) ignoradas += 1;
      return;
    }
    registros.push({
      linha: indice + 2,
      dia: diaProcessLog(col(linha, "A")),
      classificacao: interpretado.classificacao,
      erro,
      informacao: interpretado.informacao,
      usuario: col(linha, "K"),
      codigo_filial: normalizarCodigoFilial(col(linha, "L")),
    });
  });

  return { registros, ignoradas };
}

export function normalizarCodigoFilial(valor: string) {
  const codigo = valor.trim().toUpperCase().replace(/\s+/g, "");
  const br = codigo.match(/^BR[_-]?(\d+)$/);
  return br ? `BR_${br[1]}` : codigo;
}

export function mapaFiliaisProcessLog(mapeamentos: ProcessLogFilial[]) {
  return new Map(
    mapeamentos.map((item) => [normalizarCodigoFilial(item.codigo), item.filial] as const),
  );
}

export function contarPorClassificacao(registros: { classificacao: ClassificacaoProcessLog }[]) {
  return Object.fromEntries(
    CLASSIFICACOES_PROCESS_LOG.map((classificacao) => [
      classificacao,
      registros.filter((registro) => registro.classificacao === classificacao).length,
    ]),
  ) as Record<ClassificacaoProcessLog, number>;
}
