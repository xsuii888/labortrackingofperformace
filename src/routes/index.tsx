import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Gauge, LineChart, Loader2, LogOut, Settings } from "lucide-react";
import { LogoDHL } from "@/components/farol/Layout";
import { sair, useSessao } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hub Operacional DHL | Farol, PD/PC e ADM" },
      {
        name: "description",
        content:
          "Escolha entre os módulos Farol de Lançamentos, PD/PC e ADM da operação DHL em um hub único e rápido.",
      },
      { property: "og:title", content: "Hub Operacional DHL | Farol, PD/PC e ADM" },
      {
        property: "og:description",
        content: "Portal de acesso aos módulos Farol de Lançamentos, PD/PC e ADM da operação DHL.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Hub,
});

type CardHub = {
  to: "/farol" | "/pdpc" | "/adm";
  titulo: string;
  descricao: string;
  Icone: typeof Gauge;
  alinhamento: string;
  atraso: string;
};

const CARDS: CardHub[] = [
  {
    to: "/farol",
    titulo: "FAROL",
    descricao: "Aderência diária dos lançamentos por filial, turno e colaborador.",
    Icone: Gauge,
    alinhamento: "md:mr-auto md:-translate-x-2 animate-in slide-in-from-left-8",
    atraso: "",
  },
  {
    to: "/pdpc",
    titulo: "PD / PC",
    descricao: "Indicadores de produtividade e performance da operação.",
    Icone: LineChart,
    alinhamento: "md:ml-auto md:translate-x-2 animate-in slide-in-from-right-8",
    atraso: "delay-150",
  },
  {
    to: "/adm",
    titulo: "ADM",
    descricao: "Importação e manutenção de todas as bases do sistema.",
    Icone: Settings,
    alinhamento: "md:mr-auto md:-translate-x-2 animate-in slide-in-from-left-8",
    atraso: "delay-300",
  },
];

function Hub() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { sessao, isLoading } = useSessao();
  const liberado = sessao.perfil?.status_acesso === "aprovado" && sessao.perfil.senha_definida;

  useEffect(() => {
    if (!isLoading && !liberado) navigate({ to: "/auth", replace: true });
  }, [isLoading, liberado, navigate]);

  if (!liberado)
    return (
      <main className="flex min-h-screen items-center justify-center bg-dhl-yellow">
        <Loader2 className="size-8 animate-spin text-dhl-red" />
      </main>
    );

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-dhl-yellow px-4 py-10">
      <header className="animate-in fade-in-0 slide-in-from-top-4 mb-8 text-center duration-500">
        <LogoDHL className="text-5xl sm:text-6xl" />
        <p className="mt-2 text-sm font-bold tracking-[0.3em] text-dhl-red/70 uppercase">
          Sistemas da Operação
        </p>
        <p className="mt-3 text-xs font-semibold text-neutral-700">
          {sessao.email}
          {sessao.isAdmin ? " · Administrador" : ""}
        </p>
        <button
          onClick={async () => {
            await sair(qc);
            navigate({ to: "/auth", replace: true });
          }}
          className="mt-2 inline-flex items-center gap-1 rounded-xl border border-dhl-red/40 bg-dhl-cream px-3 py-1 text-[11px] font-bold text-dhl-red uppercase transition-colors hover:bg-white"
        >
          <LogOut className="size-3.5" /> Sair
        </button>
      </header>

      <div className="flex w-full max-w-4xl flex-col gap-5">
        {CARDS.map(({ to, titulo, descricao, Icone, alinhamento, atraso }) => (
          <button
            key={to}
            onClick={() => navigate({ to })}
            className={`group w-full rounded-[2rem] border border-white/60 bg-dhl-cream/70 p-6 text-left shadow-lg ring-1 ring-dhl-red/10 backdrop-blur-md transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl active:scale-[0.99] md:w-[85%] ${alinhamento} ${atraso} fade-in-0`}
          >
            <div className="flex items-center gap-5">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-dhl-red text-dhl-cream shadow-md transition-transform duration-500 group-hover:scale-110 sm:size-18">
                <Icone className="size-8 sm:size-10" />
              </span>
              <span>
                <span className="block text-2xl font-black tracking-tight text-dhl-red sm:text-4xl">
                  {titulo}
                </span>
                <span className="mt-1 block text-xs font-semibold text-neutral-700 sm:text-sm">
                  {descricao}
                </span>
              </span>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}
