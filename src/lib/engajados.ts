import { ATIVIDADES, calcAderencia, filiaisComDados, type ColabRow } from "./farol";

/** Reutiliza a aderência do Farol sem modificar marcas, abonos ou filtros. */
export function rankingEngajados(rows: ColabRow[]) {
  const comDados = filiaisComDados(rows);
  const grupos = new Map<string, ColabRow[]>();
  for (const row of rows) {
    if (!row.considerado || !comDados.has(row.filial)) continue;
    const key = JSON.stringify([row.filial, row.registro || row.user_norm, row.turno]);
    const grupo = grupos.get(key);
    if (grupo) grupo.push(row);
    else grupos.set(key, [row]);
  }
  return [...grupos.values()].flatMap((linhas) => {
    const pessoa = linhas[0];
    if (!pessoa) return [];
    const atividades = calcAderencia(linhas);
    const realizados = ATIVIDADES.reduce((s, a) => s + atividades[a].realizado, 0);
    const esperados = linhas.length * ATIVIDADES.length;
    return [{
      registro: pessoa.registro, nome: pessoa.nome, filial: pessoa.filial,
      turno: pessoa.turno, gestor: pessoa.gestor,
      dias: new Set(linhas.map((r) => r.dia)).size,
      atividades, realizados, esperados, pendentes: esperados - realizados,
      aderencia: esperados ? realizados / esperados : 0,
    }];
  }).sort((a, b) => b.aderencia - a.aderencia || b.realizados - a.realizados ||
    a.nome.localeCompare(b.nome, "pt-BR") || a.registro.localeCompare(b.registro));
}