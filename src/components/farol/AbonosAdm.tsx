import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ATIVIDADES, siglaFilial, type Atividade } from "@/lib/farol";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";

const sel =
  "rounded-xl border border-dhl-red/40 bg-white px-2 py-1.5 text-xs font-semibold text-dhl-red";

export function AbonosAdm() {
  const qc = useQueryClient();
  const { data: datas } = useDatasDisponiveis();
  const [dia, setDia] = useState("");
  const diaAtivo = dia || datas?.[0] || "";
  const [filial, setFilial] = useState("");
  const [turno, setTurno] = useState("");
  const [salvando, setSalvando] = useState("");
  const { data: rows = [], isLoading } = useFarolData(diaAtivo ? [diaAtivo] : []);

  const filiais = useMemo(
    () => [...new Set(rows.map((r) => r.filial))].filter(Boolean).sort(),
    [rows],
  );
  const turnos = useMemo(
    () =>
      [...new Set(rows.filter((r) => !filial || r.filial === filial).map((r) => r.turno))]
        .filter(Boolean)
        .sort(),
    [rows, filial],
  );
  const lista = useMemo(
    () =>
      filial
        ? rows
            .filter((r) => r.filial === filial && (!turno || r.turno === turno) && r.considerado)
            .sort((a, b) => a.nome.localeCompare(b.nome))
        : [],
    [rows, filial, turno],
  );

  async function alternar(registro: string, at: Atividade, abonado: boolean) {
    const k = `${registro}|${at}`;
    setSalvando(k);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const t = (supabase as any).from("abonos");
    const { error } = abonado
      ? await t.delete().eq("dia", diaAtivo).eq("registro", registro).eq("atividade", at)
      : await t.insert({ dia: diaAtivo, registro, atividade: at });
    setSalvando("");
    if (error) {
      toast.error("Não foi possível salvar o abono.");
      return;
    }
    toast.success(abonado ? "Abono removido." : `${at} abonado.`);
    await qc.invalidateQueries({ queryKey: ["farol"] });
  }

  return (
    <section className="rounded-2xl border border-dhl-red/30 bg-dhl-cream p-3">
      <h2 className="mb-2 text-sm font-extrabold text-dhl-red uppercase">Abonar lançamentos</h2>
      <div className="mb-3 flex flex-wrap gap-2">
        <select
          aria-label="Dia"
          className={sel}
          value={diaAtivo}
          onChange={(e) => setDia(e.target.value)}
        >
          {(datas ?? []).map((d) => (
            <option key={d} value={d}>
              {d.split("-").reverse().join("/")}
            </option>
          ))}
        </select>
        <select
          aria-label="Filial"
          className={sel}
          value={filial}
          onChange={(e) => {
            setFilial(e.target.value);
            setTurno("");
          }}
        >
          <option value="">Escolha a filial</option>
          {filiais.map((f) => (
            <option key={f} value={f}>
              {siglaFilial(f)}
            </option>
          ))}
        </select>
        <select
          aria-label="Turno"
          className={sel}
          value={turno}
          onChange={(e) => setTurno(e.target.value)}
        >
          <option value="">Todos os turnos</option>
          {turnos.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      {isLoading ? (
        <Loader2 className="mx-auto size-6 animate-spin text-dhl-red" />
      ) : !filial ? (
        <p className="text-xs text-neutral-600">Escolha uma filial para ver os colaboradores.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-dhl-red text-dhl-cream">
                <th className="p-1.5 text-left">Nome</th>
                <th className="p-1.5 text-left">Turno</th>
                {ATIVIDADES.map((a) => (
                  <th key={a} className="p-1.5">
                    {a}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lista.map((r) => (
                <tr key={r.registro} className="border-b border-dhl-red/10 bg-white">
                  <td className="p-1.5 font-semibold">{r.nome}</td>
                  <td className="p-1.5">{r.turno}</td>
                  {ATIVIDADES.map((a) => {
                    const m = r.marcas[a];
                    const k = `${r.registro}|${a}`;
                    return (
                      <td key={a} className="p-1.5 text-center">
                        {m.feito && !m.abonado ? (
                          <span className="font-bold text-green-700">OK</span>
                        ) : (
                          <button
                            type="button"
                            disabled={salvando === k}
                            onClick={() => alternar(r.registro, a, !!m.abonado)}
                            className={`rounded-lg border border-dhl-red px-2 py-0.5 font-bold ${
                              m.abonado
                                ? "bg-dhl-red text-dhl-cream"
                                : "bg-white text-dhl-red hover:bg-dhl-yellow"
                            }`}
                          >
                            {m.abonado ? "Abonado ✕" : "Abonar"}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!lista.length && <p className="p-2 text-xs text-neutral-600">Nenhum colaborador.</p>}
        </div>
      )}
    </section>
  );
}
