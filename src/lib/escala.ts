/**
 * Interpretação da coluna "Escala" do ABS Head Count.
 * Serve para saber se um colaborador deveria trabalhar em determinado dia —
 * dias fora da escala são totalmente ignorados nas métricas de aderência.
 */

const DIAS: Record<string, number> = {
  DOM: 0,
  SEG: 1,
  TER: 2,
  QUA: 3,
  QUI: 4,
  SEX: 5,
  SAB: 6,
};

const ORDEM = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];

function normaliza(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\bSEGUNDA\b|\bSEGUNDA-FEIRA\b/g, "SEG")
    .replace(/\bTERCA\b/g, "TER")
    .replace(/\bQUARTA\b/g, "QUA")
    .replace(/\bQUINTA\b/g, "QUI")
    .replace(/\bSEXTA\b/g, "SEX")
    .replace(/\bSABADO\b/g, "SAB")
    .replace(/\bDOMINGO\b/g, "DOM")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

/** Conjunto de dias da semana (0 = domingo) previstos por uma escala. */
export function diasDaEscala(escala: string): Set<number> {
  const txt = normaliza(escala ?? "");
  const todos = new Set([0, 1, 2, 3, 4, 5, 6]);
  if (!txt) return todos;

  if (/\bADM\b|\bADMINISTRATIVO\b/.test(txt)) return new Set([1, 2, 3, 4, 5]);

  // Intervalo: "SEG A SEX", "SEG ATE SAB", "SEG/SEX", "SEG-SAB"
  const bruto = (escala ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  const intervalo =
    txt.match(/\b(DOM|SEG|TER|QUA|QUI|SEX|SAB)\b\s+(?:A|ATE)\s+\b(DOM|SEG|TER|QUA|QUI|SEX|SAB)\b/) ??
    bruto.match(/\b(DOM|SEG|TER|QUA|QUI|SEX|SAB)[A-Z]*\s*[\/\-–]\s*(DOM|SEG|TER|QUA|QUI|SEX|SAB)[A-Z]*\b/);
  if (intervalo) {
    const ini = DIAS[intervalo[1] as string] ?? 1;
    const fim = DIAS[intervalo[2] as string] ?? 5;
    const set = new Set<number>();
    for (let i = 0; i < 7; i++) {
      const d = (ini + i) % 7;
      set.add(d);
      if (d === fim) break;
    }
    return set;
  }

  // Lista explícita: "SEG TER QUA QUI SEX"
  const citados = ORDEM.filter((d) => new RegExp(`\\b${d}\\b`).test(txt));
  if (citados.length) {
    const set = new Set(citados.map((d) => DIAS[d] as number));
    const folga = txt.match(/FOLGA\s+((?:DOM|SEG|TER|QUA|QUI|SEX|SAB)(?:\s+|$))+/);
    if (folga) for (const d of ORDEM) if (folga[0].includes(d)) set.delete(DIAS[d] as number);
    return set.size ? set : todos;
  }

  // Escalas cíclicas (5X2, 6X1, 12X36): não definem dias fixos.
  if (/\b\d{1,2}\s*X\s*\d{1,2}\b/.test(txt)) {
    if (/\b5\s*X\s*2\b/.test(txt)) return new Set([1, 2, 3, 4, 5]);
    if (/\b6\s*X\s*1\b/.test(txt)) return new Set([1, 2, 3, 4, 5, 6]);
    return todos;
  }

  return todos;
}

/** Indica se o colaborador está escalado para trabalhar na data "AAAA-MM-DD". */
export function trabalhaNoDia(escala: string, data: string) {
  if (!data) return true;
  const [a, m, d] = data.split("-").map((n) => parseInt(n, 10));
  if (!a || !m || !d) return true;
  const semana = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return diasDaEscala(escala).has(semana);
}

/** Rótulo curto da escala: só o dia inicial e o final (ex.: SEG-SEX). */
export function rotuloEscala(escala: string) {
  const set = diasDaEscala(escala);
  if (!set.size) return "";
  if (set.size === 7) return "DOM-SAB";
  // Procura o início da sequência contígua (considerando a semana cíclica).
  let ini = -1;
  for (let d = 0; d < 7; d++) {
    if (set.has(d) && !set.has((d + 6) % 7)) ini = d;
  }
  if (ini < 0) ini = [...set][0] as number;
  let fim = ini;
  while (set.has((fim + 1) % 7) && (fim + 1) % 7 !== ini) fim = (fim + 1) % 7;
  return ini === fim ? (ORDEM[ini] as string) : `${ORDEM[ini]}-${ORDEM[fim]}`;
}
