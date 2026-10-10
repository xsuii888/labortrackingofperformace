import { test } from "node:test";
import { strict as assert } from "node:assert";
import { dividirTextoTelegram } from "./telegram-text";

test("preserva todos os nomes em textos longos dentro do limite do Telegram", () => {
  const texto = Array.from({ length: 300 }, (_, i) => `Colaborador ${i} excedeu ISTART.👑\n`).join(
    "",
  );
  const partes = dividirTextoTelegram(texto);
  assert.ok(partes.length > 1);
  assert.ok(partes.every((parte) => parte.length <= 4096));
  assert.equal(partes.join(""), texto);
});
