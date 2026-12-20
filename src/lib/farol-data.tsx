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
import {
  carregarDadosFarol,
  carregarDatasFarol,
  carregarUltimaAtualizacaoFarol,
} from "./farol-data.functions";
import { trabalhaNoDia } from "./escala";
import { resolverSetorHub } from "./hub-setores";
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

export function useDatasDisponiveis() {
  return useQuery({
    queryKey: ["datas"],
    queryFn: () => carregarDatasFarol(),
  });
}

/** Data/hora da última importação do Report Summary. */
export function useUltimaAtualizacao() {
  return useQuery({
    queryKey: ["ultima-atualizacao"],
    queryFn: () => carregarUltimaAtualizacaoFarol(),
  });
}

export function useFarolData(datasSel: string[]) {
  const chaveDatas = [...datasSel].sort().join(",");
  return useQuery({
    queryKey: ["farol", chaveDatas],
    queryFn: async () => {
      const dias = chaveDatas.split(",").filter(Boolean);
      const dados = await carregarDadosFarol({ data: { dias } });
      const hcTodos = dados.hcTodos as HeadCount[];
      const users = dados.users as UserMaint[];
      const primeiros = dados.primeiros;
      const historico = dados.historico;
      const vigencias = dados.vigencias as UsuarioVigencia[];
      // Todo o farol (gráficos, ranking, turnos e tabela) considera só AUX LOG I e II.
      const hc = hcTodos.filter((h) => ehAuxiliar(h.cargo));
      return dados.porDia.flatMap(({ dia, lanc, aus, abonos }) =>
        buildRows(
          hc,
          users,
          lanc as Lancamento[],
          aus as Ausencia[],
          dia,
          trabalhaNoDia,
          primeiros,
          abonos,
          historico,
          vigencias,
        ),
      ).map((row) => ({ ...row, setorHub: resolverSetorHub(row.filial, row.gestor, row.turno, dados.setoresHub) }));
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
  const [filtros, setFiltros] = useState<Filtros>(() => ({ ...FILTROS_PADRAO([hoje()]), incluirHubPrincipal: true }));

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
      limpar: () => setFiltros((p) => ({ ...FILTROS_PADRAO(p.datas), incluirHubPrincipal: true })),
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
