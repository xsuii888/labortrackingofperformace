/*
 * Enfeites de Halloween para as imagens dos reports.
 *
 * Diferente das decorações do site (que ficam atrás do conteúdo), estas faixas
 * são parte da própria imagem capturada: uma no topo e outra na base do report.
 * As cores são hex literal porque o capturador de imagem não resolve variáveis
 * CSS dentro dos atributos SVG.
 */

const NOITE = "#25170c";
const ABOBORA = "#f47600";
const BRILHO = "#ffeda8";

type EnfeiteProps = {
  size?: number;
  className?: string;
  opacity?: number;
};

/** Teia presa num canto da faixa. */
function Teia({ size = 60, className = "", opacity = 0.35 }: EnfeiteProps) {
  const passos = [0, 1, 2, 3, 4];
  const angulo = (p: number) => (p * 22.5 * Math.PI) / 180;
  const fios = [0.3, 0.52, 0.74, 0.96].map((f) => {
    const r = f * size;
    let d = "";
    for (let i = 0; i < passos.length; i++) {
      const x = r * Math.cos(angulo(i));
      const y = r * Math.sin(angulo(i));
      if (i === 0) d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      else {
        const meio = angulo(i - 0.5);
        const cr = r * 0.84;
        d += ` Q ${(cr * Math.cos(meio)).toFixed(1)} ${(cr * Math.sin(meio)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    }
    return d;
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className={className} aria-hidden style={{ opacity }}>
      <g stroke={BRILHO} fill="none" strokeLinecap="round">
        {passos.map((p) => (
          <line
            key={p}
            x1={0}
            y1={0}
            x2={(size * Math.cos(angulo(p))).toFixed(1)}
            y2={(size * Math.sin(angulo(p))).toFixed(1)}
            strokeWidth={Math.max(0.8, size / 90)}
          />
        ))}
        {fios.map((d, i) => (
          <path key={i} d={d} strokeWidth={Math.max(0.7, size / 110)} />
        ))}
      </g>
    </svg>
  );
}

/** Abóbora, com opcional de rosto talhado e brilho de vela. */
function Abobora({ size = 24, className = "", talhao = false }: EnfeiteProps & { talhao?: boolean }) {
  return (
    <svg viewBox="0 0 48 46" width={size} height={(size * 46) / 48} className={className} aria-hidden>
      {talhao && <ellipse cx="24" cy="28" rx="21" ry="19" fill={BRILHO} opacity="0.25" />}
      <path d="M25 13 C23 8 25 4 30 2 C28 7 28 10 27 14 Z" fill={NOITE} opacity="0.85" />
      <ellipse cx="24" cy="28" rx="15" ry="14" fill={ABOBORA} />
      <ellipse cx="12" cy="29" rx="8" ry="12" fill={ABOBORA} opacity="0.8" />
      <ellipse cx="36" cy="29" rx="8" ry="12" fill={ABOBORA} opacity="0.8" />
      <ellipse cx="18" cy="28" rx="7" ry="13" fill={ABOBORA} opacity="0.9" />
      <ellipse cx="30" cy="28" rx="7" ry="13" fill={ABOBORA} opacity="0.9" />
      {talhao ? (
        <g fill={NOITE}>
          <path d="M15 25 L19 18 L23 25 Z" />
          <path d="M25 25 L29 18 L33 25 Z" />
          <path d="M14 32 Q24 41 34 32 Q24 37 14 32 Z" />
        </g>
      ) : (
        <g fill={NOITE} opacity="0.8">
          <circle cx="19" cy="25" r="1.6" />
          <circle cx="29" cy="25" r="1.6" />
          <path d="M20 31 Q24 34 28 31" stroke={NOITE} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** Aranha vista de cima. */
function Aranha({ size = 18, className = "", opacity = 1 }: EnfeiteProps) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden style={{ opacity }}>
      <g stroke={BRILHO} strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M19 19 C12 15 8 11 5 6" />
        <path d="M18 22 C11 20 6 20 2 18" />
        <path d="M18 25 C11 27 7 30 5 35" />
        <path d="M19 28 C14 31 12 34 12 38" />
        <path d="M21 19 C28 15 32 11 35 6" />
        <path d="M22 22 C29 20 34 20 38 18" />
        <path d="M22 25 C29 27 33 30 35 35" />
        <path d="M21 28 C26 31 28 34 28 38" />
      </g>
      <ellipse cx="20" cy="25" rx="7" ry="8.5" fill={BRILHO} />
      <circle cx="20" cy="15" r="5" fill={BRILHO} />
      <circle cx="18" cy="14" r="1.2" fill={NOITE} />
      <circle cx="22" cy="14" r="1.2" fill={NOITE} />
    </svg>
  );
}

/** Morcego em silhueta. */
function Morcego({ size = 26, className = "", opacity = 1 }: EnfeiteProps) {
  return (
    <svg viewBox="0 0 64 30" width={size} height={(size * 30) / 64} className={className} aria-hidden style={{ opacity }}>
      <g fill={BRILHO}>
        <path d="M28 11 C20 3 10 1 2 7 C8 9 10 13 8 19 C16 17 24 19 28 23 Z" />
        <path d="M36 11 C44 3 54 1 62 7 C56 9 54 13 56 19 C48 17 40 19 36 23 Z" />
        <ellipse cx="32" cy="16" rx="5" ry="7.5" />
        <circle cx="32" cy="9" r="4.2" />
        <path d="M28.5 6 L27 1 L31 4 Z" />
        <path d="M35.5 6 L37 1 L33 4 Z" />
      </g>
    </svg>
  );
}

/** Lua cheia com crateras. */
function Lua({ size = 26, className = "", opacity = 1 }: EnfeiteProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden style={{ opacity }}>
      <circle cx="50" cy="50" r="46" fill={BRILHO} opacity="0.35" />
      <circle cx="50" cy="50" r="38" fill={BRILHO} opacity="0.6" />
      <g fill={NOITE} opacity="0.18">
        <circle cx="38" cy="40" r="7" />
        <circle cx="60" cy="56" r="9" />
        <circle cx="55" cy="32" r="4" />
        <circle cx="40" cy="64" r="5" />
      </g>
    </svg>
  );
}

/**
 * Faixa decorativa do report. `topo` espelha a base para que as duas tenham
 * o mesmo peso visual sem repetir exatamente a mesma cena.
 */
export function FaixaHalloween({ lado = "topo" }: { lado?: "topo" | "base" }) {
  const topo = lado === "topo";
  return (
    <div
      aria-hidden
      className="relative flex h-9 shrink-0 items-center justify-between overflow-hidden rounded-lg px-3"
      style={{ background: NOITE }}
    >
      {/* Teias encostadas nos cantos, do lado de dentro da faixa. */}
      <Teia size={40} className="absolute -top-1 -left-1" opacity={0.3} />
      <Teia size={40} className="absolute -right-1 -bottom-1 -scale-100" opacity={0.3} />

      <div className="flex items-center gap-2">
        <Abobora size={topo ? 22 : 18} talhao={topo} />
        <Abobora size={topo ? 14 : 22} talhao={!topo} />
        <Aranha size={16} opacity={0.9} />
      </div>

      <div className="flex items-center gap-3">
        <Morcego size={24} opacity={0.9} />
        <Lua size={20} />
        <span
          className="text-[10px] font-extrabold tracking-[0.35em] uppercase"
          style={{ color: BRILHO }}
        >
          Halloween
        </span>
        <Lua size={20} />
        <Morcego size={24} opacity={0.75} />
      </div>

      <div className="flex items-center gap-2">
        <Aranha size={16} opacity={0.9} />
        <Abobora size={topo ? 22 : 18} talhao={!topo} />
        <Abobora size={topo ? 14 : 22} talhao={topo} />
      </div>
    </div>
  );
}
