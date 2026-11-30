"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, Gauge, ListChecks, Settings } from "lucide-react";
import { Logo } from "./logo";

export const ITENS = [
  { href: "/", rotulo: "Painel", icone: Gauge },
  { href: "/materias", rotulo: "Matérias", icone: BookOpen },
  { href: "/exercicios", rotulo: "Exercícios", icone: ListChecks },
  { href: "/cronograma", rotulo: "Cronograma", icone: CalendarDays },
  { href: "/configuracoes", rotulo: "Ajustes", icone: Settings },
] as const;

function ativo(caminho: string, href: string) {
  return href === "/" ? caminho === "/" : caminho === href || caminho.startsWith(`${href}/`);
}

export function BarraLateral() {
  const caminho = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-borda bg-superficie/80 px-4 py-6 backdrop-blur md:flex">
      <Logo />
      <nav aria-label="Principal" className="mt-8 flex flex-col gap-1">
        {ITENS.map(({ href, rotulo, icone: Icone }) => {
          const on = ativo(caminho, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-controle px-3 text-sm font-medium transition-colors duration-150 ${
                on ? "bg-superficie-2 text-texto" : "text-texto-suave hover:bg-superficie-2 hover:text-texto"
              }`}
            >
              <Icone size={18} strokeWidth={1.75} className={on ? "text-marca" : ""} aria-hidden />
              {rotulo}
            </Link>
          );
        })}
      </nav>
      <p className="mt-auto text-xs text-texto-fraco">Engenharia Civil · UFRGS</p>
    </aside>
  );
}

export function BarraInferior() {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-borda bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {ITENS.map(({ href, rotulo, icone: Icone }) => {
        const on = ativo(caminho, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              on ? "text-marca" : "text-texto-suave"
            }`}
          >
            <Icone size={20} strokeWidth={1.75} aria-hidden />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
