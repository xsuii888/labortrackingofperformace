import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { analisarUsuariosGV, diaUsuarioGV } from "./usuarios-gv";

describe("Usuarios GV", () => {
  test("lê Number de A, dia de C, nome de F e e-mail de V", () => {
    const linha = Array<string>(22).fill("");
    linha[0] = "00123"; linha[2] = "15/12/2026 20:08:15";
    linha[5] = "Isaac Silva"; linha[21] = "isaac@example.com";
    assert.deepEqual(analisarUsuariosGV([linha]).registros, [
      { number: "00123", dia: "2026-12-15", nome: "Isaac Silva", email: "isaac@example.com" },
    ]);
  });
  test("remove hora de ISO sem deslocar o dia", () => {
    assert.equal(diaUsuarioGV("2026-12-15T23:59:00-03:00"), "2026-12-15");
  });
  test("fração de Excel não arredonda para o próximo dia", () => {
    assert.equal(diaUsuarioGV("46371.99"), diaUsuarioGV("46371"));
    assert.equal(diaUsuarioGV("46371.99"), "2026-12-15");
  });
  test("ignora linha sem campos obrigatórios ou com data impossível", () => {
    assert.equal(diaUsuarioGV("31/02/2026 12:00"), null);
    assert.deepEqual(analisarUsuariosGV([[]]), { registros: [], ignoradas: 1 });
  });
});