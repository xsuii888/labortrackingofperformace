import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRows, type HeadCount, type Lancamento } from "./farol";

const hc: HeadCount = {
  registro: "R1", nome: "C", nome_norm: "C", gestor: "G", filial: "POA", cargo: "AUX LOG I",
  turno: "1", escala: "", usuario: "U1", user_norm: "U1",
};
const l = (lancamento: string): Lancamento => ({
  dia: "2026-11-20", usuario: "U1", user_norm: "U1", lancamento, tempo_sem_lunch_seg: 60, tempo_com_lunch_seg: 60,
});
const linha = (jobs: string[]) => buildRows([hc], [], jobs.map(l), [], "2026-11-20", () => true)[0]!;

test("CLMANU + IEND abona PAUSA e LUNCH não lançados", () => {
  const r = linha(["ISTART", "CLMANU", "IEND"]);
  assert.deepEqual(r.marcas.PAUSA, { feito: true, tempo: null, abonado: true });
  assert.deepEqual(r.marcas.LUNCH, { feito: true, tempo: null, abonado: true });
});

test("sem IEND ou sem CLMANU nada é abonado; lançamento feito mantém seu tempo", () => {
  assert.equal(linha(["ISTART", "CLMANU"]).marcas.LUNCH.feito, false);
  assert.equal(linha(["ISTART", "IEND"]).marcas.PAUSA.feito, false);
  const r = linha(["CLMANU", "LUNCH", "IEND"]);
  assert.equal(r.marcas.LUNCH.abonado, undefined);
  assert.equal(r.marcas.LUNCH.tempo, 60);
  assert.equal(r.marcas.PAUSA.abonado, true);
});