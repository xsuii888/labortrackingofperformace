import { createHmac, timingSafeEqual } from "crypto";
import { getCookie } from "@tanstack/react-start/server";

export const ADM_COOKIE = "farol_adm_session";
const DURACAO_SESSAO_MS = 8 * 60 * 60 * 1000;

function segredo() {
  const valor = process.env["ADM_SESSION_SECRET"];
  if (!valor) throw new Error("A sessão do ADM não está configurada.");
  return valor;
}

function assinatura(expiraEm: string) {
  return createHmac("sha256", segredo()).update(expiraEm).digest("hex");
}

export function criarTokenAdm() {
  const expiraEm = String(Date.now() + DURACAO_SESSAO_MS);
  return `${expiraEm}.${assinatura(expiraEm)}`;
}

export function sessaoAdmValida() {
  const token = getCookie(ADM_COOKIE);
  if (!token) return false;
  const [expiraEm, recebida] = token.split(".");
  if (!expiraEm || !recebida || Number(expiraEm) <= Date.now()) return false;
  const esperada = assinatura(expiraEm);
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function exigirSessaoAdm() {
  if (!sessaoAdmValida()) throw new Error("Sessão do ADM expirada. Informe o PIN novamente.");
}