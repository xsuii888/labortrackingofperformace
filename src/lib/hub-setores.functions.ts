import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SETORES_HUB, TURNOS_HUB, chaveSetorHub, type HubSetor } from "./hub-setores";

export const carregarSetoresHubAdm = createServerFn({ method: "GET" }).handler(async () => {
  const { exigirSessaoAdm } = await import("./adm-session.server");
  await exigirSessaoAdm();
  const { buscarTodos } = await import("./dados.server");
  const { ehHubLr, normalizaTurno } = await import("./farol");
  const [cadastros, configuracao] = await Promise.all([
    buscarTodos<{ gestor: string; filial: string; turno: string }>("abs_head_count", "gestor,filial,turno"),
    buscarTodos<HubSetor>("hub_setores", "gestor,turno,setor"),
  ]);
  const gestores = new Map<string, { gestor: string; turno: string; filial: string }>();
  for (const c of cadastros.filter((c) => ehHubLr(c.filial) && c.gestor.trim())) {
    const turno = normalizaTurno(c.turno, c.filial);
    if (!TURNOS_HUB.some((t) => t === turno)) continue;
    gestores.set(chaveSetorHub(c.gestor, turno), { ...c, turno });
  }
  return { gestores: [...gestores.values()].sort((a, b) => a.turno.localeCompare(b.turno) || a.gestor.localeCompare(b.gestor)), configuracao };
});

export const salvarSetoresHubAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ configuracao: z.array(z.object({
    gestor: z.string().trim().min(1).max(300).transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
    turno: z.enum(TURNOS_HUB), setor: z.union([z.enum(SETORES_HUB), z.literal("")]),
  })).min(1).max(500) }).parse(input))
  .handler(async ({ data }) => {
    const { exigirSessaoAdm } = await import("./adm-session.server");
    await exigirSessaoAdm();
    if (new Set(data.configuracao.map((c) => chaveSetorHub(c.gestor, c.turno))).size !== data.configuracao.length)
      throw new Error("Informe apenas um setor por gestor e turno.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("hub_setores").upsert(data.configuracao, { onConflict: "gestor,turno" });
    if (error) throw new Error("Não foi possível salvar os setores HUB.");
    return { quantidade: data.configuracao.length };
  });