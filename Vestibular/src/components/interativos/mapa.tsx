"use client";

/**
 * Mapas interativos (mundo, recortes regionais e Brasil por estado), para
 * História e Geografia. Países podem ser citados pelo nome em português
 * ("Alemanha"), em inglês ("Germany") ou pela sigla ISO ("DE"); estados do
 * Brasil pela sigla ("RS").
 */
import { useEffect, useMemo, useState } from "react";
import { geoMercator, geoNaturalEarth1, geoPath, geoGraticule10, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { MapPin } from "lucide-react";
import { CORES_SERIES, Quadro, useLargura } from "./base";
import { fmt } from "./expressao";
import brasilTopo from "./dados/brasil-estados.json";
import ISO from "./dados/paises-iso.json";

type Coord = [number, number]; // [longitude, latitude]

export interface GrupoMapa {
  nome: string;
  cor?: string;
  /** Países/estados que pertencem ao grupo. */
  regioes: string[];
  texto?: string;
}
export interface MarcadorMapa { lon: number; lat: number; rotulo: string; texto?: string; cor?: string }
export interface RotaMapa { pontos: Coord[]; rotulo?: string; cor?: string; texto?: string }
export interface AreaMapa { pontos: Coord[]; rotulo?: string; cor?: string; texto?: string }

/** Recortes prontos: [oeste, sul, leste, norte]. */
const RECORTES: Record<string, [number, number, number, number]> = {
  mundo: [-180, -58, 180, 84],
  "america-do-sul": [-82, -56, -34, 13],
  "america-do-norte": [-170, 7, -50, 75],
  americas: [-170, -56, -30, 75],
  europa: [-25, 34, 45, 71],
  africa: [-20, -36, 53, 38],
  asia: [25, -10, 150, 60],
  "oriente-medio": [24, 12, 64, 43],
  mediterraneo: [-10, 28, 40, 48],
  atlantico: [-100, -40, 25, 60],
  brasil: [-74.5, -34.5, -32, 6],
  sul: [-58.5, -34.5, -47.5, -22],
};

type Item = { id: string; nome: string; geo: Feature<Geometry> };

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function nomesPt() {
  try {
    return new Intl.DisplayNames(["pt-BR"], { type: "region" });
  } catch {
    return null;
  }
}

/**
 * Mapa interativo. Toque numa região ou marcador para ver o texto.
 *
 * <Mapa
 *   recorte="europa"
 *   grupos={[
 *     { nome: "Tríplice Entente", cor: "var(--marca)", regioes: ["França", "Reino Unido", "Rússia"] },
 *     { nome: "Tríplice Aliança", cor: "var(--erro)", regioes: ["Alemanha", "Áustria", "Hungria", "Itália"] },
 *   ]}
 *   marcadores={[{ lon: 18.4, lat: 43.9, rotulo: "Sarajevo", texto: "Assassinato de Francisco Ferdinando (1914)" }]}
 * />
 */
export function Mapa({
  titulo,
  legenda,
  credito,
  mapa,
  recorte,
  grupos = [],
  valores,
  unidade = "",
  marcadores = [],
  rotas = [],
  areas = [],
  rotulosRegioes = false,
}: {
  titulo?: string;
  legenda?: string;
  credito?: string;
  /** "mundo" (países) ou "brasil" (estados). Padrão: brasil se recorte for brasil/sul. */
  mapa?: "mundo" | "brasil";
  /** Nome de um recorte pronto ou [oeste, sul, leste, norte] em graus. */
  recorte?: keyof typeof RECORTES | [number, number, number, number];
  grupos?: GrupoMapa[];
  /** Mapa coroplético: valor numérico por região (ex.: { RS: 0.787, SC: 0.792 }). */
  valores?: Record<string, number>;
  unidade?: string;
  marcadores?: MarcadorMapa[];
  rotas?: RotaMapa[];
  /** Polígonos livres, para fronteiras de época (impérios, capitanias...). */
  areas?: AreaMapa[];
  /** Escreve a sigla/nome dentro de cada região (bom para estados). */
  rotulosRegioes?: boolean;
}) {
  const nomeRecorte = typeof recorte === "string" ? recorte : undefined;
  const tipo = mapa ?? (nomeRecorte === "brasil" || nomeRecorte === "sul" ? "brasil" : "mundo");
  const caixa = Array.isArray(recorte) ? recorte : RECORTES[recorte ?? (tipo === "brasil" ? "brasil" : "mundo")] ?? RECORTES.mundo;
  const [ref, W] = useLargura<HTMLDivElement>();
  const proporcao = Math.min(1.05, Math.max(0.5, (caixa[3] - caixa[1]) / (caixa[2] - caixa[0]) * (tipo === "brasil" || nomeRecorte !== "mundo" ? 1.15 : 0.9)));
  const H = Math.round(Math.min(560, Math.max(240, W * proporcao)));
  const [mundo, setMundo] = useState<Topology | null>(null);
  const [sel, setSel] = useState<{ titulo: string; texto?: string; cor?: string } | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);

  useEffect(() => {
    if (tipo !== "mundo") return;
    let vivo = true;
    import("world-atlas/countries-110m.json").then((m) => vivo && setMundo((m.default ?? m) as unknown as Topology));
    return () => {
      vivo = false;
    };
  }, [tipo]);

  const itens: Item[] = useMemo(() => {
    if (tipo === "brasil") {
      const topo = brasilTopo as unknown as Topology;
      const fc = feature(topo, topo.objects.estados as GeometryCollection) as FeatureCollection<Geometry, { sigla: string; nome: string }>;
      return fc.features.map((f) => ({ id: f.properties.sigla, nome: f.properties.nome, geo: f }));
    }
    if (!mundo) return [];
    const pt = nomesPt();
    const fc = feature(mundo, mundo.objects.countries as GeometryCollection) as FeatureCollection<Geometry, { name: string }>;
    return fc.features.map((f) => {
      const a2 = (ISO as Record<string, string>)[String(f.id)] ?? "";
      return { id: a2 || f.properties.name, nome: (a2 && pt?.of(a2)) || f.properties.name, geo: f, en: f.properties.name } as Item & { en: string };
    });
  }, [tipo, mundo]);

  // índice nome → id (pt, en, sigla)
  const indice = useMemo(() => {
    const m = new Map<string, string>();
    for (const it of itens as (Item & { en?: string })[]) {
      m.set(normalizar(it.id), it.id);
      m.set(normalizar(it.nome), it.id);
      if (it.en) m.set(normalizar(it.en), it.id);
    }
    // apelidos comuns
    const apelidos: Record<string, string> = {
      "estados unidos": "US", eua: "US", inglaterra: "GB", "gra-bretanha": "GB", russia: "RU", urss: "RU", holanda: "NL",
      "coreia do sul": "KR", "coreia do norte": "KP", "republica tcheca": "CZ", tchequia: "CZ", austria: "AT", hungria: "HU",
      "costa do marfim": "CI", "congo": "CG", "rd congo": "CD", "republica democratica do congo": "CD", birmania: "MM", "irã": "IR", ira: "IR",
    };
    for (const [k, v] of Object.entries(apelidos)) if (!m.has(normalizar(k))) m.set(normalizar(k), v);
    return m;
  }, [itens]);
  const achar = (nome: string) => indice.get(normalizar(nome)) ?? nome;

  const projecao: GeoProjection = useMemo(() => {
    const p = tipo === "mundo" && (nomeRecorte === "mundo" || !recorte) ? geoNaturalEarth1() : geoMercator();
    const [o, s, l, n] = caixa;
    p.fitExtent([[8, 8], [W - 8, H - 8]], { type: "MultiPoint", coordinates: [[o, s], [l, n], [o, n], [l, s], [(o + l) / 2, s], [(o + l) / 2, n]] });
    return p;
  }, [tipo, nomeRecorte, recorte, caixa, W, H]);
  const caminho = geoPath(projecao);

  const corDe = new Map<string, { cor: string; grupo: GrupoMapa }>();
  grupos.forEach((g, i) => g.regioes.forEach((r) => corDe.set(achar(r), { cor: g.cor ?? CORES_SERIES[i % CORES_SERIES.length], grupo: g })));
  const vals = valores ? Object.fromEntries(Object.entries(valores).map(([k, v]) => [achar(k), v])) : null;
  const faixa = vals ? [Math.min(...Object.values(vals)), Math.max(...Object.values(vals))] : [0, 1];
  const corValor = (v: number) => {
    const t = faixa[1] > faixa[0] ? (v - faixa[0]) / (faixa[1] - faixa[0]) : 0.5;
    return `color-mix(in srgb, var(--nivel-1) ${Math.round(15 + t * 85)}%, var(--superficie-2))`;
  };

  const clicarRegiao = (it: Item) => {
    const g = corDe.get(it.id);
    const v = vals?.[it.id];
    setSel({
      titulo: it.nome,
      texto: [g ? `${g.grupo.nome}${g.grupo.texto ? `: ${g.grupo.texto}` : ""}` : "", v !== undefined ? `${fmt(v, 3)} ${unidade}` : ""].filter(Boolean).join(" · ") || undefined,
      cor: g?.cor,
    });
  };

  const seta = (pts: Coord[]) => {
    const proj = pts.map((c) => projecao(c)).filter((x): x is [number, number] => !!x);
    if (proj.length < 2) return null;
    // curva suave por pontos médios
    let d = `M${proj[0][0]},${proj[0][1]}`;
    for (let i = 1; i < proj.length - 1; i++) {
      const mx = (proj[i][0] + proj[i + 1][0]) / 2;
      const my = (proj[i][1] + proj[i + 1][1]) / 2;
      d += ` Q${proj[i][0]},${proj[i][1]} ${mx},${my}`;
    }
    d += ` L${proj[proj.length - 1][0]},${proj[proj.length - 1][1]}`;
    return { d, fim: proj[proj.length - 1], ant: proj[proj.length - 2] };
  };

  const carregando = tipo === "mundo" && !mundo;

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda}
      credito={credito ?? (tipo === "brasil" ? "malha estadual do IBGE (via Code for America, MIT)" : "Natural Earth (domínio público)")}
      rotulo="Mapa"
      controles={
        (grupos.length > 0 || vals || rotas.some((r) => r.rotulo) || areas.some((a) => a.rotulo) || sel) && (
          <div className="flex flex-col gap-3">
            {(grupos.length > 0 || rotas.some((r) => r.rotulo) || areas.some((a) => a.rotulo)) && (
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                {grupos.map((g, i) => (
                  <li key={g.nome} className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm" style={{ background: g.cor ?? CORES_SERIES[i % CORES_SERIES.length] }} aria-hidden />
                    {g.nome}
                  </li>
                ))}
                {areas.filter((a) => a.rotulo).map((a, i) => (
                  <li key={`a${i}`} className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm border-2 border-dashed" style={{ borderColor: a.cor ?? "var(--aviso)" }} aria-hidden />
                    {a.rotulo}
                  </li>
                ))}
                {rotas.filter((r) => r.rotulo).map((r, i) => (
                  <li key={`r${i}`} className="flex items-center gap-1.5">
                    <span className="h-0.5 w-5" style={{ background: r.cor ?? "var(--aviso)" }} aria-hidden />
                    {r.rotulo}
                  </li>
                ))}
              </ul>
            )}
            {vals && (
              <div className="flex items-center gap-2 text-xs text-texto-suave">
                <span>{fmt(faixa[0], 2)}</span>
                <span className="h-2.5 w-40 rounded-full" style={{ background: `linear-gradient(90deg, ${corValor(faixa[0])}, ${corValor(faixa[1])})` }} />
                <span>{fmt(faixa[1], 2)} {unidade}</span>
              </div>
            )}
            {sel && (
              <div role="status" className="rounded-controle border border-borda bg-superficie p-3 text-sm" style={sel.cor ? { borderLeft: `3px solid ${sel.cor}` } : undefined}>
                <p className="font-medium">{sel.titulo}</p>
                {sel.texto && <p className="mt-1 text-texto-suave">{sel.texto}</p>}
              </div>
            )}
          </div>
        )
      }
    >
      <div ref={ref} className="bg-[color-mix(in_srgb,var(--marca)_6%,var(--superficie))]">
        {carregando ? (
          <div style={{ height: H }} className="flex items-center justify-center text-sm text-texto-fraco">Carregando mapa…</div>
        ) : (
          <svg width={W} height={H} className="block" role="img" aria-label={titulo ?? "Mapa"}>
            {tipo === "mundo" && <path d={caminho(geoGraticule10()) ?? ""} fill="none" stroke="var(--borda)" strokeWidth={0.5} opacity={0.6} />}
            <g>
              {itens.map((it) => {
                const g = corDe.get(it.id);
                const v = vals?.[it.id];
                const fill = g ? `color-mix(in srgb, ${g.cor} 70%, var(--superficie))` : v !== undefined ? corValor(v) : "color-mix(in srgb, var(--texto-fraco) 38%, var(--superficie))";
                return (
                  <path
                    key={it.id + it.nome}
                    d={caminho(it.geo) ?? ""}
                    fill={fill}
                    stroke={sobre === it.id ? "var(--texto)" : "var(--fundo)"}
                    strokeWidth={sobre === it.id ? 1.5 : 0.6}
                    className="cursor-pointer transition-[fill] duration-150"
                    onPointerEnter={() => setSobre(it.id)}
                    onPointerLeave={() => setSobre(null)}
                    onClick={() => clicarRegiao(it)}
                  >
                    <title>{`${it.nome}${v !== undefined ? `: ${fmt(v, 3)} ${unidade}` : ""}`}</title>
                  </path>
                );
              })}
            </g>
            {rotulosRegioes && (
              <g fontSize={10} fill="var(--texto)" textAnchor="middle" pointerEvents="none" fontFamily="var(--fonte-mono), monospace">
                {itens.map((it) => {
                  const c = caminho.centroid(it.geo);
                  const [[x0, y0], [x1, y1]] = caminho.bounds(it.geo);
                  if (!Number.isFinite(c[0]) || x1 - x0 < 18 || y1 - y0 < 10 || c[0] < 0 || c[0] > W || c[1] < 0 || c[1] > H) return null;
                  return <text key={it.id} x={Math.round(c[0])} y={Math.round(c[1] + 3)}>{tipo === "brasil" ? it.id : it.nome}</text>;
                })}
              </g>
            )}
            {areas.map((a, i) => {
              const anel = [...a.pontos, a.pontos[0]];
              // d3 usa polígonos esféricos: orientação horária = interior
              const d = caminho({ type: "Polygon", coordinates: [anel] }) ?? "";
              const dInv = caminho({ type: "Polygon", coordinates: [[...anel].reverse()] }) ?? "";
              const escolhido = d.length && dInv.length ? (d.length <= dInv.length ? d : dInv) : d || dInv;
              return (
                <path
                  key={`area${i}`}
                  d={escolhido}
                  fill={a.cor ?? "var(--aviso)"}
                  fillOpacity={0.22}
                  stroke={a.cor ?? "var(--aviso)"}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  className="cursor-pointer"
                  onClick={() => setSel({ titulo: a.rotulo ?? "Área", texto: a.texto, cor: a.cor ?? "var(--aviso)" })}
                />
              );
            })}
            {rotas.map((r, i) => {
              const s = seta(r.pontos);
              if (!s) return null;
              const cor = r.cor ?? "var(--aviso)";
              const ang = Math.atan2(s.fim[1] - s.ant[1], s.fim[0] - s.ant[0]);
              const p = 9;
              return (
                <g key={`rota${i}`} className="cursor-pointer" onClick={() => setSel({ titulo: r.rotulo ?? "Rota", texto: r.texto, cor })}>
                  <path d={s.d} fill="none" stroke="transparent" strokeWidth={14} />
                  <path d={s.d} fill="none" stroke={cor} strokeWidth={2.25} strokeDasharray="7 4" />
                  <polygon
                    points={`${s.fim[0]},${s.fim[1]} ${s.fim[0] - p * Math.cos(ang - 0.45)},${s.fim[1] - p * Math.sin(ang - 0.45)} ${s.fim[0] - p * Math.cos(ang + 0.45)},${s.fim[1] - p * Math.sin(ang + 0.45)}`}
                    fill={cor}
                  />
                </g>
              );
            })}
            {marcadores.map((m, i) => {
              const xy = projecao([m.lon, m.lat]);
              if (!xy) return null;
              const cor = m.cor ?? "var(--aviso)";
              return (
                <g key={`m${i}`} transform={`translate(${xy[0]},${xy[1]})`} className="cursor-pointer" onClick={() => setSel({ titulo: m.rotulo, texto: m.texto, cor })}>
                  <circle r={12} fill="transparent" />
                  <circle r={5.5} fill={cor} stroke="var(--fundo)" strokeWidth={2} />
                  <text x={8} y={-7} fontSize={12} fontWeight={600} fill="var(--texto)" stroke="var(--fundo)" strokeWidth={3} paintOrder="stroke">{m.rotulo}</text>
                </g>
              );
            })}
          </svg>
        )}
        {!carregando && (grupos.length > 0 || marcadores.length > 0 || vals) && !sel && (
          <p className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-1 text-xs text-texto-fraco">
            <MapPin size={12} aria-hidden /> Toque nas regiões e marcadores
          </p>
        )}
      </div>
    </Quadro>
  );
}
