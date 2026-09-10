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

const MESES: Record<string, number> = {
  JAN: 1, FEV: 2, FEB: 2, MAR: 3, ABR: 4, APR: 4, MAI: 5, MAY: 5, JUN: 6,
  JUL: 7, AGO: 8, AUG: 8, SET: 9, SEP: 9, OUT: 10, OCT: 10, NOV: 11, DEZ: 12, DEC: 12,
};

/** Converte datas em BR, ISO, com nome de mês ou serial do Excel para "AAAA-MM-DD". */
export function paraData(v: string) {
  const t = (v ?? "").trim();
  if (!t) return "";
  const iso2 = (a: string | number, m: string | number, d: string | number) =>
    `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  if (/^\d{4}\/\d{1,2}\/\d{1,2}/.test(t)) {
    const [a, m, d] = t.slice(0, 10).split("/");
    return iso2(a as string, m as string, d as string);
  }

  // dd/mm/aaaa, dd-mm-aaaa ou dd.mm.aaaa
  const br = t.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (br) {
    const ano = (br[3] as string).length === 2 ? `20${br[3]}` : br[3];
    return iso2(ano as string, br[2] as string, br[1] as string);
  }

  // 18-ago-2026 / 18 Aug 26 / Aug 18, 2026
  const nomeMes = t.match(/^(\d{1,2})[\s\-/]*([A-Za-zçÇ]{3,})[\s\-/]*(\d{2,4})/);
  if (nomeMes) {
    const m = MESES[limpaTexto(nomeMes[2] as string).slice(0, 3)];
    if (m) {
      const ano = (nomeMes[3] as string).length === 2 ? `20${nomeMes[3]}` : nomeMes[3];
      return iso2(ano as string, m, nomeMes[1] as string);
    }
  }
  const mesNome = t.match(/^([A-Za-zçÇ]{3,})[\s\-/]*(\d{1,2}),?[\s\-/]*(\d{2,4})/);
  if (mesNome) {
    const m = MESES[limpaTexto(mesNome[1] as string).slice(0, 3)];
    if (m) {
      const ano = (mesNome[3] as string).length === 2 ? `20${mesNome[3]}` : mesNome[3];
      return iso2(ano as string, m, mesNome[2] as string);
    }
  }

  // Serial do Excel (dias desde 1899-12-30)
  if (/^\d{5}(\.\d+)?$/.test(t)) {
    const d = new Date(Math.round(parseFloat(t)) * 86400000 + Date.UTC(1899, 11, 30));
    return d.toISOString().slice(0, 10);
  }

  const parsed = new Date(t);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return "";
}

/**
 * Hora do dia (em minutos, 0–1439) contida no valor, quando houver.
 * Aceita "dd/mm/aaaa hh:mm[:ss]", ISO com hora e serial do Excel com fração.
 */
export function paraMinutos(v: string): number | null {
  const t = (v ?? "").trim();
  if (!t) return null;
  const hm = t.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (hm) {
    let h = parseInt(hm[1] as string, 10);
    const m = parseInt(hm[2] as string, 10);
    const suf = (hm[4] ?? "").toUpperCase();
    if (suf === "PM" && h < 12) h += 12;
    if (suf === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }
  if (/^\d{5}\.\d+$/.test(t)) {
    const frac = parseFloat(t) % 1;
    return Math.round(frac * 1440) % 1440;
  }
  return null;
}



/**
 * Converte "hh:mm:ss", "mm:ss" ou número decimal em segundos.
 * Números da planilha representam horas decimais (1,00 = 01:00:00,
 * 0,50 = 00:30:00, 2,25 = 02:15:00): segundos = valor × 3600.
 */
export function paraSeg(v: string) {
  if (v === null || v === undefined) return null;
  const t = String(v).trim();
  if (!t) return null;
  if (t.includes(":")) {
    const p = t.split(":").map((n) => parseInt(n, 10) || 0);
    if (p.length === 3) return (p[0] ?? 0) * 3600 + (p[1] ?? 0) * 60 + (p[2] ?? 0);
    if (p.length === 2) return (p[0] ?? 0) * 60 + (p[1] ?? 0);
  }
  const n = parseFloat(t.replace(",", "."));
  if (isNaN(n)) return null;
  return Math.round(n * 3600);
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
