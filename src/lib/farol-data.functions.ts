import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { exigirSessaoSite } from "./site-session.server";
import { buscarTodos, clienteDados } from "./dados.server";

const dataSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const carregarDatasFarol = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoSite();
  const client = await clienteDados();
  const dias: string[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 400; i++) {
    let consulta = client.from("report_summary").select("dia").order("dia", { ascending: false }).limit(1);
    if (cursor) consulta = consulta.lt("dia", cursor);
    const { data, error } = await consulta;
    if (error) throw new Error(error.message);
    const dia = (data as { dia: string }[] | null)?.[0]?.dia;
    if (!dia) break;
    dias.push(dia);
    cursor = dia;
  }
  return dias;
});

export const carregarUltimaAtualizacaoFarol = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoSite();
  const client = await clienteDados();
  const { data, error } = await client
    .from("report_summary")
    .select("created_at")
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  return (data as { created_at: string }[] | null)?.[0]?.created_at ?? null;
});

export const carregarDadosFarol = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ dias: z.array(dataSchema).max(400) }).parse(input),
  )
  .handler(async ({ data }) => {
    await exigirSessaoSite();
    const client = await clienteDados();
    const [hcTodos, users, primeiros, historico, vigencias, setoresHub] = await Promise.all([
      buscarTodos(
        "abs_head_count",
        "registro,nome,nome_norm,gestor,filial,cargo,turno,escala,usuario,user_norm,status",
      ),
      buscarTodos("user_maintenance", "usuario,user_norm,registro,gestor,status"),
      (async () => {
        const out: { usuario: string; dia: string }[] = [];
        for (let inicio = 0; ; inicio += 1000) {
          const { data: linhas, error } = await client
            .rpc("primeiro_lancamento_por_usuario")
            .range(inicio, inicio + 999);
          if (error) throw new Error(error.message);
          out.push(...((linhas ?? []) as { usuario: string; dia: string }[]));
          if (!linhas || linhas.length < 1000) break;
        }
        return out;
      })(),
      buscarTodos<{ usuario: string; registro: string }>("usuario_historico", "usuario,registro"),
      buscarTodos("usuario_vigencia", "registro,usuario,inicio"),
      buscarTodos<{ gestor: string; turno: string; setor: string }>("hub_setores", "gestor,turno,setor"),
    ]);

    const porDia = await Promise.all(
      data.dias.map(async (dia) => {
        const [lanc, aus, abonos] = await Promise.all([
          buscarTodos(
            "report_summary",
            "dia,usuario,user_norm,lancamento,tempo_sem_lunch_seg,tempo_com_lunch_seg,var,units,unit_desc",
            { campo: "dia", valor: dia },
          ),
          buscarTodos("abs_ausencia", "dia,registro,nome_norm,motivo", { campo: "dia", valor: dia }),
          buscarTodos<{ registro: string; atividade: string }>("abonos", "registro,atividade", { campo: "dia", valor: dia }),
        ]);
        return { dia, lanc, aus, abonos };
      }),
    );
    return { hcTodos, users, primeiros, historico, vigencias, setoresHub, porDia };
  });

export const carregarCulturaDados = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ base: z.enum(["PD", "PC"]) }).parse(input))
  .handler(async ({ data }) => {
    await exigirSessaoSite();
    return buscarTodos(
      "cultura_base",
      "base,operacao,filial,dia,usuario_lms,user_norm,semana_dados,valido,completed_on,completed_by,gestor,dados",
      { campo: "base", valor: data.base },
    );
  });

export const carregarHeadCountCultura = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoSite();
  return buscarTodos("abs_head_count", "nome_norm,gestor,turno,filial");
});

export const carregarDadosComparacao = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ dia: dataSchema.nullable() }).parse(input))
  .handler(async ({ data }) => {
    await exigirSessaoSite();
    const filtro = data.dia ? { campo: "dia", valor: data.dia } : undefined;
    const [hc, um, rs, aus] = await Promise.all([
      buscarTodos("abs_head_count", "registro,nome,gestor,filial,cargo,turno"),
      buscarTodos("user_maintenance", "usuario,registro,nome,gestor,status"),
      buscarTodos("report_summary", "dia,usuario,lancamento", filtro),
      buscarTodos("abs_ausencia", "dia,registro,motivo", filtro),
    ]);
    return { hc, um, rs, aus };
  });

export const carregarTiposJob = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoSite();
  return buscarTodos<{ job: string; tipo: string; categoria: string }>("job_type", "job,tipo,categoria");
});

export const carregarRegistrosRemovidos = createServerFn({ method: "GET" }).handler(async () => {
  await exigirSessaoSite();
  return buscarTodos<{ registro: string }>("colaboradores_removidos", "registro");
});
