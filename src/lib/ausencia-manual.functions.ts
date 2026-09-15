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
    .refine((valor) => {
      const [ano, mes, dia] = valor.split("-").map(Number);
      if (!ano || !mes || !dia) return false;
      const data = new Date(Date.UTC(ano, mes - 1, dia));
      return (
        data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia
      );
    }, "Informe uma data válida"),
  motivo: z
    .string()
    .trim()
    .min(1, "Informe o motivo da ausência")
    .max(300, "O motivo deve ter até 300 caracteres"),
});

export const listarColaboradoresAusencia = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ColaboradorAusencia[]> => {
    const { data: admin, error: erroPapel } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (erroPapel || !admin) throw new Error("Acesso restrito aos administradores");
    const { data, error } = await context.supabase
      .from("abs_head_count")
      .select("registro,nome,cargo,gestor,turno,filial")
      .order("nome", { ascending: true })
      .limit(20000);
    if (error) throw new Error(error.message);
    const unicos = new Map<string, ColaboradorAusencia>();
    for (const colaborador of (data ?? []) as ColaboradorAusencia[]) {
      if (colaborador.registro && !unicos.has(colaborador.registro))
        unicos.set(colaborador.registro, colaborador);
    }
    return [...unicos.values()];
  });

export const salvarAusenciaManual = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ausenciaSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error: erroPapel } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (erroPapel || !admin) throw new Error("Acesso restrito aos administradores");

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
      ? context.supabase
          .from("abs_ausencia")
          .update(registro)
          .eq("registro", data.registro)
          .eq("dia", data.dia)
      : context.supabase.from("abs_ausencia").insert(registro);
    const { error } = await consulta;
    if (error) throw new Error(error.message);

    return { atualizado: Boolean(existente), nome: colaborador.nome };
  });
