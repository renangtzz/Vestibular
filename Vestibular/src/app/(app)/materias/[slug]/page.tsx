import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { AULAS_POR_MODULO, MATERIAS, aulaId, getMateria, type Materia, type Modulo, type Nivel } from "@/data/curriculo";
import { contarConcluidas, progressoDe, type ProgressoAula } from "@/lib/progresso";
import { Barra, Cabecalho, SeloNivel, corNivel } from "@/components/ui";

export function generateStaticParams() {
  return MATERIAS.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: getMateria(slug)?.nome ?? "Matéria" };
}

export default async function PaginaMateria({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const materia = getMateria(slug);
  if (!materia) notFound();

  return (
    <>
      <Link href="/materias" className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> Matérias
      </Link>
      <Cabecalho
        titulo={materia.nome}
        descricao={`${materia.modulos.length} módulos, ${materia.modulos.length * AULAS_POR_MODULO} aulas. Peso de ${materia.peso}% no seu preparo geral.`}
      />
      <Suspense fallback={<Niveis materia={materia} progresso={new Map()} />}>
        <NiveisComProgresso materia={materia} />
      </Suspense>
    </>
  );
}

async function NiveisComProgresso({ materia }: { materia: Materia }) {
  return <Niveis materia={materia} progresso={await progressoDe(`${materia.slug}-`)} />;
}

function pctModulo(materia: Materia, m: Modulo, progresso: Map<string, ProgressoAula>) {
  const ids = m.aulas.map((a) => aulaId(materia.slug, m.numero, a.numero));
  return { feitas: contarConcluidas(progresso, ids), total: ids.length };
}

function Niveis({ materia, progresso }: { materia: Materia; progresso: Map<string, ProgressoAula> }) {
  return (
      <div className="flex flex-col gap-10">
        {([1, 2, 3] as Nivel[]).map((nivel) => {
          const modulos = materia.modulos.filter((m) => m.nivel === nivel);
          return (
            <section key={nivel} aria-labelledby={`nivel-${nivel}`}>
              <h2 id={`nivel-${nivel}`} className="mb-4">
                <SeloNivel nivel={nivel} nome={materia.niveis[nivel - 1]} />
              </h2>
              <ol className="grid gap-3 sm:grid-cols-2">
                {modulos.map((m) => (
                  <li key={m.numero}>
                    <Link
                      href={`/materias/${materia.slug}/${m.numero}`}
                      className="group flex h-full flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4 transition-colors duration-150 hover:border-marca"
                      style={{ borderLeft: `3px solid ${corNivel(nivel)}` }}
                    >
                      <span className="flex justify-between font-mono text-xs tabular-nums text-texto-fraco">
                        <span>Módulo {m.numero}</span>
                        <span>{pctModulo(materia, m, progresso).feitas}/{m.aulas.length}</span>
                      </span>
                      <span className="font-medium group-hover:text-marca">{m.titulo}</span>
                      <Barra
                        valor={(pctModulo(materia, m, progresso).feitas / m.aulas.length) * 100}
                        cor={corNivel(nivel)}
                        rotulo={`Progresso no módulo ${m.numero}`}
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
  );
}
