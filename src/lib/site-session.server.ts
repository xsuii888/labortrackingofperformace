import { createHmac, timingSafeEqual } from "crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

export const SITE_COOKIE = "farol_site_session";
const DURACAO_SESSAO_MS = 8 * 60 * 60 * 1000;

function segredo() {
  const valor = process.env["ADM_SESSION_SECRET"];
  if (!valor) throw new Error("A sessão de acesso não está configurada.");
  return valor;
}

function assinatura(expiraEm: string, email: string) {
  return createHmac("sha256", segredo()).update(`${expiraEm}.${email}`).digest("hex");
}

export function definirSessaoSite(email: string) {
  const expiraEm = String(Date.now() + DURACAO_SESSAO_MS);
  const token = `${expiraEm}.${Buffer.from(email).toString("base64url")}.${assinatura(expiraEm, email)}`;
  setCookie(SITE_COOKIE, token, {
    httpOnly: true,
    sameSite: "none",
    secure: true,
    path: "/",
    maxAge: 8 * 60 * 60,
  });
}

export function limparSessaoSite() {
  deleteCookie(SITE_COOKIE, { path: "/" });
}

function emailSessaoSite() {
  const token = getCookie(SITE_COOKIE);
  if (!token) return null;
  const [expiraEm, emailCodificado, recebida] = token.split(".");
  if (!expiraEm || !emailCodificado || !recebida || Number(expiraEm) <= Date.now()) return null;

  let email: string;
  try {
    email = Buffer.from(emailCodificado, "base64url").toString("utf8").trim().toLowerCase();
  } catch {
    return null;
  }
  if (!email) return null;

  const esperada = assinatura(expiraEm, email);
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b) ? email : null;
}

/** Exige um cookie assinado e confirma que o e-mail continua aprovado. */
export async function exigirSessaoSite() {
  const email = emailSessaoSite();
  if (!email) throw new Error("Sessão de acesso expirada. Informe seu e-mail novamente.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("access_requests")
    .select("status")
    .eq("email", email)
    .maybeSingle();
  if (error || data?.status !== "aprovado") {
    limparSessaoSite();
    throw new Error("Seu acesso não está mais ativo. Informe um e-mail aprovado.");
  }
  return email;
}
