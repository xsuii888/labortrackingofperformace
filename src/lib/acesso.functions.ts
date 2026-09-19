import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Contas que entram sem senha e nascem administradoras. */
export const ADMINS_MASTER = ["isaac.silva@dhl.com", "vinicius.alves@dhl.com"];

type Resultado = { ok: boolean; erro?: string; senha?: string };

export type SolicitacaoAcesso = {
  id: string;
  email: string;
  nome: string;
  status_acesso: "pendente" | "aprovado" | "recusado";
  created_at: string;
};

async function garantirAdmin(
  consultar: () => PromiseLike<{
    data: { role: string }[] | null;
    error: { message: string } | null;
  }>,
) {
  const { data, error } = await consultar();
  if (error || !data?.some((papel) => papel.role === "admin")) {
    throw new Error("Acesso restrito a administradores.");
  }
}

/** Registra um pedido pendente usando apenas o e-mail. */
export const solicitarAcesso = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string }) => data)
  .handler(async ({ data }) => {
    const email = (data.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, erro: "Informe um e-mail válido." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existente } = await supabaseAdmin
      .from("profiles")
      .select("status_acesso")
      .eq("email", email)
      .maybeSingle();

    if (existente) {
      const status = existente.status_acesso;
      if (status === "aprovado") return { ok: false, erro: "Este e-mail já possui acesso." };
      if (status === "pendente")
        return { ok: true, mensagem: "Solicitação já está aguardando aprovação." };
      return { ok: false, erro: "Esta solicitação foi recusada. Fale com um administrador." };
    }

    const senhaTemporaria = `Dhl!${crypto.randomUUID()}9a`;
    const { data: criada, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: senhaTemporaria,
      email_confirm: true,
    });
    if (error || !criada.user) {
      if (error?.message.toLowerCase().includes("already")) {
        return { ok: true, mensagem: "Solicitação já está aguardando aprovação." };
      }
      return { ok: false, erro: "Não foi possível registrar a solicitação." };
    }

    await supabaseAdmin
      .from("profiles")
      .update({ status_acesso: "pendente", senha_definida: false })
      .eq("id", criada.user.id);

    return { ok: true, mensagem: "Solicitação enviada. Aguarde a aprovação de um administrador." };
  });

export const listarSolicitacoesAcesso = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SolicitacaoAcesso[]> => {
    await garantirAdmin(() =>
      context.supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", context.userId)
        .eq("role", "admin"),
    );
    const { data, error } = await context.supabase
      .from("profiles")
      .select("id,email,nome,status_acesso,created_at")
      .eq("status_acesso", "pendente")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as SolicitacaoAcesso[];
  });

export const decidirSolicitacaoAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; decisao: "leitura" | "admin" | "recusar" }) => data)
  .handler(async ({ data, context }) => {
    await garantirAdmin(() =>
      context.supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", context.userId)
        .eq("role", "admin"),
    );

    const { data: perfil, error: perfilError } = await context.supabase
      .from("profiles")
      .select("email")
      .eq("id", data.userId)
      .single();
    if (perfilError || !perfil) throw new Error("Solicitação não encontrada.");

    if (data.decisao === "recusar") {
      const { error } = await context.supabase
        .from("profiles")
        .update({ status_acesso: "recusado" })
        .eq("id", data.userId);
      if (error) throw new Error(error.message);
      await context.supabase
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", "admin");
      return { ok: true, email: perfil.email, aprovado: false };
    }

    if (data.decisao === "admin") {
      const { error } = await context.supabase
        .from("user_roles")
        .upsert({ user_id: data.userId, role: "admin" }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await context.supabase
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", "admin");
      if (error) throw new Error(error.message);
    }

    const { error } = await context.supabase
      .from("profiles")
      .update({
        status_acesso: "aprovado",
        senha_definida: false,
        aprovado_por: context.userId,
        aprovado_em: new Date().toISOString(),
      })
      .eq("id", data.userId);
    if (error) throw new Error(error.message);

    return { ok: true, email: perfil.email, aprovado: true };
  });

/**
 * Entrada sem senha das duas contas master. Gera uma senha temporária de uso
 * único para a sessão; logo depois o usuário define a senha definitiva.
 */
export const entrarSemSenha = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string }) => data)
  .handler(async ({ data }): Promise<Resultado> => {
    const email = (data.email ?? "").trim().toLowerCase();
    if (!ADMINS_MASTER.includes(email))
      return { ok: false, erro: "Este e-mail precisa de senha para entrar." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const senha = `Dhl!${crypto.randomUUID()}`;

    const { data: perfil } = await supabaseAdmin
      .from("profiles")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .select("id,senha_definida" as any)
      .eq("email", email)
      .maybeSingle();

    if (!perfil) {
      const { data: criado, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: senha,
        email_confirm: true,
      });
      if (error || !criado.user)
        return { ok: false, erro: error?.message ?? "Falha ao criar conta" };
      await supabaseAdmin
        .from("profiles")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .update({ senha_definida: false, status_acesso: "aprovado" } as any)
        .eq("id", criado.user.id);
      return { ok: true, senha };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const p = perfil as any;
    if (p.senha_definida) return { ok: false, erro: "Esta conta já tem senha. Informe a senha." };

    const { error } = await supabaseAdmin.auth.admin.updateUserById(p.id as string, {
      password: senha,
    });
    if (error) return { ok: false, erro: error.message };
    return { ok: true, senha };
  });
