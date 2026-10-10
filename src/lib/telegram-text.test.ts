/// <reference types="bun" />
import { expect, test } from "bun:test";
import { dividirTextoTelegram } from "./telegram-text";

test("preserva todos os nomes em textos longos dentro do limite do Telegram", () => {
  const texto = Array.from({ length: 300 }, (_, i) => `Colaborador ${i} excedeu ISTART.👑\n`).join(
    "",
  );
  const partes = dividirTextoTelegram(texto);
  expect(partes.length).toBeGreaterThan(1);
  expect(partes.every((parte) => parte.length <= 4096)).toBe(true);
  expect(partes.join("")).toBe(texto);
});
