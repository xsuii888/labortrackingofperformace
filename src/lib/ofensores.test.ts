import { test } from "node:test";
import { strict as assert } from "node:assert";
import { type ColabRow, ATIVIDADES } from "./farol";
import { rankingOfensores } from "./ofensores";

function row(registro: string, dia: string, feitos: string[] = []): ColabRow {
  return {
    registro, dia, nome: registro, nome_norm: registro, filial: "POA", turno: "1º TURNO",
    usuario: registro, user_norm: registro, gestor: "Gestor", cargo: "AUX LOG I",
    escala: "", regiao: "SUL", status: "", escalado: true, ausente: false,
    motivo: null, considerado: true,
    marcas: Object.fromEntries(ATIVIDADES.map((a) => [a, { feito: feitos.includes(a), tempo: null }])) as ColabRow["marcas"],
  };
}

test("ordena pela soma de pendências e detalha os quatro lançamentos da semana", () => {
  const resultado = rankingOfensores([
    row("Ana", "2026-10-19", ["ISTART"]), row("Ana", "2026-10-20", ["LUNCH"]),
    row("Bia", "2026-10-19", ["ISTART", "PAUSA", "LUNCH"]),
    row("Completo", "2026-10-19", [...ATIVIDADES]),
  ]);
  assert.deepEqual(resultado.map((r) => [r.nome, r.pendentes]), [["Ana", 6], ["Bia", 1]]);
  assert.equal(resultado[0]?.esperados, 8);
  assert.deepEqual(resultado[0]?.porAtividade, { ISTART: 1, PAUSA: 2, LUNCH: 1, IEND: 2 });
});

test("exclui ausência, fora de escala, sábados, domingos e filiais sem dados", () => {
  const ausencia = { ...row("Ausente", "2026-10-19"), considerado: false, ausente: true };
  const fora = { ...row("Folga", "2026-10-19"), considerado: false, escalado: false };
  assert.deepEqual(rankingOfensores([
    ausencia, fora, row("Sabado", "2026-10-17"), row("Domingo", "2026-10-18"),
    { ...row("Sem dados", "2026-10-19"), filial: "CWB" },
    row("Completo", "2026-10-19", [...ATIVIDADES]),
  ]), []);
});

test("abonos não geram pendências e duração excedida não vira lançamento pendente", () => {
  const base = row("Ana", "2026-10-19", ["ISTART", "PAUSA", "IEND"]);
  base.marcas.ISTART.tempo = 99999;
  base.marcas.LUNCH.abonado = true;
  assert.deepEqual(rankingOfensores([base]), []);
});