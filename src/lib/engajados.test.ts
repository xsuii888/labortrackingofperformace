import { test } from "node:test";
import { strict as assert } from "node:assert";
import { ATIVIDADES, type ColabRow } from "./farol";
import { rankingEngajados } from "./engajados";

function row(nome: string, dia: string, feitos: string[]): ColabRow {
  return {
    registro: nome, nome, nome_norm: nome, usuario: nome, user_norm: nome,
    filial: "POA", turno: "1º TURNO", gestor: "Gestor", cargo: "AUX LOG I",
    escala: "", dia, regiao: "SUL", status: "", considerado: true,
    escalado: true, ausente: false, motivo: null,
    marcas: Object.fromEntries(ATIVIDADES.map((a) => [a, { feito: feitos.includes(a), tempo: null }])) as ColabRow["marcas"],
  };
}

test("dia: os mais aderentes aparecem primeiro nos quatro lançamentos", () => {
  const ranking = rankingEngajados([row("Ana", "2026-10-19", ["ISTART"]), row("Bia", "2026-10-19", [...ATIVIDADES])]);
  assert.deepEqual(ranking.map((r) => [r.nome, r.aderencia]), [["Bia", 1], ["Ana", 0.25]]);
});

test("semana: soma lançamentos realizados e esperados por colaborador", () => {
  const [pessoa] = rankingEngajados([row("Ana", "2026-10-19", [...ATIVIDADES]), row("Ana", "2026-10-20", ["ISTART", "LUNCH"])]);
  assert.equal(pessoa?.dias, 2);
  assert.equal(pessoa?.realizados, 6);
  assert.equal(pessoa?.esperados, 8);
  assert.equal(pessoa?.aderencia, 0.75);
  assert.equal(pessoa?.atividades.PAUSA.pct, 0.5);
});

test("mês: agrega semanas diferentes e usa volume realizado como desempate", () => {
  const ranking = rankingEngajados([row("Bia", "2026-10-19", [...ATIVIDADES]), row("Ana", "2026-10-01", [...ATIVIDADES]), row("Ana", "2026-10-19", [...ATIVIDADES])]);
  assert.equal(ranking[0]?.nome, "Ana");
  assert.equal(ranking[0]?.esperados, 8);
});

test("mantém ausências e folgas fora e abonos na aderência existente", () => {
  const abonada = row("Ana", "2026-10-19", [...ATIVIDADES]);
  abonada.marcas.LUNCH.abonado = true;
  abonada.marcas.ISTART.tempo = 99999;
  const ranking = rankingEngajados([abonada, { ...row("Ausente", "2026-10-19", []), considerado: false }, { ...row("Folga", "2026-10-19", []), considerado: false }, { ...row("Sem dados", "2026-10-19", []), filial: "CWB" }]);
  assert.equal(ranking.length, 1);
  assert.equal(ranking[0]?.aderencia, 1);
});