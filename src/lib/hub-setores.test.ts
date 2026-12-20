import { test } from "node:test";
import assert from "node:assert/strict";
import { resolverSetorHub } from "./hub-setores";
import { aplicaFiltros, FILTROS_PADRAO, linhasNoPainel, type ColabRow } from "./farol";

test("o mesmo gestor pode ter setores diferentes por turno", () => {
  const config = [{ gestor: "Gestor", turno: "1º TURNO", setor: "INBOUND" }, { gestor: "Gestor", turno: "2º TURNO", setor: "OUTBOUND" }];
  assert.equal(resolverSetorHub("HUB", " GESTOR ", "1º TURNO", config), "INBOUND");
  assert.equal(resolverSetorHub("HUB", "Gestor", "2º TURNO", config), "OUTBOUND");
  assert.equal(resolverSetorHub("HUB", "Gestor", "3º TURNO", config), "Sem setor");
});
test("LR tem padrão próprio e AUTOMOTIVO pode ser personalizado", () => {
  assert.equal(resolverSetorHub("LR", "Gestor", "1º TURNO", []), "LR");
  assert.equal(resolverSetorHub("HUB", "Gestor", "1º TURNO", [{ gestor: "Gestor", turno: "1º TURNO", setor: "AUTOMOTIVO" }]), "AUTOMOTIVO");
});
test("filtro de setor restringe somente a visão HUB e gráficos usam o setor salvo", () => {
  const rows = ["INBOUND", "OUTBOUND", "AUTOMOTIVO", "LR"].map((setorHub) => ({ filial: setorHub === "LR" ? "LR" : "HUB", regiao: "Outros", turno: "1º TURNO", gestor: "Gestor", status: "", setorHub } as ColabRow));
  const filtros = { ...FILTROS_PADRAO([]), incluirHubPrincipal: true, hubLr: true, setoresHub: ["INBOUND"] };
  assert.equal(aplicaFiltros(rows, filtros).length, 1);
  assert.equal(linhasNoPainel(aplicaFiltros(rows, filtros), filtros)[0]?.filial, "INBOUND");
  assert.equal(aplicaFiltros(rows, { ...filtros, hubLr: false }).length, 4);
});