import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Loader2, Search, X } from "lucide-react";
import { carregarComparacao, type LinhaComparacao } from "@/lib/comparacao";

const ROTULO: Record<LinhaComparacao["situacao"], string> = {
  divergente: "Divergente",
  nao_divergente: "Não divergente",
};

const COR: Record<LinhaComparacao["situacao"], string> = {
  divergente: "bg-red-100 text-red-800 border-red-300",
  nao_divergente: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

/** Cruzamento ABS Head Count → User Maintenance → Report Summary. */
export function ComparacaoBases() {
  const [dia, setDia] = useState<string>("");
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["comparacao", dia],
    queryFn: () => carregarComparacao(dia || null),
  });

  const linhas = data?.linhas ?? [];
  const filtradas = useMemo(() => {
    const t = busca.trim().toUpperCase();
    return linhas.filter(
      (l) =>
        (!situacao || l.situacao === situacao) &&
        (!t ||
          l.registro.toUpperCase().includes(t) ||
          l.nome.toUpperCase().includes(t) ||
          l.gestorHc.toUpperCase().includes(t) ||
          l.gestorUm.toUpperCase().includes(t)),
    );
  }, [linhas, busca, situacao]);

  const resumo = useMemo(() => {
    const c = { divergente: 0, nao_divergente: 0 };
    for (const l of linhas) c[l.situacao] += 1;
    return c;
  }, [linhas]);

  return (
    <section className="animate-in fade-in-0 flex flex-col gap-3 overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-dhl-red/70" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar registro, nome ou gestor"
            className="w-full rounded-xl border border-dhl-red/30 bg-white py-1.5 pr-7 pl-7 text-xs outline-none focus:border-dhl-red"
          />
          {busca && (
            <button
              onClick={() => setBusca("")}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-dhl-red/70 hover:text-dhl-red"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <select
          value={dia}
          onChange={(e) => setDia(e.target.value)}
          className="rounded-xl border border-dhl-red/30 bg-white px-2 py-1.5 text-xs text-dhl-red outline-none"
        >
          <option value="">Todos os dias</option>
          {(data?.dias ?? []).map((d) => (
            <option key={d} value={d}>
              {d.split("-").reverse().join("/")}
            </option>
          ))}
        </select>
        <select
          value={situacao}
          onChange={(e) => setSituacao(e.target.value)}
          className="rounded-xl border border-dhl-red/30 bg-white px-2 py-1.5 text-xs text-dhl-red outline-none"
        >
          <option value="">Todas as situações</option>
          {Object.entries(ROTULO).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2 text-[11px] font-bold">
        {(Object.keys(ROTULO) as LinhaComparacao["situacao"][]).map((s) => (
          <span key={s} className={`rounded-full border px-2 py-0.5 ${COR[s]}`}>
            {ROTULO[s]}: {resumo[s]}
          </span>
        ))}
      </div>

      <div className="max-h-[62vh] overflow-auto rounded-xl border border-dhl-red/20 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-8 text-xs text-dhl-red">
            <Loader2 className="size-4 animate-spin" /> Cruzando as bases…
          </div>
        ) : !filtradas.length ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            Nenhum registro encontrado. Importe as bases na aba correspondente.
          </p>
        ) : (
          <table className="w-full border-collapse text-[11px]">
            <thead className="sticky top-0 z-10 bg-dhl-red text-dhl-cream">
              <tr>
                {[
                  "Registro",
                  "Nome",
                  "Usuário",
                  "Filial",
                  "Turno",
                  "Gestor HC",
                  "Gestor UM",
                  "Usuário Gestor",
                  "Status UM",
                  "Situação",
                ].map((h) => (
                  <th key={h} className="px-2 py-1.5 text-left font-bold whitespace-nowrap">
                    {h}
                  </th>
                ))}
                <th className="px-2 py-1.5 text-center font-bold">IEND</th>
                <th className="px-2 py-1.5 text-left font-bold whitespace-nowrap">LMS</th>
                <th className="px-2 py-1.5 text-left font-bold whitespace-nowrap">HC</th>
                <th className="px-2 py-1.5 text-left font-bold whitespace-nowrap">Status LMS x HC</th>
                <th className="px-2 py-1.5 text-left font-bold">Gestor HC x UM</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map((l) => (
                <tr key={l.registro} className="border-b border-dhl-red/10 hover:bg-dhl-yellow/30">
                  <td className="px-2 py-1 font-semibold whitespace-nowrap">{l.registro}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.nome}</td>
                  <td className="px-2 py-1 font-semibold whitespace-nowrap">
                    {l.usuarioUm || <span className="text-red-600">não achado</span>}
                  </td>
                  <td className="px-2 py-1">{l.filial}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.turno}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.gestorHc}</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    {l.gestorUm || <span className="text-red-600">não achado</span>}
                  </td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.usuarioGestor || "—"}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.statusUm || "—"}</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    <span
                      className={`rounded-full border px-1.5 py-0.5 font-bold ${
                        l.situacaoMotivo === "Presente"
                          ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                          : l.abonado
                            ? "border-amber-300 bg-amber-100 text-amber-800"
                            : "border-red-300 bg-red-100 text-red-800"
                      }`}
                    >
                      {l.situacaoMotivo}
                      {l.situacaoMotivo !== "Presente" && (l.abonado ? " (abonado)" : " (não abonado)")}
                    </span>
                  </td>
                  <td className="px-2 py-1 text-center">
                    {l.marcas.IEND > 0 ? (
                      <span className="inline-flex items-center gap-0.5 font-bold text-emerald-700">
                        <Check className="size-3" />
                        {l.marcas.IEND > 1 ? l.marcas.IEND : ""}
                      </span>
                    ) : (
                      <X className="mx-auto size-3 text-red-600" />
                    )}
                  </td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.statusLms}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{l.statusHc}</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    <span
                      className={`rounded-full border px-1.5 py-0.5 font-bold ${
                        l.divergenciaStatus ? COR.divergente : COR.nao_divergente
                      }`}
                    >
                      {l.divergenciaStatus ? "Divergente" : "Não divergente"}
                    </span>
                  </td>
                  <td className="px-2 py-1">
                    <span className={`rounded-full border px-1.5 py-0.5 font-bold ${COR[l.situacao]}`}>
                      {ROTULO[l.situacao]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
