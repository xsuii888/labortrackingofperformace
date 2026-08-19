import { createServerFn } from "@tanstack/react-start";

/** Contas que entram sem senha e nascem administradoras. */
export const ADMINS_MASTER = ["isaac.silva@dhl.com", "vinicius.alves@dhl.com"];

type Resultado = { ok: boolean; erro?: string; senha?: string };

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
      if (error || !criado.user) return { ok: false, erro: error?.message ?? "Falha ao criar conta" };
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
