import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  listarColaboradoresAusencia,
  salvarAusenciaManual,
} from "@/lib/ausencia-manual.functions";

const hoje = () => new Date().toISOString().slice(0, 10);

export function AusenciaManual() {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [registro, setRegistro] = useState("");
  const [dia, setDia] = useState(hoje);
  const [motivo, setMotivo] = useState("");
  const qc = useQueryClient();
  const listar = useServerFn(listarColaboradoresAusencia);
  const salvar = useServerFn(salvarAusenciaManual);
  const colaboradores = useQuery({
    queryKey: ["colaboradores-ausencia-manual"],
    queryFn: () => listar(),
    enabled: aberto,
  });

  const opcoes = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    const lista = colaboradores.data ?? [];
    if (!termo) return lista.slice(0, 100);
    return lista
      .filter((c) => `${c.nome} ${c.registro} ${c.filial}`.toLocaleLowerCase("pt-BR").includes(termo))
      .slice(0, 100);
  }, [busca, colaboradores.data]);

  const gravar = useMutation({
    mutationFn: () => salvar({ data: { registro, dia, motivo } }),
    onSuccess: async (resultado) => {
      toast.success(
        resultado.atualizado
          ? `Ausência de ${resultado.nome} atualizada.`
          : `Ausência de ${resultado.nome} lançada.`,
      );
      setAberto(false);
      setBusca("");
      setRegistro("");
      setMotivo("");
      await qc.invalidateQueries();
    },
    onError: (erro) => toast.error(erro instanceof Error ? erro.message : "Não foi possível lançar a ausência"),
  });

  const podeSalvar = Boolean(registro && dia && motivo.trim()) && !gravar.isPending;

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button className="w-full bg-dhl-red text-dhl-cream hover:bg-dhl-red/90 sm:w-auto">
          <CalendarPlus /> Lançar ausência manual
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-dhl-red/30 bg-dhl-cream sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-dhl-red">Lançar ausência manual</DialogTitle>
          <DialogDescription>Escolha o colaborador, a data e informe o motivo.</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4"
          onSubmit={(evento) => {
            evento.preventDefault();
            if (podeSalvar) gravar.mutate();
          }}
        >
          <div className="grid gap-2">
            <label htmlFor="busca-colaborador" className="text-xs font-bold text-dhl-red uppercase">
              Colaborador
            </label>
            <Input
              id="busca-colaborador"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value.slice(0, 120))}
              placeholder="Buscar por nome, registro ou filial"
              maxLength={120}
              autoComplete="off"
            />
            <select
              aria-label="Selecionar colaborador"
              value={registro}
              onChange={(evento) => setRegistro(evento.target.value)}
              disabled={colaboradores.isLoading || colaboradores.isError}
              className="h-36 w-full rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
              size={Math.min(Math.max(opcoes.length + 1, 3), 7)}
              required
            >
              <option value="" disabled>
                {colaboradores.isLoading
                  ? "Carregando colaboradores…"
                  : colaboradores.isError
                    ? "Não foi possível carregar os colaboradores"
                    : "Selecione um colaborador"}
              </option>
              {opcoes.map((colaborador) => (
                <option key={colaborador.registro} value={colaborador.registro}>
                  {colaborador.nome} · {colaborador.registro} · {colaborador.filial}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <label htmlFor="dia-ausencia" className="text-xs font-bold text-dhl-red uppercase">
              Dia da ausência
            </label>
            <Input id="dia-ausencia" type="date" value={dia} onChange={(evento) => setDia(evento.target.value)} required />
          </div>

          <div className="grid gap-2">
            <label htmlFor="motivo-ausencia" className="text-xs font-bold text-dhl-red uppercase">
              Motivo
            </label>
            <Textarea
              id="motivo-ausencia"
              value={motivo}
              onChange={(evento) => setMotivo(evento.target.value.slice(0, 300))}
              placeholder="Digite o motivo da ausência"
              maxLength={300}
              required
            />
            <span className="text-right text-[10px] text-muted-foreground">{motivo.length}/300</span>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={!podeSalvar} className="bg-dhl-red text-dhl-cream hover:bg-dhl-red/90">
              {gravar.isPending ? <Loader2 className="animate-spin" /> : <CalendarPlus />}
              {gravar.isPending ? "Salvando…" : "Salvar ausência"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}