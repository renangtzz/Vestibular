"use client";

/** Português: análise sintática por cores, com modo desafio. */
import { useState } from "react";
import { Check, Eye, RotateCcw } from "lucide-react";
import { BotaoPequeno, Opcoes, Quadro } from "./base";

export const FUNCOES_SINTATICAS = {
  sujeito: { nome: "Sujeito", cor: "#4ea8ff" },
  verbo: { nome: "Verbo (núcleo do predicado)", cor: "#ff6b6b" },
  predicado: { nome: "Predicado", cor: "#ff9f5a" },
  "objeto-direto": { nome: "Objeto direto", cor: "#3ddc97" },
  "objeto-indireto": { nome: "Objeto indireto", cor: "#2bb673" },
  "predicativo-sujeito": { nome: "Predicativo do sujeito", cor: "#ffc861" },
  "predicativo-objeto": { nome: "Predicativo do objeto", cor: "#e0b040" },
  "adjunto-adverbial": { nome: "Adjunto adverbial", cor: "#b38cff" },
  "adjunto-adnominal": { nome: "Adjunto adnominal", cor: "#38c6d9" },
  "complemento-nominal": { nome: "Complemento nominal", cor: "#7be05a" },
  "agente-passiva": { nome: "Agente da passiva", cor: "#f07ec4" },
  aposto: { nome: "Aposto", cor: "#c9a0ff" },
  vocativo: { nome: "Vocativo", cor: "#ff8fa3" },
  conjuncao: { nome: "Conjunção", cor: "#8fa3c4" },
  oracao: { nome: "Oração", cor: "#9aa6bd" },
} as const;

export type FuncaoSintatica = keyof typeof FUNCOES_SINTATICAS;

export interface ParteFrase {
  texto: string;
  /** Função sintática; deixe vazio para pontuação ou partes que não entram no exercício. */
  funcao?: FuncaoSintatica;
  /** Explicação curta mostrada ao tocar. */
  nota?: string;
}

/**
 * Frase dividida em termos coloridos pela função sintática. No modo desafio,
 * a pessoa escolhe uma função e toca nos termos; depois confere.
 *
 * <AnaliseSintatica partes={[
 *   { texto: "O engenheiro", funcao: "sujeito" },
 *   { texto: "calculou", funcao: "verbo" },
 *   { texto: "a carga da viga", funcao: "objeto-direto" },
 *   { texto: "com cuidado", funcao: "adjunto-adverbial" },
 *   { texto: "." },
 * ]} desafio />
 */
