import { useMemo, useState } from "react";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";
import { fmtPct, filiaisComDados, rankingFiliais } from "@/lib/farol";

/** Esboço do mapa: contorno do Brasil + estado de São Paulo com as filiais. */
const W = 720;
const H = 640;
const LON = [-74.5, -34.0];
const LAT = [6.0, -34.5];

const px = (lon: number) => ((lon - LON[0]!) / (LON[1]! - LON[0]!)) * W;
const py = (lat: number) => ((lat - LAT[0]!) / (LAT[1]! - LAT[0]!)) * H;
const path = (pts: [number, number][]) =>
  pts.map(([lo, la], i) => `${i ? "L" : "M"}${px(lo).toFixed(1)},${py(la).toFixed(1)}`).join(" ") + " Z";

const BRASIL: [number, number][] = [
  [-60.0, 5.2], [-55.0, 2.5], [-51.0, 4.2], [-50.0, 0.0], [-44.3, -2.5], [-38.5, -3.7],
  [-35.2, -5.8], [-37.0, -11.0], [-39.0, -13.0], [-39.7, -16.0], [-40.8, -19.0], [-42.0, -22.0],
  [-44.9, -23.1], [-48.0, -25.5], [-48.6, -28.5], [-50.5, -31.5], [-52.3, -33.7], [-56.0, -30.5],
  [-57.6, -30.2], [-56.0, -27.0], [-54.6, -25.6], [-54.3, -24.0], [-57.9, -22.1], [-58.2, -19.8],
  [-60.0, -16.3], [-60.4, -13.5], [-65.3, -11.0], [-69.6, -10.9], [-70.6, -9.5], [-72.9, -9.5],
  [-73.2, -7.3], [-70.0, -4.2], [-69.4, -1.1], [-67.1, -1.2], [-67.9, 1.7], [-64.0, 3.9],
  [-60.7, 5.2],
];

const SAO_PAULO: [number, number][] = [
  [-53.1, -22.6], [-51.0, -20.1], [-49.5, -20.2], [-47.4, -19.9], [-46.4, -19.2], [-45.0, -20.2],
  [-44.2, -22.4], [-45.0, -23.4], [-46.4, -24.0], [-47.9, -24.6], [-48.5, -25.3], [-49.7, -24.4],
  [-50.9, -24.3], [-52.0, -24.0],
];

const MINAS: [number, number][] = [
  [-46.5, -19.0], [-47.0, -17.9], [-46.4, -16.0], [-45.0, -14.3], [-43.5, -14.3], [-42.5, -15.5],
  [-41.0, -16.3], [-40.9, -17.9], [-41.9, -18.6], [-41.5, -20.3], [-42.5, -21.2], [-44.2, -22.4],
  [-45.0, -20.2], [-46.4, -19.2],
];

const RIO: [number, number][] = [
  [-44.9, -23.1], [-44.2, -22.4], [-42.5, -21.2], [-41.9, -20.9], [-41.0, -21.9], [-41.9, -22.8],
  [-43.2, -23.1],
];

const ESPIRITO: [number, number][] = [
  [-41.5, -20.3], [-41.9, -18.6], [-40.9, -17.9], [-39.7, -18.3], [-40.3, -19.8], [-41.0, -21.0],
];

const CEARA: [number, number][] = [
  [-40.5, -2.8], [-38.5, -3.7], [-37.3, -4.9], [-38.0, -6.4], [-39.0, -7.5], [-40.5, -7.3],
  [-41.4, -5.7], [-41.0, -3.9],
];

const GOIAS: [number, number][] = [
  [-50.9, -13.4], [-49.0, -12.4], [-47.3, -13.0], [-46.3, -14.9], [-46.4, -16.0], [-47.0, -17.9],
  [-48.2, -18.5], [-49.8, -18.6], [-51.0, -17.9], [-52.9, -18.2], [-52.5, -16.2], [-51.0, -14.8],
];

const BAHIA: [number, number][] = [
  [-44.0, -9.0], [-42.9, -8.0], [-41.0, -8.4], [-38.9, -8.5], [-37.4, -9.5], [-38.2, -10.9],
  [-38.9, -12.9], [-39.0, -14.4], [-39.7, -16.0], [-39.2, -17.9], [-40.9, -17.9], [-41.0, -16.3],
  [-42.5, -15.5], [-43.5, -14.3], [-45.0, -14.3], [-46.3, -14.9], [-45.9, -12.5], [-44.6, -11.0],
];

