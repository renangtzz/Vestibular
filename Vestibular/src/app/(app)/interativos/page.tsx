import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Catalogo from "../../../../content/_interativos.mdx";

export const metadata: Metadata = { title: "Componentes interativos" };

/** Catálogo ao vivo dos componentes interativos (content/_interativos.mdx). */
export default function PaginaInterativos() {
  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/materias" className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> Matérias
      </Link>
      <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Catálogo</p>
      <h1 className="mt-1 font-titulo text-3xl font-semibold tracking-tight sm:text-4xl">Componentes interativos</h1>
      <div className="aula-conteudo mt-6"><Catalogo /></div>
    </article>
  );
}
