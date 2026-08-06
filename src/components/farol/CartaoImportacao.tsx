import { useState } from "react";
import { toast } from "sonner";
import { UploadCloud } from "lucide-react";
import { Painel } from "@/components/farol/Layout";
import { lerCsv, type LinhaBruta } from "@/lib/import-utils";

/** Card de upload de uma base, com estado de carregamento e feedback. */
export function CartaoImportacao({
  titulo,
  descricao,
  mapeamento,
  onArquivo,
}: {
  titulo: string;
  descricao: string;
  mapeamento: string[];
  onArquivo: (cabecalho: string[], linhas: LinhaBruta[], nome: string) => Promise<string>;
}) {
  const [carregando, setCarregando] = useState(false);

  return (
    <Painel titulo={titulo}>
      <p className="mb-2 text-[11px] font-semibold text-neutral-700">{descricao}</p>
      <ul className="mb-3 space-y-0.5 text-[10px] text-neutral-600">
        {mapeamento.map((m) => (
          <li key={m} className="rounded-md bg-white/70 px-2 py-0.5">
            {m}
          </li>
        ))}
      </ul>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-dhl-red px-3 py-2 text-xs font-bold text-dhl-cream transition-all hover:-translate-y-0.5 hover:brightness-110 active:scale-95">
        <UploadCloud className="size-4" />
        {carregando ? "Processando…" : "Selecionar arquivo CSV"}
        <input
          type="file"
          accept=".csv,text/csv,text/plain"
          className="hidden"
          disabled={carregando}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setCarregando(true);
            try {
              const { cabecalho, linhas } = lerCsv(await file.text());
              toast.success(await onArquivo(cabecalho, linhas, file.name));
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Falha na importação");
            } finally {
              setCarregando(false);
              e.target.value = "";
            }
          }}
        />
      </label>
    </Painel>
  );
}
