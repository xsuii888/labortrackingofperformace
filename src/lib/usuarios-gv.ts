import { col, paraData, type LinhaBruta } from "./import-utils";

export type UsuarioGV = { number: string; dia: string; nome: string; email: string };

/** Preserva o dia escrito na célula C, descartando a hora sem converter o fuso. */
export function diaUsuarioGV(valor: string): string | null {
  const texto = valor.trim();
  const dia = /^\d{5}(\.\d+)?$/.test(texto)
    ? new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(texto)) * 86400000).toISOString().slice(0, 10)
    : paraData(texto);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return null;
  const data = new Date(`${dia}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === dia ? dia : null;
}

export function analisarUsuariosGV(linhas: LinhaBruta[]) {
  const registros: UsuarioGV[] = [];
  let ignoradas = 0;
  for (const linha of linhas) {
    const number = col(linha, "A");
    const dia = diaUsuarioGV(col(linha, "C"));
    const nome = col(linha, "F");
    const email = col(linha, "V");
    if (!number || !dia || !nome || !email) { ignoradas += 1; continue; }
    registros.push({ number, dia, nome, email });
  }
  return { registros, ignoradas };
}