"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

/** Erro inesperado numa página: mostra uma saída em vez da tela em branco. */
export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <TriangleAlert size={36} className="text-aviso" aria-hidden />
      <h1 className="font-titulo text-2xl font-semibold">{offline ? "Sem conexão" : "Algo deu errado"}</h1>
      <p className="text-texto-suave">
        {offline ? "Verifique a internet e tente de novo." : "Não foi possível carregar esta página. Tente de novo; se continuar, volte ao início."}
      </p>
      <div className="flex gap-3">
        <button type="button" onClick={reset} className="inline-flex h-11 items-center rounded-controle bg-marca px-5 font-medium text-marca-texto">Tentar de novo</button>
        <Link href="/" className="inline-flex h-11 items-center rounded-controle border border-borda px-5 font-medium">Início</Link>
      </div>
      {error.digest && <p className="font-mono text-xs text-texto-fraco">Código: {error.digest}</p>}
    </div>
  );
}
