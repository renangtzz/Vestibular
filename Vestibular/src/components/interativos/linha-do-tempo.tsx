"use client";

/** Linha do tempo clicável (História, e também Literatura e Geografia). */
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CORES_SERIES, Quadro, useLargura } from "./base";

export interface EventoTempo {
  /** Ano. Negativo = antes de Cristo (ex.: -509). */
  ano: number;
  /** Ano final, para períodos (ex.: República Velha 1889–1930). */
  fim?: number;
  titulo: string;
  texto?: string;
  /** Imagem de uso livre (ex.: Wikimedia Commons), com crédito. */
  imagem?: string;
  credito?: string;
  /** Agrupa eventos por cor (ex.: "Brasil", "Mundo"). */
  categoria?: string;
}

export function formatarAno(ano: number, comDC = false) {
  if (ano < 0) return `${(-ano).toLocaleString("pt-BR")} a.C.`;
  return `${ano}${comDC ? " d.C." : ""}`;
}

/**
 * <LinhaDoTempo eventos={[
 *   { ano: 1822, titulo: "Independência do Brasil", texto: "..." },
 *   { ano: 1835, fim: 1845, titulo: "Revolução Farroupilha", categoria: "RS" },
 * ]} />
 */
export function LinhaDoTempo({
  titulo = "Linha do tempo",
  legenda,
  eventos,
  inicio,
  fim,
}: {
  titulo?: string;
  legenda?: string;
  eventos: EventoTempo[];
  /** Ano inicial do eixo (padrão: um pouco antes do primeiro evento). */
  inicio?: number;
  fim?: number;
}) {
  const ordenados = useMemo(() => [...eventos].sort((a, b) => a.ano - b.ano), [eventos]);
  const [i, setI] = useState(0);
  const [ref, W] = useLargura<HTMLDivElement>();
  const temAC = ordenados.some((e) => e.ano < 0);
  const categorias = [...new Set(ordenados.map((e) => e.categoria).filter(Boolean))] as string[];
  const corDe = (e: EventoTempo) => (e.categoria ? CORES_SERIES[categorias.indexOf(e.categoria) % CORES_SERIES.length] : "var(--marca)");

  const min = inicio ?? Math.min(...ordenados.map((e) => e.ano));
  const max = fim ?? Math.max(...ordenados.map((e) => e.fim ?? e.ano));
  const folga = Math.max(1, (max - min) * 0.04);
  const a0 = min - (inicio === undefined ? folga : 0);
  const a1 = max + (fim === undefined ? folga : 0);
  // Largura mínima por evento para não amontoar; rola para o lado se faltar espaço.
  const largura = Math.max(W, ordenados.length * 56);
  const px = (ano: number) => 16 + ((ano - a0) / (a1 - a0)) * (largura - 32);

  // Períodos em faixas sem sobreposição.
  const faixas: number[] = [];
  const faixaDe = new Map<EventoTempo, number>();
  for (const e of ordenados.filter((x) => x.fim !== undefined)) {
    let f = faixas.findIndex((ultimoFim) => ultimoFim < e.ano);
    if (f === -1) { faixas.push(0); f = faixas.length - 1; }
    faixas[f] = e.fim!;
    faixaDe.set(e, f);
  }
  const altPeriodos = faixas.length * 16;
  const yEixo = 44 + altPeriodos;
  const H = yEixo + 40;

  const passo = (() => {
    const bruto = (a1 - a0) / Math.max(2, Math.floor(largura / 90));
    const pot = Math.pow(10, Math.floor(Math.log10(bruto)));
    const r = bruto / pot;
    return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * pot;
  })();
  const marcas: number[] = [];
  for (let v = Math.ceil(a0 / passo) * passo; v <= a1; v += passo) marcas.push(v);

  const atual = ordenados[i];
  const ir = (n: number) => setI(Math.max(0, Math.min(ordenados.length - 1, n)));

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Toque num ponto ou use as setas. Faixas mostram períodos."}
      rotulo="Linha do tempo"
      controles={
        <div className="flex flex-col gap-3">
          {categorias.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {categorias.map((c, k) => (
                <li key={c} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: CORES_SERIES[k % CORES_SERIES.length] }} />{c}</li>
              ))}
            </ul>
          )}
          <article className="flex flex-col gap-3 sm:flex-row" aria-live="polite">
            {atual.imagem && (
              <figure className="shrink-0 sm:w-48">
                {/* eslint-disable-next-line @next/next/no-img-element -- imagens livres externas */}
                <img src={atual.imagem} alt={atual.titulo} loading="lazy" className="w-full rounded-controle border border-borda" />
                {atual.credito && <figcaption className="mt-1 font-mono text-[0.65rem] text-texto-fraco">{atual.credito}</figcaption>}
              </figure>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm" style={{ color: corDe(atual) }}>
                {formatarAno(atual.ano, temAC)}{atual.fim !== undefined ? ` – ${formatarAno(atual.fim, temAC)}` : ""}
              </p>
              <p className="font-medium">{atual.titulo}</p>
              {atual.texto && <p className="mt-1 text-sm text-texto-suave">{atual.texto}</p>}
            </div>
          </article>
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => ir(i - 1)} disabled={i === 0} className="inline-flex min-h-9 items-center gap-1 rounded-controle border border-borda px-3 text-sm text-texto-suave hover:text-texto disabled:opacity-40">
              <ChevronLeft size={14} aria-hidden /> Anterior
            </button>
            <span className="font-mono text-xs text-texto-fraco">{i + 1} de {ordenados.length}</span>
            <button type="button" onClick={() => ir(i + 1)} disabled={i === ordenados.length - 1} className="inline-flex min-h-9 items-center gap-1 rounded-controle border border-borda px-3 text-sm text-texto-suave hover:text-texto disabled:opacity-40">
              Próximo <ChevronRight size={14} aria-hidden />
            </button>
          </div>
        </div>
      }
    >
      <div ref={ref} className="overflow-x-auto">
        <svg
          width={largura}
          height={H}
          className="block"
          role="group"
          aria-label="Eventos"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); ir(i + 1); }
            if (e.key === "ArrowLeft") { e.preventDefault(); ir(i - 1); }
          }}
        >
          <line x1={8} x2={largura - 8} y1={yEixo} y2={yEixo} stroke="var(--texto-fraco)" strokeWidth={1.5} />
          {marcas.map((m) => (
            <g key={m}>
              <line x1={px(m)} x2={px(m)} y1={yEixo} y2={yEixo + 5} stroke="var(--texto-fraco)" />
              <text x={px(m)} y={yEixo + 20} fontSize={11} textAnchor="middle" fill="var(--texto-fraco)" fontFamily="var(--fonte-mono), monospace">{formatarAno(m)}</text>
            </g>
          ))}
          {ordenados.map((e, k) => {
            const ativo = k === i;
            const cor = corDe(e);
            if (e.fim !== undefined) {
              const y = 36 + (faixaDe.get(e) ?? 0) * 16;
              return (
                <g key={k} onClick={() => setI(k)} className="cursor-pointer">
                  <rect x={px(e.ano)} y={y - 5} width={Math.max(4, px(e.fim) - px(e.ano))} height={10} rx={5} fill={cor} opacity={ativo ? 0.95 : 0.45} stroke={ativo ? "var(--texto)" : "none"} />
                  <line x1={px(e.ano)} x2={px(e.ano)} y1={y + 5} y2={yEixo} stroke={cor} strokeDasharray="2 3" opacity={0.5} />
                  <title>{e.titulo}</title>
                </g>
              );
            }
            return (
              <g key={k} onClick={() => setI(k)} className="cursor-pointer">
                <circle cx={px(e.ano)} cy={yEixo} r={14} fill="transparent" />
                <circle cx={px(e.ano)} cy={yEixo} r={ativo ? 8 : 5.5} fill={cor} stroke={ativo ? "var(--texto)" : "var(--superficie)"} strokeWidth={2} />
                <title>{`${formatarAno(e.ano)}: ${e.titulo}`}</title>
              </g>
            );
          })}
          {atual && (
            <text
              x={Math.min(largura - 8, Math.max(8, px(atual.ano)))}
              y={18}
              fontSize={12}
              fontWeight={600}
              fill="var(--texto)"
              textAnchor={px(atual.ano) < 80 ? "start" : px(atual.ano) > largura - 80 ? "end" : "middle"}
            >
              {atual.titulo.length > 40 ? atual.titulo.slice(0, 38) + "…" : atual.titulo}
            </text>
          )}
        </svg>
      </div>
    </Quadro>
  );
}
