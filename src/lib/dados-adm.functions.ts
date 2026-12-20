import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { exigirSessaoAdm } from "./adm-session.server";
import { buscarTodos, clienteDados } from "./dados.server";

const dataSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const tabelaImportacao = z.enum([
  "user_maintenance",
  "report_summary",
  "abs_head_count",
  "abs_ausencia",
  "cultura_base",
  "job_type",
]);

async function administrador() {
  await exigirSessaoAdm();
  return clienteDados();
}

export const salvarTiposJob = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      registros: z.array(z.object({
        job: z.string().trim().min(1).max(200),
        tipo: z.enum(["DIRETO", "INDIRETO"]),
        categoria: z.string().trim().max(200),
      })).max(20000),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    if (data.registros.length) {
      const { error } = await client.from("job_type").upsert(data.registros, { onConflict: "job" });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const alternarAbonoAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      dia: dataSchema,
      registro: z.string().trim().min(1).max(100),
      atividade: z.enum(["ISTART", "PAUSA", "LUNCH", "IEND"]),
      abonado: z.boolean(),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    const consulta = data.abonado
      ? client.from("abonos").delete().eq("dia", data.dia).eq("registro", data.registro).eq("atividade", data.atividade)
      : client.from("abonos").insert({ dia: data.dia, registro: data.registro, atividade: data.atividade });
    const { error } = await consulta;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listarHeadCountDesligados = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoAdm();
  return buscarTodos("abs_head_count", "registro,nome,filial,cargo,status");
});

export const listarRemovidosAdm = createServerFn({ method: "GET" }).handler(async () => {
  const client = await administrador();
  const { data, error } = await client
    .from("colaboradores_removidos")
    .select("id,registro,nome,filial,cargo,motivo,removido_email,created_at")
    .order("created_at", { ascending: false })
    .limit(20000);
  if (error) throw new Error(error.message);
  return data ?? [];
});

const itemRemovido = z.object({
  registro: z.string().trim().min(1).max(100),
  nome: z.string().max(300),
  filial: z.string().max(100),
  cargo: z.string().max(200),
});

export const desligarColaboradoresAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ itens: z.array(itemRemovido).max(5000) }).parse(input))
  .handler(async ({ data }) => {
    const client = await administrador();
    if (data.itens.length) {
      const { error } = await client.from("colaboradores_removidos").upsert(
        data.itens.map((item) => ({ ...item, motivo: "Desligado" })),
        { onConflict: "registro" },
      );
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const removerColaboradoresAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      itens: z.array(itemRemovido).max(5000),
      quem: z.object({
        id: z.string().uuid().nullable(),
        email: z.string().email().nullable(),
      }),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    if (data.itens.length) {
      const { error } = await client.from("colaboradores_removidos").upsert(
        data.itens.map((item) => ({
          ...item,
          motivo: "Removido pelo administrador",
          removido_por: data.quem.id,
          removido_email: data.quem.email ?? "",
        })),
        { onConflict: "registro" },
      );
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const restaurarColaboradorAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ registro: z.string().trim().min(1).max(100) }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    const { error } = await client.from("colaboradores_removidos").delete().eq("registro", data.registro);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const gravarLoteAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      tabela: tabelaImportacao,
      linhas: z.array(z.record(z.string(), z.unknown())).max(500),
      onConflict: z.enum(["usuario", "registro", "job"]).nullable(),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const esperado: Record<string, string | null> = {
      user_maintenance: "usuario",
      report_summary: null,
      abs_head_count: "registro",
      abs_ausencia: null,
      cultura_base: null,
      job_type: "job",
    };
    if (data.onConflict !== esperado[data.tabela]) throw new Error("Gravação não permitida para esta base.");
    const client = await administrador();
    if (data.linhas.length) {
      const consulta = data.onConflict
        ? client.from(data.tabela).upsert(data.linhas, { onConflict: data.onConflict })
        : client.from(data.tabela).insert(data.linhas);
      const { error } = await consulta;
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const excluirDadosAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      tabela: tabelaImportacao,
      modo: z.enum(["todos", "dias", "base"]),
      dias: z.array(dataSchema).max(400).optional(),
      base: z.enum(["PD", "PC"]).optional(),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    let consulta;
    if (data.tabela === "user_maintenance" && data.modo === "todos") {
      consulta = client.from(data.tabela).delete().neq("usuario", "___nunca___");
    } else if (data.tabela === "abs_head_count" && data.modo === "todos") {
      consulta = client.from(data.tabela).delete().neq("registro", "___nunca___");
    } else if (data.tabela === "job_type" && data.modo === "todos") {
      consulta = client.from(data.tabela).delete().neq("job", "");
    } else if ((data.tabela === "report_summary" || data.tabela === "abs_ausencia") && data.modo === "dias" && data.dias?.length) {
      consulta = client.from(data.tabela).delete().in("dia", data.dias);
    } else if (data.tabela === "cultura_base" && data.base) {
      consulta = client.from(data.tabela).delete().eq("base", data.base);
      if (data.modo === "dias" && data.dias?.length) consulta = consulta.in("dia", data.dias);
    } else {
      throw new Error("Exclusão não permitida para esta base.");
    }
    const { error } = await consulta;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const lerVinculosUsuariosAdm = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoAdm();
  const [users, hc] = await Promise.all([
    buscarTodos("user_maintenance", "usuario,user_norm"),
    buscarTodos("abs_head_count", "registro,nome_norm,usuario"),
  ]);
  return { users, hc };
});

export const listarCategoriasJobAdm = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoAdm();
  return buscarTodos<{ job: string; categoria: string }>("job_type", "job,categoria");
});

export const registrarImportacaoAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      base: z.string().trim().min(1).max(100),
      arquivo: z.string().max(500),
      arquivo_hash: z.string().max(200),
      aba: z.string().max(200),
      linhas: z.number().int().nonnegative(),
      status: z.string().trim().min(1).max(50),
      mensagem: z.string().max(2000),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    const { error } = await client.from("importacoes_adm").insert(data);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const ultimasImportacoesAdm = createServerFn({ method: "GET" }).handler(async () => {
  const client = await administrador();
  const { data, error } = await client
    .from("importacoes_adm")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const jaImportadoAdm = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ base: z.string().trim().min(1).max(100), hash: z.string().max(200) }).parse(input),
  )
  .handler(async ({ data }) => {
    const client = await administrador();
    const { data: linhas, error } = await client
      .from("importacoes_adm")
      .select("id,arquivo,created_at")
      .eq("base", data.base)
      .eq("arquivo_hash", data.hash)
      .eq("status", "sucesso")
      .limit(1);
    if (error) throw new Error(error.message);
    return linhas?.[0] ?? null;
  });
