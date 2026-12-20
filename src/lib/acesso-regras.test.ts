import { test } from "node:test";
import assert from "node:assert/strict";
import { acessoPermitido, admPermitido } from "./acesso-regras";

test("conta aprovada continua elegível durante a criação da senha, mas exige identidade confirmada", () => {
  assert.equal(acessoPermitido("aprovado", true), true);
  assert.equal(acessoPermitido("aprovado", false), false);
});
test("apenas contas aprovadas confirmadas com papel ADM podem administrar", () => {
  assert.equal(admPermitido("aprovado", true, ["admin"]), true);
  assert.equal(admPermitido("aprovado", true, ["user"]), false);
  assert.equal(admPermitido("pendente", true, ["admin"]), false);
  assert.equal(admPermitido("recusado", true, ["admin"]), false);
  assert.equal(admPermitido("aprovado", false, ["admin"]), false);
});
test("remover aprovação bloqueia o Farol mesmo com identidade válida", () => {
  for (const status of ["pendente", "recusado", undefined]) assert.equal(acessoPermitido(status, true), false);
});
