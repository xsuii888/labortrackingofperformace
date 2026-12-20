import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogoDHL } from "@/components/farol/Layout";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({ head: () => ({ meta: [
  { title: "Nova senha | Farol DHL" }, { name: "description", content: "Defina uma nova senha pelo link seguro enviado ao seu e-mail." },
  { property: "og:title", content: "Nova senha | Farol DHL" }, { property: "og:description", content: "Recuperação de senha do Farol." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: ResetPassword });
function ResetPassword() {
  const [valido, setValido] = useState(false);
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const token = hash.get("access_token");
    const refresh = hash.get("refresh_token");
    if (hash.get("type") !== "recovery" || !token || !refresh) return;
    supabase.auth.setSession({ access_token: token, refresh_token: refresh }).then(({ error }) => setValido(!error));
  }, []);
  const salvar = useMutation({ mutationFn: async () => {
    if (!valido) throw new Error("Abra o link de recuperação recebido por e-mail.");
    if (senha !== confirmacao) throw new Error("As senhas devem ser iguais.");
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) throw new Error("Não foi possível alterar a senha. Solicite um novo link.");
    await supabase.auth.signOut(); toast.success("Senha alterada. Entre com sua nova senha.");
    navigate({ to: "/auth", replace: true });
  }, onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível alterar.") });
  return <main className="flex min-h-screen items-center justify-center bg-dhl-yellow p-4"><section className="w-full max-w-sm rounded-3xl bg-dhl-cream p-6 shadow-lg">
    <LogoDHL className="text-4xl" /><h1 className="my-4 text-lg font-bold text-dhl-red">Definir nova senha</h1>
    {!valido ? <p role="status" className="text-sm text-muted-foreground">Abra o link de recuperação recebido por e-mail. Se expirou, solicite outro em Esqueci minha senha.</p>
      : <form onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }} className="space-y-4">
        <label className="block text-sm">Nova senha<Input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={senha} onChange={(e) => setSenha(e.target.value)} /></label>
        <label className="block text-sm">Confirmar nova senha<Input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} /></label>
        <Button disabled={salvar.isPending} type="submit" className="w-full">Salvar nova senha</Button>
      </form>}
    <Button asChild variant="link" className="mt-3"><Link to="/auth">Voltar ao login</Link></Button>
  </section></main>;
}
