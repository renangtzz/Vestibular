"use client";

/** Geografia: climograma e pirâmide etária. */
import { useState } from "react";
import { Opcoes, Quadro, useLargura } from "./base";
import { fmt } from "./expressao";
import { passoBonito } from "./plano";

const MESES = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export interface CidadeClima {
  nome: string;
  /** 12 temperaturas médias mensais (°C), de janeiro a dezembro. */
  temperatura: number[];
  /** 12 totais mensais de chuva (mm). */
  chuva: number[];
  clima?: string;
}

/** Normais climatológicas aproximadas (INMET 1991–2020 e similares), para usar pelo nome. */
export const CIDADES_CLIMA: Record<string, CidadeClima> = {
  "porto-alegre": { nome: "Porto Alegre (RS)", clima: "Subtropical úmido", temperatura: [25.4, 25.3, 24, 21, 17.8, 15.3, 14.8, 16, 17.3, 19.7, 22.1, 24.2], chuva: [111, 107, 104, 114, 113, 133, 144, 129, 135, 148, 110, 108] },
  manaus: { nome: "Manaus (AM)", clima: "Equatorial", temperatura: [26.6, 26.6, 26.7, 26.8, 27.1, 27.2, 27.4, 28.2, 28.6, 28.5, 28.1, 27.3], chuva: [287, 297, 330, 316, 233, 118, 77, 58, 76, 115, 177, 248] },
  brasilia: { nome: "Brasília (DF)", clima: "Tropical de altitude (savana)", temperatura: [21.9, 22.1, 22.1, 21.7, 20.3, 19.1, 19.2, 20.8, 22.4, 22.5, 21.9, 21.8], chuva: [207, 182, 214, 137, 34, 5, 4, 15, 40, 154, 226, 248] },
  salvador: { nome: "Salvador (BA)", clima: "Tropical litorâneo úmido", temperatura: [27, 27.2, 27.3, 26.7, 25.8, 24.9, 24.4, 24.5, 25.2, 25.9, 26.4, 26.7], chuva: [96, 113, 158, 307, 300, 247, 197, 128, 98, 103, 111, 109] },
  petrolina: { nome: "Petrolina (PE)", clima: "Semiárido", temperatura: [27.6, 27.2, 27, 26.6, 25.7, 24.6, 24.2, 25.2, 27, 28.4, 28.6, 27.9], chuva: [85, 87, 114, 59, 15, 7, 5, 2, 5, 12, 50, 69] },
  "sao-paulo": { nome: "São Paulo (SP)", clima: "Subtropical de altitude", temperatura: [23.2, 23.5, 22.8, 21.1, 18.4, 17.3, 16.8, 18, 19.1, 20.4, 21.4, 22.5], chuva: [292, 257, 229, 87, 66, 56, 50, 32, 84, 128, 146, 214] },
  londres: { nome: "Londres (Reino Unido)", clima: "Temperado oceânico", temperatura: [5.2, 5.3, 7.6, 9.9, 13.3, 16.5, 18.7, 18.5, 15.7, 12, 8, 5.5], chuva: [55, 41, 42, 44, 49, 45, 45, 50, 49, 69, 59, 55] },
  cairo: { nome: "Cairo (Egito)", clima: "Desértico", temperatura: [14, 15.3, 17.7, 21.5, 24.8, 27.4, 28.1, 28, 26.5, 23.9, 19.6, 15.6], chuva: [5, 4, 4, 1, 1, 0, 0, 0, 0, 1, 3, 6] },
  moscou: { nome: "Moscou (Rússia)", clima: "Continental frio", temperatura: [-6.2, -5.9, -0.7, 6.8, 13.6, 17.3, 19.7, 17.6, 11.9, 5.8, -0.5, -4.4], chuva: [53, 44, 39, 37, 61, 78, 84, 78, 66, 70, 52, 51] },
};

/**
 * Climograma: barras de chuva (mm) e linha de temperatura (°C) por mês.
 * Use uma cidade pronta, ou passe a sua; `comparar` troca entre cidades.
 *
 * <Climograma cidade="porto-alegre" comparar={["porto-alegre", "manaus", "petrolina"]} />
 */
