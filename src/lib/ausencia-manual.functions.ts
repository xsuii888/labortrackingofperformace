import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { chaveNome } from "@/lib/import-utils";

export type ColaboradorAusencia = {
  registro: string;
  nome: string;
  cargo: string;
  gestor: string;
  turno: string;
  filial: string;
};

const ausenciaSchema = z.object({
  registro: z.string().trim().min(1, "Selecione um colaborador").max(100),
  dia: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida")
    .refine((valor) => !Number.isNaN(new Date(`${valor}T00:00:00`).getTime()), "Informe uma data válida"),
  motivo: z.string().trim().min(1, "Informe o motivo da ausência").max(300, "O motivo deve ter até 300 caracteres"),
});

async function exigirAdmin(
  supabase: Parameters<Parameters<typeof requireSupabaseAuth.options.server>[0]>[0] extends never
    ? never
    : any,
  userId: string,
) {
  const { data: admin, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error || !admin) throw new Error("Acesso restrito aos administradores");
}

export const listarColaboradoresAusencia = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ColaboradorAusencia[]> => {
    await exigirAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("abs_head_count")
      .select("registro,nome,cargo,gestor,turno,filial")
      .order("nome", { ascending: true })
      .limit(20000);
    if (error) throw new Error(error.message);
    return (data ?? []) as ColaboradorAusencia[];
  });

export const salvarAusenciaManual = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ausenciaSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);

    const { data: colaborador, error: erroColaborador } = await context.supabase
      .from("abs_head_count")
      .select("registro,nome,cargo,gestor,turno,filial")
      .eq("registro", data.registro)
      .maybeSingle();
    if (erroColaborador) throw new Error(erroColaborador.message);
    if (!colaborador) throw new Error("Colaborador não encontrado na base ABS Head Count");

    const registro = {
      registro: colaborador.registro,
      nome: colaborador.nome,
      nome_norm: chaveNome(colaborador.nome),
      cargo: colaborador.cargo,
      gestor: colaborador.gestor,
      motivo: data.motivo,
      turno: colaborador.turno,
      filial: colaborador.filial,
      dia: data.dia,
    };

    const { data: existente, error: erroBusca } = await context.supabase
      .from("abs_ausencia")
      .select("id")
      .eq("registro", data.registro)
      .eq("dia", data.dia)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (erroBusca) throw new Error(erroBusca.message);

    const consulta = existente
      ? context.supabase.from("abs_ausencia").update(registro).eq("id", existente.id)
      : context.supabase.from("abs_ausencia").insert(registro);
    const { error } = await consulta;
    if (error) throw new Error(error.message);

    return { atualizado: Boolean(existente), nome: colaborador.nome };
  });