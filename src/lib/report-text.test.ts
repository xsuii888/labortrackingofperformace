import assert from "node:assert/strict";
import test from "node:test";
import { gerarBlocoReport } from "./report-text";
import type { ColabRow } from "./farol";

function linha(parcial: Partial<ColabRow>): ColabRow {
  const marcas = {
    ISTART: { feito: true, tempo: 60 },
    PAUSA: { feito: true, tempo: 60 },
    LUNCH: { feito: true, tempo: 60 },
    IEND: { feito: true, tempo: 60 },
  };
  return {
    registro: "R1",
    nome: "Colaborador Um",
    nome_norm: "colaborador um",
    gestor: "Gestor",
    filial: "Porto Alegre",
    cargo: "Operador",
    turno: "1º TURNO",
    escala: "6x1",
    usuario: "u1",
    user_norm: "u1",
    dia: "2026-10-09",
    regiao: "SUL",
    status: "ATIVO",
    escalado: true,
    ausente: false,
    motivo: null,
    considerado: true,
    marcas,
    ...parcial,
  } as ColabRow;
}

test("linha em branco entre Detalhes e colaboradores excedentes", () => {
  const linhas = [
    linha({}),
    linha({
      registro: "R2",
      usuario: "u2",
      user_norm: "u2",
      nome: "Colaborador Dois",
      nome_norm: "colaborador dois",
      marcas: {
        ...linha({}).marcas,
        ISTART: { feito: true, tempo: 901 },
      },
    }),
  ];
  const texto = gerarBlocoReport("Porto Alegre", "1º TURNO", linhas);
  const linhasTexto = texto.split("\n");
  const idxDetalhes = linhasTexto.indexOf("Todos os colaboradores iniciaram os lançamentos.");
  const idxAviso = linhasTexto.findIndex((l) => /excedeu?m? o tempo saudável de ISTART/.test(l));
  assert.ok(idxDetalhes >= 0, "linha de detalhes presente");
  assert.ok(idxAviso > idxDetalhes, "aviso presente após os detalhes");
  assert.equal(linhasTexto[idxAviso - 1], "", "existe linha em branco entre eles");
});

test("contagens de ISTART incluem realizados acima de 15 minutos, sem contar pendentes como fora do tempo", () => {
  const linhas = [
    linha({}),
    linha({
      registro: "R2",
      usuario: "u2",
      user_norm: "u2",
      nome: "Colaborador Dois",
      nome_norm: "colaborador dois",
      marcas: { ...linha({}).marcas, ISTART: { feito: true, tempo: 901 } },
    }),
    linha({
      registro: "R3",
      usuario: "u3",
      user_norm: "u3",
      nome: "Colaborador Três",
      nome_norm: "colaborador três",
      marcas: { ...linha({}).marcas, ISTART: { feito: false, tempo: null } },
    }),
  ];
  const texto = gerarBlocoReport("Porto Alegre", "1º TURNO", linhas);
  const contagens = Object.fromEntries(
    texto.split("\n").filter((l) => /^(LOGADOS ESPERADOS|LOGADOS|TEMPO SAUDÁVEL|FORA DO TEMPO|PENDENTES):/.test(l))
      .map((l) => { const [nome, valor] = l.split(": "); return [nome, Number(valor)]; }),
  );
  assert.deepEqual(contagens, {
    "LOGADOS ESPERADOS": 3,
    LOGADOS: 2,
    "TEMPO SAUDÁVEL": 1,
    "FORA DO TEMPO": 1,
    PENDENTES: 1,
  });
});
