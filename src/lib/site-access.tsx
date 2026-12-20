import { type ReactNode } from "react";
import { Navigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { LogoDHL } from "@/components/farol/Layout";
import { validarAcesso } from "./acesso.functions";

export const CHAVE_EMAIL_ACESSO = "farol_email_aprovado";
export function SiteAccessGate({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const publico = pathname === "/auth" || pathname === "/reset-password";
  const verificar = useServerFn(validarAcesso);
  const consulta = useQuery({ queryKey: ["sessao-site"], queryFn: () => verificar(), enabled: !publico, retry: false });
  if (publico) return children;
  if (consulta.data?.status === "aprovado") return children;
  if (consulta.data?.status === "sem_sessao") return <Navigate to="/auth" replace />;
  return <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-dhl-yellow text-dhl-red">
    <LogoDHL className="text-4xl" />{consulta.isError ? <p>Não foi possível validar o acesso. Atualize a página.</p> : <Loader2 className="size-6 animate-spin" />}
  </main>;
}
