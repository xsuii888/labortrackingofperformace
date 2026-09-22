import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, LogIn, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogoDHL } from "@/components/farol/Layout";
import { solicitarAcesso, validarAcesso } from "@/lib/acesso.functions";
import { CHAVE_EMAIL_ACESSO } from "@/lib/site-access";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso | Operational Performance Hub DHL" },
      { name: "description", content: "Acesso por e-mail ao Operational Performance Hub DHL." },
      { property: "og:title", content: "Acesso | Operational Performance Hub DHL" },
      { property: "og:description", content: "Acesso por e-mail aos painéis operacionais DHL." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"entrar" | "solicitar">("entrar");
  const [email, setEmail] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    const salvo = window.localStorage.getItem(CHAVE_EMAIL_ACESSO);
    if (!salvo) return;
    validarAcesso({ data: { email: salvo } }).then(({ status }) => {
      if (status === "aprovado") navigate({ to: "/", replace: true });
      else window.localStorage.removeItem(CHAVE_EMAIL_ACESSO);
    });
  }, [navigate]);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setCarregando(true);
    try {
      if (modo === "solicitar") {
        const resultado = await solicitarAcesso({ data: { email } });
        if (resultado.status === "aprovado") {
          toast.info("Este e-mail já está aprovado. Use a opção Entrar.");
          setModo("entrar");
        } else if (resultado.status === "recusado") {
          toast.error("Esta solicitação foi recusada. Fale com um administrador.");
        } else {
          toast.success("Solicitação enviada. Aguarde a aprovação do administrador.");
        }
        return;
      }

      const resultado = await validarAcesso({ data: { email } });
      if (resultado.status === "aprovado") {
        window.localStorage.setItem(CHAVE_EMAIL_ACESSO, email.trim().toLowerCase());
        toast.success("Acesso liberado.");
        navigate({ to: "/", replace: true });
      } else if (resultado.status === "pendente") {
        toast.info("Sua solicitação ainda está aguardando aprovação.");
      } else if (resultado.status === "recusado") {
        toast.error("Esta solicitação foi recusada. Fale com um administrador.");
      } else {
        toast.error("E-mail ainda não autorizado. Solicite o acesso.");
      }
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível concluir.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-dhl-yellow p-4">
      <section className="w-full max-w-sm rounded-3xl border border-dhl-red/30 bg-dhl-cream p-6 shadow-lg">
        <div className="mb-5 flex flex-col items-center gap-1">
          <LogoDHL className="text-4xl" />
          <h1 className="text-center text-sm font-extrabold text-dhl-red uppercase">Acesso ao site</h1>
        </div>
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-dhl-red/30 bg-white p-1">
          <Button type="button" variant={modo === "entrar" ? "default" : "ghost"} onClick={() => setModo("entrar")}>Entrar</Button>
          <Button type="button" variant={modo === "solicitar" ? "default" : "ghost"} onClick={() => setModo("solicitar")}>Solicitar acesso</Button>
        </div>
        <form onSubmit={enviar} className="space-y-4">
          <label className="block text-xs font-bold text-dhl-red uppercase">
            E-mail
            <Input className="mt-1 bg-white font-normal normal-case" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome.sobrenome@dhl.com" />
          </label>
          <p className="text-center text-xs text-neutral-600">
            {modo === "entrar" ? "Informe somente o e-mail aprovado." : "Informe somente seu e-mail para pedir acesso."}
          </p>
          <Button type="submit" disabled={carregando} className="w-full">
            {carregando ? <Loader2 className="animate-spin" /> : modo === "entrar" ? <LogIn /> : <ShieldCheck />}
            {modo === "entrar" ? "Entrar" : "Solicitar acesso"}
          </Button>
        </form>
      </section>
    </main>
  );
}