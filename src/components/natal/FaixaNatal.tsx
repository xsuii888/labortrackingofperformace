/** Decoração de Natal: faixa no fluxo da página (sem camadas sobrepostas). Desligue em NATAL_ATIVO. */
export const NATAL_ATIVO = true;

const CORES = ["bg-dhl-red", "bg-dhl-yellow", "bg-dhl-green", "bg-dhl-blue"];

export function FaixaNatal() {
  if (!NATAL_ATIVO) return null;
  return (
    <div aria-label="Decoração de Natal" role="img" className="natal-faixa relative w-full overflow-hidden border-b-2 border-dhl-yellow bg-dhl-red-dark text-dhl-cream">
      <div className="flex items-center justify-center gap-3 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest sm:text-sm">
        <span aria-hidden>🎄</span>
        <span>Boas festas · Feliz Natal DHL</span>
        <span aria-hidden>🎁</span>
      </div>
      <div aria-hidden className="flex justify-between px-2 pb-1">
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className={`natal-luz size-2 rounded-full ${CORES[i % CORES.length]} ${i >= 14 ? "hidden sm:block" : ""}`}
            style={{ animationDelay: `${(i % 4) * 0.4}s` }}
          />
        ))}
      </div>
    </div>
  );
}
