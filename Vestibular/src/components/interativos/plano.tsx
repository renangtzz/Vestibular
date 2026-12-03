"use client";

/** Plano cartesiano em SVG: escalas, grade, eixos e marcações. */
import { fmt } from "./expressao";

export type Faixa = [number, number];

export interface Escala {
  largura: number;
  altura: number;
  x: Faixa;
  y: Faixa;
  px: (x: number) => number;
  py: (y: number) => number;
  /** pixel → valor */
  vx: (px: number) => number;
  vy: (py: number) => number;
}

export const MARGEM = { esq: 36, dir: 12, topo: 12, base: 28 };

export function criarEscala(largura: number, altura: number, x: Faixa, y: Faixa, m = MARGEM): Escala {
  const w = largura - m.esq - m.dir;
  const h = altura - m.topo - m.base;
  return {
    largura,
    altura,
    x,
    y,
    px: (v) => m.esq + ((v - x[0]) / (x[1] - x[0])) * w,
    py: (v) => m.topo + (1 - (v - y[0]) / (y[1] - y[0])) * h,
    vx: (p) => x[0] + ((p - m.esq) / w) * (x[1] - x[0]),
    vy: (p) => y[0] + (1 - (p - m.topo) / h) * (y[1] - y[0]),
  };
}

/** Passo "bonito" (1, 2, 5 × 10^n) para ter cerca de `alvo` marcações. */
export function passoBonito(faixa: number, alvo: number) {
  const bruto = faixa / Math.max(1, alvo);
  const pot = Math.pow(10, Math.floor(Math.log10(bruto)));
  const r = bruto / pot;
  return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * pot;
}

export function marcas(f: Faixa, alvo: number) {
  const passo = passoBonito(f[1] - f[0], alvo);
  const out: number[] = [];
  for (let v = Math.ceil(f[0] / passo) * passo; v <= f[1] + passo * 1e-9; v += passo) out.push(Math.abs(v) < passo * 1e-9 ? 0 : v);
  return out;
}

/** Grade + eixos. Se 0 estiver fora da faixa, o eixo fica na borda. */
export function Eixos({
  e,
  rotuloX,
  rotuloY,
  grade = true,
  formatoX,
  formatoY,
}: {
  e: Escala;
  rotuloX?: string;
  rotuloY?: string;
  grade?: boolean;
  formatoX?: (v: number) => string;
  formatoY?: (v: number) => string;
}) {
  const mx = marcas(e.x, Math.max(3, Math.floor(e.largura / 70)));
  const my = marcas(e.y, Math.max(3, Math.floor(e.altura / 50)));
  const x0 = e.x[0] <= 0 && e.x[1] >= 0 ? e.px(0) : e.px(e.x[0]);
  const y0 = e.y[0] <= 0 && e.y[1] >= 0 ? e.py(0) : e.py(e.y[0]);
  const casas = (f: Faixa) => (f[1] - f[0] < 5 ? 2 : f[1] - f[0] < 50 ? 1 : 0);
  const fx = formatoX ?? ((v: number) => fmt(v, casas(e.x)));
  const fy = formatoY ?? ((v: number) => fmt(v, casas(e.y)));
  const topo = e.py(e.y[1]);
  const base = e.py(e.y[0]);
  const esq = e.px(e.x[0]);
  const dir = e.px(e.x[1]);
  return (
    <g className="text-texto-fraco" fontSize={11} fontFamily="var(--fonte-mono), monospace">
      {grade && (
        <g stroke="var(--borda)" strokeWidth={1} opacity={0.6}>
          {mx.map((v) => <line key={`gx${v}`} x1={e.px(v)} x2={e.px(v)} y1={topo} y2={base} />)}
          {my.map((v) => <line key={`gy${v}`} y1={e.py(v)} y2={e.py(v)} x1={esq} x2={dir} />)}
        </g>
      )}
      <g stroke="var(--texto-fraco)" strokeWidth={1.25}>
        <line x1={esq} x2={dir} y1={y0} y2={y0} />
        <line x1={x0} x2={x0} y1={topo} y2={base} />
      </g>
      <g fill="currentColor">
        {mx.map((v) =>
          v === 0 && e.y[0] <= 0 && e.y[1] >= 0 && e.x[0] < 0 ? null : (
            <text key={`tx${v}`} x={e.px(v)} y={Math.min(base, y0) + 15} textAnchor="middle">{fx(v)}</text>
          ),
        )}
        {my.map((v) =>
          v === 0 && e.x[0] <= 0 && e.x[1] >= 0 && e.y[0] < 0 ? null : (
            <text key={`ty${v}`} x={Math.max(esq, x0) - 5} y={e.py(v) + 4} textAnchor="end">{fy(v)}</text>
          ),
        )}
        {rotuloX && <text x={dir} y={Math.min(base, y0) - 6} textAnchor="end" className="fill-texto-suave" fontStyle="italic">{rotuloX}</text>}
        {rotuloY && <text x={Math.max(esq, x0) + 6} y={topo + 10} className="fill-texto-suave" fontStyle="italic">{rotuloY}</text>}
      </g>
    </g>
  );
}

/**
 * Caminho SVG de y = f(x) amostrado na largura do gráfico. Quebra a linha em
 * pontos indefinidos e em saltos (assíntotas), como em tg(x) e 1/x.
 */
export function caminhoFuncao(e: Escala, f: (x: number) => number, de = e.x[0], ate = e.x[1], amostras?: number) {
  const n = amostras ?? Math.max(200, Math.round(e.largura * 1.5));
  const faixaY = e.y[1] - e.y[0];
  let d = "";
  let anterior: number | null = null;
  for (let i = 0; i <= n; i++) {
    const x = de + ((ate - de) * i) / n;
    const y = f(x);
    if (!Number.isFinite(y) || (anterior !== null && Math.abs(y - anterior) > faixaY * 1.5)) {
      anterior = Number.isFinite(y) ? y : null;
      if (Number.isFinite(y)) d += `M${e.px(x).toFixed(1)},${e.py(limitar(y, e)).toFixed(1)}`;
      continue;
    }
    d += `${anterior === null ? "M" : "L"}${e.px(x).toFixed(1)},${e.py(limitar(y, e)).toFixed(1)}`;
    anterior = y;
  }
  return d;
}

function limitar(y: number, e: Escala) {
  const f = e.y[1] - e.y[0];
  return Math.max(e.y[0] - f, Math.min(e.y[1] + f, y));
}

/** Área de corte para nada desenhar fora do plano. */
export function Recorte({ id, e }: { id: string; e: Escala }) {
  return (
    <clipPath id={id}>
      <rect x={e.px(e.x[0])} y={e.py(e.y[1])} width={e.px(e.x[1]) - e.px(e.x[0])} height={e.py(e.y[0]) - e.py(e.y[1])} />
    </clipPath>
  );
}
