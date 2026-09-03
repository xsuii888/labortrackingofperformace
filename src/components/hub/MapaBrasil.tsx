import { useMemo, useState } from "react";
import { useDatasDisponiveis, useFarolData } from "@/lib/farol-data";
import { fmtPct, filiaisComDados, rankingFiliais } from "@/lib/farol";
import { useCultura } from "@/lib/cultura-data";
import { rankingOperacoes } from "@/lib/cultura";
import { ESTADOS_GEO } from "./estados-br";

/** Mapa do Brasil com contornos reais dos estados e as filiais DHL. */
const W = 720;
const H = 640;
const LON = [-74.5, -34.0];
const LAT = [6.0, -34.5];

const px = (lon: number) => ((lon - LON[0]!) / (LON[1]! - LON[0]!)) * W;
const py = (lat: number) => ((lat - LAT[0]!) / (LAT[1]! - LAT[0]!)) * H;

type Filial = {
  sigla: string;
  cidade: string;
  /** Nomes possíveis da filial no banco (já normalizados). */
  chaves: string[];
  lon: number;
  lat: number;
  /** Força o lado do rótulo. */
  ladoFixo?: "esq" | "dir";
};

const LARGURA_ROTULO = 150;
const ALTURA_ROTULO = 46;

/** "FILIAL SPG" -> "SPG", "HUB" -> "HUB". */
const normFilial = (s: string) =>
  s.toUpperCase().replace(/^FILIAL\s+/, "").replace(/\s+/g, " ").trim();

const FILIAIS: Record<string, Filial[]> = {
  SP: [
    { sigla: "RAO", cidade: "Ribeirão Preto", chaves: ["RAO"], lon: -47.81, lat: -21.17 },
    { sigla: "LOU", cidade: "Louveira", chaves: ["LOU"], lon: -46.95, lat: -23.09 },
    { sigla: "SPG", cidade: "Guarulhos", chaves: ["SPG"], lon: -46.53, lat: -23.45 },
    { sigla: "SPB", cidade: "Jandira", chaves: ["SPB", "SP"], lon: -46.9, lat: -23.53, ladoFixo: "esq" },
    { sigla: "HUB", cidade: "Hub Jandira", chaves: ["HUB"], lon: -46.85, lat: -23.62, ladoFixo: "esq" },
  ],
  MG: [{ sigla: "BHZ", cidade: "Belo Horizonte", chaves: ["BHZ"], lon: -43.94, lat: -19.92 }],
  RJ: [{ sigla: "RIO", cidade: "Rio de Janeiro", chaves: ["RIO", "RJ"], lon: -43.2, lat: -22.9 }],
  ES: [{ sigla: "VIX", cidade: "Vitória", chaves: ["VIX", "ES"], lon: -40.34, lat: -20.32 }],
  CE: [{ sigla: "FOR", cidade: "Fortaleza", chaves: ["FOR"], lon: -38.54, lat: -3.73 }],
  GO: [{ sigla: "GYN", cidade: "Goiânia", chaves: ["GYN"], lon: -49.25, lat: -16.68 }],
  BA: [{ sigla: "SSA", cidade: "Salvador", chaves: ["SSA", "BA"], lon: -38.51, lat: -12.97 }],
  PE: [{ sigla: "REC", cidade: "Recife", chaves: ["REC", "PE"], lon: -34.9, lat: -8.05 }],
  PR: [{ sigla: "CWB", cidade: "Curitiba", chaves: ["CWB", "PR"], lon: -49.27, lat: -25.43 }],
  SC: [{ sigla: "JOI", cidade: "Joinville", chaves: ["JOI", "SC"], lon: -48.85, lat: -26.3 }],
  RS: [{ sigla: "POA", cidade: "Porto Alegre", chaves: ["POA", "RS"], lon: -51.23, lat: -30.03 }],
};

const TODAS = Object.values(FILIAIS).flat();

