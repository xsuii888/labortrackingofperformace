import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, setCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { ADM_COOKIE, criarTokenAdm, exigirSessaoAdm, sessaoAdmValida } from "./adm-session.server";
import { definirSessaoSite, limparSessaoSite } from "./site-session.server";

const emailSchema = z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(254);

export type SolicitacaoAcesso = {
  email: string;
  status: "pendente" | "aprovado" | "recusado";
  created_at: string;
};

async function clienteAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const solicitarAcesso = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: emailSchema }).parse(input))
  .handler(async ({ data }) => {
    const admin = await clienteAdmin();
    const { data: existente, error: buscaErro } = await admin
      .from("access_requests")
      .select("status")
      .eq("email", data.email)
      .maybeSingle();
    if (buscaErro) throw new Error("Não foi possível consultar o acesso.");
    if (existente?.status === "aprovado") return { status: "aprovado" as const };
    if (existente?.status === "pendente") return { status: "pendente" as const };
    if (existente?.status === "recusado") return { status: "recusado" as const };

    const { error } = await admin.from("access_requests").insert({
      email: data.email,
      status: "pendente",
    });
    if (error) throw new Error("Não foi possível registrar a solicitação.");
    return { status: "pendente" as const };
  });

export const validarAcesso = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: emailSchema }).parse(input))
  .handler(async ({ data }) => {
    const admin = await clienteAdmin();
    const { data: registro, error } = await admin
      .from("access_requests")
      .select("status")
      .eq("email", data.email)
      .maybeSingle();
    if (error) throw new Error("Não foi possível validar o acesso.");
    const status = registro?.status ?? ("nao_solicitado" as const);
    if (status === "aprovado") definirSessaoSite(data.email);
    else limparSessaoSite();
    return { status };
  });

export const verificarSessaoAdm = createServerFn({ method: "GET" }).handler(async () => ({
  autorizado: sessaoAdmValida(),
}));

export const entrarAdm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ pin: z.string().trim().min(1).max(32) }).parse(input))
  .handler(async ({ data }) => {
    const pin = process.env["ADM_PIN"];
    if (!pin || data.pin !== pin) throw new Error("PIN incorreto.");
    setCookie(ADM_COOKIE, criarTokenAdm(), {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env["NODE_ENV"] === "production",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return { autorizado: true };
  });

export const sairAdm = createServerFn({ method: "POST" }).handler(async () => {
  deleteCookie(ADM_COOKIE, { path: "/" });
  return { ok: true };
});

export const listarSolicitacoesAcesso = createServerFn({ method: "GET" }).handler(
  async (): Promise<SolicitacaoAcesso[]> => {
    exigirSessaoAdm();
    const admin = await clienteAdmin();
    const { data, error } = await admin
      .from("access_requests")
      .select("email,status,created_at")
      .eq("status", "pendente")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as SolicitacaoAcesso[];
  },
);

export const decidirSolicitacaoAcesso = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ email: emailSchema, decisao: z.enum(["aprovar", "recusar"]) }).parse(input),
  )
  .handler(async ({ data }) => {
    exigirSessaoAdm();
    const admin = await clienteAdmin();
    const aprovado = data.decisao === "aprovar";
    const agora = new Date().toISOString();
    const { error } = await admin
      .from("access_requests")
      .update({
        status: aprovado ? "aprovado" : "recusado",
        aprovado_em: aprovado ? agora : null,
        recusado_em: aprovado ? null : agora,
      })
      .eq("email", data.email)
      .eq("status", "pendente");
    if (error) throw new Error(error.message);
    return { ok: true, aprovado };
  });