export function Climograma({
  titulo,
  legenda,
  credito = "normais climatológicas aproximadas (INMET e serviços meteorológicos nacionais)",
  cidade = "porto-alegre",
  comparar,
  dados,
}: {
  titulo?: string;
  legenda?: string;
  credito?: string;
  cidade?: string;
  comparar?: string[];
  dados?: CidadeClima;
}) {
  const [atual, setAtual] = useState(cidade);
  const c = dados ?? CIDADES_CLIMA[atual];
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = Math.round(Math.min(360, Math.max(240, W * 0.55)));
  const [mes, setMes] = useState<number | null>(null);
  if (!c) return <Quadro titulo="Cidade não encontrada"><p className="p-4 text-sm text-erro">Não há dados para “{atual}”.</p></Quadro>;

  const m = { esq: 40, dir: 40, topo: 16, base: 28 };
  const w = W - m.esq - m.dir;
  const h = H - m.topo - m.base;
  const chuvaMax = Math.max(100, Math.ceil(Math.max(...c.chuva) / 50) * 50);
  const tMin = Math.min(0, Math.floor(Math.min(...c.temperatura) / 5) * 5);
  const tMax = Math.max(30, Math.ceil(Math.max(...c.temperatura) / 5) * 5);
  const bx = (i: number) => m.esq + (w / 12) * (i + 0.5);
  const yc = (v: number) => m.topo + h - (v / chuvaMax) * h;
  const yt = (v: number) => m.topo + h - ((v - tMin) / (tMax - tMin)) * h;
  const media = c.temperatura.reduce((s, x) => s + x, 0) / 12;
  const total = c.chuva.reduce((s, x) => s + x, 0);
  const amplitude = Math.max(...c.temperatura) - Math.min(...c.temperatura);
  const pc = passoBonito(chuvaMax, 5);
  const pt = passoBonito(tMax - tMin, 5);

  return (
    <Quadro
      titulo={titulo ?? `Climograma · ${c.nome}`}
      legenda={legenda ?? (c.clima ? `Clima: ${c.clima}. Toque num mês para ver os valores.` : "Toque num mês para ver os valores.")}
      credito={credito}
      controles={
        <div className="flex flex-col gap-3">
          {comparar && comparar.length > 1 && (
            <Opcoes valor={atual} onChange={(v) => { setAtual(v); setMes(null); }} opcoes={comparar.filter((k) => CIDADES_CLIMA[k]).map((k) => ({ valor: k, rotulo: CIDADES_CLIMA[k].nome.replace(/ \(.*\)/, "") }))} />
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Temperatura média anual", `${fmt(media, 1)} °C`, "var(--erro)"],
              ["Amplitude térmica", `${fmt(amplitude, 1)} °C`, undefined],
              ["Chuva total anual", `${fmt(total, 0)} mm`, "var(--marca)"],
              [mes !== null ? MESES_LONGOS[mes] : "Mês", mes !== null ? `${fmt(c.temperatura[mes], 1)} °C · ${fmt(c.chuva[mes], 0)} mm` : "toque num mês", undefined],
            ].map(([r, v, cor]) => (
              <div key={r} className="rounded-controle border border-borda bg-superficie px-3 py-2">
                <p className="truncate text-xs text-texto-fraco">{r}</p>
                <p className="font-mono text-sm" style={cor ? { color: cor } : undefined}>{v}</p>
              </div>
            ))}
          </div>
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label={`Climograma de ${c.nome}: média ${fmt(media, 1)} graus, ${fmt(total, 0)} mm de chuva por ano`}>
          <g fontSize={11} fontFamily="var(--fonte-mono), monospace">
            {Array.from({ length: Math.floor(chuvaMax / pc) + 1 }, (_, k) => k * pc).map((v) => (
              <g key={`c${v}`}>
                <line x1={m.esq} x2={W - m.dir} y1={yc(v)} y2={yc(v)} stroke="var(--borda)" opacity={0.6} />
                <text x={m.esq - 5} y={yc(v) + 4} textAnchor="end" fill="var(--marca)">{v}</text>
              </g>
            ))}
            {Array.from({ length: Math.floor((tMax - tMin) / pt) + 1 }, (_, k) => tMin + k * pt).map((v) => (
              <text key={`t${v}`} x={W - m.dir + 5} y={yt(v) + 4} fill="var(--erro)">{v}</text>
            ))}
            <text x={m.esq - 5} y={10} textAnchor="end" fill="var(--marca)">mm</text>
            <text x={W - m.dir + 5} y={10} fill="var(--erro)">°C</text>
          </g>
          {c.chuva.map((v, i) => (
            <g key={i} className="cursor-pointer" onClick={() => setMes(i)} onPointerEnter={() => setMes(i)}>
              <rect x={m.esq + (w / 12) * i} y={m.topo} width={w / 12} height={h} fill="transparent" />
              <rect x={bx(i) - (w / 12) * 0.34} y={yc(v)} width={(w / 12) * 0.68} height={yc(0) - yc(v)} rx={2} fill="var(--marca)" opacity={mes === i ? 1 : 0.7} />
              <text x={bx(i)} y={H - 10} fontSize={11} textAnchor="middle" fill={mes === i ? "var(--texto)" : "var(--texto-fraco)"}>{MESES[i]}</text>
            </g>
          ))}
          {tMin < 0 && <line x1={m.esq} x2={W - m.dir} y1={yt(0)} y2={yt(0)} stroke="var(--erro)" strokeDasharray="3 4" opacity={0.5} />}
          <path d={c.temperatura.map((v, i) => `${i ? "L" : "M"}${bx(i)},${yt(v)}`).join("")} fill="none" stroke="var(--erro)" strokeWidth={2.5} pointerEvents="none" />
          {c.temperatura.map((v, i) => <circle key={i} cx={bx(i)} cy={yt(v)} r={mes === i ? 5 : 3.5} fill="var(--erro)" pointerEvents="none" />)}
        </svg>
      </div>
    </Quadro>
  );
}

/* ================================================================ PiramideEtaria */

export interface DadosPiramide {
  rotulo: string;
  /** % da população masculina por faixa (da mais nova para a mais velha). */
  homens: number[];
  mulheres: number[];
}

const FAIXAS_PADRAO = ["0–4", "5–9", "10–14", "15–19", "20–24", "25–29", "30–34", "35–39", "40–44", "45–49", "50–54", "55–59", "60–64", "65–69", "70–74", "75–79", "80+"];

/** Brasil, % da população total por sexo e faixa (IBGE, censos; valores arredondados). */
export const PIRAMIDES_BRASIL: DadosPiramide[] = [
  { rotulo: "1980", homens: [7.1, 6.3, 6.1, 5.9, 5.1, 4.2, 3.5, 2.8, 2.4, 2.1, 1.8, 1.4, 1.1, 0.9, 0.6, 0.4, 0.3], mulheres: [6.9, 6.2, 6, 6, 5.3, 4.3, 3.6, 2.9, 2.5, 2.1, 1.8, 1.5, 1.2, 1, 0.7, 0.5, 0.4] },
  { rotulo: "2000", homens: [4.9, 4.8, 5.1, 5.3, 4.8, 4.1, 3.8, 3.6, 3.1, 2.6, 2.1, 1.6, 1.4, 1.1, 0.8, 0.5, 0.4], mulheres: [4.7, 4.7, 5, 5.2, 4.8, 4.2, 4, 3.8, 3.3, 2.8, 2.3, 1.8, 1.6, 1.3, 1, 0.7, 0.6] },
  { rotulo: "2022", homens: [3.2, 3.4, 3.4, 3.5, 3.7, 3.8, 3.8, 3.8, 3.7, 3.2, 2.9, 2.6, 2.2, 1.8, 1.3, 0.9, 0.8], mulheres: [3.1, 3.2, 3.3, 3.4, 3.7, 3.8, 3.9, 4, 3.9, 3.4, 3.2, 2.9, 2.5, 2.1, 1.6, 1.1, 1.3] },
];

/**
 * Pirâmide etária (homens à esquerda, mulheres à direita). Com mais de um
 * conjunto de dados, aparece um seletor (ex.: Brasil 1980 × 2000 × 2022).
 *
 * <PiramideEtaria />   // Brasil 1980, 2000 e 2022 (IBGE)
 */
export function PiramideEtaria({
  titulo = "Pirâmide etária do Brasil",
  legenda,
  credito = "IBGE, Censos Demográficos (valores aproximados)",
  dados = PIRAMIDES_BRASIL,
  faixas = FAIXAS_PADRAO,
}: {
  titulo?: string;
  legenda?: string;
  credito?: string;
  dados?: DadosPiramide[];
  faixas?: string[];
}) {
  const [k, setK] = useState(dados.length - 1);
  const [ref, W] = useLargura<HTMLDivElement>();
  const n = faixas.length;
  const linha = 18;
  const H = n * linha + 36;
  const d = dados[k];
  const max = Math.ceil(Math.max(...dados.flatMap((x) => [...x.homens, ...x.mulheres])) + 0.5);
  const centro = W / 2;
  const meio = 26; // espaço dos rótulos de idade
  const escala = (W / 2 - meio - 12) / max;
  const [faixa, setFaixa] = useState<number | null>(null);
  const jovens = d.homens.slice(0, 3).concat(d.mulheres.slice(0, 3)).reduce((s, x) => s + x, 0);
  const idosos = d.homens.slice(13).concat(d.mulheres.slice(13)).reduce((s, x) => s + x, 0);

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Base larga = muitos nascimentos; topo largo = população envelhecida."}
      credito={credito}
      controles={
        <div className="flex flex-col gap-3">
          {dados.length > 1 && <Opcoes valor={String(k)} onChange={(v) => setK(Number(v))} opcoes={dados.map((x, i) => ({ valor: String(i), rotulo: x.rotulo }))} />}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-controle border border-borda bg-superficie px-3 py-2"><p className="text-xs text-texto-fraco">0 a 14 anos</p><p className="font-mono text-sm">{fmt(jovens, 1)}%</p></div>
            <div className="rounded-controle border border-borda bg-superficie px-3 py-2"><p className="text-xs text-texto-fraco">65 anos ou mais</p><p className="font-mono text-sm">{fmt(idosos, 1)}%</p></div>
            {faixa !== null && (
              <div className="rounded-controle border border-borda bg-superficie px-3 py-2">
                <p className="text-xs text-texto-fraco">{faixas[faixa]} anos</p>
                <p className="font-mono text-sm"><span className="text-marca">♂ {fmt(d.homens[faixa], 1)}%</span> · <span className="text-nivel-3">♀ {fmt(d.mulheres[faixa], 1)}%</span></p>
              </div>
            )}
          </div>
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label={`Pirâmide etária ${d.rotulo}`}>
          <text x={centro - meio - 4} y={14} fontSize={12} textAnchor="end" fill="var(--marca)">Homens</text>
          <text x={centro + meio + 4} y={14} fontSize={12} fill="var(--nivel-3)">Mulheres</text>
          {faixas.map((f, i) => {
            const y = 24 + (n - 1 - i) * linha;
            const hw = d.homens[i] * escala;
            const mw = d.mulheres[i] * escala;
            return (
              <g key={f} onPointerEnter={() => setFaixa(i)} onClick={() => setFaixa(i)} className="cursor-pointer">
                <rect x={0} y={y} width={W} height={linha} fill={faixa === i ? "var(--superficie-2)" : "transparent"} />
                <rect x={centro - meio - hw} y={y + 2} width={hw} height={linha - 4} rx={2} fill="var(--marca)" opacity={0.85} className="transition-[width,x] duration-300" />
                <rect x={centro + meio} y={y + 2} width={mw} height={linha - 4} rx={2} fill="var(--nivel-3)" opacity={0.85} className="transition-[width] duration-300" />
                <text x={centro} y={y + linha / 2 + 4} fontSize={10} textAnchor="middle" fill="var(--texto-fraco)" fontFamily="var(--fonte-mono), monospace">{f}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Quadro>
  );
}
