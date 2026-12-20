import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { exigirSessaoAdm } from "./adm-session.server";

async function clienteAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const criarTopico = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z.object({ parent_id: z.string().uuid().nullable(), titulo: z.string().trim().min(1).max(200), resposta: z.string().trim().max(5000) }).parse(i),
  )
  .handler(async ({ data }) => {
    await exigirSessaoAdm();
    const { error } = await (await clienteAdmin()).from("topicos").insert(data);
    if (error) throw new Error("Não foi possível salvar.");
    return { ok: true };
  });

export const excluirTopico = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data }) => {
    await exigirSessaoAdm();
    const { error } = await (await clienteAdmin()).from("topicos").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir.");
    return { ok: true };
  });
