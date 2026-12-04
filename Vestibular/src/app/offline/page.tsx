import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { BotaoRecarregar } from "./recarregar";

export const metadata: Metadata = { title: "Sem conexão" };

/**
 * Página mostrada pelo service worker (public/sw.js) quando não há internet
 * e a página pedida ainda não foi aberta neste aparelho.
 */
export default function SemConexao() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <WifiOff size={40} className="text-texto-fraco" aria-hidden />
      <h1 className="font-titulo text-2xl font-semibold">Sem conexão</h1>
      <p className="max-w-sm text-texto-suave">
        Esta página ainda não foi aberta neste aparelho. As aulas que você já abriu continuam disponíveis; o progresso é salvo quando a internet voltar.
      </p>
      <BotaoRecarregar />
    </main>
  );
}