const PERNAMBUCO: [number, number][] = [
  [-41.4, -7.6], [-39.0, -7.5], [-37.4, -7.5], [-35.0, -7.4], [-34.9, -8.6], [-36.0, -8.9],
  [-37.4, -9.5], [-38.9, -8.5], [-41.0, -8.4],
];

const PARANA: [number, number][] = [
  [-54.6, -25.6], [-53.1, -22.6], [-52.0, -24.0], [-50.9, -24.3], [-49.7, -24.4], [-48.5, -25.3],
  [-48.2, -25.9], [-49.5, -26.2], [-51.0, -26.2], [-53.5, -26.2], [-54.2, -25.9],
];

const SANTA_CATARINA: [number, number][] = [
  [-53.5, -26.2], [-51.0, -26.2], [-49.5, -26.2], [-48.5, -26.3], [-48.6, -28.5], [-49.5, -29.3],
  [-51.5, -28.6], [-53.0, -27.2],
];

const RIO_GRANDE: [number, number][] = [
  [-53.0, -27.2], [-51.5, -28.6], [-49.7, -29.4], [-50.5, -31.5], [-52.3, -33.7], [-53.6, -33.7],
  [-55.5, -31.0], [-57.6, -30.2], [-56.0, -28.5], [-54.6, -27.4],
];


type Filial = {
  sigla: string;
  cidade: string;
  /** Nomes possíveis da filial no banco (já normalizados). */
  chaves: string[];
  lon: number;
  lat: number;
  /** Deslocamento do rótulo (px de tela) para não sobrepor os vizinhos. */
  dx: number;
  dy: number;
  /** Força o lado do rótulo. */
  ladoFixo?: "esq" | "dir";
};


const LARGURA_ROTULO = 132;
const ALTURA_ROTULO = 30;

/** "FILIAL SPG" -> "SPG", "HUB" -> "HUB". */
const normFilial = (s: string) =>
  s.toUpperCase().replace(/^FILIAL\s+/, "").replace(/\s+/g, " ").trim();

type Estado = { uf: string; nome: string; poly: [number, number][]; filiais: Filial[] };

const ESTADOS: Estado[] = [
  {
    uf: "SP",
    nome: "SÃO PAULO",
    poly: SAO_PAULO,
    filiais: [
      { sigla: "RAO", cidade: "Ribeirão Preto", chaves: ["RAO"], lon: -47.81, lat: -21.17, dx: -160, dy: -60 },
      { sigla: "LOU", cidade: "Louveira", chaves: ["LOU"], lon: -46.95, lat: -23.09, dx: 60, dy: -70 },
      { sigla: "SPG", cidade: "Guarulhos", chaves: ["SPG"], lon: -46.53, lat: -23.45, dx: 70, dy: 30 },
      { sigla: "SPB", cidade: "Jandira", chaves: ["SPB", "SP"], lon: -46.9, lat: -23.53, dx: -170, dy: 70, ladoFixo: "esq" },
      { sigla: "HUB", cidade: "Hub Jandira", chaves: ["HUB"], lon: -46.85, lat: -23.62, dx: -170, dy: 100, ladoFixo: "esq" },

    ],
  },
  {
    uf: "MG",
    nome: "MINAS GERAIS",
    poly: MINAS,
    filiais: [
      { sigla: "BHZ", cidade: "Belo Horizonte", chaves: ["BHZ"], lon: -43.94, lat: -19.92, dx: -170, dy: 40 },
    ],
  },
  {
    uf: "RJ",
    nome: "RIO DE JANEIRO",
    poly: RIO,
    filiais: [
      { sigla: "RIO", cidade: "Rio de Janeiro", chaves: ["RIO", "RJ"], lon: -43.2, lat: -22.9, dx: 50, dy: 30 },
    ],
  },
  {
    uf: "ES",
    nome: "ESPÍRITO SANTO",
    poly: ESPIRITO,
    filiais: [
      { sigla: "VIX", cidade: "Vitória", chaves: ["VIX", "ES"], lon: -40.34, lat: -20.32, dx: 50, dy: -60 },
    ],
  },
  {
    uf: "CE",
    nome: "CEARÁ",
    poly: CEARA,
    filiais: [
      { sigla: "FOR", cidade: "Fortaleza", chaves: ["FOR"], lon: -38.54, lat: -3.73, dx: 50, dy: 40 },
    ],
  },
  {
    uf: "GO",
    nome: "GOIÁS",
    poly: GOIAS,
    filiais: [
      { sigla: "GYN", cidade: "Goiânia", chaves: ["GYN"], lon: -49.25, lat: -16.68, dx: -170, dy: 40 },
    ],
  },
  {
    uf: "BA",
    nome: "BAHIA",
    poly: BAHIA,
    filiais: [
      { sigla: "SSA", cidade: "Salvador", chaves: ["SSA", "BA"], lon: -38.51, lat: -12.97, dx: 50, dy: 30 },
    ],
  },
  {
    uf: "PE",
    nome: "PERNAMBUCO",
    poly: PERNAMBUCO,
    filiais: [
      { sigla: "REC", cidade: "Recife", chaves: ["REC", "PE"], lon: -34.9, lat: -8.05, dx: -170, dy: 30 },
    ],
  },
  {
    uf: "PR",
    nome: "PARANÁ",
    poly: PARANA,
    filiais: [
      { sigla: "CWB", cidade: "Curitiba", chaves: ["CWB", "PR"], lon: -49.27, lat: -25.43, dx: 50, dy: -60 },
    ],
  },
  {
    uf: "SC",
    nome: "SANTA CATARINA",
    poly: SANTA_CATARINA,
    filiais: [
      { sigla: "JOI", cidade: "Joinville", chaves: ["JOI", "SC"], lon: -48.85, lat: -26.3, dx: 60, dy: 30 },
    ],
  },
  {
    uf: "RS",
    nome: "RIO GRANDE DO SUL",
    poly: RIO_GRANDE,
    filiais: [
      { sigla: "POA", cidade: "Porto Alegre", chaves: ["POA", "RS"], lon: -51.23, lat: -30.03, dx: 60, dy: -60 },
    ],
  },
];


