import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRows, calcAderencia, chaveAtividade, type HeadCount, type Lancamento } from "./farol";

const cadastro: HeadCount = {
  registro: "R1", nome: "Colaborador", nome_norm: "COLABORADOR", gestor: "Gestor",
  filial: "VIX", cargo: "AUX LOG I", turno: "2", escala: "SEG A SEX",
  usuario: "USER1", user_norm: "USER1",
};

test("NOTK e NO TK contam como PAUSA somente em VIX", () => {
  for (const job of ["NOTK", "NO TK", "notk"]) {
    assert.equal(chaveAtividade(job, "VIX"), "PAUSA");
    assert.equal(chaveAtividade(job, "FILIAL VIX - VITORIA"), "PAUSA");
    for (const filial of ["FOR", "POA", "SPG", "HUB", "LR", undefined])
      assert.equal(chaveAtividade(job, filial), null);
  }
  assert.equal(chaveAtividade("PAUSA", "FOR"), "PAUSA");
  assert.equal(chaveAtividade("MPAUSA", "FOR"), "PAUSA");
});

test("histórico diário, semanal e mensal de VIX soma NOTK e PAUSA com os tempos originais", () => {
  const dias: [string, ...string[]] = ["2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16"];
  const linhas = dias.flatMap((dia) => {
    const lancamentos: Lancamento[] = ["NOTK", "PAUSA"].map((lancamento, i) => ({
      dia, usuario: "USER1", user_norm: "USER1", lancamento,
      tempo_sem_lunch_seg: i === 0 ? 600 : 60, tempo_com_lunch_seg: 0,
    }));
    return buildRows([cadastro], [], lancamentos, [], dia, () => true,
      [{ usuario: "USER1", dia: "2026-10-12" }]);
  });
  assert.equal(linhas.length, 5);
  for (const linha of linhas) {
    assert.equal(linha.marcas.PAUSA.feito, true);
    assert.equal(linha.marcas.PAUSA.tempo, 660);
    assert.equal(linha.marcas.PAUSA.abonado, undefined);
  }
  assert.equal(calcAderencia(linhas).PAUSA.realizado, 5);
  assert.equal(calcAderencia(linhas).PAUSA.pendente, 0);
  const soNotk: Lancamento[] = [{ dia: dias[0], usuario: "USER1", user_norm: "USER1",
    lancamento: "NOTK", tempo_sem_lunch_seg: 600, tempo_com_lunch_seg: 0 }];
  const outraFilial = buildRows([{ ...cadastro, filial: "FOR" }], [], soNotk, [], dias[0], () => true);
  assert.equal(calcAderencia(outraFilial).PAUSA.realizado, 0);
  assert.equal(calcAderencia(outraFilial).PAUSA.pendente, 1);
});