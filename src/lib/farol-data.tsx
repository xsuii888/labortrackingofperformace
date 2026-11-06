import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { trabalhaNoDia } from "./escala";
import type { UsuarioVigencia } from "./usuario-vigencia";
import {
  FILTROS_PADRAO,
  aplicaFiltros,
  buildRows,
  ehAuxiliar,
  filiaisComDados,
  type Ausencia,
  type Filtros,
  type HeadCount,
  type Lancamento,
  type UserMaint,
} from "./farol";

async function fetchAll<T>(table: string, cols: string, filtro?: { campo: string; valor: string }) {
  const out: T[] = [];
  const size = 1000;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;
  for (let from = 0; ; from += size) {
    let q = client
      .from(table)
      .select(cols)
      .range(from, from + size - 1);
    if (filtro) q = q.eq(filtro.campo, filtro.valor);
    const { data: rows, error } = await q;
    if (error) throw error;
    out.push(...((rows ?? []) as unknown as T[]));
    if (!rows || rows.length < size) break;
  }
  return out;
}

/** Usuários que já lançaram CLMANU em qualquer dia (Report Summary). */
async function fetchClmanu() {
  const out = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("report_summary")
      .select("usuario")
      .ilike("lancamento", "%CLMANU%")
      .range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) out.add(r.usuario);
    if (!data || data.length < 1000) break;
  }
  return [...out];
}

/** Primeiro dia com lançamento de cada usuário (Report Summary). */
async function fetchPrimeiros() {
  const out: { usuario: string; dia: string }[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .rpc("primeiro_lancamento_por_usuario")
      .range(from, from + size - 1);
    if (error) throw error;
    out.push(...((data ?? []) as { usuario: string; dia: string }[]));
    if (!data || data.length < size) break;
  }
  return out;
}

export function useDatasDisponiveis() {
  return useQuery({
    queryKey: ["datas"],
    queryFn: async () => {
      // Busca dia a dia (do mais recente ao mais antigo) para não esbarrar
      // no limite de linhas de uma única consulta.
      const dias: string[] = [];
      let cursor: string | null = null;
      for (let i = 0; i < 400; i++) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let q = (supabase as any)
          .from("report_summary")
          .select("dia")
          .order("dia", { ascending: false })
          .limit(1);
        if (cursor) q = q.lt("dia", cursor);
        const { data, error } = await q;
        if (error) throw error;
        const dia = (data as { dia: string }[] | null)?.[0]?.dia;
        if (!dia) break;
        dias.push(dia);
        cursor = dia;
      }
      return dias;
    },
  });
}

/** Data/hora da última importação do Report Summary. */
export function useUltimaAtualizacao() {
  return useQuery({
    queryKey: ["ultima-atualizacao"],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from("report_summary")
        .select("created_at")
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data as { created_at: string }[] | null)?.[0]?.created_at ?? null;
    },
  });
}

export function useFarolData(datasSel: string[]) {
  const chaveDatas = [...datasSel].sort().join(",");
  return useQuery({
    queryKey: ["farol", chaveDatas],
    queryFn: async () => {
      const dias = chaveDatas.split(",").filter(Boolean);
      const [hcTodos, users, primeiros, historico, vigencias, externos, clmanu] = await Promise.all([
        fetchAll<HeadCount>(
          "abs_head_count",
          "registro,nome,nome_norm,gestor,filial,cargo,turno,escala,usuario,user_norm,status",
        ),
        fetchAll<UserMaint>("user_maintenance", "usuario,user_norm,registro,gestor,status"),
        fetchPrimeiros(),
        fetchAll<{ usuario: string; registro: string }>("usuario_historico", "usuario,registro"),
        fetchAll<UsuarioVigencia>("usuario_vigencia", "registro,usuario,inicio"),
        fetchAll<{ registro: string }>("externos", "registro"),
        fetchClmanu(),
      ]);
      // Todo o farol (gráficos, ranking, turnos e tabela) considera só AUX LOG I e II.
      const hc = hcTodos.filter((h) => ehAuxiliar(h.cargo));
      const porDia = await Promise.all(
        dias.map(async (dia) => {
          const [lanc, aus, abonos] = await Promise.all([
            fetchAll<Lancamento>(
              "report_summary",
              "dia,usuario,user_norm,lancamento,tempo_sem_lunch_seg,tempo_com_lunch_seg",
              { campo: "dia", valor: dia },
            ),
            fetchAll<Ausencia>("abs_ausencia", "dia,registro,nome_norm,motivo", {
              campo: "dia",
              valor: dia,
            }),
            fetchAll<{ registro: string; atividade: string }>("abonos", "registro,atividade", {
              campo: "dia",
              valor: dia,
            }),
          ]);
          return buildRows(hc, users, lanc, aus, dia, trabalhaNoDia, primeiros, abonos, historico, vigencias, externos.map((e) => e.registro), clmanu);
        }),
      );
      return porDia.flat();
    },
    enabled: datasSel.length > 0,
  });
}

type ChaveLista = "datas" | "regioes" | "filiais" | "turnos" | "gestores" | "status";

type Ctx = {
  filtros: Filtros;
  setFiltros: (f: Filtros | ((p: Filtros) => Filtros)) => void;
  toggle: (campo: ChaveLista, valor: string) => void;
  toggleFilial: (f: string) => void;
  limpar: () => void;
};

const FiltrosContext = createContext<Ctx | null>(null);

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

export function FiltrosProvider({ children }: { children: ReactNode }) {
  const [filtros, setFiltros] = useState<Filtros>(() => FILTROS_PADRAO([hoje()]));

  const value = useMemo<Ctx>(() => {
    const toggle = (campo: ChaveLista, valor: string) =>
      setFiltros((p) => ({
        ...p,
        [campo]: p[campo].includes(valor)
          ? p[campo].filter((x) => x !== valor)
          : [...p[campo], valor],
      }));
    return {
      filtros,
      setFiltros,
      toggle,
      toggleFilial: (f) =>
        setFiltros((p) => ({
          ...p,
          gestores: [],
          filiais: p.filiais.includes(f) ? p.filiais.filter((x) => x !== f) : [...p.filiais, f],
        })),
      limpar: () => setFiltros((p) => FILTROS_PADRAO(p.datas)),
    };
  }, [filtros]);

  return <FiltrosContext.Provider value={value}>{children}</FiltrosContext.Provider>;
}

export function useFiltros() {
  const ctx = useContext(FiltrosContext);
  if (!ctx) throw new Error("useFiltros fora do provider");
  return ctx;
}

export function useFarol() {
  const { filtros, setFiltros } = useFiltros();
  const { data: datas } = useDatasDisponiveis();
  const ajustado = useRef(false);

  // Na primeira carga, posiciona na data mais recente com lançamentos.
  useEffect(() => {
    if (ajustado.current || !datas?.length) return;
    ajustado.current = true;
    if (!filtros.datas.some((d) => datas.includes(d)))
      setFiltros((p) => ({ ...p, datas: [datas[0] as string] }));
  }, [datas, filtros.datas, setFiltros]);

  const query = useFarolData(filtros.datas);
  const todas = useMemo(() => query.data ?? [], [query.data]);
  const rows = useMemo(() => aplicaFiltros(todas, filtros), [todas, filtros]);
  const comDados = useMemo(() => filiaisComDados(rows), [rows]);
  return { ...query, todas, rows, comDados };
}
