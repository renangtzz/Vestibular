import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, Lock } from "lucide-react";
import { AULAS_POR_MODULO, MATERIAS, getMateria } from "@/data/curriculo";
import { Cabecalho, SeloNivel } from "@/components/ui";

export function generateStaticParams() {
  return MATERIAS.flatMap((m) => m.modulos.map((mod) => ({ slug: m.slug, modulo: String(mod.numero) })));
}

type Params = Promise<{ slug: string; modulo: string }>;

function achar(slug: string, modulo: string) {
  const materia = getMateria(slug);
  const mod = materia?.modulos.find((m) => m.numero === Number(modulo));
  return materia && mod ? { materia, mod } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, modulo } = await params;
  const r = achar(slug, modulo);
  return { title: r ? `${r.materia.nome} · Módulo ${r.mod.numero}` : "Módulo" };
}

export default async function PaginaModulo({ params }: { params: Params }) {
  const { slug, modulo } = await params;
  const r = achar(slug, modulo);
  if (!r) notFound();
  const { materia, mod } = r;
  const aulas = mod.aulas ?? Array.from({ length: AULAS_POR_MODULO }, (_, i) => ({ numero: i + 1, titulo: "", tipo: "conteudo" as const }));

  return (
    <>
      <Link href={`/materias/${materia.slug}`} className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> {materia.nome}
      </Link>
      <div className="mb-3"><SeloNivel nivel={mod.nivel} nome={materia.niveis[mod.nivel - 1]} /></div>
      <Cabecalho titulo={`Módulo ${mod.numero}: ${mod.titulo}`} />
      {!mod.aulas && (
        <p className="mb-6 max-w-2xl text-texto-suave">
          Os títulos e o conteúdo das 10 aulas deste módulo entram nas próximas etapas (currículo e produção de conteúdo).
        </p>
      )}
      <ol className="flex flex-col gap-2">
        {aulas.map((a) => (
          <li key={a.numero} className="flex min-h-14 items-center gap-4 rounded-cartao border border-borda bg-superficie px-4 py-3">
            <span className="w-8 font-mono text-sm tabular-nums text-texto-fraco">{String(a.numero).padStart(2, "0")}</span>
            <span className={a.titulo ? "font-medium" : "text-texto-fraco"}>{a.titulo || `Aula ${a.numero}`}</span>
            {!a.titulo && <Lock size={14} className="ml-auto text-texto-fraco" aria-label="Ainda não disponível" />}
          </li>
        ))}
      </ol>
    </>
  );
}
