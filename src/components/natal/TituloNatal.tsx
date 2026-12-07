import type { ReactNode } from "react";
import { NATAL_ATIVO } from "./FaixaNatal";

const CORES = ["bg-dhl-yellow", "bg-dhl-green", "bg-dhl-cream", "bg-dhl-blue"];

/** Enfeita a barra de título do Farol dentro do próprio fluxo, sem cobrir conteúdo. */
export function TituloNatal({ children }: { children: ReactNode }) {
  if (!NATAL_ATIVO) return <>{children}</>;
  return (
    <div className="flex w-full flex-col items-center gap-1">
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-lg sm:text-2xl">🎄</span>
        {children}
        <span aria-hidden className="text-lg sm:text-2xl">🎅</span>
      </div>
      <div aria-hidden className="flex w-full max-w-md justify-between">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className={`natal-luz size-1.5 rounded-full ${CORES[i % CORES.length]}`} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />
        ))}
      </div>
    </div>
  );
}
