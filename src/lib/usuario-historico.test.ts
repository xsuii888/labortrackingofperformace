import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { buildRows } from "./farol";
const hc = [{ registro: "R1", nome: "ANA", nome_norm: "ANA", gestor: "G", filial: "POA", cargo: "AUX LOG I", turno: "1", escala: "", usuario: "NOVO", user_norm: "NOVO" }] as never;
const users = [{ usuario: "NOVO", user_norm: "NOVO", registro: "R1", gestor: "G", status: "Ativo" }] as never;
const lanc = [{ dia: "2026-10-01", usuario: "ANTIGO", user_norm: "ANTIGO", lancamento: "ISTART", tempo_sem_lunch_seg: 60, tempo_com_lunch_seg: 60 }] as never;
describe("troca de usuário", () => {
  it("mantém lançamentos e início do usuário antigo", () => {
    const rows = buildRows(hc, users, lanc, [], "2026-10-01", () => true,
      [{ usuario: "ANTIGO", dia: "2026-10-01" }, { usuario: "NOVO", dia: "2026-10-20" }], [],
      [{ usuario: "ANTIGO", registro: "R1" }]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]!.marcas.ISTART.feito, true);
  });
  it("sem histórico o dia antigo não é contabilizado", () => {
    assert.equal(buildRows(hc, users, lanc, [], "2026-10-01", () => true, [{ usuario: "NOVO", dia: "2026-10-20" }], []).length, 0);
  });
});
