import assert from "node:assert/strict";
import test from "node:test";
import { gerarBlocoReport } from "./report-text";
import type { ColabRow } from "./farol";

function linha(parcial: Partial<ColabRow>): ColabRow {
  return {
    filial: "POA",
    registro: "R1",
    usuario: "u1",
    nome: "Colaborador Um",
    gestor: "Gestor",
    cargo: "Operador",
    turno: "1º TURNO",
    escala: "6x1",
    considered: true,
    ...parcial,
  } as ColabRow;
}

test("linha em branco entre Detalhes e colaboradores excedentes", () => {
  const linhas = [
    linha({}),
    linha({ registro: "R2", usuario: "u2", nome: "Colaborador Dois" }),
  ];
  const texto = gerarBlocoReport("POA", "1º TURNO", linhas);
  const linhasTexto = texto.split("\n");
  const idxDetalhes = linhasTexto.indexOf(
    "Todos os colaboradores iniciaram os lançamentos.",
  );
  const idxAviso = linhasTexto.findIndex((l) =>
    l.includes("excederam o tempo saudável de ISTART"),
  );
  assert.ok(idxDetalhes >= 0, "linha de detalhes presente");
  assert.ok(idxAviso > idxDetalhes, "aviso presente após os detalhes");
  assert.equal(linhasTexto[idxAviso - 1], "", "existe linha em branco entre eles");
});
