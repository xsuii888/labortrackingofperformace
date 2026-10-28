import type { CSSProperties } from "react";

/*
 * Decorações de Halloween (teias, abóboras, aranhas e morcegos).
 *
 * A camada principal (DecoracoesHalloween) é fixa e fica em z-0, atrás do
 * conteúdo (z-10). Como os painéis têm fundo opaco, os enfeites nunca cobrem
 * gráficos, tabelas ou botões — aparecem apenas nas margens, nos vãos entre
 * cards e no bolso livre da barra lateral. Nada aqui recebe cliques
 * (pointer-events-none), então nenhum botão deixa de funcionar.
 */

type EnfeiteProps = {
  size?: number;
  className?: string;
  style?: CSSProperties;
};

/** Teia de aranha presa num canto: raios e fios curvados num arco de 90º. */
function Teia({ size = 160, className = "", style }: EnfeiteProps) {
  const passos = [0, 1, 2, 3, 4];
  const angulo = (p: number) => (p * 22.5 * Math.PI) / 180;
  const ponta = (p: number, r: number) =>
    [r * Math.cos(angulo(p)), r * Math.sin(angulo(p))] as const;

  const fios = [0.3, 0.52, 0.74, 0.96].map((f) => {
    const r = f * size;
    let d = "";
    for (let i = 0; i < passos.length; i++) {
      const x = r * Math.cos(angulo(i));
      const y = r * Math.sin(angulo(i));
      if (i === 0) {
        d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      } else {
        const meio = angulo(i - 0.5);
        const cr = r * 0.84;
        d += ` Q ${(cr * Math.cos(meio)).toFixed(1)} ${(cr * Math.sin(meio)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    }
    return d;
  });

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden
    >
      <g stroke="currentColor" fill="none" strokeLinecap="round">
        {passos.map((p) => {
          const [x, y] = ponta(p, size);
          return (
            <line
              key={p}
              x1={0}
              y1={0}
              x2={x.toFixed(1)}
              y2={y.toFixed(1)}
              strokeWidth={Math.max(0.8, size / 120)}
            />
          );
        })}
        {fios.map((d, i) => (
          <path key={i} d={d} strokeWidth={Math.max(0.7, size / 150)} />
        ))}
      </g>
    </svg>
  );
}

/** Abóbora, com opcional de rosto talhado e brilho de vela. */
function Abobora({
  size = 40,
  className = "",
  style,
  talhao = false,
}: EnfeiteProps & { talhao?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 46"
      width={size}
      height={(size * 46) / 48}
      className={className}
      style={style}
      aria-hidden
    >
      {talhao && (
        <ellipse
          cx="24"
          cy="28"
          rx="21"
          ry="19"
          fill="var(--color-halloween-glow)"
          opacity="0.22"
        />
      )}
      <path
        d="M25 13 C23 8 25 4 30 2 C28 7 28 10 27 14 Z"
        fill="var(--color-halloween-night)"
        opacity="0.8"
      />
      <ellipse cx="24" cy="28" rx="15" ry="14" fill="currentColor" />
      <ellipse cx="12" cy="29" rx="8" ry="12" fill="currentColor" opacity="0.8" />
      <ellipse cx="36" cy="29" rx="8" ry="12" fill="currentColor" opacity="0.8" />
      <ellipse cx="18" cy="28" rx="7" ry="13" fill="currentColor" opacity="0.9" />
      <ellipse cx="30" cy="28" rx="7" ry="13" fill="currentColor" opacity="0.9" />
      {talhao ? (
        <g fill="var(--color-halloween-night)">
          <path d="M15 25 L19 18 L23 25 Z" />
          <path d="M25 25 L29 18 L33 25 Z" />
          <path d="M14 32 Q24 41 34 32 Q24 37 14 32 Z" />
        </g>
      ) : (
        <g fill="var(--color-halloween-night)" opacity="0.75">
          <circle cx="19" cy="25" r="1.6" />
          <circle cx="29" cy="25" r="1.6" />
          <path
            d="M20 31 Q24 34 28 31"
            stroke="var(--color-halloween-night)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}

/** Aranha vista de cima, com oito patas e olhinhos. */
function Aranha({ size = 26, className = "", style }: EnfeiteProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M19 19 C12 15 8 11 5 6" />
        <path d="M18 22 C11 20 6 20 2 18" />
        <path d="M18 25 C11 27 7 30 5 35" />
        <path d="M19 28 C14 31 12 34 12 38" />
        <path d="M21 19 C28 15 32 11 35 6" />
        <path d="M22 22 C29 20 34 20 38 18" />
        <path d="M22 25 C29 27 33 30 35 35" />
        <path d="M21 28 C26 31 28 34 28 38" />
      </g>
      <ellipse cx="20" cy="25" rx="7" ry="8.5" fill="currentColor" />
      <circle cx="20" cy="15" r="5" fill="currentColor" />
      <circle cx="18" cy="14" r="1.1" fill="var(--color-halloween-pumpkin)" />
      <circle cx="22" cy="14" r="1.1" fill="var(--color-halloween-pumpkin)" />
    </svg>
  );
}

/** Morcego em silhueta, asas abertas. */
function Morcego({ size = 30, className = "", style }: EnfeiteProps) {
  return (
    <svg
      viewBox="0 0 64 30"
      width={size}
      height={(size * 30) / 64}
      className={className}
      style={style}
      aria-hidden
    >
      <g fill="currentColor">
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

/** Lua cheia discreta, com crateras. */
function Lua({ size = 110, className = "", style }: EnfeiteProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden
    >
      <circle cx="50" cy="50" r="46" fill="var(--color-halloween-glow)" opacity="0.3" />
      <circle cx="50" cy="50" r="38" fill="var(--color-halloween-glow)" opacity="0.5" />
      <g fill="var(--color-halloween-night)" opacity="0.12">
        <circle cx="38" cy="40" r="7" />
        <circle cx="60" cy="56" r="9" />
        <circle cx="55" cy="32" r="4" />
        <circle cx="40" cy="64" r="5" />
      </g>
    </svg>
  );
}

/** Aranha pendurada num fio, balançando devagar. */
function AranhaPendente({
  className = "",
  fio = 56,
  size = 24,
}: {
  className?: string;
  fio?: number;
  size?: number;
}) {
  return (
    <div className={`farol-balanco ${className}`}>
      <div className="mx-auto w-px bg-current" style={{ height: fio }} />
      <Aranha size={size} className="mx-auto block" />
    </div>
  );
}

/**
 * Camada fixa atrás de todo o conteúdo. Os painéis são opacos, então os
 * enfeites só aparecem onde não há nada: cantos da tela, margens externas,
 * vãos entre cards e o bolso livre abaixo dos botões da barra lateral.
 */
export function DecoracoesHalloween() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden text-halloween-night"
    >
      {/* Teias nos quatro cantos da tela. */}
      <Teia size={280} className="absolute -top-1 -left-1 opacity-25" />
      <Teia size={280} className="absolute -top-1 -right-1 -scale-x-100 opacity-25" />
      <Teia size={220} className="absolute -bottom-1 -left-1 -scale-y-100 opacity-20" />
      <Teia size={220} className="absolute -bottom-1 -right-1 -scale-100 opacity-20" />

      {/* Lua e morcegos nas margens laterais. */}
      <Lua size={130} className="absolute top-[6%] right-[0.4%] opacity-40" />
      <div className="farol-flutuar absolute top-[24%] left-[0.5%] opacity-45">
        <Morcego size={40} />
      </div>
      <div className="farol-flutuar absolute top-[52%] right-[0.6%] opacity-40 [animation-delay:-1.6s]">
        <Morcego size={32} />
      </div>

      {/* Bolso livre da barra lateral: teia, aranha pendurada e abóboras. */}
      <Teia size={120} className="absolute top-[57%] left-1.5 opacity-35" />
      <AranhaPendente className="absolute top-[56%] left-[74px] opacity-75" />
      <Abobora
        size={44}
        talhao
        className="farol-brilho absolute top-[70%] left-[22px] text-halloween-pumpkin"
      />
      <Abobora
        size={30}
        className="absolute top-[75%] left-[74px] text-halloween-pumpkin opacity-75"
      />
      <Abobora
        size={22}
        className="absolute top-[73%] left-[112px] text-halloween-pumpkin opacity-60"
      />
    </div>
  );
}

/**
 * Enfeites pequenos dentro da faixa do título, nas áreas livres à esquerda e
 * à direita do nome da página. Só aparecem em telas largas, onde a sobra é
 * grande o bastante para não encostar no texto.
 */
export function EnfeitesCabecalho({ escuro = false }: { escuro?: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 hidden lg:block ${
        escuro ? "text-halloween-night" : "text-halloween-glow"
      }`}
    >
      <div className="farol-flutuar absolute top-[9px] left-[4%]">
        <Morcego size={30} />
      </div>
      <div className="farol-flutuar absolute top-[14px] left-[10%] opacity-70 [animation-delay:-1.3s]">
        <Morcego size={22} />
      </div>
      <Abobora
        size={22}
        talhao
        className="farol-brilho absolute top-[10px] left-[17%] text-halloween-pumpkin"
      />
      {!escuro && <Lua size={26} className="absolute top-[7px] left-[24%] opacity-90" />}

      <Teia size={34} className="absolute -top-px -right-px -scale-x-100 opacity-80" />
      <Abobora
        size={18}
        className="absolute top-[13px] right-[9%] text-halloween-pumpkin opacity-90"
      />
      <div className="farol-flutuar absolute top-[12px] right-[16%] opacity-80 [animation-delay:-2.1s]">
        <Morcego size={26} />
      </div>
      <AranhaPendente className="absolute top-0 right-[24%] opacity-80" fio={22} size={14} />
      {!escuro && <Lua size={24} className="absolute top-[8px] right-[30%] opacity-90" />}
    </div>
  );
}

/**
 * Enfeites da tela do hub (arte em tela cheia, sem a faixa de título).
 * Ficam sobre a própria arte, em cima e nas laterias, e não recebem cliques:
 * os botões dos painéis continuam funcionando por baixo.
 */
export function EnfeitesHub() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden text-halloween-night"
    >
      <div className="absolute top-0 left-0 w-[4.5%] opacity-50">
        <Teia size={160} className="h-auto w-full" />
      </div>
      <div className="farol-flutuar absolute top-[5%] right-[26%] w-[2.2%] opacity-80">
        <Morcego size={64} className="h-auto w-full" />
      </div>
      <div className="farol-flutuar absolute top-[11%] right-[21%] w-[1.6%] opacity-60 [animation-delay:-1.4s]">
        <Morcego size={64} className="h-auto w-full" />
      </div>
      <AranhaPendente
        className="absolute top-[44.5%] left-[62%] w-[1.6%] opacity-70"
        fio={18}
        size={26}
      />
      <div className="absolute top-[14%] left-[12%] w-[2.4%] opacity-80">
        <Abobora size={48} talhao className="h-auto w-full text-halloween-pumpkin" />
      </div>
      <div className="absolute top-[16%] left-[16%] w-[1.6%] opacity-70">
        <Abobora size={48} className="h-auto w-full text-halloween-pumpkin" />
      </div>
    </div>
  );
}
