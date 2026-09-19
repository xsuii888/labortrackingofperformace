import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, ShieldCheck, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  decidirSolicitacaoAcesso,
  listarSolicitacoesAcesso,
  type SolicitacaoAcesso,
} from "@/lib/acesso.functions";

function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function AprovacoesAdm() {
  const qc = useQueryClient();
  const listar = useServerFn(listarSolicitacoesAcesso);
  const decidir = useServerFn(decidirSolicitacaoAcesso);
  const solicitacoes = useQuery({
    queryKey: ["solicitacoes-acesso"],
    queryFn: () => listar(),
  });

  const mutacao = useMutation({
    mutationFn: async ({
      item,
      decisao,
    }: {
      item: SolicitacaoAcesso;
      decisao: "leitura" | "admin" | "recusar";
    }) => {
      const resultado = await decidir({ data: { userId: item.id, decisao } });
      if (resultado.aprovado) {
        const { error } = await supabase.auth.resetPasswordForEmail(resultado.email, {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (error)
          throw new Error(
            `Acesso aprovado, mas o e-mail de senha não foi enviado: ${error.message}`,
          );
      }
      return resultado;
    },
    onSuccess: async (resultado) => {
      toast.success(
        resultado.aprovado
          ? "Acesso aprovado. O link para criar a senha foi enviado."
          : "Solicitação recusada.",
      );
      await qc.invalidateQueries({ queryKey: ["solicitacoes-acesso"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível concluir"),
  });

  return (
    <section className="rounded-2xl border border-dhl-red/30 bg-white p-4 shadow-sm">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-dhl-red uppercase">Solicitações de acesso</h3>
          <p className="text-xs text-neutral-600">Aprove como leitura ou administrador.</p>
        </div>
        <span className="rounded-md bg-dhl-yellow px-2 py-1 text-xs font-bold text-dhl-red">
          {solicitacoes.data?.length ?? 0} pendentes
        </span>
      </header>

      {solicitacoes.isLoading ? (
        <div className="flex min-h-32 items-center justify-center text-dhl-red">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : solicitacoes.isError ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          Não foi possível carregar as solicitações.
        </p>
      ) : solicitacoes.data?.length ? (
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {solicitacoes.data.map((item) => {
            const processando = mutacao.isPending && mutacao.variables?.item.id === item.id;
            return (
              <div key={item.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-foreground">{item.email}</p>
                  <p className="text-xs text-muted-foreground">
                    Solicitado em {dataHora(item.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={mutacao.isPending}
                    onClick={() => mutacao.mutate({ item, decisao: "leitura" })}
                  >
                    {processando ? <Loader2 className="animate-spin" /> : <UserCheck />}
                    Aprovar leitura
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={mutacao.isPending}
                    onClick={() => mutacao.mutate({ item, decisao: "admin" })}
                  >
                    <ShieldCheck /> Aprovar ADM
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={mutacao.isPending}
                    onClick={() => mutacao.mutate({ item, decisao: "recusar" })}
                  >
                    <X /> Recusar
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-dhl-red/30 bg-dhl-cream/50 text-center">
          <Check className="size-6 text-dhl-red" />
          <p className="text-sm font-semibold text-neutral-700">Nenhuma solicitação pendente</p>
        </div>
      )}
    </section>
  );
}
