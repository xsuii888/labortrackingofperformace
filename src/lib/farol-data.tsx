import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  aplicaFiltros,
  buildRows,
  filiaisComDados,
  type AbsEntry,
  type Filtros,
  type HeadCount,
  type LmsEntry,
} from "./farol";

async function fetchAll<T>(table: string, cols: string, data?: string) {
  const out: T[] = [];
  const size = 1000;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;
  for (let from = 0; ; from += size) {
    let q = client.from(table).select(cols).range(from, from + size - 1);
    if (data) q = q.eq("data", data);
    const { data: rows, error } = await q;
    if (error) throw error;
    out.push(...((rows ?? []) as unknown as T[]));
    if (!rows || rows.length < size) break;
  }
  return out;
}


export function useDatasDisponiveis() {
  return useQuery({
    queryKey: ["datas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lms_entries")
        .select("data")
        .order("data", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return [...new Set((data ?? []).map((d) => d.data as string))];
    },
  });
}

export function useFarolData(dataSel: string) {
  return useQuery({
    queryKey: ["farol", dataSel],
    queryFn: async () => {
      const [hc, lms, abs] = await Promise.all([
        fetchAll<HeadCount>("head_count", "matricula,user_lms,nome,gestor,cargo,filial,regiao,turno,status"),
        fetchAll<LmsEntry>("lms_entries", "data,user_lms,atividade,total_seg,jnpdbrk_seg", dataSel),
        fetchAll<AbsEntry>("abs_plus", "data,user_lms,presente,motivo", dataSel),
      ]);
      return buildRows(hc, lms, abs);
    },
    enabled: !!dataSel,
  });
}

type Ctx = {
  filtros: Filtros;
  setFiltros: (f: Filtros | ((p: Filtros) => Filtros)) => void;
  toggleFilial: (f: string) => void;
  limpar: () => void;
};

const FiltrosContext = createContext<Ctx | null>(null);

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

export function FiltrosProvider({ children }: { children: ReactNode }) {
  const [filtros, setFiltros] = useState<Filtros>({
    data: hoje(),
    regiao: null,
    filiais: [],
    turno: null,
    gestor: null,
  });

  const value = useMemo<Ctx>(
    () => ({
      filtros,
      setFiltros,
      toggleFilial: (f) =>
        setFiltros((p) => ({
          ...p,
          filiais: p.filiais.includes(f) ? p.filiais.filter((x) => x !== f) : [...p.filiais, f],
        })),
      limpar: () =>
        setFiltros((p) => ({ data: p.data, regiao: null, filiais: [], turno: null, gestor: null })),
    }),
    [filtros],
  );

  return <FiltrosContext.Provider value={value}>{children}</FiltrosContext.Provider>;
}

export function useFiltros() {
  const ctx = useContext(FiltrosContext);
  if (!ctx) throw new Error("useFiltros fora do provider");
  return ctx;
}

export function useFarol() {
  const { filtros } = useFiltros();
  const query = useFarolData(filtros.data);
  const todas = query.data ?? [];
  const rows = useMemo(() => aplicaFiltros(todas, filtros), [todas, filtros]);
  const comDados = useMemo(() => filiaisComDados(rows), [rows]);
  return { ...query, todas, rows, comDados };
}
