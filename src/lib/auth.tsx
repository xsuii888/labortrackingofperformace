import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Perfil = {
  id: string;
  email: string;
  nome: string;
  must_change_password: boolean;
  status_acesso: "pendente" | "aprovado" | "recusado";
  senha_definida: boolean;
};

export type Sessao = {
  userId: string | null;
  email: string | null;
  perfil: Perfil | null;
  isAdmin: boolean;
};

const VAZIA: Sessao = { userId: null, email: null, perfil: null, isAdmin: false };

async function carregarSessao(): Promise<Sessao> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return VAZIA;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;
  const [{ data: perfil }, { data: papeis }] = await Promise.all([
    client
      .from("profiles")
      .select("id,email,nome,must_change_password,status_acesso,senha_definida")
      .eq("id", user.id)
      .maybeSingle(),
    client.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  return {
    userId: user.id,
    email: user.email ?? null,
    perfil: (perfil as Perfil | null) ?? null,
    isAdmin: ((papeis ?? []) as { role: string }[]).some((p) => p.role === "admin"),
  };
}

/** Sessão atual do usuário, com perfil e papel administrativo. */
export function useSessao() {
  const qc = useQueryClient();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_IN" || evento === "SIGNED_OUT" || evento === "USER_UPDATED") {
        qc.invalidateQueries({ queryKey: ["sessao"] });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const q = useQuery({ queryKey: ["sessao"], queryFn: carregarSessao, staleTime: 30_000 });
  return { ...q, sessao: q.data ?? VAZIA };
}

export async function sair(qc: ReturnType<typeof useQueryClient>) {
  await qc.cancelQueries();
  qc.clear();
  await supabase.auth.signOut();
}