function bbox(pts: [number, number][]) {
  const xs = pts.map(([lo]) => px(lo));
  const ys = pts.map(([, la]) => py(la));
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
}

export function MapaBrasil() {
  const [ativo, setAtivo] = useState<string | null>(null);
  const { data: datas } = useDatasDisponiveis();
  const dia = datas?.[0];
  const { data: rows } = useFarolData(dia ? [dia] : []);

  const pcts = useMemo(() => {
    const lista = rows ?? [];
    const ranking = rankingFiliais(lista, filiaisComDados(lista));
    const porNome = new Map(ranking.map((r) => [normFilial(r.filial), r.pct]));
    const out = new Map<string, number>();
    for (const f of ESTADOS.flatMap((e) => e.filiais)) {
      const achados = f.chaves.map((c) => porNome.get(c)).filter((v): v is number => v != null);
      if (achados.length) out.set(f.sigla, achados.reduce((s, v) => s + v, 0) / achados.length);
    }
    return out;
  }, [rows]);

  const estado = ESTADOS.find((e) => e.uf === ativo) ?? null;
  const b = bbox(estado?.poly ?? SAO_PAULO);
  const pad = 24;
  const k = estado ? Math.min(W / (b.w + pad * 2), H / (b.h + pad * 2)) : 1;
  const tx = estado ? W / 2 - (b.x + b.w / 2) * k : 0;
  const ty = estado ? H / 2 - (b.y + b.h / 2) * k : 0;

  const media = useMemo(() => {
    if (!estado) return null;
    const vals = estado.filiais.map((f) => pcts.get(f.sigla)).filter((v): v is number => v != null);
    return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
  }, [pcts, estado]);



  /** Rótulos posicionados dentro do território do estado, em colunas separadas por linhas. */
  const rotulos = useMemo(() => {
    if (!estado) return [];
    const bx = b.x * k + tx;
    const by = b.y * k + ty;
    const bw = b.w * k;
    const bh = b.h * k;
    const marcas = estado.filiais.map((f) => ({
      f,
      sx: px(f.lon) * k + tx,
      sy: py(f.lat) * k + ty,
    }));
    const cx = bx + bw / 2;
    const ladoDe = (m: (typeof marcas)[number]) => m.f.ladoFixo ?? (m.sx <= cx ? "esq" : "dir");
    const esq = marcas.filter((m) => ladoDe(m) === "esq").sort((a, c) => a.sy - c.sy);
    const dir = marcas.filter((m) => ladoDe(m) === "dir").sort((a, c) => a.sy - c.sy);

    const dentro = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
    const posicionar = (lista: typeof marcas, lado: "esq" | "dir") =>
      lista.map((m, i) => {
        const lx =
          lado === "esq"
            ? dentro(bx + 14, 8, W - LARGURA_ROTULO - 8)
            : dentro(bx + bw - LARGURA_ROTULO - 14, 8, W - LARGURA_ROTULO - 8);
        const passo = ALTURA_ROTULO + 12;
        const inicio = dentro(
          by + bh / 2 - ((lista.length - 1) * passo) / 2,
          12,
          H - lista.length * passo,
        );
        return { ...m, lx, ly: inicio + i * passo, lado };
      });
    return [...posicionar(esq, "esq"), ...posicionar(dir, "dir")];
  }, [estado, b.x, b.y, b.w, b.h, k, tx, ty]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_120%_at_50%_0%,#1b2333_0%,#0a0e17_60%,#05070c_100%)] shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)]">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Mapa do Brasil com as filiais DHL">
        <defs>
          <pattern id="malha" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />
          </pattern>
          <clipPath id="clip-brasil">
            <path d={path(BRASIL)} />
          </clipPath>
          <filter id="brilho" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={W} height={H} fill="url(#malha)" />

        <g style={{ transform: `translate(${tx}px, ${ty}px) scale(${k})`, transition: "transform 600ms ease" }}>
          <path
            d={path(BRASIL)}
            fill="rgba(255,255,255,.04)"
            stroke="rgba(255,255,255,.18)"
            strokeWidth={1.2}
          />
          <g clipPath="url(#clip-brasil)">
            {ESTADOS.map((e) => (
              <path
                key={e.uf}
                d={path(e.poly)}
                onClick={() => setAtivo((a) => (a === e.uf ? null : e.uf))}
                className="cursor-pointer transition-all"
                fill={ativo === e.uf ? "rgba(212,0,0,.55)" : "rgba(212,0,0,.16)"}
                stroke={ativo === e.uf ? "#FFCC00" : "rgba(212,0,0,.75)"}
                strokeWidth={ativo === e.uf ? 2 / k : 1.2 / k}
              />
            ))}
          </g>
        </g>


        {/* Demarcações e rótulos em coordenadas de tela, sempre dentro do território */}
        <g key={estado?.uf ?? "br"}>
          {rotulos.map(({ f, sx, sy, lx, ly, lado }, i) => {
            const pct = pcts.get(f.sigla);
            const ax = lado === "esq" ? lx + LARGURA_ROTULO : lx;
            return (
              <g
                key={f.sigla}
                className="mapa-entrada"
                style={{ animationDelay: `${200 + i * 110}ms` }}
              >

                <line
                  x1={sx}
                  y1={sy}
                  x2={ax}
                  y2={ly + ALTURA_ROTULO / 2}
                  stroke="rgba(255,204,0,.7)"
                  strokeWidth={1.2}
                  strokeDasharray="4 3"
                  className="mapa-linha"
                />
                <circle cx={sx} cy={sy} r={6} fill="none" stroke="#FFCC00" strokeWidth={1.5} className="mapa-pulso" />
                <circle cx={sx} cy={sy} r={8} fill="rgba(255,204,0,.25)" filter="url(#brilho)" />
                <circle cx={sx} cy={sy} r={4} fill="#FFCC00" stroke="#D40511" strokeWidth={1.5} />

                <g transform={`translate(${lx},${ly})`}>
                  <rect
                    width={LARGURA_ROTULO}
                    height={ALTURA_ROTULO}
                    rx={8}
                    fill="rgba(10,14,23,.85)"
                    stroke="rgba(255,255,255,.15)"
                  />
                  <rect width={3} height={ALTURA_ROTULO} rx={2} fill="#D40511" />
                  <text x={11} y={13} className="text-[10px] font-extrabold" fill="#FFCC00">
                    {f.sigla}
                    <tspan fill="#ffffff"> · {pct != null ? fmtPct(pct) : "sem dados"}</tspan>
                  </text>
                  <text x={11} y={24} className="text-[9px] font-semibold" fill="rgba(255,255,255,.6)">
                    {f.cidade}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Identidade DHL */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-dhl-red via-dhl-yellow to-dhl-red" />
      <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur">
        <span className="text-[15px] font-black italic tracking-tight text-dhl-red">DHL</span>
        <span className="h-4 w-px bg-white/20" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-dhl-yellow">Supply Chain</span>
      </div>

      <div className="pointer-events-none absolute top-4 left-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold text-white backdrop-blur">
        {estado ? (
          <>
            <span className="text-dhl-yellow">{estado.nome}</span> · média{" "}
            {media != null ? fmtPct(media) : "—"}
          </>
        ) : (
          "Clique em um estado para ampliar"
        )}
        {dia && <span className="ml-2 font-semibold text-white/50">{dia}</span>}
      </div>

      {estado && (
        <button
          type="button"
          onClick={() => setAtivo(null)}
          className="absolute bottom-3 left-3 rounded-lg border border-dhl-yellow/40 bg-dhl-yellow/10 px-3 py-1.5 text-[11px] font-bold text-dhl-yellow transition hover:bg-dhl-yellow/20"
        >
          ← Ver Brasil
        </button>
      )}
    </div>

  );
}

