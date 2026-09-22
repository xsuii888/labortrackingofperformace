import { useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { LogoDHL } from "@/components/farol/Layout";
import { validarAcesso } from "./acesso.functions";

export const CHAVE_EMAIL_ACESSO = "farol_email_aprovado";

export function SiteAccessGate({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [estado, setEstado] = useState<"carregando" | "liberado" | "bloqueado">("carregando");

  useEffect(() => {
    if (pathname === "/auth") {
      setEstado("liberado");
      return;
    }
    setEstado("carregando");
    const email = window.localStorage.getItem(CHAVE_EMAIL_ACESSO);
    if (!email) {
      window.location.replace("/auth");
      return;
    }
    validarAcesso({ data: { email } })
      .then(({ status }) => {
        if (status === "aprovado") setEstado("liberado");
        else {
          window.localStorage.removeItem(CHAVE_EMAIL_ACESSO);
          window.location.replace("/auth");
        }
      })
      .catch(() => setEstado("bloqueado"));
  }, [pathname]);

  if (estado === "liberado") return children;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-dhl-yellow text-dhl-red">
      <LogoDHL className="text-4xl" />
      {estado === "carregando" ? (
        <Loader2 className="size-6 animate-spin" />
      ) : (
        <p className="text-sm font-bold">Não foi possível validar o acesso. Atualize a página.</p>
      )}
    </main>
  );
}