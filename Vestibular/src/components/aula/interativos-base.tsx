"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";

/**
 * Mini-quiz no meio do texto: uma pergunta rápida, sem valer para o % de preparo.
 * <MiniQuiz pergunta="..." alternativas={["a", "b", "c"]} correta={1} explicacao="..." />
 */
export function MiniQuiz({
  pergunta,
  alternativas,
  correta,
  explicacao,
}: {
  pergunta: string;
  alternativas: string[];
  correta: number;
  explicacao?: string;
}) {
  const [escolha, setEscolha] = useState<number | null>(null);
  const respondeu = escolha !== null;
  return (
    <section className="my-6 rounded-cartao border border-borda bg-superficie p-4 sm:p-5" aria-label="Pergunta rápida">
      <p className="mb-1 font-mono text-xs uppercase tracking-wider text-marca">Pergunta rápida</p>
      <p className="mb-3 font-medium">{pergunta}</p>
      <ul className="flex flex-col gap-2">
        {alternativas.map((alt, i) => {
          const certa = i === correta;
          const marcada = i === escolha;
          const cor = !respondeu ? "border-borda hover:border-marca" : certa ? "border-sucesso" : marcada ? "border-erro" : "border-borda opacity-60";
          return (
            <li key={i}>
              <button
                type="button"
                disabled={respondeu}
                onClick={() => setEscolha(i)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-controle border bg-superficie-2/50 px-3 py-2 text-left text-sm transition-colors duration-150 ${cor}`}
              >
                <span className="font-mono text-xs text-texto-fraco">{String.fromCharCode(65 + i)}</span>
                <span className="flex-1">{alt}</span>
                {respondeu && certa && <Check size={16} className="text-sucesso" aria-label="Correta" />}
                {respondeu && marcada && !certa && <X size={16} className="text-erro" aria-label="Sua resposta" />}
              </button>
            </li>
          );
        })}
      </ul>
      {respondeu && (
        <div className="mt-3 flex items-start justify-between gap-3" role="status">
          <p className="text-sm text-texto-suave">
            <strong className={escolha === correta ? "text-sucesso" : "text-erro"}>{escolha === correta ? "Isso! " : "Quase. "}</strong>
            {explicacao}
          </p>
          <button type="button" onClick={() => setEscolha(null)} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-controle px-2 text-xs text-texto-suave hover:text-texto">
            <RotateCcw size={14} aria-hidden /> Tentar de novo
          </button>
        </div>
      )}
    </section>
  );
}

// Cartões de memorização: agora em src/components/interativos/geral.tsx (etapa 3).
export { Cartoes } from "@/components/interativos/geral";
