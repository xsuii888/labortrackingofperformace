import { exigirContaSite } from "./site-session.server";
import { admPermitido } from "./acesso-regras";

/** Autoriza cada ação pela conta confirmada e pelo papel atual no servidor. */
export async function exigirSessaoAdm() {
  const { user, client } = await exigirContaSite();
  const { data, error } = await client.from("user_roles").select("role")
    .eq("user_id", user.id).eq("role", "admin");
  if (error || !admPermitido("aprovado", !!user.email_confirmed_at, (data ?? []).map((r) => r.role))) throw new Error("Sua conta não possui acesso ADM aprovado.");
  return user;
}

export async function sessaoAdmValida() {
  try { await exigirSessaoAdm(); return true; } catch { return false; }
}
