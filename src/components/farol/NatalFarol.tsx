import { Snowflake } from "lucide-react";

const FLOCOS = Array.from({ length: 32 }, (_, i) => ({
  esquerda: `${(i * 37 + 3) % 100}%`,
  tamanho: 9 + (i % 4) * 4,
  duracao: `${16 + (i % 7) * 3}s`,
  atraso: `${-(i * 2.7)}s`,
}));

/** Neve atrás do conteúdo, sem interferir nos cliques ou nas capturas. */
export function NeveFarol({ pausada }: { pausada: boolean }) {
  return <div aria-hidden="true" data-testid="neve-farol" data-pausada={pausada}
    className="neve-farol pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
    {FLOCOS.map((floco, i) => <Snowflake key={i} className="neve-farol-floco absolute text-farol-neve"
      size={floco.tamanho} strokeWidth={1.6} style={{ left: floco.esquerda,
        animationDuration: floco.duracao, animationDelay: floco.atraso }} />)}
  </div>;
}

/** Gorro decorativo separado da marca DHL. */
export function GorroFarol() {
  return <svg aria-hidden="true" data-testid="gorro-farol" viewBox="0 0 64 52"
    className="pointer-events-none absolute -top-3 left-0 h-8 w-10 -rotate-12 overflow-visible">
    <path d="M8 39C11 20 22 4 39 6c11 1 14 11 14 19L42 23C34 17 29 23 29 39Z" className="fill-dhl-red" />
    <path d="M10 37c9-1 18-1 27 1l-1 9c-9-2-18-2-27-1Z" className="fill-farol-neve stroke-dhl-gray" strokeWidth="1" />
    <circle cx="53" cy="26" r="7" className="fill-farol-neve stroke-dhl-gray" strokeWidth="1" />
    <path d="M15 30c4-10 9-15 16-18" className="stroke-dhl-red-dark" fill="none" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}