export function AnaliseSintatica({
  titulo = "Análise sintática",
  legenda,
  partes,
  desafio = false,
}: {
  titulo?: string;
  legenda?: string;
  partes: ParteFrase[];
  /** Começa no modo desafio (a pessoa classifica os termos). */
  desafio?: boolean;
}) {
  const [modo, setModo] = useState<"ver" | "desafio">(desafio ? "desafio" : "ver");
  const [pincel, setPincel] = useState<FuncaoSintatica | null>(null);
  const [resp, setResp] = useState<Record<number, FuncaoSintatica>>({});
  const [conferido, setConferido] = useState(false);
  const [nota, setNota] = useState<number | null>(null);
  const usadas = [...new Set(partes.map((p) => p.funcao).filter(Boolean))] as FuncaoSintatica[];
  const avaliaveis = partes.map((p, i) => (p.funcao ? i : -1)).filter((i) => i >= 0);
  const acertos = avaliaveis.filter((i) => resp[i] === partes[i].funcao).length;

  const corDe = (i: number) => {
    const f = modo === "ver" ? partes[i].funcao : resp[i];
    return f ? FUNCOES_SINTATICAS[f].cor : undefined;
  };

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? (modo === "ver" ? "Toque num termo para ver a explicação." : "Escolha uma função abaixo e toque nos termos da frase. Depois, confira.")}
      controles={
        <div className="flex flex-col gap-3">
          <Opcoes valor={modo} onChange={(m) => { setModo(m); setConferido(false); setNota(null); }} opcoes={[{ valor: "ver", rotulo: "Ver análise" }, { valor: "desafio", rotulo: "Desafio" }]} />
          <ul className="flex flex-wrap gap-1.5">
            {usadas.map((f) => {
              const ativo = modo === "desafio" && pincel === f;
              return (
                <li key={f}>
                  <button
                    type="button"
                    disabled={modo === "ver"}
                    onClick={() => setPincel(f)}
                    aria-pressed={ativo}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors disabled:cursor-default ${ativo ? "border-texto text-texto" : "border-borda text-texto-suave enabled:hover:text-texto"}`}
                  >
                    <span className="size-2.5 rounded-full" style={{ background: FUNCOES_SINTATICAS[f].cor }} aria-hidden />
                    {FUNCOES_SINTATICAS[f].nome}
                  </button>
                </li>
              );
            })}
          </ul>
          {modo === "desafio" && (
            <div className="flex flex-wrap items-center gap-2">
              <BotaoPequeno onClick={() => setConferido(true)}><Check size={14} aria-hidden /> Conferir</BotaoPequeno>
              <BotaoPequeno onClick={() => { setResp({}); setConferido(false); }}><RotateCcw size={14} aria-hidden /> Limpar</BotaoPequeno>
              <BotaoPequeno onClick={() => setModo("ver")}><Eye size={14} aria-hidden /> Ver resposta</BotaoPequeno>
              {conferido && (
                <span role="status" className={`text-sm font-medium ${acertos === avaliaveis.length ? "text-sucesso" : "text-texto-suave"}`}>
                  {acertos} de {avaliaveis.length} certos{acertos === avaliaveis.length ? ". Perfeito!" : "."}
                </span>
              )}
            </div>
          )}
        </div>
      }
    >
      <div className="px-4 py-6">
        <p className="text-xl leading-[2.6] sm:text-2xl">
          {partes.map((p, i) => {
            if (!p.funcao) return <span key={i}>{p.texto} </span>;
            const cor = corDe(i);
            const errado = modo === "desafio" && conferido && resp[i] !== p.funcao;
            const certo = modo === "desafio" && conferido && resp[i] === p.funcao;
            return (
              <span key={i}>
                <button
                  type="button"
                  onClick={() => {
                    if (modo === "ver") setNota(nota === i ? null : i);
                    else if (pincel) { setResp((r) => ({ ...r, [i]: pincel })); setConferido(false); }
                  }}
                  className={`relative rounded-[6px] px-1.5 py-0.5 transition-colors ${errado ? "outline-2 outline-dashed outline-erro" : ""} ${certo ? "outline-2 outline-sucesso" : ""}`}
                  style={{
                    background: cor ? `color-mix(in srgb, ${cor} 22%, transparent)` : "var(--superficie-2)",
                    boxShadow: cor ? `inset 0 -3px 0 ${cor}` : "inset 0 -2px 0 var(--borda)",
                  }}
                >
                  {p.texto}
                  {modo === "ver" && p.funcao && (
                    <span className="absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap font-mono text-[0.6rem] uppercase leading-none tracking-wide" style={{ color: cor }}>
                      {FUNCOES_SINTATICAS[p.funcao].nome.split(" (")[0]}
                    </span>
                  )}
                </button>{" "}
              </span>
            );
          })}
        </p>
        {modo === "ver" && nota !== null && (
          <p role="status" className="mt-4 rounded-controle border border-borda bg-superficie-2/50 p-3 text-sm">
            <strong style={{ color: corDe(nota) }}>“{partes[nota].texto}”</strong>: {FUNCOES_SINTATICAS[partes[nota].funcao!].nome.toLowerCase()}
            {partes[nota].nota ? `. ${partes[nota].nota}` : "."}
          </p>
        )}
      </div>
    </Quadro>
  );
}
