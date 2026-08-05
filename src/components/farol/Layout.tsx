import { Link, useRouterState } from "@tanstack/react-router";
import { Filter } from "lucide-react";
import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { FiltrosPanel } from "./FiltrosPanel";

export function Painel({
  titulo,
  children,
  className = "",
}: {
  titulo: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex min-h-0 flex-col overflow-hidden rounded-sm border-2 border-dhl-red bg-dhl-cream ${className}`}
    >
      <h2 className="bg-dhl-red px-2 py-1 text-center text-[11px] font-bold tracking-wide text-dhl-cream uppercase">
        {titulo}
      </h2>
      <div className="min-h-0 flex-1 p-2">{children}</div>
    </section>
  );
}

export function Layout({ titulo, children }: { titulo: string; children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const abas = [
    { to: "/", label: "Diário" },
    { to: "/colaboradores", label: "Colaborador" },
    { to: "/admin", label: "Importar" },
  ];

  return (
    <div className="min-h-screen bg-dhl-yellow p-2 text-foreground">
      <header className="mb-2 flex items-stretch gap-2">
        <div className="flex w-16 shrink-0 items-center justify-center rounded-sm border-2 border-dhl-red bg-dhl-cream">
          <span className="text-xl leading-none font-black tracking-tighter text-dhl-red italic">
            DHL
          </span>
        </div>
        <div className="flex flex-1 items-center justify-center rounded-sm bg-dhl-red px-3 py-2">
          <h1 className="text-center text-base font-extrabold tracking-wide text-dhl-cream uppercase sm:text-xl">
            {titulo}
          </h1>
        </div>
        <nav className="hidden items-center gap-1 rounded-sm border-2 border-dhl-red bg-dhl-cream px-2 md:flex">
          {abas.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className={`rounded-sm px-3 py-1 text-xs font-bold uppercase ${
                path === a.to ? "bg-dhl-red text-dhl-cream" : "text-dhl-red hover:bg-dhl-yellow"
              }`}
            >
              {a.label}
            </Link>
          ))}
        </nav>
        <Sheet>
          <SheetTrigger className="flex w-14 shrink-0 items-center justify-center rounded-sm border-2 border-dhl-red bg-dhl-cream text-dhl-red transition-colors hover:bg-dhl-yellow">
            <Filter className="size-6" />
          </SheetTrigger>
          <SheetContent className="w-[320px] overflow-y-auto bg-dhl-cream p-0 sm:w-[360px]">
            <FiltrosPanel />
          </SheetContent>
        </Sheet>
      </header>

      <nav className="mb-2 flex gap-1 md:hidden">
        {abas.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className={`flex-1 rounded-sm border-2 border-dhl-red px-2 py-1 text-center text-[11px] font-bold uppercase ${
              path === a.to ? "bg-dhl-red text-dhl-cream" : "bg-dhl-cream text-dhl-red"
            }`}
          >
            {a.label}
          </Link>
        ))}
      </nav>

      {children}
    </div>
  );
}
