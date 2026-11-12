import { test } from "node:test";
import { strict as assert } from "node:assert";
import { dividirTextoTelegram, escaparHtmlTelegram, textoComNegritoTelegram } from "./telegram-text";

test("preserva todos os nomes em textos longos dentro do limite do Telegram", () => {
  const texto = Array.from({ length: 300 }, (_, i) => `Colaborador ${i} excedeu ISTART.👑\n`).join(
    "",
  );
  const partes = dividirTextoTelegram(texto);
  assert.ok(partes.length > 1);
  assert.ok(partes.every((parte) => parte.length <= 4096));
  assert.equal(partes.join(""), texto);
});

test("as linhas de contagem do ISTART saem em negrito e as porcentagens não", () => {
  const texto = [
    "Aderência:",
    "ISTART: 67%",
    "",
    "LOGADOS ESPERADOS: 3",
    "LOGADOS: 2",
    "TEMPO SAUDÁVEL: 1",
    "FORA DO TEMPO: 1",
    "PENDENTES: 1",
  ].join("\n");
  const resultado = textoComNegritoTelegram(texto).split("\n");
  assert.equal(resultado[0], "Aderência:");
  assert.equal(resultado[1], "ISTART: 67%");
  assert.equal(resultado[3], "<b>LOGADOS ESPERADOS: 3</b>");
  assert.equal(resultado[4], "<b>LOGADOS: 2</b>");
  assert.equal(resultado[5], "<b>TEMPO SAUDÁVEL: 1</b>");
  assert.equal(resultado[6], "<b>FORA DO TEMPO: 1</b>");
  assert.equal(resultado[7], "<b>PENDENTES: 1</b>");
});

test("caracteres especiais não quebram o HTML do Telegram", () => {
  assert.equal(escaparHtmlTelegram("A & B <c>"), "A &amp; B &lt;c&gt;");
  assert.equal(
    textoComNegritoTelegram("LOGADOS: 2 <3> & 4"),
    "<b>LOGADOS: 2 &lt;3&gt; &amp; 4</b>",
  );
});

test("a divisão em partes nunca deixa tag de negrito aberta", () => {
  const bloco = ["LOGADOS ESPERADOS: 3", "LOGADOS: 2", "TEMPO SAUDÁVEL: 1", "FORA DO TEMPO: 1", "PENDENTES: 1"].join(
    "\n",
  );
  const texto = `${Array.from({ length: 200 }, (_, i) => `Colaborador ${i} excedeu ISTART.`).join(
    "\n",
  )}\n${bloco}`;
  const partes = dividirTextoTelegram(textoComNegritoTelegram(texto), 200);
  assert.ok(partes.length > 1);
  for (const parte of partes) {
    assert.equal(
      (parte.match(/<b>/g) ?? []).length,
      (parte.match(/<\/b>/g) ?? []).length,
      "negrito balanceado em cada parte",
    );
  }
  assert.ok(partes.join("").includes("<b>PENDENTES: 1</b>"), "nenhuma linha de contagem é perdida");
});
