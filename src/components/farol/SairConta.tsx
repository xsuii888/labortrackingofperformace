import { useQueryClient, useMutation } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sair } from "@/lib/auth";
export function SairConta() {
  const qc = useQueryClient();
  const mutacao = useMutation({ mutationFn: async () => { await sair(qc); window.location.replace("/auth"); },
    onError: () => toast.error("Não foi possível sair. Tente novamente.") });
  return <Button type="button" variant="outline" size="icon" aria-label="Sair da conta" title="Sair da conta"
    disabled={mutacao.isPending} onClick={() => mutacao.mutate()} className="shrink-0 border-dhl-red/30 bg-dhl-cream text-dhl-red"><LogOut className="size-4" /></Button>;
}
