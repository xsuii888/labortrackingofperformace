import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { dividirTextoTelegram, textoComNegritoTelegram } from "./telegram-text";

const MAX_IMAGE_BYTES = 9 * 1024 * 1024;
const TELEGRAM_CAPTION_LIMIT = 1024;

const inputSchema = z.object({
  imageDataUrl: z.string().startsWith("data:image/jpeg;base64,"),
  caption: z.string().min(1),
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

function mensagemErroTelegram(status: number, responseText: string) {
  let description = "";
  try {
    description = (JSON.parse(responseText) as { description?: string }).description ?? "";
  } catch {
    description = "";
  }

  const detalhe = description.toLowerCase();
  if (detalhe.includes("chat not found")) {
    return "O destino do Telegram não foi encontrado. Abra uma conversa com o bot ou adicione-o novamente ao grupo.";
  }
  if (detalhe.includes("bot was blocked")) {
    return "O bot está bloqueado nessa conversa. Desbloqueie-o no Telegram e tente novamente.";
  }
  if (detalhe.includes("not enough rights") || detalhe.includes("forbidden")) {
    return "O bot não tem permissão para enviar mensagens nesse grupo.";
  }
  if (status === 429)
    return "O Telegram recebeu muitos envios. Aguarde um pouco e tente novamente.";
  return `Não foi possível enviar o report ao Telegram (erro ${status}).`;
}

/** Envia imagem + texto pelo servidor; nenhuma credencial chega ao navegador. */
export const enviarReportTelegram = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    const lovableApiKey = process.env["LOVABLE_API_KEY"];
    const telegramApiKey = process.env["TELEGRAM_API_KEY"];
    const chatId = process.env["TELEGRAM_CHAT_ID"];
    if (!lovableApiKey || !telegramApiKey || !chatId) {
      throw new Error("O envio ao Telegram ainda não está configurado.");
    }

    // As linhas de contagem do ISTART saem em negrito; o restante do texto é escapado para o HTML.
    const legenda = textoComNegritoTelegram(data.caption);

    const enviar = (metodo: "sendPhoto" | "sendDocument") => {
      const form = new FormData();
      form.set("chat_id", chatId);
      form.set("parse_mode", "HTML");
      form.set(
        "caption",
        legenda.length <= TELEGRAM_CAPTION_LIMIT
          ? legenda
          : textoComNegritoTelegram("Report Farol — detalhes nas mensagens abaixo."),
      );
      form.set(
        metodo === "sendPhoto" ? "photo" : "document",
        imagemDoDataUrl(data.imageDataUrl),
        "report-farol.jpg",
      );
      return fetch(`https://connector-gateway.lovable.dev/telegram/${metodo}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableApiKey}`,
          "X-Connection-Api-Key": telegramApiKey,
        },
        body: form,
      });
    };

    let response = await enviar("sendPhoto");
    let responseText = await response.text();
    // Imagens muito altas/estreitas são recusadas como foto; envia como arquivo sem perder qualidade.
    if (!response.ok && /PHOTO_INVALID_DIMENSIONS|IMAGE_PROCESS_FAILED/i.test(responseText)) {
      response = await enviar("sendDocument");
      responseText = await response.text();
    }
    if (!response.ok) {
      console.error(`Telegram sendPhoto failed [${response.status}]: ${responseText}`);
      throw new Error(mensagemErroTelegram(response.status, responseText));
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

    if (legenda.length > TELEGRAM_CAPTION_LIMIT) {
      for (const texto of dividirTextoTelegram(legenda)) {
        const mensagem = await fetch("https://connector-gateway.lovable.dev/telegram/sendMessage", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            "X-Connection-Api-Key": telegramApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ chat_id: chatId, text: texto, parse_mode: "HTML" }),
        });
        const respostaTexto = await mensagem.text();
        if (!mensagem.ok) {
          console.error(`Telegram sendMessage failed [${mensagem.status}]: ${respostaTexto}`);
          throw new Error(
            "A imagem foi enviada, mas o texto completo não pôde ser enviado. " +
              mensagemErroTelegram(mensagem.status, respostaTexto),
          );
        }
        const resposta = JSON.parse(respostaTexto) as { ok?: boolean };
        if (!resposta.ok)
          throw new Error("A imagem foi enviada, mas o Telegram não confirmou o texto completo.");
      }
    }
    return { ok: true };
  });
