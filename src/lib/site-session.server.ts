import { createClient } from "@supabase/supabase-js";
import { deleteCookie, setResponseHeader, useSession } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";
import { acessoPermitido } from "./acesso-regras";

export const SITE_COOKIE = "farol_authenticated_session";

type Tokens = { accessToken?: string; refreshToken?: string };

function config() {
  const password = process.env["ADM_SESSION_SECRET"];
  if (!password) throw new Error("A sessão de acesso não está configurada.");
  return { name: SITE_COOKIE, password, maxAge: 8 * 60 * 60,
    cookie: { httpOnly: true, sameSite: "none" as const, secure: true, path: "/" } };
}

export function clienteAutenticacao(token?: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Não foi possível conectar ao acesso.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
  });
}

export async function definirSessaoSite(accessToken: string, refreshToken: string) {
  const session = await useSession<Tokens>(config());
  await session.update({ accessToken, refreshToken });
  deleteCookie("farol_site_session", { path: "/" });
  deleteCookie("farol_adm_session", { path: "/" });
}

export async function limparSessaoSite() {
  const session = await useSession<Tokens>(config());
  await session.clear();
  deleteCookie("farol_site_session", { path: "/" });
  deleteCookie("farol_adm_session", { path: "/" });
}

/** Identidade confirmada pelo serviço de contas, nunca pelo e-mail informado. */
export async function contaAutenticada() {
  setResponseHeader("cache-control", "private, no-store");
  const session = await useSession<Tokens>(config());
  let token = session.data.accessToken;
  if (!token) throw new Error("Entre com seu e-mail e senha.");
  let client = clienteAutenticacao(token);
  let result = await client.auth.getUser(token);
  if (result.error && session.data.refreshToken) {
    const refresh = await client.auth.refreshSession({ refresh_token: session.data.refreshToken });
    if (refresh.data.session) {
      token = refresh.data.session.access_token;
      await session.update({ accessToken: token, refreshToken: refresh.data.session.refresh_token });
      client = clienteAutenticacao(token);
      result = await client.auth.getUser(token);
    }
  }
  const user = result.data.user;
  if (result.error || !user?.email || !user.email_confirmed_at) {
    await session.clear();
    throw new Error("Sessão expirada. Entre novamente com e-mail e senha.");
  }
  return { user, client };
}

export async function exigirContaSite() {
  const conta = await contaAutenticada();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("access_requests").select("status")
    .eq("email", conta.user.email!.toLowerCase()).maybeSingle();
  if (error) throw new Error("Não foi possível validar seu acesso.");
  if (!acessoPermitido(data?.status, !!conta.user.email_confirmed_at)) throw new Error("Seu acesso não está aprovado. Consulte um administrador.");
  return conta;
}

export async function exigirSessaoSite() {
  return (await exigirContaSite()).user.email!;
}
