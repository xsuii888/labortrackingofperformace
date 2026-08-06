import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Gauge, LineChart } from "lucide-react";
import { LogoDHL } from "@/components/farol/Layout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hub Operacional DHL | Farol e PD/PC" },
      {
        name: "description",
        content:
          "Escolha entre o módulo Farol de Lançamentos e o módulo PD/PC da operação DHL em um hub único e rápido.",
      },
      { property: "og:title", content: "Hub Operacional DHL | Farol e PD/PC" },
      {
        property: "og:description",
        content: "Portal de acesso aos módulos Farol de Lançamentos e PD/PC da operação DHL.",
      },
    ],
  }),
  component: Hub,
});

type CardHub = {
  to: "/farol" | "/pdpc";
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
];

function Hub() {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-dhl-yellow px-4 py-10">
      <header className="animate-in fade-in-0 slide-in-from-top-4 mb-8 text-center duration-500">
        <LogoDHL className="text-5xl sm:text-6xl" />
        <p className="mt-2 text-sm font-bold tracking-[0.3em] text-dhl-red/70 uppercase">
          Sistemas da Operação
        </p>
      </header>

      <div className="flex w-full max-w-4xl flex-col gap-6">
        {CARDS.map(({ to, titulo, descricao, Icone, alinhamento, atraso }) => (
          <button
            key={to}
            onClick={() => navigate({ to })}
            className={`group w-full rounded-[2rem] border border-white/60 bg-dhl-cream/70 p-7 text-left shadow-lg ring-1 ring-dhl-red/10 backdrop-blur-md transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl active:scale-[0.99] md:w-[85%] ${alinhamento} ${atraso} fade-in-0`}
          >
            <div className="flex items-center gap-5">
              <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-dhl-red text-dhl-cream shadow-md transition-transform duration-500 group-hover:scale-110 sm:size-20">
                <Icone className="size-9 sm:size-11" />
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
