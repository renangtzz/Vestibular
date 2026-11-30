"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Tema = "escuro" | "claro";
const ouvintes = new Set<() => void>();

function lerTema(): Tema {
  return document.documentElement.dataset.theme === "claro" ? "claro" : "escuro";
}

function aplicarTema(t: Tema) {
  const raiz = document.documentElement;
  raiz.setAttribute("data-theme", t);
  try {
    localStorage.setItem("tema", t);
  } catch {}
  ouvintes.forEach((f) => f());
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export function SeletorTema() {
  const tema = useSyncExternalStore(assinar, lerTema, () => "escuro" as Tema);

  const opcoes: { valor: Tema; rotulo: string; Icone: typeof Moon }[] = [
    { valor: "escuro", rotulo: "Escuro", Icone: Moon },
    { valor: "claro", rotulo: "Claro", Icone: Sun },
  ];

  return (
    <div role="radiogroup" aria-label="Tema" className="inline-flex rounded-controle border border-borda bg-superficie-2 p-1">
      {opcoes.map(({ valor, rotulo, Icone }) => (
        <button
          key={valor}
          role="radio"
          aria-checked={tema === valor}
          onClick={() => aplicarTema(valor)}
          className={`flex h-10 items-center gap-2 rounded-[6px] px-4 text-sm font-medium transition-colors duration-150 ${
            tema === valor ? "bg-superficie text-texto shadow-sm" : "text-texto-suave hover:text-texto"
          }`}
        >
          <Icone size={16} strokeWidth={1.75} aria-hidden />
          {rotulo}
        </button>
      ))}
    </div>
  );
}
