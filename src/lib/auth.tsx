import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { sairAdm, validarAcesso } from "./acesso.functions";

export type Sessao = { userId: string | null; email: string | null; perfil: null; isAdmin: boolean };
const VAZIA: Sessao = { userId: null, email: null, perfil: null, isAdmin: false };
/** Mesma identidade e autorização conferidas no servidor, sem perfis paralelos. */
export function useSessao() {
  const q = useQuery({ queryKey: ["sessao-site"], queryFn: () => validarAcesso(), retry: false });
  const sessao: Sessao = q.data?.status === "aprovado"
    ? { userId: q.data.userId, email: q.data.email, perfil: null, isAdmin: q.data.isAdmin } : VAZIA;
  return { ...q, sessao };
}
export async function sair(qc: ReturnType<typeof useQueryClient>) {
  await qc.cancelQueries();
  qc.clear();
  await sairAdm();
  await supabase.auth.signOut();
}
