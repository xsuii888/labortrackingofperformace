import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import {
  agruparErrosProcessLog,
  analisarProcessLog,
  diaProcessLog,
  filtrarDiaProcessLog,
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

describe("Process log — erros duplicados", () => {
  const entrada = {
    linha: 2, dia: "2026-12-08", classificacao: "Jobcode mapping erro" as const,
    erro: "No jobcode mapping found for work type id [troca carga/Des]",
    informacao: "troca carga/des", usuario: "ISAAC", codigo_filial: "BR_12",
  };

  test("mostra um erro com quantidade 3 mesmo com usuários e arquivos de origem diferentes", () => {
    const registros = [entrada, { ...entrada, linha: 3, usuario: "MARIA" }, { ...entrada, linha: 4 }];
    const grupos = agruparErrosProcessLog(registros);
    assert.equal(grupos.length, 1);
    assert.equal(grupos[0]?.quantidade, 3);
    assert.deepEqual(grupos[0]?.registros, registros);
    assert.equal(registros.length, 3);
  });

  test("erros diferentes continuam separados e uma ocorrência tem quantidade 1", () => {
    const grupos = agruparErrosProcessLog([entrada, { ...entrada, erro: "No jobcode mapping found for work type id [PICKING]", informacao: "picking" }]);
    assert.equal(grupos.length, 2);
    assert.deepEqual(grupos.map((grupo) => grupo.quantidade), [1, 1]);
  });

  test("conta apenas as ocorrências do dia filtrado", () => {
    const registros = [entrada, { ...entrada, linha: 3 }, { ...entrada, dia: "2026-12-07" }];
    assert.equal(agruparErrosProcessLog(filtrarDiaProcessLog(registros, "2026-12-08"))[0]?.quantidade, 2);
    assert.equal(agruparErrosProcessLog(registros)[0]?.quantidade, 3);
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
  test("lê o dia da coluna A, e não a data de importação", () => {
    const linha = Array.from({ length: 12 }, () => "");
    linha[0] = "08/12/2026 23:45:00";
    linha[7] = "Warning could not locate a schedule for user ISAAC";
    assert.equal(analisarProcessLog([linha]).registros[0]?.dia, "2026-12-08");
  });

  test("filtra somente o dia selecionado e mantém o histórico sem dia ao limpar", () => {
    const registros = [{ dia: "2026-12-08" }, { dia: "2026-12-07" }, { dia: null }];
    assert.deepEqual(filtrarDiaProcessLog(registros, "2026-12-08"), [{ dia: "2026-12-08" }]);
    assert.equal(filtrarDiaProcessLog(registros, "").length, 3);
  });

  test("datas inválidas ficam sem dia e horas do Excel não avançam para o dia seguinte", () => {
    assert.equal(diaProcessLog("31/02/2026"), null);
    assert.equal(diaProcessLog(""), null);
    assert.equal(diaProcessLog("2026-12-08T23:50:00"), "2026-12-08");
    assert.equal(diaProcessLog("46364.9"), "2026-12-08");
  });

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
