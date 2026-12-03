"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { iniciarQuiz } from "@/app/(app)/exercicios/acoes";
import type { ConfigQuiz, Dificuldade, ModoQuiz } from "@/lib/exercicios";
import { Escolhas } from "./escolhas";

const DIFS: { valor: Dificuldade; rotulo: string }[] = [
  { valor: "facil", rotulo: "Fácil" },
  { valor: "medio", rotulo: "Médio" },
  { valor: "dificil", rotulo: "Difícil" },
];

/**
 * Botão "Começar" com escolha de dificuldade e quantidade.
 * Usado na página da aula (modo "aula") e nas aulas-atividade
 * (lista, revisão e simulado).
 */
export function IniciarExercicios({ modo, aula }: { modo: Exclude<ModoQuiz, "assunto">; aula: string }) {
  const simulado = modo === "simulado";
  const [difs, setDifs] = useState<Dificuldade[]>(["facil", "medio", "dificil"]);
  const [qtd, setQtd] = useState<number[]>([simulado ? 25 : 10]);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const router = useRouter();

  function comecar() {
    setErro(null);
    iniciar(async () => {
      const config: ConfigQuiz = { modo, aula, dificuldades: simulado ? [] : difs, qtd: qtd[0] };
      const r = await iniciarQuiz(config);
      if (!r.ok) return setErro(r.erro);
      router.push(`/exercicios/sessao?id=${r.id}`);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {!simulado && <Escolhas rotulo="Dificuldade" multiplo opcoes={DIFS} valor={difs} aoMudar={setDifs} />}
      <Escolhas
        rotulo={simulado ? "Questões (3 min cada)" : "Questões"}
        opcoes={(simulado ? [10, 25, 40] : [5, 10, 20]).map((n) => ({ valor: n, rotulo: String(n) }))}
        valor={qtd}
        aoMudar={setQtd}
      />
      <div className="flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={comecar}
          disabled={pendente || (!simulado && difs.length === 0)}
          className="inline-flex h-12 items-center gap-2 rounded-controle bg-marca px-5 font-medium text-marca-texto transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Play size={18} aria-hidden />
          {pendente ? "Sorteando questões…" : simulado ? "Começar simulado" : modo === "revisao" ? "Começar revisão" : "Começar exercícios"}
        </button>
        {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
      </div>
    </div>
  );
}

/** "Refazer com questões novas" e "Treinar só os erros", a partir da configuração de uma sessão. */
export function BotaoRefazer({ config, rotulo, foco, principal = false }: { config: ConfigQuiz; rotulo: string; foco?: ConfigQuiz["foco"]; principal?: boolean }) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const router = useRouter();
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            setErro(null);
            const r = await iniciarQuiz(foco ? { ...config, foco } : config);
            if (!r.ok) return setErro(r.erro);
            router.push(`/exercicios/sessao?id=${r.id}`);
          })
        }
        className={`inline-flex h-12 items-center justify-center gap-2 rounded-controle px-5 font-medium transition-opacity duration-150 disabled:opacity-60 ${
          principal ? "bg-marca text-marca-texto hover:opacity-90" : "border border-borda text-texto hover:border-marca"
        }`}
      >
        {pendente ? "Sorteando…" : rotulo}
      </button>
      {erro && <p role="alert" className="max-w-xs text-sm text-erro">{erro}</p>}
    </div>
  );
}
