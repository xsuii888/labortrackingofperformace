import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, UserMinus, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { listarRemovidos, restaurarColaborador } from "@/lib/acesso";
import { desligarColaboradoresAdm, listarHeadCountDesligados } from "@/lib/dados-adm.functions";
import { chaveNome as normalizaChave } from "@/lib/import-utils";
import { headCountDesligado } from "@/lib/head-count-status";

type Colab = { registro: string; nome: string; filial: string; cargo: string; status?: string };

async function listarHeadCount(): Promise<Colab[]> {
  return (await listarHeadCountDesligados()) as Colab[];
}

async function desligar(itens: Colab[]) {
  await desligarColaboradoresAdm({
    data: {
      itens: itens.map(({ registro, nome, filial, cargo }) => ({ registro, nome, filial, cargo })),
    },
  });
}

export function PainelDesligados() {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<string[]>([]);

  const { data: base = [] } = useQuery({ queryKey: ["hc-desligados"], queryFn: listarHeadCount });
  const { data: removidos = [] } = useQuery({ queryKey: ["removidos"], queryFn: listarRemovidos });

  const inativos = useMemo(
    () => new Set(base.filter((c) => headCountDesligado(c.status)).map((c) => normalizaChave(c.registro))),
    [base],
  );
  const desligados = useMemo(() => {
    const registros = new Set(removidos.map((r) => normalizaChave(r.registro)));
    return [
      ...removidos,
      ...base.filter((c) => inativos.has(normalizaChave(c.registro)) && !registros.has(normalizaChave(c.registro)))
        .map((c) => ({ ...c, id: `hc-${c.registro}` })),
    ];
  }, [base, removidos, inativos]);

  const foraDaBase = useMemo(
    () => new Set(desligados.map((r) => normalizaChave(r.registro))),
    [desligados],
  );

  const resultados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (termo.length < 2) return [];
    return base
      .filter((c) => !foraDaBase.has(normalizaChave(c.registro)))
      .filter(
        (c) =>
          c.nome.toLowerCase().includes(termo) || c.registro.toLowerCase().includes(termo),
      )
      .slice(0, 40);
  }, [base, busca, foraDaBase]);

  const mDesligar = useMutation({
    mutationFn: async () => {
      const itens = base.filter((c) => sel.includes(c.registro));
      await desligar(itens);
    },
    onSuccess: () => {
      toast.success("Colaborador(es) marcados como desligados");
      setSel([]);
      qc.invalidateQueries({ queryKey: ["removidos"] });
      qc.invalidateQueries({ queryKey: ["farol"] });
      qc.invalidateQueries({ queryKey: ["desligados"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const mRestaurar = useMutation({
    mutationFn: (registro: string) => restaurarColaborador(registro),
    onSuccess: () => {
      toast.success("Colaborador reativado na base");
      qc.invalidateQueries({ queryKey: ["removidos"] });
      qc.invalidateQueries({ queryKey: ["farol"] });
      qc.invalidateQueries({ queryKey: ["desligados"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3">
        <h3 className="mb-2 flex items-center gap-2 text-[12px] font-extrabold uppercase text-dhl-red">
          <UserMinus className="size-4" /> Adicionar desligado
        </h3>
        <label className="mb-2 flex items-center gap-2 rounded-xl border border-dhl-red/40 bg-white px-2 py-1.5">
          <Search className="size-4 text-dhl-red" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou registro"
            className="w-full bg-transparent text-[12px] font-semibold text-neutral-800 outline-none"
          />
        </label>

        <div className="max-h-[360px] overflow-auto rounded-xl border border-dhl-red/20 bg-white">
          {resultados.length === 0 && (
            <p className="p-3 text-[11px] font-semibold text-neutral-500">
              Digite ao menos 2 caracteres para buscar colaboradores ativos.
            </p>
          )}
          {resultados.map((c) => (
            <label
              key={c.registro}
              className="flex cursor-pointer items-center gap-2 border-b border-dhl-red/10 px-2 py-1 text-[11px] font-bold text-neutral-800 last:border-0 hover:bg-dhl-yellow/40"
            >
              <input
                type="checkbox"
                checked={sel.includes(c.registro)}
                onChange={() =>
                  setSel((p) =>
                    p.includes(c.registro)
                      ? p.filter((x) => x !== c.registro)
                      : [...p, c.registro],
                  )
                }
              />
              <span className="w-20 shrink-0 text-dhl-red">{c.registro}</span>
              <span className="flex-1 truncate">{c.nome}</span>
              <span className="w-16 shrink-0 truncate text-neutral-500">{c.filial}</span>
            </label>
          ))}
        </div>

        <button
          type="button"
          disabled={sel.length === 0 || mDesligar.isPending}
          onClick={() => mDesligar.mutate()}
          className="mt-2 flex items-center gap-2 rounded-xl border border-dhl-red bg-dhl-red px-3 py-1.5 text-[11px] font-bold uppercase text-dhl-cream transition-all hover:-translate-y-0.5 disabled:opacity-40"
        >
          <Trash2 className="size-3.5" /> Marcar como desligado ({sel.length})
        </button>
      </section>

      <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3">
        <h3 className="mb-2 text-[12px] font-extrabold uppercase text-dhl-red">
          Base de desligados ({desligados.length})
        </h3>
        <div className="max-h-[420px] overflow-auto rounded-xl border border-dhl-red/20 bg-white">
          {desligados.length === 0 && (
            <p className="p-3 text-[11px] font-semibold text-neutral-500">
              Nenhum colaborador desligado.
            </p>
          )}
          {desligados.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-2 border-b border-dhl-red/10 px-2 py-1 text-[11px] font-bold text-neutral-800 last:border-0"
            >
              <span className="w-20 shrink-0 text-dhl-red">{r.registro}</span>
              <span className="flex-1 truncate">{r.nome}</span>
              <span className="w-16 shrink-0 truncate text-neutral-500">{r.filial}</span>
              <button
                type="button"
                disabled={inativos.has(normalizaChave(r.registro))}
                onClick={() => mRestaurar.mutate(r.registro)}
                title={inativos.has(normalizaChave(r.registro)) ? "Reative o status no Head Count para voltar ao Farol" : "Reativar na base"}
                className="flex items-center gap-1 rounded-lg border border-dhl-red px-2 py-0.5 text-[10px] font-bold uppercase text-dhl-red transition-all hover:bg-dhl-yellow"
              >
                <RotateCcw className="size-3" /> Reativar
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] font-semibold text-dhl-red/70">
          Colaboradores desligados não entram em nenhum cálculo, gráfico ou tabela do Farol.
        </p>
      </section>
    </div>
  );
}
