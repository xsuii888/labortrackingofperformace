import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { buildRows, type HeadCount, type Lancamento, type UserMaint } from "./farol";
import { usuarioNaData, type UsuarioVigencia } from "./usuario-vigencia";

const hc: HeadCount[] = [{ registro: "R1", nome: "ANA", nome_norm: "ANA", gestor: "G", filial: "POA", cargo: "AUX LOG I", turno: "1", escala: "", usuario: "NOVO", user_norm: "NOVO" }];
const users: UserMaint[] = [{ usuario: "NOVO", user_norm: "NOVO", registro: "R1", gestor: "G", status: "Ativo" }];
const vigencias: UsuarioVigencia[] = [
  { registro: "R1", usuario: "ANTIGO", inicio: "0001-01-01" },
  { registro: "R1", usuario: "NOVO", inicio: "2026-10-28" },
];
const primeiros = [{ usuario: "ANTIGO", dia: "2026-10-01" }, { usuario: "NOVO", dia: "2026-10-28" }];
function rows(dia: string) {
  const lanc: Lancamento[] = ["ANTIGO", "NOVO"].map((usuario, i) => ({ dia, usuario, user_norm: usuario, lancamento: i === 0 ? "ISTART" : "PAUSA", tempo_sem_lunch_seg: 60, tempo_com_lunch_seg: 60 }));
  return buildRows(hc, users, lanc, [], dia, () => true, primeiros, [], [], vigencias);
}
describe("vigência do usuário por matrícula", () => {
  it("mantém usuário e lançamento antigo antes da troca", () => {
    const r = rows("2026-10-27")[0];
    assert.ok(r);
    assert.equal(r.usuario, "ANTIGO");
    assert.equal(r.marcas.ISTART.feito, true);
    assert.equal(r.marcas.PAUSA.feito, false);
  });
  it("novo usuário reflete somente desde o dia da troca", () => {
    const r = rows("2026-10-28")[0];
    assert.ok(r);
    assert.equal(r.usuario, "NOVO");
    assert.equal(r.marcas.ISTART.feito, false);
    assert.equal(r.marcas.PAUSA.feito, true);
  });
  it("semanas e meses preservam dias antigos e o primeiro lançamento", () => {
    const period = ["2026-09-30", "2026-10-01", "2026-10-27", "2026-10-28"].flatMap(rows);
    assert.deepEqual(period.map((r) => [r.dia, r.usuario]), [["2026-10-01", "ANTIGO"], ["2026-10-27", "ANTIGO"], ["2026-10-28", "NOVO"]]);
  });
  it("preserva trocas sucessivas e retorno ao usuário anterior", () => {
    const history = [...vigencias, { registro: "R1", usuario: "ANTIGO", inicio: "2026-11-02" }];
    assert.equal(usuarioNaData("r-1", "2026-11-01", history), "NOVO");
    assert.equal(usuarioNaData("r-1", "2026-11-02", history), "ANTIGO");
  });
});