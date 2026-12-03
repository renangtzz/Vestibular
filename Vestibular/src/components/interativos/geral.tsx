"use client";

/**
 * Para todas as matérias: cartões de memorização (com modo "um por um"),
 * imagem com pontos clicáveis e comparação antes/depois.
 */
import { useState } from "react";
import { Check, Layers, LayoutGrid, RotateCcw, Shuffle, X } from "lucide-react";
import { BotaoPequeno, Quadro } from "./base";

/* ================================================================ Cartoes */

/**
 * Cartões de memorização no fim da aula. Modo grade (virar à vontade) ou
 * "um por um": a pessoa diz se lembrou; os que errou voltam para o fim da fila.
 *
 * <Cartoes itens={[{ frente: "...", verso: "..." }]} />
 */
export function Cartoes({ itens, titulo = "Cartões de memorização" }: { itens: { frente: string; verso: string }[]; titulo?: string }) {
  const [modo, setModo] = useState<"grade" | "fila">("grade");
  const [virados, setVirados] = useState<Set<number>>(new Set());
  const [fila, setFila] = useState<number[]>(() => itens.map((_, i) => i));
  const [verso, setVerso] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [tentativas, setTentativas] = useState(0);
  const [errados, setErrados] = useState<Set<number>>(new Set());

  const virar = (i: number) =>
    setVirados((v) => {
      const n = new Set(v);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const recomecar = (embaralhar = false) => {
    const base = itens.map((_, i) => i);
    if (embaralhar) for (let i = base.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
    setFila(base);
    setVerso(false);
    setAcertos(0);
    setTentativas(0);
    setErrados(new Set());
  };
  const responder = (lembrou: boolean) => {
    setTentativas((t) => t + 1);
    if (lembrou) setAcertos((a) => a + 1);
    else setErrados((e) => new Set(e).add(fila[0]));
    setFila(([atual, ...resto]) => (lembrou ? resto : [...resto, atual]));
    setVerso(false);
  };
  const atual = fila[0];

  return (
    <section className="my-8" aria-label={titulo}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="!mt-0 font-titulo text-xl font-semibold">{titulo}</h2>
          <p className="mt-1 text-sm text-texto-suave">Tente lembrar a resposta antes de virar.</p>
        </div>
        <div className="flex gap-2">
          <BotaoPequeno onClick={() => setModo("grade")} ativo={modo === "grade"}><LayoutGrid size={14} aria-hidden /> Todos</BotaoPequeno>
          <BotaoPequeno onClick={() => { setModo("fila"); recomecar(); }} ativo={modo === "fila"}><Layers size={14} aria-hidden /> Um por um</BotaoPequeno>
        </div>
      </div>

      {modo === "grade" ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {itens.map((c, i) => {
            const v = virados.has(i);
            return (
              <li key={i} className="cartao-3d">
                <button type="button" onClick={() => virar(i)} aria-pressed={v} aria-label={v ? `Resposta: ${c.verso}` : `Pergunta: ${c.frente}. Toque para virar.`} className={`cartao-giro relative min-h-32 w-full text-left ${v ? "virado" : ""}`}>
                  <span className="cartao-face flex flex-col justify-between gap-3 rounded-cartao border border-borda bg-superficie p-4 hover:border-marca">
                    <span className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Cartão {i + 1}</span>
                    <span className="font-medium">{c.frente}</span>
                  </span>
                  <span className="cartao-face cartao-verso flex flex-col justify-between gap-3 rounded-cartao border border-marca bg-superficie-2 p-4">
                    <span className="font-mono text-xs uppercase tracking-wider text-marca">Resposta</span>
                    <span>{c.verso}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : atual === undefined ? (
        <div className="mt-4 rounded-cartao border border-sucesso/50 bg-superficie p-6 text-center" role="status">
          <p className="font-titulo text-lg font-semibold text-sucesso">Você passou por todos os cartões!</p>
          <p className="mt-1 text-sm text-texto-suave">Lembrou de primeira em {itens.length - errados.size} de {itens.length}. Total de tentativas: {tentativas}.</p>
          <div className="mt-4 flex justify-center gap-2">
            <BotaoPequeno onClick={() => recomecar()}><RotateCcw size={14} aria-hidden /> De novo</BotaoPequeno>
            <BotaoPequeno onClick={() => recomecar(true)}><Shuffle size={14} aria-hidden /> Embaralhar</BotaoPequeno>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="mb-2 font-mono text-xs text-texto-fraco">Faltam {fila.length} · lembrou {acertos} de {tentativas}</p>
          <div className="cartao-3d">
            <button type="button" onClick={() => setVerso(!verso)} aria-label={verso ? `Resposta: ${itens[atual].verso}` : `Pergunta: ${itens[atual].frente}. Toque para virar.`} className={`cartao-giro relative min-h-44 w-full text-left ${verso ? "virado" : ""}`}>
              <span className="cartao-face flex flex-col justify-center gap-3 rounded-cartao border border-borda bg-superficie p-6">
                <span className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Pergunta</span>
                <span className="text-lg font-medium">{itens[atual].frente}</span>
                <span className="text-xs text-texto-fraco">Toque para virar</span>
              </span>
              <span className="cartao-face cartao-verso flex flex-col justify-center gap-3 rounded-cartao border border-marca bg-superficie-2 p-6">
                <span className="font-mono text-xs uppercase tracking-wider text-marca">Resposta</span>
                <span className="text-lg">{itens[atual].verso}</span>
              </span>
            </button>
          </div>
          {verso && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => responder(false)} className="inline-flex h-11 items-center justify-center gap-2 rounded-controle border border-erro/60 text-sm text-erro hover:bg-erro/10">
                <X size={16} aria-hidden /> Não lembrei
              </button>
              <button type="button" onClick={() => responder(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-controle border border-sucesso/60 text-sm text-sucesso hover:bg-sucesso/10">
                <Check size={16} aria-hidden /> Lembrei
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ================================================================ ImagemComPontos */

export interface PontoImagem {
  /** Posição em % da largura e da altura da imagem (0 a 100). */
  x: number;
  y: number;
  titulo: string;
  texto?: string;
}

/**
 * Imagem com pontos numerados clicáveis (partes de uma estrutura, de uma
 * célula, de um mapa antigo...). Posições em % para funcionar em qualquer tela.
 *
 * <ImagemComPontos src="..." alt="..." credito="..." pontos={[{ x: 30, y: 40, titulo: "Viga", texto: "..." }]} />
 */
export function ImagemComPontos({
  src,
  alt,
  titulo,
  legenda,
  credito,
  pontos,
}: {
  src: string;
  alt: string;
  titulo?: string;
  legenda?: string;
  credito?: string;
  pontos: PontoImagem[];
}) {
  const [sel, setSel] = useState<number | null>(null);
  const [esconder, setEsconder] = useState(false);
  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Toque nos números para ver cada parte."}
      credito={credito}
      controles={
        <div className="flex flex-col gap-3">
          {sel !== null ? (
            <div role="status">
              <p className="font-medium"><span className="mr-2 font-mono text-marca">{sel + 1}.</span>{pontos[sel].titulo}</p>
              {pontos[sel].texto && <p className="mt-1 text-sm text-texto-suave">{pontos[sel].texto}</p>}
            </div>
          ) : (
            <ol className="grid gap-1 text-sm sm:grid-cols-2">
              {pontos.map((p, i) => (
                <li key={i}><button type="button" onClick={() => setSel(i)} className="text-left text-texto-suave hover:text-texto"><span className="mr-1.5 font-mono text-marca">{i + 1}.</span>{p.titulo}</button></li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap gap-2">
            {sel !== null && <BotaoPequeno onClick={() => setSel(null)}>Ver lista</BotaoPequeno>}
            <BotaoPequeno onClick={() => setEsconder(!esconder)} ativo={esconder}>Esconder números</BotaoPequeno>
          </div>
        </div>
      }
    >
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- imagens livres externas, tamanhos variados */}
        <img src={src} alt={alt} loading="lazy" className="block w-full" />
        {!esconder && pontos.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSel(sel === i ? null : i)}
            aria-label={`${i + 1}: ${p.titulo}`}
            aria-pressed={sel === i}
            className={`absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 font-mono text-sm font-semibold shadow-lg transition-transform duration-150 hover:scale-110 ${sel === i ? "scale-110 border-white bg-aviso text-marca-texto" : "border-white/90 bg-marca text-marca-texto"}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </Quadro>
  );
}

/* ================================================================ Comparar */

/**
 * Duas imagens sobrepostas com uma divisória arrastável (antes/depois,
 * mapa antigo × atual, foto × esquema).
 *
 * <Comparar antes="..." depois="..." rotuloAntes="1950" rotuloDepois="2020" alt="Porto Alegre" />
 */
export function Comparar({
  antes,
  depois,
  rotuloAntes = "Antes",
  rotuloDepois = "Depois",
  alt,
  titulo,
  legenda,
  credito,
}: {
  antes: string;
  depois: string;
  rotuloAntes?: string;
  rotuloDepois?: string;
  alt: string;
  titulo?: string;
  legenda?: string;
  credito?: string;
}) {
  const [pos, setPos] = useState(50);
  const mover = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (ev.buttons !== 1 && ev.pointerType === "mouse") return;
    const r = ev.currentTarget.getBoundingClientRect();
    setPos(Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100)));
  };
  return (
    <Quadro titulo={titulo} legenda={legenda ?? "Arraste a divisória para comparar."} credito={credito}>
      <div
        className="relative touch-none select-none overflow-hidden"
        onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); mover(ev); }}
        onPointerMove={mover}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- imagens livres externas */}
        <img src={depois} alt={`${alt} (${rotuloDepois})`} className="block w-full" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagens livres externas */}
          <img src={antes} alt={`${alt} (${rotuloAntes})`} className="block h-full w-full object-cover" draggable={false} />
        </div>
        <div className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
          <span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-marca text-marca-texto shadow-lg">⇆</span>
        </div>
        <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{rotuloAntes}</span>
        <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{rotuloDepois}</span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Posição da divisória" className="sr-only" />
      </div>
    </Quadro>
  );
}
