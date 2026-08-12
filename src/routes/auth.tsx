import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, LogIn, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LogoDHL } from "@/components/farol/Layout";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso administrativo | Farol DHL" },
      {
        name: "description",
        content:
          "Entrada restrita aos administradores do Farol de Lançamentos DHL para importação de bases e comparação de gestores.",
      },
      { property: "og:title", content: "Acesso administrativo | Farol DHL" },
      {
        property: "og:description",
        content: "Autenticação segura dos administradores do Farol de Lançamentos DHL.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
        if (error) throw error;
        toast.success("Bem-vindo!");
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        const { error: e2 } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });
        if (e2) throw e2;
        toast.success("Acesso criado com sucesso");
      }
      await qc.invalidateQueries();
      navigate({ to: "/adm" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível autenticar";
      toast.error(
        /nao autorizado|não autorizado|Database error/i.test(msg)
          ? "E-mail não autorizado para este sistema"
          : msg,
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-dhl-yellow p-4">
      <form
        onSubmit={enviar}
        className="animate-in fade-in-0 zoom-in-95 w-full max-w-sm rounded-3xl border border-dhl-red/30 bg-dhl-cream p-6 shadow-lg duration-500"
      >
        <div className="mb-4 flex flex-col items-center gap-1">
          <LogoDHL className="text-4xl" />
          <h1 className="text-center text-sm font-extrabold text-dhl-red uppercase">
            Acesso administrativo
          </h1>
          <p className="text-center text-[11px] text-neutral-600">
            Restrito aos administradores autorizados da operação.
          </p>
        </div>

        <div className="mb-3 flex gap-1 rounded-xl border border-dhl-red/30 bg-white p-1">
          {(["entrar", "criar"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModo(m)}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold uppercase transition-all ${
                modo === m ? "bg-dhl-red text-dhl-cream" : "text-dhl-red hover:bg-dhl-yellow"
              }`}
            >
              {m === "entrar" ? "Entrar" : "Criar acesso"}
            </button>
          ))}
        </div>

        <label className="mb-2 block text-[11px] font-bold text-dhl-red uppercase">
          E-mail
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome.sobrenome@dhl.com"
            className="mt-1 w-full rounded-xl border border-dhl-red/40 bg-white px-3 py-2 text-sm font-normal normal-case outline-none focus:border-dhl-red"
          />
        </label>

        <label className="mb-4 block text-[11px] font-bold text-dhl-red uppercase">
          Senha
          <input
            type="password"
            required
            minLength={8}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="mt-1 w-full rounded-xl border border-dhl-red/40 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-dhl-red"
          />
          {modo === "criar" && (
            <span className="mt-1 block text-[10px] font-normal normal-case text-neutral-600">
              Mínimo de 8 caracteres. A senha é gravada de forma criptografada e nunca aparece no
              sistema.
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={carregando}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-dhl-red px-3 py-2.5 text-sm font-bold text-dhl-cream uppercase transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95 disabled:opacity-60"
        >
          {carregando ? (
            <Loader2 className="size-4 animate-spin" />
          ) : modo === "entrar" ? (
            <LogIn className="size-4" />
          ) : (
            <ShieldCheck className="size-4" />
          )}
          {modo === "entrar" ? "Entrar" : "Criar acesso"}
        </button>
      </form>
    </main>
  );
}
