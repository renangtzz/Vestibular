"use client";

import { useEffect, useRef, useState } from "react";
import { MATERIAS } from "@/data/curriculo";
import type { PontoEvolucao } from "@/lib/preparo/calculo";

const F_DIA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
const dia = (iso: string) => F_DIA.format(new Date(iso)).replace(".", "");
const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: v < 10 ? 1 : 0 })}%`;

const ALT_LINHA = 168;
const ALT_BARRAS = 64;
const ESQ = 40;
const DIR = 16;
const TOPO = 12;
const GAP = 36; // entre o gráfico de linha e o de barras (rótulos das datas)

/** Topo "redondo" do eixo: 10, 20, 25, 50, 75, 100… */
function topoEixo(max: number, minimo: number, passos: number[]) {
  for (const p of passos) if (max <= p) return Math.max(p, minimo);
  return passos[passos.length - 1];
}

/**
 * Evolução do % geral semana a semana (linha) e questões respondidas por
 * semana (barras), com o mesmo eixo de tempo. Passe o mouse (ou toque)
 * para ver os valores da semana.
 */
export function Evolucao({ pontos }: { pontos: PontoEvolucao[] }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(640);
  const [foco, setFoco] = useState<number | null>(null);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setLargura(Math.max(280, Math.round(e.contentRect.width))));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (pontos.length < 2) return null;

  const n = pontos.length;
  const larguraUtil = largura - ESQ - DIR;
  const passo = larguraUtil / n;
  const xc = (i: number) => ESQ + passo * (i + 0.5);

  const maxG = Math.max(...pontos.map((p) => p.geral));
  const topoG = topoEixo(maxG * 1.15, 10, [10, 20, 25, 50, 75, 100]);
  const yG = (v: number) => TOPO + ALT_LINHA - (v / topoG) * ALT_LINHA;
  const ticksG = [0, topoG / 2, topoG];

  const maxR = Math.max(...pontos.map((p) => p.respondidas));
  const topoR = maxR <= 0 ? 10 : topoEixo(maxR * 1.1, 10, [10, 20, 50, 100, 200, 500, 1000, 2000, 5000]);
  const baseBarras = TOPO + ALT_LINHA + GAP + ALT_BARRAS;
  const hR = (v: number) => (v / topoR) * ALT_BARRAS;
  const larguraBarra = Math.max(4, Math.min(28, passo * 0.55));

  const altura = baseBarras + 22;
  const caminho = pontos.map((p, i) => `${i ? "L" : "M"}${xc(i).toFixed(1)},${yG(p.geral).toFixed(1)}`).join(" ");
  const area = `${caminho} L${xc(n - 1).toFixed(1)},${yG(0)} L${xc(0).toFixed(1)},${yG(0)} Z`;
  const cadaQuantos = largura < 480 ? 4 : largura < 720 ? 2 : 1;
  const ultimo = pontos[n - 1];
  const f = foco === null ? null : pontos[foco];

  return (
    <div>
      <div ref={caixa} className="relative" onMouseLeave={() => setFoco(null)}>
        <svg width={largura} height={altura} role="img" aria-label={`Evolução do preparo geral: de ${pct(pontos[0].geral)} para ${pct(ultimo.geral)} em ${n} semanas.`} className="block max-w-full">
          {/* grade e eixo do % */}
          {ticksG.map((t) => (
            <g key={t}>
              <line x1={ESQ} x2={largura - DIR} y1={yG(t)} y2={yG(t)} stroke="var(--borda)" strokeWidth={1} strokeDasharray={t === 0 ? undefined : "2 4"} />
              <text x={ESQ - 8} y={yG(t)} textAnchor="end" dominantBaseline="central" fontSize={11} fill="var(--texto-fraco)" className="font-mono tabular-nums">
                {t}%
              </text>
            </g>
          ))}

          <path d={area} fill="var(--marca)" opacity={0.08} />
          <path d={caminho} fill="none" stroke="var(--marca)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {/* ponto e rótulo do valor atual */}
          <circle cx={xc(n - 1)} cy={yG(ultimo.geral)} r={4.5} fill="var(--marca)" stroke="var(--superficie)" strokeWidth={2} />
          <text x={xc(n - 1) - 8} y={yG(ultimo.geral) - 12} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--texto)" className="font-mono tabular-nums">
            {pct(ultimo.geral)}
          </text>

          {/* datas */}
          {pontos.map((p, i) =>
            (n - 1 - i) % cadaQuantos === 0 ? (
              <text key={p.fim} x={xc(i)} y={TOPO + ALT_LINHA + 18} textAnchor="middle" fontSize={11} fill="var(--texto-fraco)">
                {i === n - 1 ? "hoje" : dia(p.fim)}
              </text>
            ) : null,
          )}

          {/* barras de questões respondidas */}
          <line x1={ESQ} x2={largura - DIR} y1={baseBarras} y2={baseBarras} stroke="var(--borda)" strokeWidth={1} />
          <text x={ESQ - 8} y={baseBarras - ALT_BARRAS} textAnchor="end" dominantBaseline="central" fontSize={11} fill="var(--texto-fraco)" className="font-mono tabular-nums">
            {topoR}
          </text>
          {pontos.map((p, i) => {
            const h = hR(p.respondidas);
            if (h <= 0) return null;
            const r = Math.min(4, larguraBarra / 2, h);
            const x = xc(i) - larguraBarra / 2;
            const y = baseBarras - h;
            return (
              <path
                key={p.fim}
                d={`M${x},${baseBarras} V${y + r} Q${x},${y} ${x + r},${y} H${x + larguraBarra - r} Q${x + larguraBarra},${y} ${x + larguraBarra},${y + r} V${baseBarras} Z`}
                fill="var(--nivel-2)"
                opacity={foco === null || foco === i ? 0.85 : 0.4}
              />
            );
          })}

          {/* foco (crosshair) */}
          {f && foco !== null && (
            <g pointerEvents="none">
              <line x1={xc(foco)} x2={xc(foco)} y1={TOPO} y2={baseBarras} stroke="var(--texto-fraco)" strokeWidth={1} />
              <circle cx={xc(foco)} cy={yG(f.geral)} r={4.5} fill="var(--marca)" stroke="var(--superficie)" strokeWidth={2} />
            </g>
          )}

          {/* áreas de toque, maiores que as marcas */}
          {pontos.map((p, i) => (
            <rect
              key={p.fim}
              x={ESQ + passo * i}
              y={0}
              width={passo}
              height={altura}
              fill="transparent"
              onMouseEnter={() => setFoco(i)}
              onTouchStart={() => setFoco(i)}
            />
          ))}
        </svg>

        {f && foco !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-60 rounded-controle border border-borda bg-superficie-2 p-3 text-xs shadow-lg"
            style={{ left: Math.min(Math.max(0, xc(foco) + (xc(foco) > largura / 2 ? -252 : 12)), largura - 240) }}
          >
            <p className="font-medium text-texto">{foco === n - 1 ? "Agora" : `Semana até ${dia(f.fim)}`}</p>
            <p className="mt-1 flex justify-between gap-2 text-texto">
              <span>Preparo geral</span>
              <span className="font-mono tabular-nums">{pct(f.geral)}</span>
            </p>
            <ul className="mt-1 space-y-0.5 text-texto-suave">
              {MATERIAS.map((m) => (
                <li key={m.slug} className="flex justify-between gap-2">
                  <span>{m.nome}</span>
                  <span className="font-mono tabular-nums">{pct(f.materias[m.slug] ?? 0)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex justify-between gap-2 border-t border-borda pt-2 text-texto-suave">
              <span>Questões na semana</span>
              <span className="font-mono tabular-nums">
                {f.respondidas}
                {f.respondidas > 0 ? ` · ${Math.round((f.acertos / f.respondidas) * 100)}% certas` : ""}
              </span>
            </p>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-texto-suave">
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-4 rounded bg-marca" aria-hidden /> Preparo geral</span>
        <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-sm bg-nivel-2" aria-hidden /> Questões respondidas na semana</span>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-texto-suave hover:text-texto">Ver em tabela</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-xs">
            <thead className="text-texto-fraco">
              <tr>
                <th className="py-1 pr-3 font-medium">Semana até</th>
                <th className="py-1 pr-3 text-right font-medium">Geral</th>
                {MATERIAS.map((m) => <th key={m.slug} className="py-1 pr-3 text-right font-medium">{m.nome}</th>)}
                <th className="py-1 text-right font-medium">Questões</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borda font-mono tabular-nums">
              {pontos.map((p, i) => (
                <tr key={p.fim}>
                  <td className="py-1 pr-3 font-sans">{i === n - 1 ? "hoje" : dia(p.fim)}</td>
                  <td className="py-1 pr-3 text-right">{pct(p.geral)}</td>
                  {MATERIAS.map((m) => <td key={m.slug} className="py-1 pr-3 text-right">{pct(p.materias[m.slug] ?? 0)}</td>)}
                  <td className="py-1 text-right">{p.respondidas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
