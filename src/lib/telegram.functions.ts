import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const MAX_IMAGE_BYTES = 9 * 1024 * 1024;
const TELEGRAM_CAPTION_LIMIT = 1024;

const inputSchema = z.object({
  imageDataUrl: z.string().startsWith("data:image/jpeg;base64,"),
  caption: z.string().min(1).max(TELEGRAM_CAPTION_LIMIT),
});

function imagemDoDataUrl(dataUrl: string) {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const estimatedBytes = Math.floor((base64.length * 3) / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES) throw new Error("A imagem final ultrapassa 9 MB.");

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/jpeg" });
}

/** Envia imagem + texto pelo servidor; nenhuma credencial chega ao navegador. */
export const enviarReportTelegram = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    const lovableApiKey = process.env['LOVABLE_API_KEY'];
    const telegramApiKey = process.env['TELEGRAM_API_KEY'];
    const chatId = process.env['TELEGRAM_CHAT_ID'];
    if (!lovableApiKey || !telegramApiKey || !chatId) {
      throw new Error("O envio ao Telegram ainda não está configurado.");
    }

    const form = new FormData();
    form.set("chat_id", chatId);
    form.set("caption", data.caption);
    form.set("photo", imagemDoDataUrl(data.imageDataUrl), "report-farol.jpg");

    const response = await fetch("https://connector-gateway.lovable.dev/telegram/sendPhoto", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "X-Connection-Api-Key": telegramApiKey,
      },
      body: form,
    });

    const responseText = await response.text();
    if (!response.ok) {
      console.error(`Telegram sendPhoto failed [${response.status}]: ${responseText}`);
      throw new Error("Não foi possível enviar o report ao Telegram.");
    }

    let telegramOk = false;
    try {
      telegramOk = (JSON.parse(responseText) as { ok?: boolean }).ok === true;
    } catch {
      telegramOk = false;
    }
    if (!telegramOk) {
      console.error(`Telegram sendPhoto returned an invalid response [${response.status}]`);
      throw new Error("O Telegram não confirmou o envio do report.");
    }

    return { ok: true };
  });