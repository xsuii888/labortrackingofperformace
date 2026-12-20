import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { exigirSessaoAdm, sessaoAdmValida } from "./adm-session.server";
import { clienteAutenticacao, definirSessaoSite, exigirContaSite, limparSessaoSite } from "./site-session.server";

const emailSchema = z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(254);
export type SolicitacaoAcesso = { email: string; status: "pendente" | "aprovado" | "recusado";
  created_at: string; nivel: "admin" | "user" };
async function clienteAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const solicitarAcesso = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: emailSchema }).parse(input))
  .handler(async ({ data }) => {
    const admin = await clienteAdmin();
    const { data: existente, error } = await admin.from("access_requests").select("status").eq("email", data.email).maybeSingle();
    if (error) throw new Error("Não foi possível consultar o acesso.");
    if (existente) return { status: existente.status as "aprovado" | "pendente" | "recusado" };
    const insert = await admin.from("access_requests").insert({ email: data.email, status: "pendente" });
    if (insert.error) throw new Error("Não foi possível registrar a solicitação.");
    return { status: "pendente" as const };
  });

export const entrarSite = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: emailSchema, senha: z.string().min(1).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const client = clienteAutenticacao();
    const resultado = await client.auth.signInWithPassword({ email: data.email, password: data.senha });
    if (resultado.error || !resultado.data.session || !resultado.data.user.email_confirmed_at)
      throw new Error("Não foi possível entrar. Confira e-mail e senha e confirme seu e-mail; se ainda não tem senha, use Criar senha.");
    const admin = await clienteAdmin();
    const { data: acesso, error } = await admin.from("access_requests").select("status").eq("email", resultado.data.user.email!.toLowerCase()).maybeSingle();
    if (error || acesso?.status !== "aprovado") throw new Error("Sua conta ainda não tem acesso aprovado. Solicite o acesso ou aguarde a aprovação.");
    await definirSessaoSite(resultado.data.session.access_token, resultado.data.session.refresh_token);
    return { ok: true };
  });

export const validarAcesso = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { user } = await exigirContaSite();
    return { status: "aprovado" as const, email: user.email!, userId: user.id, isAdmin: await sessaoAdmValida() };
  } catch { return { status: "sem_sessao" as const, email: null, userId: null, isAdmin: false }; }
});

/** Conclui a confirmação de e-mail sem confiar em identidade enviada pelo navegador. */
export const conectarSessaoConfirmada = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ accessToken: z.string().min(1).max(12000), refreshToken: z.string().min(1).max(12000) }).parse(input))
  .handler(async ({ data }) => {
    const { data: conta, error } = await clienteAutenticacao().auth.getUser(data.accessToken);
    if (error || !conta.user?.email || !conta.user.email_confirmed_at) throw new Error("Confirme seu e-mail antes de entrar.");
    const admin = await clienteAdmin();
    const { data: acesso } = await admin.from("access_requests").select("status").eq("email", conta.user.email.toLowerCase()).maybeSingle();
    if (acesso?.status !== "aprovado") throw new Error("Sua conta ainda não tem acesso aprovado.");
    await definirSessaoSite(data.accessToken, data.refreshToken);
    return { ok: true };
  });

export const verificarSessaoAdm = createServerFn({ method: "GET" }).handler(async () => ({ autorizado: await sessaoAdmValida() }));
export const sairAdm = createServerFn({ method: "POST" }).handler(async () => { await limparSessaoSite(); return { ok: true }; });

export const listarSolicitacoesAcesso = createServerFn({ method: "GET" }).handler(async (): Promise<SolicitacaoAcesso[]> => {
  await exigirSessaoAdm();
  const { buscarTodos } = await import("./dados.server");
  const [solicitacoes, niveis] = await Promise.all([
    buscarTodos<{ email: string; status: SolicitacaoAcesso["status"]; created_at: string }>("access_requests", "email,status,created_at"),
    buscarTodos<{ email: string; role: "admin" | "user" }>("access_levels", "email,role"),
  ]);
  const map = new Map(niveis.map((n) => [n.email, n.role]));
  return solicitacoes.map((s) => ({ ...s, nivel: map.get(s.email) ?? "user" })).sort((a,b) => a.email.localeCompare(b.email));
});

export const decidirSolicitacaoAcesso = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: emailSchema, decisao: z.enum(["aprovar", "recusar", "remover"]), nivel: z.enum(["admin","user"]).default("user") }).parse(input))
  .handler(async ({ data }) => {
    const user = await exigirSessaoAdm();
    if (data.email === user.email?.toLowerCase() && (data.decisao !== "aprovar" || data.nivel !== "admin"))
      throw new Error("Use outra conta ADM para alterar seu próprio acesso administrativo.");
    const admin = await clienteAdmin();
    const aprovado = data.decisao === "aprovar";
    // Rebaixar primeiro retira ADM imediatamente; elevar antes da aprovação não libera contas pendentes.
    const nivel = await admin.from("access_levels").upsert({ email: data.email, role: aprovado ? data.nivel : "user" });
    if (nivel.error) throw new Error("Não foi possível definir o nível de acesso.");
    const { error } = await admin.from("access_requests").update({ status: aprovado ? "aprovado" : "recusado",
      aprovado_em: aprovado ? new Date().toISOString() : null, recusado_em: aprovado ? null : new Date().toISOString() }).eq("email", data.email);
    if (error) throw new Error("Não foi possível atualizar o acesso.");
    return { ok: true, aprovado };
  });
