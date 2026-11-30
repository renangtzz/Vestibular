import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { MATERIAS, aulaId, getModulo, moduloId, type Materia, type Modulo } from "@/data/curriculo";
import { CONTEUDO } from "@/data/conteudo.gerado";
import { Barra, Cabecalho, SeloNivel, corNivel } from "@/components/ui";
import { IconeTipo } from "@/components/aula/tipo";
import { contarConcluidas, progressoDe, type ProgressoAula } from "@/lib/progresso";

export function generateStaticParams() {
  return MATERIAS.flatMap((m) => m.modulos.map((mod) => ({ slug: m.slug, modulo: String(mod.numero) })));
}

type Params = Promise<{ slug: string; modulo: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, modulo } = await params;
  const r = getModulo(slug, modulo);
  return { title: r ? `${r.materia.nome} · Módulo ${r.modulo.numero}` : "Módulo" };
}

export default async function PaginaModulo({ params }: { params: Params }) {
  const { slug, modulo } = await params;
  const r = getModulo(slug, modulo);
  if (!r) notFound();
  const { materia, modulo: mod } = r;
  const anterior = materia.modulos.find((m) => m.numero === mod.numero - 1);
  const proximo = materia.modulos.find((m) => m.numero === mod.numero + 1);

  return (
    <>
      <Link href={`/materias/${materia.slug}`} className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> {materia.nome}
      </Link>
      <div className="mb-3"><SeloNivel nivel={mod.nivel} nome={materia.niveis[mod.nivel - 1]} /></div>
      <Cabecalho titulo={`Módulo ${mod.numero}: ${mod.titulo}`} />

      <Suspense fallback={<ListaAulas materia={materia} mod={mod} progresso={new Map()} />}>
        <ListaComProgresso materia={materia} mod={mod} />
      </Suspense>

      <nav aria-label="Outros módulos" className="mt-10 flex flex-wrap justify-between gap-3">
        {anterior ? (
          <Link href={`/materias/${materia.slug}/${anterior.numero}`} className="inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
            <ChevronLeft size={16} aria-hidden /> Módulo {anterior.numero}: {anterior.titulo}
          </Link>
        ) : <span />}
        {proximo && (
          <Link href={`/materias/${materia.slug}/${proximo.numero}`} className="inline-flex h-11 items-center gap-1 text-right text-sm text-texto-suave hover:text-texto">
            Módulo {proximo.numero}: {proximo.titulo} <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </nav>
    </>
  );
}

async function ListaComProgresso({ materia, mod }: { materia: Materia; mod: Modulo }) {
  const progresso = await progressoDe(`${moduloId(materia.slug, mod.numero)}-`);
  return <ListaAulas materia={materia} mod={mod} progresso={progresso} />;
}

function ListaAulas({ materia, mod, progresso }: { materia: Materia; mod: Modulo; progresso: Map<string, ProgressoAula> }) {
  const ids = mod.aulas.map((a) => aulaId(materia.slug, mod.numero, a.numero));
  const feitas = contarConcluidas(progresso, ids);
  return (
    <>
      <div className="mb-6 flex max-w-md items-center gap-4">
        <Barra valor={(feitas / ids.length) * 100} cor={corNivel(mod.nivel)} rotulo={`Progresso no módulo ${mod.numero}`} />
        <span className="shrink-0 font-mono text-xs tabular-nums text-texto-fraco">{feitas}/{ids.length} concluídas</span>
      </div>
      <ol className="flex flex-col gap-2">
        {mod.aulas.map((a, i) => {
          const id = ids[i];
          const st = progresso.get(id)?.status;
          const pronta = a.tipo !== "conteudo" || Boolean(CONTEUDO[id]);
          return (
            <li key={a.numero}>
              <Link
                href={`/materias/${materia.slug}/${mod.numero}/${a.numero}`}
                className="group flex min-h-14 items-center gap-4 rounded-cartao border border-borda bg-superficie px-4 py-3 transition-colors duration-150 hover:border-marca"
              >
                <span className="w-8 font-mono text-sm tabular-nums text-texto-fraco">{String(a.numero).padStart(2, "0")}</span>
                <IconeTipo tipo={a.tipo} className={a.tipo === "conteudo" ? "text-texto-fraco" : "text-marca"} />
                <span className={`min-w-0 flex-1 font-medium group-hover:text-marca ${pronta ? "" : "text-texto-suave"}`}>{a.titulo}</span>
                {st === "concluida" ? (
                  <CheckCircle2 size={18} className="shrink-0 text-sucesso" aria-label="Concluída" />
                ) : st === "em_andamento" ? (
                  <span className="size-2 shrink-0 rounded-full bg-aviso" aria-label="Em andamento" title="Em andamento" />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
