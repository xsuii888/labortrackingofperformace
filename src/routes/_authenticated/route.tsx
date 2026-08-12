import { createFileRoute, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: perfil } = await (supabase as any)
      .from("profiles")
      .select("must_change_password")
      .eq("id", data.user.id)
      .maybeSingle();

    if (perfil?.must_change_password && location.pathname !== "/alterar-senha") {
      throw redirect({ to: "/alterar-senha" });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});

export function useRotaAtual() {
  return useLocation().pathname;
}
