import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LogIn, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogoDHL } from "@/components/farol/Layout";
import { conectarSessaoConfirmada, entrarSite, solicitarAcesso, validarAcesso } from "@/lib/acesso.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Acesso | Operational Performance Hub DHL" },
    { name: "description", content: "Entre com e-mail e senha ou crie sua primeira senha preservando a aprovação do Farol." },
    { property: "og:title", content: "Acesso | Operational Performance Hub DHL" },
    { property: "og:description", content: "Acesso com senha aos painéis operacionais DHL." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const entrar = useServerFn(entrarSite);
  const solicitar = useServerFn(solicitarAcesso);
  const verificar = useServerFn(validarAcesso);
  const conectar = useServerFn(conectarSessaoConfirmada);
  const sessao = useQuery({ queryKey: ["sessao-site"], queryFn: () => verificar(), retry: false });
  const [modo, setModo] = useState<"entrar" | "criar" | "solicitar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [aviso, setAviso] = useState("");
  useEffect(() => {
    if (sessao.data?.status === "aprovado") navigate({ to: "/", replace: true });
  }, [sessao.data, navigate]);
  useEffect(() => {
    // A sessão recebida após confirmação é verificada novamente no servidor.
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      try {
        await conectar({ data: { accessToken: data.session.access_token, refreshToken: data.session.refresh_token } });
        await qc.invalidateQueries({ queryKey: ["sessao-site"] });
      } catch { /* Mantém o formulário para contas não aprovadas. */ }
    });
  }, [conectar, qc]);

  const enviar = useMutation({
    mutationFn: async () => {
      setAviso("");
      if (modo === "entrar") {
        await entrar({ data: { email, senha } });
        await qc.invalidateQueries({ queryKey: ["sessao-site"] });
        await qc.invalidateQueries({ queryKey: ["sessao-adm"] });
        navigate({ to: "/", replace: true });
      } else if (modo === "criar") {
        if (senha !== confirmacao) throw new Error("As senhas devem ser iguais.");
        const { data, error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password: senha,
          options: { emailRedirectTo: `${window.location.origin}/auth` } });
        if (error) throw new Error("Não foi possível criar a senha. Se já possui conta, use Esqueci minha senha.");
        // Nunca tratar cadastro sem sessão como entrada concluída.
        setAviso(data.session ? "Senha criada. Entre com seu e-mail e senha." : "Confira seu e-mail e clique no link para confirmar a conta. Depois, entre com sua senha. Sua aprovação existente permanece válida.");
        setSenha(""); setConfirmacao("");
      } else {
        const result = await solicitar({ data: { email } });
        setAviso(result.status === "aprovado" ? "Seu e-mail já está aprovado. Se ainda não possui senha, use Criar senha; sua aprovação foi mantida."
          : result.status === "recusado" ? "Acesso recusado. Consulte um administrador." : "Solicitação enviada. Aguarde a aprovação em Acessos.");
      }
    }, onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível concluir."),
  });
  const recuperar = useMutation({
    mutationFn: async () => {
      if (!email.trim()) throw new Error("Informe seu e-mail para recuperar a senha.");
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw new Error("Não foi possível enviar o link. Tente novamente mais tarde.");
      setAviso("Se houver uma conta para este e-mail, você receberá um link para definir uma nova senha.");
    }, onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível enviar."),
  });
  const busy = enviar.isPending || recuperar.isPending;
  return <main className="flex min-h-screen items-center justify-center bg-dhl-yellow p-4">
    <section className="w-full max-w-md rounded-3xl border border-dhl-red/30 bg-dhl-cream p-6 shadow-lg">
      <div className="mb-5 flex flex-col items-center gap-1"><LogoDHL className="text-4xl" />
        <h1 className="text-center text-sm font-extrabold text-dhl-red uppercase">Acesso ao site</h1></div>
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-dhl-red/30 bg-card p-1">
        {([['entrar','Entrar'],['criar','Criar senha'],['solicitar','Solicitar acesso']] as const).map(([m,label]) =>
          <Button key={m} type="button" disabled={busy} variant={modo === m ? "default" : "ghost"} className="px-1 text-xs"
            onClick={() => { setModo(m); setAviso(""); setSenha(""); setConfirmacao(""); }}>{label}</Button>)}
      </div>
      <p className="mb-4 text-xs text-muted-foreground">Já tinha acesso ao Farol? Sua aprovação foi mantida. No primeiro acesso com senha, escolha <strong>Criar senha</strong> e confirme seu e-mail.</p>
      <form onSubmit={(e) => { e.preventDefault(); enviar.mutate(); }} className="space-y-4">
        <label className="block text-xs font-bold text-dhl-red">E-mail<Input className="mt-1 bg-card font-normal" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {modo !== "solicitar" && <label className="block text-xs font-bold text-dhl-red">{modo === "criar" ? "Nova senha" : "Senha"}<Input className="mt-1 bg-card font-normal" type="password" required minLength={modo === "criar" ? 8 : 1} maxLength={128} autoComplete={modo === "criar" ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} /></label>}
        {modo === "criar" && <><label className="block text-xs font-bold text-dhl-red">Confirmar senha<Input className="mt-1 bg-card font-normal" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} /></label><p className="text-xs text-muted-foreground">Use pelo menos 8 caracteres. Confirme a conta pelo link enviado ao seu e-mail; isso não remove sua aprovação.</p></>}
        {aviso && <p role="status" className="rounded-lg border border-dhl-red/20 bg-card p-3 text-sm text-foreground">{aviso}</p>}
        <Button type="submit" disabled={busy} className="w-full">{busy ? <Loader2 className="animate-spin" /> : modo === "entrar" ? <LogIn /> : <ShieldCheck />}{modo === "entrar" ? "Entrar" : modo === "criar" ? "Criar minha senha" : "Solicitar acesso"}</Button>
        {modo === "entrar" && <Button type="button" variant="link" disabled={busy} onClick={() => recuperar.mutate()} className="w-full text-dhl-red">Esqueci minha senha</Button>}
      </form>
    </section>
  </main>;
}
