import { Link } from "@tanstack/react-router";
import { Filter, Home, Snowflake } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { FiltrosPanel } from "./FiltrosPanel";
import { SairConta } from "./SairConta";
import { FundoPalavras } from "./FundoPalavras";
import { GorroFarol, NeveFarol } from "./NatalFarol";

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
      <h2 className="bg-dhl-red px-2 py-1.5 text-center text-[11px] font-bold tracking-wide text-dhl-cream uppercase">
        {titulo}
      </h2>
      <div className={`min-h-0 flex-1 p-2 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export function Layout({
  titulo,
  children,
  comFiltros = true,
  natal = false,
}: {
  titulo: string;
  children: ReactNode;
  comFiltros?: boolean;
  natal?: boolean;
}) {
  const [nevePausada, setNevePausada] = useState(false);
  return (
    <div className="relative isolate min-h-screen w-full bg-dhl-yellow">
    <FundoPalavras />
    {natal && <NeveFarol pausada={nevePausada} />}
    <div className="relative z-10 mx-auto w-full max-w-[1600px] p-2 text-[clamp(13px,0.85vw+9px,16px)] text-foreground 2xl:p-3">
      <header className="mb-2 flex items-stretch gap-2">
        <Link
          to="/"
          className="flex w-16 shrink-0 items-center justify-center rounded-2xl border border-dhl-red/30 bg-dhl-cream shadow-sm transition-transform hover:scale-[1.03]"
        >
          <span className={`relative inline-flex ${natal ? "pt-2" : ""}`}>
            <LogoDHL className="text-2xl" />
            {natal && <GorroFarol />}
          </span>
        </Link>
        <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl bg-dhl-red px-3 py-2 shadow-sm">
          <h1 className="text-center text-base font-extrabold tracking-wide text-dhl-cream uppercase sm:text-xl">
            {titulo}
          </h1>
        </div>
        <Link
          to="/"
          className="hidden items-center gap-1 rounded-2xl border border-dhl-red/30 bg-dhl-cream px-3 text-dhl-red shadow-sm transition-colors hover:bg-dhl-yellow md:flex"
          aria-label="Hub"
        >
          <Home className="size-4" />
        </Link>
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
        {natal && <button type="button" aria-label={nevePausada ? "Retomar neve" : "Pausar neve"}
          title={nevePausada ? "Retomar neve" : "Pausar neve"} aria-pressed={nevePausada}
          onClick={() => setNevePausada((p) => !p)}
          className="flex w-9 shrink-0 items-center justify-center rounded-2xl border border-dhl-red/30 bg-dhl-cream text-dhl-red transition-colors hover:bg-dhl-yellow">
          <Snowflake className={`size-4 ${nevePausada ? "opacity-40" : ""}`} />
        </button>}
        <SairConta />
      </header>

      {children}
    </div>
    </div>
  );
}
