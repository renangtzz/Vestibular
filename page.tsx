import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import * as arquivo from "../../../../content/_modelo.mdx";
import { Cartao } from "@/components/ui";
import type { ModuloAula } from "@/components/aula/tipos";

const { default: Modelo, meta } = arquivo as unknown as Required<ModuloAula>;

export const metadata: Metadata = { title: "Modelo de aula" };

/** Mostra o formato padrão de aula (content/_modelo.mdx). */
export default function ModeloDeAula() {
  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/materias" className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> Matérias
      </Link>
      <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Modelo do formato de aula</p>
      <h1 className="mt-1 font-titulo text-3xl font-semibold tracking-tight sm:text-4xl">Regra de três na obra</h1>
      <Cartao className="mt-6 mb-8 !p-5">
        <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Objetivos · {meta.duracaoMin} min</p>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm">
          {meta.objetivos.map((o) => <li key={o}>{o}</li>)}
        </ul>
      </Cartao>
      <div className="aula-conteudo"><Modelo /></div>
    </article>
  );
}
