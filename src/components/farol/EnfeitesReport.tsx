/*
 * Enfeites de Halloween para as imagens dos reports.
 *
 * Diferente das decorações do site (que ficam atrás do conteúdo), estas faixas
 * são parte da própria imagem capturada: uma no topo e outra na base do report.
 * Cada faixa ocupa a sua própria linha, então nada aqui encosta em gráficos ou
 * na tabela de colaboradores.
 *
 * As cores são hex literal porque o capturador de imagem não resolve variáveis
 * CSS dentro dos atributos SVG.
 */

const NOITE = "#25170c";
const NOITE_FUNDO = "#120a04";
const SEDA = "#ffe9b8";
const FANTASMA = "#f8f1e2";

type EnfeiteProps = {
  size?: number;
  opacity?: number;
};

/** Teia presa num canto: raios e fios curvados num arco de 90º. */
function Teia({ size = 60, opacity = 0.4 }: EnfeiteProps) {
  const passos = [0, 1, 2, 3, 4, 5];
  const angulo = (p: number) => (p * 18 * Math.PI) / 180;
  const fios = [0.28, 0.48, 0.68, 0.86, 1].map((f) => {
    const r = f * size;
    let d = "";
    for (let i = 0; i < passos.length; i++) {
      const x = r * Math.cos(angulo(i));
      const y = r * Math.sin(angulo(i));
      if (i === 0) d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      else {
        const meio = angulo(i - 0.5);
        const cr = r * 0.82;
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
      aria-hidden
      style={{ opacity }}
    >
      <g stroke={SEDA} fill="none" strokeLinecap="round">
        {passos.map((p) => (
          <line
            key={p}
            x1={0}
            y1={0}
            x2={(size * Math.cos(angulo(p))).toFixed(1)}
            y2={(size * Math.sin(angulo(p))).toFixed(1)}
            strokeWidth={Math.max(0.7, size / 110)}
          />
        ))}
        {fios.map((d, i) => (
          <path key={i} d={d} strokeWidth={Math.max(0.6, size / 140)} />
        ))}
      </g>
    </svg>
  );
}

/** Fantasma simples: corpo claro com barra ondulada, olhos e boca. */
function Fantasma({ size = 22, opacity = 0.9 }: EnfeiteProps) {
  const altura = (size * 46) / 40;
  return (
    <svg viewBox="0 0 40 46" width={size} height={altura} aria-hidden style={{ opacity }}>
      <ellipse cx="20" cy="22" rx="17" ry="19" fill={FANTASMA} opacity="0.12" />
      <path
        d="M7 24 C7 11 12 4 20 4 C28 4 33 11 33 24 L33 40 Q29 34 25.5 40 Q22 45 20 40 Q18 35 14.5 40 Q11 45 7 40 Z"
        fill={FANTASMA}
      />
      <ellipse cx="15.5" cy="20" rx="2.3" ry="3.2" fill={NOITE} />
      <ellipse cx="24.5" cy="20" rx="2.3" ry="3.2" fill={NOITE} />
      <ellipse cx="20" cy="28" rx="2" ry="2.8" fill={NOITE} opacity="0.8" />
    </svg>
  );
}

/** Aranha pendurada num fio, descendo do topo da faixa. */
function AranhaNoFio({
  size = 16,
  fio = 12,
  opacity = 0.95,
}: EnfeiteProps & { fio?: number }) {
  const altura = fio + size;
  const escala = size / 40;
  return (
    <svg viewBox={`0 0 ${size} ${altura}`} width={size} height={altura} aria-hidden style={{ opacity }}>
      <line
        x1={size / 2}
        y1={0}
        x2={size / 2}
        y2={fio}
        stroke={SEDA}
        strokeWidth={0.9}
        opacity="0.55"
      />
      <g transform={`translate(0 ${fio}) scale(${escala.toFixed(3)})`}>
        <g stroke={SEDA} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M19 19 C12 15 8 11 5 6" />
          <path d="M18 22 C11 20 6 20 2 18" />
          <path d="M18 25 C11 27 7 30 5 35" />
          <path d="M19 28 C14 31 12 34 12 38" />
          <path d="M21 19 C28 15 32 11 35 6" />
          <path d="M22 22 C29 20 34 20 38 18" />
          <path d="M22 25 C29 27 33 30 35 35" />
          <path d="M21 28 C26 31 28 34 28 38" />
        </g>
        <ellipse cx="20" cy="25" rx="7" ry="8.5" fill={SEDA} />
        <circle cx="20" cy="15" r="5" fill={SEDA} />
        <circle cx="18" cy="14" r="1.2" fill={NOITE} />
        <circle cx="22" cy="14" r="1.2" fill={NOITE} />
      </g>
    </svg>
  );
}

type Item = { left: string; cima: number; node: React.ReactNode };

/** Cena da faixa: fantasmas em alturas diferentes e aranhas descendo no fio. */
function cena(lado: "topo" | "base"): Item[] {
  const topo = lado === "topo";
  return [
    {
      left: "8%",
      cima: topo ? 7 : 11,
      node: <Fantasma size={topo ? 24 : 20} opacity={0.95} />,
    },
    { left: "21%", cima: 0, node: <AranhaNoFio size={15} fio={topo ? 9 : 14} /> },
    {
      left: "33%",
      cima: topo ? 13 : 6,
      node: <Fantasma size={topo ? 17 : 22} opacity={0.8} />,
    },
    { left: "47%", cima: 0, node: <AranhaNoFio size={13} fio={topo ? 15 : 8} /> },
    {
      left: "60%",
      cima: topo ? 5 : 10,
      node: <Fantasma size={topo ? 26 : 23} opacity={0.9} />,
    },
    { left: "75%", cima: 0, node: <AranhaNoFio size={17} fio={topo ? 7 : 12} /> },
    {
      left: "87%",
      cima: topo ? 10 : 6,
      node: <Fantasma size={topo ? 19 : 25} opacity={0.85} />,
    },
  ];
}

/**
 * Faixa decorativa do report. `topo` e `base` trocam a posição das teias e a
 * altura dos enfeites para que as duas tenham o mesmo peso sem repetir a cena.
 */
export function FaixaHalloween({ lado = "topo" }: { lado?: "topo" | "base" }) {
  const topo = lado === "topo";
  const teiaCima = topo ? { top: -2 } : { bottom: -2 };
  const teiaBaixo = topo ? { bottom: -2 } : { top: -2 };

  return (
    <div
      aria-hidden
      className="relative flex h-10 shrink-0 items-center overflow-hidden rounded-lg"
      style={{
        background: `linear-gradient(180deg, ${NOITE} 0%, ${NOITE_FUNDO} 100%)`,
      }}
    >
      {/* Teias encostadas nos cantos, do lado de dentro da faixa. */}
      <div className="absolute left-0" style={teiaCima}>
        <Teia size={52} opacity={0.42} />
      </div>
      <div className="absolute right-0 -scale-x-100" style={teiaCima}>
        <Teia size={52} opacity={0.42} />
      </div>
      <div className="absolute left-0 -scale-y-100" style={teiaBaixo}>
        <Teia size={34} opacity={0.22} />
      </div>
      <div className="absolute right-0 -scale-100" style={teiaBaixo}>
        <Teia size={34} opacity={0.22} />
      </div>

      {cena(lado).map((item, i) => (
        <div
          key={i}
          className="absolute flex items-start"
          style={{ left: item.left, top: item.cima }}
        >
          {item.node}
        </div>
      ))}
    </div>
  );
}
