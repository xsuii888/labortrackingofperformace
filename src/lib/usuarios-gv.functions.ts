import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const carregarUsuariosGV = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ pagina: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ data }) => {
    const { exigirSessaoAdm } = await import("./adm-session.server");
    exigirSessaoAdm();
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("cache-control", "private, no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const inicio = data.pagina * 50;
    const registros = [];
    let total = 0;
    while (registros.length < 50) {
      const offset = inicio + registros.length;
      const resultado = await supabaseAdmin.from("usuarios_gv")
        .select("id,number,dia,nome,email", { count: "exact" })
        .order("dia", { ascending: false }).order("id", { ascending: false })
        .range(offset, inicio + 49);
      if (resultado.error) throw new Error("Não foi possível carregar Usuarios GV.");
      total = resultado.count ?? 0;
      const linhas = resultado.data ?? [];
      registros.push(...linhas);
      if (!linhas.length || inicio + registros.length >= total) break;
    }
    return { registros, total };
  });

export const importarUsuariosGV = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ registros: z.array(z.object({
    number: z.string().trim().min(1).max(200),
    dia: z.string().date(), nome: z.string().trim().min(1).max(500), email: z.string().trim().min(1).max(500),
  })).min(1).max(20000) }).parse(input))
  .handler(async ({ data }) => {
    const { exigirSessaoAdm } = await import("./adm-session.server");
    exigirSessaoAdm();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    for (let inicio = 0; inicio < data.registros.length; inicio += 500) {
      const { error } = await supabaseAdmin.from("usuarios_gv").upsert(data.registros.slice(inicio, inicio + 500), {
        onConflict: "number,dia,nome,email", ignoreDuplicates: true,
      });
      if (error) throw new Error("A importação não foi concluída. Tente novamente; linhas idênticas não serão duplicadas.");
    }
    return { mensagem: "Usuarios GV importados. Linhas idênticas já salvas foram preservadas sem duplicar." };
  });