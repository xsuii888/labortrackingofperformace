import { test } from "node:test";
import { strict as assert } from "node:assert";
import { type ColabRow, ATIVIDADES } from "./farol";
import { gerarTextoReportOfensores, semanasFechadas } from "./report-ofensores";

function row(registro: string, turno: string, feitos: string[]): ColabRow {
  return {
    registro, dia: "2026-10-19", nome: registro, nome_norm: registro, filial: "POA", turno,
    usuario: registro, user_norm: registro, gestor: "G", cargo: "AUX LOG I", escala: "", regiao: "SUL",
    status: "", escalado: true, ausente: false, motivo: null, considerado: true,
    marcas: Object.fromEntries(ATIVIDADES.map((a) => [a, { feito: feitos.includes(a), tempo: null }])) as ColabRow["marcas"],
  };
}

test("report traz semana, turno mais ofensor, top 3 com impacto e lançamentos", () => {
  const t = gerarTextoReportOfensores([
    row("Ana", "1º TURNO", ["ISTART", "LUNCH", "IEND"]),
    row("Bia", "2º TURNO", ["ISTART"]),
    row("Caio", "2º TURNO", [...ATIVIDADES]),
  ], "POA", { numero: 43, datas: ["2026-10-19"] }, 9);
  assert.match(t, /^Bom dia time/);
  assert.match(t, /semana 43/);
  assert.match(t, /Turno mais ofensor: 2º TURNO \(3 pendências - 37,5% pendente\)/);
  assert.match(t, /1\. Bia \(2º TURNO\) - 3 pendências - impacto 25,0%/);
  assert.match(t, /Impacto dos 2 no número da semana: 33,3%/);
  assert.match(t, /PAUSA: 2 pendências/);
});

test("report lista no máximo 5 colaboradores", () => {
  const rows = ["A", "B", "C", "D", "E", "F", "G"].map((n) => row(n, "1º TURNO", ["ISTART"]));
  const t = gerarTextoReportOfensores(rows, "POA", { numero: 43, datas: ["2026-10-19"] }, 9);
  assert.match(t, /Top 5 colaboradores/);
  assert.match(t, /\n5\. /);
  assert.doesNotMatch(t, /\n6\. /);
});

test("semana atual fica fora; a última fechada vem primeiro", () => {
  const semanas = [{ fim: "2026-11-29" }, { fim: "2026-11-22" }, { fim: "2026-11-15" }];
  assert.deepEqual(semanasFechadas(semanas, "2026-11-23"), [{ fim: "2026-11-22" }, { fim: "2026-11-15" }]);
});
