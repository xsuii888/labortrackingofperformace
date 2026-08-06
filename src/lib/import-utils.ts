/**
 * Utilitários de leitura de planilhas (CSV) e normalização de nomes.
 * Usados pela tela de Importação e pela comparação entre bases.
 */

/** Uma linha da planilha, já dividida em colunas na ordem original (A, B, C...). */
export type LinhaBruta = string[];

/** Detecta o separador mais provável de um CSV. */
function detectaSeparador(primeira: string) {
  return (
    [";", "\t", ","].sort((a, b) => primeira.split(b).length - primeira.split(a).length)[0] ?? ";"
  );
}

/** Converte o texto de um CSV em cabeçalho + linhas posicionais. */
export function lerCsv(texto: string): { cabecalho: string[]; linhas: LinhaBruta[] } {
  const brutas = texto.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  const primeira = brutas[0];
  if (!primeira) return { cabecalho: [], linhas: [] };
  const sep = detectaSeparador(primeira);
  const limpa = (v: string) => v.trim().replace(/^"|"$/g, "").trim();
  const cabecalho = primeira.split(sep).map(limpa);
  const linhas = brutas.slice(1).map((l) => l.split(sep).map(limpa));
  return { cabecalho, linhas };
}

/** Índice numérico de uma coluna pela letra ("A" = 0, "B" = 1, "K" = 10). */
export function idx(letra: string) {
  return letra.toUpperCase().charCodeAt(0) - 65;
}

/** Valor de uma coluna pela letra, sempre string. */
export function col(l: LinhaBruta, letra: string) {
  return l[idx(letra)]?.trim() ?? "";
}

/** Remove acentos, pontuação e espaços extras. */
export function limpaTexto(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * Chave normalizada de nome: ordena as palavras alfabeticamente para que
 * "Sobrenome Nome" (base LMS) e "Nome Sobrenome" (demais bases) gerem a
 * mesma chave — equivale a um PROCV inteligente entre as planilhas.
 */
export function chaveNome(v: string) {
  return limpaTexto(v).split(" ").filter(Boolean).sort().join(" ");
}

/** Exibe o nome sempre na ordem "Nome Sobrenome" quando vier invertido. */
export function nomeExibicao(v: string) {
  const partes = limpaTexto(v).split(" ").filter(Boolean);
  if (partes.length < 2) return limpaTexto(v);
  return partes.join(" ");
}

/** Converte datas em BR ou ISO para "AAAA-MM-DD". */
export function paraData(v: string) {
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const m = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (!m) return "";
  const ano = (m[3] ?? "").length === 2 ? `20${m[3]}` : m[3];
  return `${ano}-${(m[2] ?? "").padStart(2, "0")}-${(m[1] ?? "").padStart(2, "0")}`;
}

/** Converte "hh:mm:ss", "mm:ss" ou número em segundos. */
export function paraSeg(v: string) {
  if (!v) return null;
  const p = v.split(":").map((n) => parseInt(n, 10) || 0);
  if (p.length === 3) return (p[0] ?? 0) * 3600 + (p[1] ?? 0) * 60 + (p[2] ?? 0);
  if (p.length === 2) return (p[0] ?? 0) * 60 + (p[1] ?? 0);
  const n = parseFloat(v.replace(",", "."));
  return isNaN(n) ? null : Math.round(n);
}

export type ComparacaoGestor = {
  user_norm: string;
  usuario: string;
  matricula: string | null;
  nome: string | null;
  gestor_hc: string | null;
  gestor_lms: string | null;
  gestor_abs: string | null;
  dia_ausente: string | null;
};

export type StatusComparacao = "igual" | "divergente" | "faltando";

/** Classifica a comparação de gestores entre as bases LMS e ABS. */
export function statusGestor(r: ComparacaoGestor): StatusComparacao {
  const lms = chaveNome(r.gestor_lms ?? "");
  const abs = chaveNome(r.gestor_abs ?? "");
  if (!lms || !abs) return "faltando";
  return lms === abs ? "igual" : "divergente";
}
