import { createFileRoute } from "@tanstack/react-router";
import { textoComNegritoTelegram } from "@/lib/telegram-text";

/** Verificação temporária: o negrito chega ao Telegram? Removida logo após o teste. */
export const Route = createFileRoute("/api/public/telegram-negrito-teste")({
  server: {
    handlers: {
      POST: async () => {
        const lovableApiKey = process.env["LOVABLE_API_KEY"];
        const telegramApiKey = process.env["TELEGRAM_API_KEY"];
        const chatId = process.env["TELEGRAM_CHAT_ID"];
        if (!lovableApiKey || !telegramApiKey || !chatId) {
          return Response.json({ erro: "credenciais ausentes" });
        }
        const texto = textoComNegritoTelegram(
          [
            "TESTE DE NEGRITO (Farol)",
            "",
            "Aderência:",
            "ISTART: 67%",
            "",
            "LOGADOS ESPERADOS: 3",
            "LOGADOS: 2",
            "TEMPO SAUDÁVEL: 1",
            "PENDENTES: 1",
          ].join("\n"),
        );
        const resposta = await fetch("https://connector-gateway.lovable.dev/telegram/sendMessage", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            "X-Connection-Api-Key": telegramApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: texto,
            parse_mode: "HTML",
          }),
        });
        const corpo = await resposta.text();
        let formatado = "";
        try {
          const json = JSON.parse(corpo) as {
            ok?: boolean;
            description?: string;
            result?: { message_id?: number; entities?: { type?: string }[] };
          };
          formatado = JSON.stringify({
            ok: json.ok,
            description: json.description,
            message_id: json.result?.message_id,
            tipos_de_formato: (json.result?.entities ?? []).map((e) => e.type),
          });
        } catch {
          formatado = corpo.slice(0, 300);
        }
        return Response.json({ status: resposta.status, formatado });
      },
    },
  },
});
