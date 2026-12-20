import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { cupSchema } from "./oms-cup";

export const readCup = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("Não foi possível conectar à copa.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await client.from("oms_cup").select("payload,version").eq("id", "main").single();
  if (error || !data) throw new Error("Não foi possível carregar a copa.");
  return { cup: cupSchema.parse(data.payload), version: data.version };
});

export const saveCup = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ cup: cupSchema, version: z.number().int().positive() }).parse(input))
  .handler(async ({ data }) => {
    const { exigirSessaoAdm } = await import("./adm-session.server");
    await exigirSessaoAdm();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await supabaseAdmin.from("oms_cup")
      .update({ payload: data.cup, version: data.version + 1, updated_at: new Date().toISOString() })
      .eq("id", "main").eq("version", data.version).select("version").maybeSingle();
    if (error) throw new Error("Não foi possível salvar a copa.");
    if (!updated) throw new Error("A copa foi alterada por outra pessoa. Cancele e atualize antes de editar novamente.");
    return { cup: data.cup, version: updated.version };
  });