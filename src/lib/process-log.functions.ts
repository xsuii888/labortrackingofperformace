import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ProcessLogFilial, ProcessLogRegistro } from "./process-log";

const classificacao = z.enum(["Jobcode mapping erro", "User erro", "Schedule erro"]);
const entrada = z.object({
  linha: z.number().int().positive(),
  classificacao,
  erro: z.string().min(1).max(12000),
  informacao: z.string().max(4000),
  usuario: z.string().max(500),
  codigo_filial: z.string().max(100),
});

async function exigirAdm() {
  const { exigirSessaoAdm } = await import("./adm-session.server");
  exigirSessaoAdm();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const carregarProcessLog = createServerFn({ method: "GET" }).handler(async () => {
  const client = await exigirAdm();
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("cache-control", "private, no-store");

  const registros: ProcessLogRegistro[] = [];
  for (let inicio = 0; inicio < 20000; inicio += 1000) {
    const { data, error } = await client
      .from("process_log")
      .select("id,arquivo,arquivo_hash,linha,classificacao,erro,informacao,usuario,codigo_filial,created_at")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(inicio, inicio + 999);
    if (error) throw new Error("Não foi possível carregar o Process log.");
    registros.push(...((data ?? []) as ProcessLogRegistro[]));
    if (!data || data.length < 1000) break;
  }

  const { data: mapeamentos, error: erroFiliais } = await client
    .from("process_log_filiais")
    .select("codigo,filial")
    .order("codigo");
  if (erroFiliais) throw new Error("Não foi possível carregar os códigos das filiais.");

  return { registros, mapeamentos: (mapeamentos ?? []) as ProcessLogFilial[] };
});

export const importarProcessLog = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      arquivo: z.string().min(1).max(500),
      arquivoHash: z.string().min(1).max(100),
      substituir: z.boolean(),
      registros: z.array(entrada).min(1).max(20000),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await exigirAdm();
    if (data.substituir) {
      const { error } = await client
        .from("process_log")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (error) throw new Error("Não foi possível substituir o histórico do Process log.");
    }

    const registros = data.registros.map((registro) => ({
      ...registro,
      arquivo: data.arquivo,
      arquivo_hash: data.arquivoHash,
    }));
    for (let inicio = 0; inicio < registros.length; inicio += 500) {
      const { error } = await client.from("process_log").insert(registros.slice(inicio, inicio + 500));
      if (error) throw new Error("Não foi possível salvar o Process log.");
    }

    return {
      linhas: registros.length,
      mensagem: `${registros.length} erros ${data.substituir ? "substituídos" : "adicionados ao histórico"}.`,
    };
  });

export const salvarCodigosProcessLog = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      mapeamentos: z.array(z.object({
        codigo: z.string().trim().toUpperCase().regex(/^BR_\d+$/, "Use BR_ seguido do número da filial."),
        filial: z.string().trim().min(1).max(30),
      })).min(1).max(200),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await exigirAdm();
    const { error } = await client.from("process_log_filiais").upsert(
      data.mapeamentos.map((item) => ({ ...item, updated_at: new Date().toISOString() })),
      { onConflict: "codigo" },
    );
    if (error) throw new Error("Não foi possível salvar os códigos das filiais.");
    return { quantidade: data.mapeamentos.length };
  });
