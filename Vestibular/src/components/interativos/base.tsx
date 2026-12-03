"use client";

/**
 * Peças comuns dos componentes interativos: moldura, controles deslizantes,
 * botões de opção, medição de largura e laço de animação.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { fmt } from "./expressao";

/* ---------------------------------------------------------------- moldura */

export function Quadro({
  titulo,
  legenda,
  credito,
  rotulo = "Interativo",
  children,
  controles,
  className = "",
}: {
  titulo?: string;
  legenda?: React.ReactNode;
  credito?: string;
  rotulo?: string;
  children: React.ReactNode;
  /** Controles mostrados abaixo da figura. */
  controles?: React.ReactNode;
  className?: string;
}) {
  return (
    <figure className={`interativo my-6 overflow-hidden rounded-cartao border border-borda bg-superficie ${className}`}>
      {(titulo || rotulo) && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-borda px-4 py-3">
          {titulo && <p className="font-medium">{titulo}</p>}
          {rotulo && <span className="font-mono text-xs uppercase tracking-wider text-marca">{rotulo}</span>}
        </div>
      )}
      <div className="relative">{children}</div>
      {controles && <div className="border-t border-borda bg-superficie-2/40 px-4 py-3">{controles}</div>}
      {(legenda || credito) && (
        <figcaption className="border-t border-borda px-4 py-3 text-sm text-texto-suave">
          {legenda}
          {credito && <span className="mt-1 block font-mono text-xs text-texto-fraco">Fonte: {credito}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/** Grade responsiva para vários controles deslizantes. */
export function GradeControles({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{children}</div>;
}

/* ---------------------------------------------------------------- controles */

export function Deslizante({
  rotulo,
  valor,
  min,
  max,
  passo = 0.1,
  unidade = "",
  casas,
  cor,
  onChange,
}: {
  rotulo: React.ReactNode;
  valor: number;
  min: number;
  max: number;
  passo?: number;
  unidade?: string;
  casas?: number;
  cor?: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const c = casas ?? (passo >= 1 ? 0 : passo >= 0.1 ? 1 : 2);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <label htmlFor={id} className="text-texto-suave">{rotulo}</label>
        <output htmlFor={id} className="font-mono tabular-nums" style={cor ? { color: cor } : undefined}>
          {fmt(valor, c)}
          {unidade && <span className="ml-0.5 text-texto-fraco">{unidade}</span>}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => onChange(Number(e.target.value))}
        className="deslizante h-8 w-full cursor-pointer"
        style={cor ? ({ "--cor-deslizante": cor } as React.CSSProperties) : undefined}
      />
    </div>
  );
}

export function Opcoes<T extends string>({
  rotulo,
  opcoes,
  valor,
  onChange,
}: {
  rotulo?: string;
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={rotulo}>
      {rotulo && <span className="text-sm text-texto-suave">{rotulo}</span>}
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={o.valor === valor}
          onClick={() => onChange(o.valor)}
          className={`min-h-9 rounded-controle border px-3 text-sm transition-colors duration-150 ${
            o.valor === valor ? "border-marca bg-marca/15 text-texto" : "border-borda text-texto-suave hover:border-marca hover:text-texto"
          }`}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

export function BotaoPequeno({
  children,
  onClick,
  ativo,
  rotulo,
}: {
  children: React.ReactNode;
  onClick: () => void;
  ativo?: boolean;
  rotulo?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rotulo}
      aria-pressed={ativo}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-controle border px-3 text-sm transition-colors duration-150 ${
        ativo ? "border-marca bg-marca/15 text-texto" : "border-borda text-texto-suave hover:border-marca hover:text-texto"
      }`}
    >
      {children}
    </button>
  );
}

/** Botões tocar/pausar e reiniciar para simulações. */
export function ControlesAnimacao({ tocando, alternar, reiniciar }: { tocando: boolean; alternar: () => void; reiniciar: () => void }) {
  return (
    <div className="flex gap-2">
      <BotaoPequeno onClick={alternar} ativo={tocando} rotulo={tocando ? "Pausar" : "Tocar"}>
        {tocando ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
        {tocando ? "Pausar" : "Tocar"}
      </BotaoPequeno>
      <BotaoPequeno onClick={reiniciar} rotulo="Reiniciar">
        <RotateCcw size={14} aria-hidden /> Reiniciar
      </BotaoPequeno>
    </div>
  );
}

/** Caixa de leitura de resultado (ex.: "Alcance: 12,3 m"). */
export function Leitura({ rotulo, valor, cor }: { rotulo: string; valor: React.ReactNode; cor?: string }) {
  return (
    <div className="min-w-0 rounded-controle border border-borda bg-superficie px-3 py-2">
      <p className="truncate text-xs text-texto-fraco">{rotulo}</p>
      <p className="font-mono text-sm tabular-nums" style={cor ? { color: cor } : undefined}>{valor}</p>
    </div>
  );
}

export function Leituras({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>;
}

/* ---------------------------------------------------------------- medição */

/** Largura atual do elemento (para desenhar SVG em pixels reais, legível no celular). */
export function useLargura<T extends HTMLElement>(inicial = 640) {
  const ref = useRef<T>(null);
  const [largura, setLargura] = useState(inicial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargura(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, largura] as const;
}

/* ---------------------------------------------------------------- animação */

function assinarMovimento(f: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", f);
  return () => mq.removeEventListener("change", f);
}

/** true quando a pessoa pediu ao sistema menos animações. */
export function useMenosMovimento() {
  return useSyncExternalStore(
    assinarMovimento,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Relógio de simulação. `t` em segundos; avança só enquanto `tocando`.
 * Com "menos movimento" começa pausado.
 */
export function useRelogio({ autoIniciar = true, limite }: { autoIniciar?: boolean; limite?: number } = {}) {
  const menos = useMenosMovimento();
  const [tocando, setTocando] = useState(autoIniciar);
  const [pediu, setPediu] = useState(false);
  const [t, setT] = useState(0);
  const limiteRef = useRef(limite);
  useEffect(() => {
    limiteRef.current = limite;
  }, [limite]);
  const ativo = tocando && (!menos || pediu);

  useEffect(() => {
    if (!ativo) return;
    let id = 0;
    let anterior = performance.now();
    const passo = (agora: number) => {
      const dt = Math.min(0.05, (agora - anterior) / 1000);
      anterior = agora;
      setT((v) => {
        const n = v + dt;
        const lim = limiteRef.current;
        if (lim !== undefined && n >= lim) {
          setTocando(false);
          return lim;
        }
        return n;
      });
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [ativo]);

  return {
    t,
    tocando: ativo,
    alternar: () => {
      setPediu(true);
      if (!ativo && limite !== undefined && t >= limite) setT(0);
      setTocando(!ativo);
    },
    reiniciar: () => setT(0),
    setT,
    setTocando,
  };
}

/** Lê uma cor do tema (variável CSS) já resolvida, para canvas/three.js. */
export function corDoTema(nome: string, padrao = "#5b9bff") {
  if (typeof window === "undefined") return padrao;
  const v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  return v || padrao;
}

/** Paleta das séries nos gráficos (azul, verde, roxo, âmbar, vermelho, ciano). */
export const CORES_SERIES = ["var(--marca)", "var(--nivel-1)", "var(--nivel-3)", "var(--aviso)", "var(--erro)", "#38c6d9"];
