import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import {
  analisarProcessLog,
  interpretarErroProcessLog,
  mapaFiliaisProcessLog,
  normalizarCodigoFilial,
} from "./process-log";

describe("Process log — Jobcode mapping erro", () => {
  test("extrai o work type id da coluna H e remove os colchetes", () => {
    assert.deepEqual(
      interpretarErroProcessLog("No jobcode mapping found for work type id [troca carga/Des]"),
      { classificacao: "Jobcode mapping erro", informacao: "troca carga/des" },
    );
  });
});

describe("Process log — User erro", () => {
  test("extrai a informação depois de value receive", () => {
    assert.deepEqual(
      interpretarErroProcessLog("Invalid WMS record user id field value receive [isaac.silva]"),
      { classificacao: "User erro", informacao: "isaac.silva" },
    );
  });

  test("também aceita value received", () => {
    assert.equal(
      interpretarErroProcessLog("Invalid WMS record user id field value received: ISAAC")?.informacao,
      "ISAAC",
    );
  });
});

describe("Process log — Schedule erro", () => {
  test("extrai a informação depois de user na grafia locace", () => {
    assert.deepEqual(
      interpretarErroProcessLog("Warning could not locace a schedule for user [ISAAC]"),
      { classificacao: "Schedule erro", informacao: "ISAAC" },
    );
  });

  test("também aceita a grafia locate", () => {
    assert.equal(
      interpretarErroProcessLog("Warning could not locate a schedule for user: maria")?.classificacao,
      "Schedule erro",
    );
  });
});

describe("Process log — colunas e filiais", () => {
  test("usa H para o erro, K para o usuário e L para o código, ignorando outros erros", () => {
    const valida = Array.from({ length: 12 }, () => "") as string[];
    valida[7] = "No jobcode mapping found for work type id [PICKING]";
    valida[10] = "ISAAC";
    valida[11] = "br-12";
    const outra = [...valida];
    outra[7] = "Outro erro não reconhecido";

    const resultado = analisarProcessLog([valida, outra]);
    assert.equal(resultado.registros.length, 1);
    assert.equal(resultado.ignoradas, 1);
    assert.equal(resultado.registros[0]?.usuario, "ISAAC");
    assert.equal(resultado.registros[0]?.codigo_filial, "BR_12");
    assert.equal(resultado.registros[0]?.linha, 2);
  });

  test("normaliza BR_ e resolve o código para a filial cadastrada", () => {
    assert.equal(normalizarCodigoFilial(" br 42 "), "BR_42");
    const mapa = mapaFiliaisProcessLog([{ codigo: "br-42", filial: "VIX" }]);
    assert.equal(mapa.get("BR_42"), "VIX");
  });
});
