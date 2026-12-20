import { supabase } from "@/integrations/supabase/client";
import { carregarRegistrosRemovidos } from "@/lib/farol-data.functions";
import {
  listarRemovidosAdm,
  removerColaboradoresAdm,
  restaurarColaboradorAdm,
} from "@/lib/dados-adm.functions";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = supabase as any;

export type PerfilAcesso = {
  id: string;
  email: string;
  nome: string;
  status_acesso: "pendente" | "aprovado" | "recusado";
  senha_definida: boolean;
  created_at: string;
  papel: "admin" | "leitura";
};

export const ADMINS_MASTER = ["isaac.silva@dhl.com", "vinicius.alves@dhl.com"];

export async function listarPerfis(): Promise<PerfilAcesso[]> {
  const [{ data: perfis, error }, { data: papeis }] = await Promise.all([
    client
      .from("profiles")
      .select("id,email,nome,status_acesso,senha_definida,created_at")
      .order("created_at", { ascending: false }),
    client.from("user_roles").select("user_id,role"),
  ]);
  if (error) throw new Error(error.message);
  const admins = new Set(
    ((papeis ?? []) as { user_id: string; role: string }[])
      .filter((p) => p.role === "admin")
      .map((p) => p.user_id),
  );
  return ((perfis ?? []) as Omit<PerfilAcesso, "papel">[]).map((p) => ({
    ...p,
    papel: admins.has(p.id) ? "admin" : "leitura",
  }));
}

/** Aprova o acesso e define se a conta é administradora ou somente leitura. */
export async function definirAcesso(
  userId: string,
  papel: "admin" | "leitura",
  aprovadoPor: string | null,
) {
  const { error } = await client
    .from("profiles")
    .update({ status_acesso: "aprovado", aprovado_por: aprovadoPor, aprovado_em: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw new Error(error.message);

  if (papel === "admin") {
    const { error: e2 } = await client
      .from("user_roles")
      .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });
    if (e2) throw new Error(e2.message);
  } else {
    const { error: e2 } = await client
      .from("user_roles")
      .delete()
      .eq("user_id", userId)
      .eq("role", "admin");
    if (e2) throw new Error(e2.message);
  }
}

export async function recusarAcesso(userId: string) {
  const { error } = await client
    .from("profiles")
    .update({ status_acesso: "recusado" })
    .eq("id", userId);
  if (error) throw new Error(error.message);
  await client.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
}

export type ColabRemovido = {
  id: string;
  registro: string;
  nome: string;
  filial: string;
  cargo: string;
  motivo: string;
  removido_email: string;
  created_at: string;
};

export async function listarRemovidos(): Promise<ColabRemovido[]> {
  return (await listarRemovidosAdm()) as ColabRemovido[];
}

export async function removerColaboradores(
  itens: { registro: string; nome: string; filial: string; cargo: string }[],
  quem: { id: string | null; email: string | null },
) {
  await removerColaboradoresAdm({ data: { itens, quem } });
}

export async function restaurarColaborador(registro: string) {
  await restaurarColaboradorAdm({ data: { registro } });
}

/** Registros removidos, usados para esconder colaboradores do Farol. */
export async function registrosRemovidos(): Promise<string[]> {
  const data = await carregarRegistrosRemovidos();
  return data.map((r) => r.registro.toUpperCase().replace(/[^A-Z0-9]/g, ""));
}
