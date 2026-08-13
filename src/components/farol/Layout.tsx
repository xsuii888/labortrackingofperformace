import { Link, useRouterState } from "@tanstack/react-router";
import { Filter, Home } from "lucide-react";
import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { FiltrosPanel } from "./FiltrosPanel";
import { FundoPalavras } from "./FundoPalavras";

/** Marca textual da DHL — apenas escrita, em vermelho. */
export function LogoDHL({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-black tracking-[-0.06em] text-dhl-red italic select-none ${className}`}
    >
      DHL
    </span>
  );
}

/** Card padrão de gráfico/seção: mesma borda, raio, cabeçalho e espaçamento. */
export function Painel({
  titulo,
  children,
  className = "",
  bodyClassName = "",
}: {
  titulo: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`animate-in fade-in-0 slide-in-from-bottom-2 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-dhl-red/40 bg-dhl-cream shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${className}`}
    >
      <h2 className="bg-dhl-red px-3 py-2 text-center text-[11px] font-bold tracking-wide text-dhl-cream uppercase">
        {titulo}
      </h2>
      <div className={`min-h-0 flex-1 p-3 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export function Layout({
  titulo,
  children,
  comFiltros = true,
}: {
  titulo: string;
  children: ReactNode;
  comFiltros?: boolean;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const abas = [
    { to: "/farol", label: "Farol" },
    { to: "/pdpc", label: "PD/PC" },
    { to: "/adm", label: "ADM" },
  ];

  return (
    <div className="relative min-h-screen w-full bg-dhl-yellow">
    <FundoPalavras />
    <div className="relative z-10 mx-auto w-full max-w-[1600px] p-3 text-[clamp(13px,0.85vw+9px,16px)] text-foreground 2xl:p-5">
      <header className="mb-3 flex items-stretch gap-2">
        <Link
          to="/"
          className="flex w-16 shrink-0 items-center justify-center rounded-2xl border border-dhl-red/30 bg-dhl-cream shadow-sm transition-transform hover:scale-[1.03]"
        >
          <LogoDHL className="text-2xl" />
        </Link>
        <div className="flex flex-1 items-center justify-center rounded-2xl bg-dhl-red px-3 py-2 shadow-sm">
          <h1 className="text-center text-base font-extrabold tracking-wide text-dhl-cream uppercase sm:text-xl">
            {titulo}
          </h1>
        </div>
        <nav className="hidden items-center gap-1 rounded-2xl border border-dhl-red/30 bg-dhl-cream px-2 shadow-sm md:flex">
          <Link
            to="/"
            className="rounded-xl px-2 py-1 text-dhl-red transition-colors hover:bg-dhl-yellow"
            aria-label="Hub"
          >
            <Home className="size-4" />
          </Link>
          {abas.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className={`rounded-xl px-3 py-1 text-xs font-bold uppercase transition-colors ${
                path === a.to ? "bg-dhl-red text-dhl-cream" : "text-dhl-red hover:bg-dhl-yellow"
              }`}
            >
              {a.label}
            </Link>
          ))}
        </nav>
        {comFiltros && (
          <Sheet>
            <SheetTrigger className="flex w-14 shrink-0 items-center justify-center rounded-2xl border border-dhl-red/30 bg-dhl-cream text-dhl-red shadow-sm transition-all hover:scale-[1.03] hover:bg-dhl-yellow">
              <Filter className="size-5" />
            </SheetTrigger>
            <SheetContent className="flex w-[320px] flex-col bg-dhl-cream p-0 sm:w-[360px] [&>button:first-of-type]:hidden">
              <FiltrosPanel />
            </SheetContent>
          </Sheet>
        )}
      </header>

      <nav className="mb-3 flex gap-2 md:hidden">
        {abas.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className={`flex-1 rounded-xl border border-dhl-red/30 px-2 py-1.5 text-center text-[11px] font-bold uppercase transition-colors ${
              path === a.to ? "bg-dhl-red text-dhl-cream" : "bg-dhl-cream text-dhl-red"
            }`}
          >
            {a.label}
          </Link>
        ))}
      </nav>

      {children}
    </div>
    </div>
  );
}