/** bbox a partir do path svg já projetado. */
function bboxPath(d: string) {
  const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < nums.length - 1; i += 2) {
    xs.push(nums[i]!);
    ys.push(nums[i + 1]!);
  }
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Centro do maior polígono do estado (para posicionar a sigla). */
function centroPath(d: string) {
  const partes = d.split("M").filter(Boolean);
  let melhor = { area: -1, x: 0, y: 0 };
  for (const p of partes) {
    const b = bboxPath(p);
    const area = b.w * b.h;
    if (area > melhor.area) melhor = { area, x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }
  return { x: melhor.x, y: melhor.y };
}

const CENTROS = new Map(ESTADOS_GEO.map((e) => [e.uf, centroPath(e.d)]));


export function MapaBrasil() {
  const [ativo, setAtivo] = useState<string | null>(null);
  const { data: datas } = useDatasDisponiveis();
  // Período do mapa: do primeiro dia do mês atual até o dia anterior a hoje.
  const periodo = useMemo(() => {
    const hoje = new Date();
    const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 1);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { ini: iso(ini), fim: iso(fim) };
  }, []);
  const dias = useMemo(
    () => (datas ?? []).filter((d) => d >= periodo.ini && d <= periodo.fim).sort(),
    [datas, periodo],
  );
  const dia = dias.length ? `${dias[0]} a ${dias[dias.length - 1]}` : null;
  const { data: rows } = useFarolData(dias);
  const { data: pd } = useCultura("PD");
  const { data: pc } = useCultura("PC");


  /** Média das chaves da filial a partir de um mapa por sigla. */
  const porFilial = (porNome: Map<string, number>) => {
    const out = new Map<string, number>();
    for (const f of TODAS) {
      const achados = f.chaves.map((c) => porNome.get(c)).filter((v): v is number => v != null);
      if (achados.length) out.set(f.sigla, achados.reduce((s, v) => s + v, 0) / achados.length);
    }
    return out;
  };

  const pcts = useMemo(() => {
    const lista = rows ?? [];
    const ranking = rankingFiliais(lista, filiaisComDados(lista));
    return porFilial(new Map(ranking.map((r) => [normFilial(r.filial), r.pct])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const pctsPD = useMemo(() => {
    const ranking = rankingOperacoes(pd ?? []);
    return porFilial(new Map(ranking.map((r) => [normFilial(r.filial), r.pct / 100])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pd]);

  const pctsPC = useMemo(() => {
    const ranking = rankingOperacoes(pc ?? []);
    return porFilial(new Map(ranking.map((r) => [normFilial(r.filial), r.pct / 100])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pc]);

  const geo = ESTADOS_GEO.find((e) => e.uf === ativo) ?? null;
  const filiaisAtivas = ativo ? (FILIAIS[ativo] ?? []) : [];
  const b = useMemo(() => (geo ? bboxPath(geo.d) : { x: 0, y: 0, w: W, h: H }), [geo]);
  const pad = 24;
  const k = geo ? Math.min(W / (b.w + pad * 2), H / (b.h + pad * 2)) : 1;
  const tx = geo ? W / 2 - (b.x + b.w / 2) * k : 0;
  const ty = geo ? H / 2 - (b.y + b.h / 2) * k : 0;

  const medias = useMemo(() => {
    const md = (m: Map<string, number>) => {
      const vals = filiaisAtivas.map((f) => m.get(f.sigla)).filter((v): v is number => v != null);
      return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
    };
    return { lan: md(pcts), pd: md(pctsPD), pc: md(pctsPC) };
  }, [pcts, pctsPD, pctsPC, filiaisAtivas]);

  /** Rótulos posicionados dentro do território do estado ampliado. */
  const rotulos = useMemo(() => {
    if (!geo) return [];
    const bx = b.x * k + tx;
    const by = b.y * k + ty;
    const bw = b.w * k;
    const bh = b.h * k;
    const marcas = filiaisAtivas.map((f) => ({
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
  }, [geo, filiaisAtivas, b.x, b.y, b.w, b.h, k, tx, ty]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_120%_at_50%_0%,#1b2333_0%,#0a0e17_60%,#05070c_100%)] shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)]">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Mapa do Brasil com as filiais DHL">
        <defs>
          <pattern id="malha" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />
          </pattern>
          <filter id="brilho" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={W} height={H} fill="url(#malha)" />

        <g style={{ transform: `translate(${tx}px, ${ty}px) scale(${k})`, transition: "transform 600ms ease" }}>
          {ESTADOS_GEO.map((e) => {
            const temFilial = !!FILIAIS[e.uf];
            const sel = ativo === e.uf;
            return (
              <path
                key={e.uf}
                d={e.d}
                onClick={() => setAtivo((a) => (a === e.uf ? null : e.uf))}
                className="cursor-pointer transition-colors"
                fill={sel ? "rgba(255,204,0,.10)" : temFilial ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.03)"}
                stroke={sel ? "#FFCC00" : "rgba(255,255,255,.22)"}
                strokeWidth={(sel ? 1.6 : 0.8) / k}
                strokeLinejoin="round"
              />
            );
          })}

          {/* Siglas dos estados */}
          {ESTADOS_GEO.map((e) => {
            const c = CENTROS.get(e.uf)!;
            const temFilial = !!FILIAIS[e.uf];
            if (ativo && ativo !== e.uf) return null;
            return (
              <text
                key={`uf-${e.uf}`}
                x={c.x}
                y={c.y}
                textAnchor="middle"
                dominantBaseline="middle"
                pointerEvents="none"
                fontSize={(temFilial ? 12 : 10) / k}
                fontWeight={800}
                fill={ativo === e.uf ? "#FFCC00" : temFilial ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.4)"}
              >
                {e.uf}
              </text>
            );
          })}

          {/* Bolinhas das filiais no mapa geral */}
          {!geo &&
            TODAS.map((f) => (
              <g key={f.sigla}>
                <circle cx={px(f.lon)} cy={py(f.lat)} r={5} fill="none" stroke="#FFCC00" strokeWidth={1.2} className="mapa-pulso" />
                <circle cx={px(f.lon)} cy={py(f.lat)} r={2.6} fill="#D40511" stroke="#FFCC00" strokeWidth={1} />
              </g>
            ))}
        </g>

        {/* Marcações e rótulos do estado ampliado (coordenadas de tela) */}
        <g key={ativo ?? "br"}>
          {rotulos.map(({ f, sx, sy, lx, ly, lado }, i) => {
            const pct = pcts.get(f.sigla);
            const pctPD = pctsPD.get(f.sigla);
            const pctPC = pctsPC.get(f.sigla);
            const ax = lado === "esq" ? lx + LARGURA_ROTULO : lx;
            return (
              <g key={f.sigla} className="mapa-entrada" style={{ animationDelay: `${200 + i * 110}ms` }}>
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
                <circle cx={sx} cy={sy} r={7} fill="none" stroke="#FFCC00" strokeWidth={1.2} className="mapa-pulso" />
                <circle cx={sx} cy={sy} r={5} fill="rgba(255,204,0,.2)" filter="url(#brilho)" />
                <circle cx={sx} cy={sy} r={3} fill="#D40511" stroke="#FFCC00" strokeWidth={1.2} />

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
                    <tspan fill="rgba(255,255,255,.6)"> · {f.cidade}</tspan>
                  </text>
                  <text x={11} y={26} className="text-[9px] font-bold" fill="#ffffff">
                    LAN {pct != null ? fmtPct(pct) : "—"}
                  </text>
                  <text x={11} y={38} className="text-[9px] font-bold" fill="rgba(255,255,255,.85)">
                    PD {pctPD != null ? fmtPct(pctPD) : "—"}
                    <tspan fill="rgba(255,255,255,.45)"> · </tspan>
                    PC {pctPC != null ? fmtPct(pctPC) : "—"}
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
        {geo ? (
          <>
            <span className="text-dhl-yellow">{geo.nome}</span> · LAN{" "}
            {medias.lan != null ? fmtPct(medias.lan) : "—"} · PD{" "}
            {medias.pd != null ? fmtPct(medias.pd) : "—"} · PC{" "}
            {medias.pc != null ? fmtPct(medias.pc) : "—"}
          </>
        ) : (
          "Clique em um estado para ampliar"
        )}
        {dia && <span className="ml-2 font-semibold text-white/50">{dia}</span>}
      </div>

      {geo && (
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
