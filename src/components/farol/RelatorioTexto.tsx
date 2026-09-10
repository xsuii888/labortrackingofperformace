import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Painel } from "@/components/farol/Layout";
import { ATIVIDADES, siglaFilial, type ColabRow } from "@/lib/farol";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";

const NOME_TURNO: Record<string, string> = {
  "1º TURNO": "Primeiro Turno",
  "2º TURNO": "Segundo Turno",
  "3º TURNO": "Terceiro Turno",
};

function pct(ok: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((ok / total) * 100)}%`;
}

function blocoTexto(filial: string, turno: string, linhas: ColabRow[]) {
  const base = linhas.filter((r) => r.considerado);
  const aderencia = ATIVIDADES.map(
    (a) => `${a}: ${pct(base.filter((r) => r.marcas[a].feito).length, base.length)}`,
  ).join("\n");
  const pendentes = base.filter((r) => !r.marcas.ISTART.feito).length;
  const detalhes = pendentes
    ? `${pendentes} colaboradores estão pendentes de iniciar os lançamentos.`
    : "Todos os colaboradores iniciaram os lançamentos.";

  return [
    `Filial ${siglaFilial(filial)} - Parcial ${NOME_TURNO[turno] ?? turno}`,
    "",
    "Aderência:",
    aderencia,
    "",
    "Detalhes:",
    detalhes,
    "",
    "Observação: Sem observações.",
  ].join("\n");
}

/** Gera o texto de parcial por filial e turno, pronto para copiar. */
export function RelatorioTexto() {
  const { data: datas } = useDatasDisponiveis();
  const dia = datas?.[0];
  const { data: rows = [], isLoading } = useFarolData(dia ? [dia] : []);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);

  const filiais = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) if (r.considerado && r.filial) set.add(r.filial);
    return [...set].sort((a, b) => siglaFilial(a).localeCompare(siglaFilial(b)));
  }, [rows]);

  const ativas = selecionadas.length ? selecionadas : filiais;

  const texto = useMemo(() => {
    const blocos: string[] = [];
    for (const f of ativas) {
      const daFilial = rows.filter((r) => r.filial === f && r.considerado);
      const turnos = [...new Set(daFilial.map((r) => r.turno).filter(Boolean))].sort();
      for (const t of turnos) blocos.push(blocoTexto(f, t, daFilial.filter((r) => r.turno === t)));
    }
    return blocos.join("\n\n\n");
  }, [ativas, rows]);

  const copiar = async () => {
    await navigator.clipboard.writeText(texto);
    toast.success("Texto copiado");
  };

  const toggle = (f: string) =>
    setSelecionadas((p) => (p.includes(f) ? p.filter((x) => x !== f) : [...p, f]));

  return (
    <Painel titulo={`Parcial em texto${dia ? ` — ${dia.split("-").reverse().join("/")}` : ""}`}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {filiais.map((f) => {
            const on = selecionadas.includes(f);
            return (
              <button
                key={f}
                type="button"
                onClick={() => toggle(f)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase transition-colors ${
                  on
                    ? "border-dhl-red bg-dhl-red text-dhl-cream"
                    : "border-dhl-red/40 bg-white text-dhl-red hover:bg-dhl-yellow"
                }`}
              >
                {siglaFilial(f)}
              </button>
            );
          })}
          {!filiais.length && !isLoading && (
            <p className="text-[11px] font-semibold text-neutral-600">Sem dados no dia mais recente.</p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={copiar}
            disabled={!texto}
            className="flex items-center gap-1.5 rounded-lg bg-dhl-red px-3 py-1.5 text-[11px] font-bold text-dhl-cream uppercase disabled:opacity-50"
          >
            <Copy className="size-3.5" /> Copiar
          </button>
        </div>

        <pre className="max-h-[60vh] overflow-auto rounded-xl border border-dhl-red/30 bg-white p-3 text-[12px] leading-relaxed font-semibold whitespace-pre-wrap text-neutral-800">
          {isLoading ? "Carregando…" : texto}
        </pre>
      </div>
    </Painel>
  );
}
