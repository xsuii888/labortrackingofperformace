import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicaFiltros, buildRows, FILTROS_PADRAO, linhasNoPainel, rankingFiliais, filiaisComDados, type HeadCount } from "./farol";

const cadastros: HeadCount[] = ["HUB", "LR", "VIX"].map((filial) => ({
  registro: filial, nome: filial, nome_norm: filial, filial, gestor: "Gestor",
  cargo: "AUX LOG I", turno: "1", escala: "SEG A SEX", usuario: filial, user_norm: filial,
}));
const rows = buildRows(cadastros, [], cadastros.map((c) => ({
  dia: "2026-12-18", usuario: c.usuario, user_norm: c.usuario, lancamento: "ISTART",
  tempo_sem_lunch_seg: 60, tempo_com_lunch_seg: 0,
})), [], "2026-12-18", () => true);
const principal = { ...FILTROS_PADRAO(["2026-12-18"]), incluirHubPrincipal: true };

test("Farol principal inclui HUB e LR como uma operação HUB sem duplicar pessoas", () => {
  const filtradas = aplicaFiltros(rows, principal);
  assert.equal(filtradas.length, 3);
  const painel = linhasNoPainel(filtradas, principal);
  assert.equal(painel.filter((r) => r.filial === "HUB").length, 2);
  assert.deepEqual(rankingFiliais(painel, filiaisComDados(painel)).map((r) => r.filial).sort(), ["HUB", "VIX"]);
  assert.equal(rows[1]?.filial, "LR");
});

test("selecionar HUB no principal inclui os colaboradores de LR", () => {
  assert.deepEqual(aplicaFiltros(rows, { ...principal, filiais: ["HUB"] }).map((r) => r.registro), ["HUB", "LR"]);
});

test("botão HUB isola HUB e LR e mantém os não configurados visíveis", () => {
  const filtros = { ...principal, hubLr: true };
  assert.deepEqual(linhasNoPainel(aplicaFiltros(rows, filtros), filtros).map((r) => r.filial), ["Sem setor", "LR"]);
});

test("escopos regionais dos reports continuam excluindo HUB e LR por padrão", () => {
  assert.deepEqual(aplicaFiltros(rows, FILTROS_PADRAO(["2026-12-18"])).map((r) => r.filial), ["VIX"]);
});