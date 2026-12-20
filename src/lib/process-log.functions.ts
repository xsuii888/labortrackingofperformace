import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ProcessLogFilial, ProcessLogRegistro } from "./process-log";

const classificacao = z.enum(["Jobcode mapping erro", "User erro", "Schedule erro"]);
const entrada = z.object({
  linha: z.number().int().positive(),
  dia: z.string().date().nullable().default(null),
  classificacao,
  erro: z.string().min(1).max(12000),
  informacao: z.string().max(4000),
  usuario: z.string().max(500),
  codigo_filial: z.string().max(100),
});

async function exigirAdm() {
  const { exigirSessaoAdm } = await import("./adm-session.server");
  await exigirSessaoAdm();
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
      .select("id,arquivo,arquivo_hash,linha,dia,classificacao,erro,informacao,usuario,codigo_filial,created_at")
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
      registros: z.array(entrada).min(1).max(20000),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await exigirAdm();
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
      mensagem: `${registros.length} erros adicionados ao histórico.`,
    };
  });

export const salvarCodigosProcessLog = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      mapeamentos: z.array(z.object({
        filial: z.string().trim().min(1).max(30),
        codigo: z.string().trim().toUpperCase().max(40)
          .regex(/^([A-Z0-9][A-Z0-9_]*)?$/, "WHS ID aceita letras, números e _ (entre os números ou no final)."),
      })).min(1).max(200),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await exigirAdm();
    const codigos = data.mapeamentos.map((m) => m.codigo).filter(Boolean);
    if (new Set(codigos).size !== codigos.length) throw new Error("O mesmo WHS ID foi informado para mais de uma filial.");
    const filiais = data.mapeamentos.map((m) => m.filial);
    const del = await client.from("process_log_filiais").delete().in("filial", filiais);
    if (del.error) throw new Error("Não foi possível salvar os WHS IDs.");
    if (codigos.length) {
      const del2 = await client.from("process_log_filiais").delete().in("codigo", codigos);
      if (del2.error) throw new Error("Não foi possível salvar os WHS IDs.");
      const { error } = await client.from("process_log_filiais").insert(
        data.mapeamentos.filter((m) => m.codigo).map((m) => ({ ...m, updated_at: new Date().toISOString() })),
      );
      if (error) throw new Error("Não foi possível salvar os WHS IDs.");
    }
    return { quantidade: data.mapeamentos.length };
  });
