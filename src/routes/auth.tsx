import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { KeyRound, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LogoDHL } from "@/components/farol/Layout";
import { entrarSemSenha } from "@/lib/acesso.functions";
import { ADMINS_MASTER } from "@/lib/acesso";
import { useSessao, sair } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Login e criação de acesso | Farol DHL" },
      {
        name: "description",
        content:
          "Entre ou solicite acesso ao Farol de Lançamentos DHL. Contas master entram sem senha e definem a senha no primeiro acesso.",
      },
      { property: "og:title", content: "Login e criação de acesso | Farol DHL" },
      {
        property: "og:description",
        content: "Autenticação e solicitação de acesso ao Farol de Lançamentos DHL.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

const Campo = ({
  rotulo,
  ...props
}: { rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label className="mb-3 block text-[11px] font-bold text-dhl-red uppercase">
    {rotulo}
    <input
      {...props}
      className="mt-1 w-full rounded-xl border border-dhl-red/40 bg-white px-3 py-2 text-sm font-normal normal-case outline-none focus:border-dhl-red"
    />
  </label>
);

function Auth() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { sessao } = useSessao();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nova, setNova] = useState("");
  const [carregando, setCarregando] = useState(false);

  const master = ADMINS_MASTER.includes(email.trim().toLowerCase());
  const precisaDefinirSenha = !!sessao.perfil && sessao.perfil.senha_definida === false;
  const pendente = !!sessao.perfil && sessao.perfil.status_acesso === "pendente";
  const recusado = !!sessao.perfil && sessao.perfil.status_acesso === "recusado";

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    try {
      if (modo === "criar") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
        toast.success("Acesso solicitado. Aguarde a aprovação de um administrador.");
      } else if (master && !senha) {
        const r = await entrarSemSenha({ data: { email: email.trim().toLowerCase() } });
        if (!r.ok || !r.senha) throw new Error(r.erro ?? "Não foi possível entrar");
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: r.senha,
        });
        if (error) throw error;
        toast.success("Bem-vindo! Agora defina sua senha.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });
        if (error) throw error;
        toast.success("Bem-vindo!");
      }
      await qc.invalidateQueries();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível autenticar");
    } finally {
      setCarregando(false);
    }
  }

  async function salvarSenha(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: nova });
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from("profiles")
        .update({ senha_definida: true })
        .eq("id", sessao.userId);
      await qc.invalidateQueries();
      toast.success("Senha definida com sucesso");
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar a senha");
    } finally {
      setCarregando(false);
    }
  }

  const Cartao = ({ children }: { children: React.ReactNode }) => (
    <main className="flex min-h-screen items-center justify-center bg-dhl-yellow p-4">
      <div className="animate-in fade-in-0 zoom-in-95 w-full max-w-sm rounded-3xl border border-dhl-red/30 bg-dhl-cream p-6 shadow-lg duration-500">
        <div className="mb-4 flex flex-col items-center gap-1">
          <LogoDHL className="text-4xl" />
          <p className="text-center text-[11px] font-bold tracking-[0.2em] text-dhl-red/70 uppercase">
            Sistemas da Operação
          </p>
        </div>
        {children}
      </div>
    </main>
  );

  if (sessao.userId && precisaDefinirSenha)
    return (
      <Cartao>
        <h1 className="mb-1 text-center text-sm font-extrabold text-dhl-red uppercase">
          Defina sua senha
        </h1>
        <p className="mb-3 text-center text-[11px] text-neutral-600">
          Primeiro acesso de {sessao.email}. Crie uma senha para os próximos logins.
        </p>
        <form onSubmit={salvarSenha}>
          <Campo
            rotulo="Nova senha"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
          />
          <button
            type="submit"
            disabled={carregando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-dhl-red px-3 py-2.5 text-sm font-bold text-dhl-cream uppercase transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60"
          >
            {carregando ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            Salvar senha
          </button>
        </form>
      </Cartao>
    );

  if (sessao.userId && (pendente || recusado))
    return (
      <Cartao>
        <h1 className="mb-2 text-center text-sm font-extrabold text-dhl-red uppercase">
          {pendente ? "Acesso aguardando aprovação" : "Acesso recusado"}
        </h1>
        <p className="mb-4 text-center text-[11px] text-neutral-600">
          {pendente
            ? "Um administrador precisa liberar seu acesso na aba Aprovações."
            : "Fale com um administrador para revisar sua solicitação."}
        </p>
        <button
          onClick={() => sair(qc)}
          className="w-full rounded-xl border border-dhl-red bg-white px-3 py-2 text-sm font-bold text-dhl-red uppercase transition-all hover:bg-dhl-yellow"
        >
          Sair
        </button>
      </Cartao>
    );

  if (sessao.userId) {
    navigate({ to: "/" });
    return null;
  }

  return (
    <Cartao>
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

      <form onSubmit={entrar}>
        <Campo
          rotulo="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nome.sobrenome@dhl.com"
        />
        {!(modo === "entrar" && master) && (
          <Campo
            rotulo="Senha"
            type="password"
            required
            minLength={8}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        )}
        {modo === "entrar" && master && (
          <p className="mb-3 rounded-xl bg-white px-3 py-2 text-[11px] text-neutral-600">
            Conta administradora: entra sem senha e define a senha em seguida.
          </p>
        )}
        {modo === "criar" && (
          <p className="mb-3 rounded-xl bg-white px-3 py-2 text-[11px] text-neutral-600">
            O acesso fica pendente até um administrador aprovar.
          </p>
        )}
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
    </Cartao>
  );
}
