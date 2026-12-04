import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, Clock, Target, Tags } from "lucide-react";
import {
  MATERIAS,
  aulasCobertas,
  getAula,
  getAulaPorId,
  vizinhas,
  type AulaCompleta,
} from "@/data/curriculo";
import { CONTEUDO } from "@/data/conteudo.gerado";
import { Cartao, SeloNivel } from "@/components/ui";
import { ChipTipo, IconeTipo } from "@/components/aula/tipo";
import { BotaoConcluir, RegistroEstudo } from "@/components/aula/controles";
import { IniciarExercicios } from "@/components/exercicios/iniciar";
import type { MetaAula } from "@/components/aula/tipos";
import { getUsuario } from "@/lib/supabase/server";
import { progressoDe } from "@/lib/progresso";

type Params = Promise<{ slug: string; modulo: string; aula: string }>;

export function generateStaticParams() {
  return MATERIAS.flatMap((m) =>
    m.modulos.flatMap((mod) =>
      mod.aulas.map((a) => ({ slug: m.slug, modulo: String(mod.numero), aula: String(a.numero) })),
    ),
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, modulo, aula } = await params;
  const a = getAula(slug, modulo, aula);
  return { title: a ? `${a.aula.titulo} · ${a.materia.nome}` : "Aula" };
}

export default async function PaginaAula({ params }: { params: Params }) {
  const { slug, modulo, aula } = await params;
  const atual = getAula(slug, modulo, aula);
  if (!atual) notFound();
  const { materia, modulo: mod, aula: a } = atual;
  const { anterior, proxima } = vizinhas(atual);

  const carregar = CONTEUDO[atual.id];
  const conteudo = a.tipo === "conteudo" && carregar ? await carregar() : null;
  const Texto = conteudo?.default;

  return (
    <article className="mx-auto max-w-3xl">
      <Link href={`/materias/${materia.slug}/${mod.numero}`} className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> {materia.nome} · Módulo {mod.numero}
      </Link>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SeloNivel nivel={mod.nivel} />
        <ChipTipo tipo={a.tipo} />
        <span className="font-mono text-xs tabular-nums text-texto-fraco">
          Aula {a.numero} de 10 · nº {atual.numeroGlobal} em {materia.nome}
        </span>
      </div>
      <h1 className="font-titulo text-3xl font-semibold tracking-tight sm:text-4xl">{a.titulo}</h1>
      <p className="mt-2 text-texto-suave">Módulo {mod.numero}: {mod.titulo}</p>

      <div className="mt-8">
        {a.tipo !== "conteudo" ? (
          <Atividade atual={atual} />
        ) : Texto ? (
          <>
            {conteudo?.meta && <CabecalhoAula meta={conteudo.meta} />}
            <div className="aula-conteudo"><Texto /></div>
          </>
        ) : (
          <EmProducao />
        )}
      </div>

      {a.tipo === "conteudo" && (
        <section id="exercicios" className="mt-12 scroll-mt-8">
        <Cartao>
          <h2 className="flex items-center gap-2 font-titulo text-lg font-semibold">
            <IconeTipo tipo="exercicios" size={18} className="text-marca" /> Exercícios desta aula
          </h2>
          <p className="mb-5 mt-1 text-sm text-texto-suave">
            Múltipla escolha sorteada do banco desta aula. Cada tentativa traz questões diferentes e mostra a explicação de cada resposta.
          </p>
          <IniciarExercicios modo="aula" aula={atual.id} />
        </Cartao>
        </section>
      )}

      <footer className="mt-12 flex flex-col gap-8 border-t border-borda pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <Suspense fallback={<div className="h-12 w-56 animate-pulse rounded-controle bg-superficie-2" />}>
            <Conclusao id={atual.id} />
          </Suspense>
        </div>
        <nav aria-label="Navegação entre aulas" className="grid gap-3 sm:grid-cols-2">
          {anterior ? <LinkVizinha a={anterior} lado="anterior" /> : <span />}
          {proxima && <LinkVizinha a={proxima} lado="proxima" />}
        </nav>
      </footer>
    </article>
  );
}

async function Conclusao({ id }: { id: string }) {
  const usuario = await getUsuario();
  const progresso = usuario ? await progressoDe(id) : new Map();
  return (
    <>
      {usuario && <RegistroEstudo id={id} />}
      <BotaoConcluir id={id} concluida={progresso.get(id)?.status === "concluida"} habilitado={Boolean(usuario)} />
    </>
  );
}

function CabecalhoAula({ meta }: { meta: MetaAula }) {
  return (
    <Cartao className="mb-8 grid gap-5 !p-5 sm:grid-cols-[1fr_auto]">
      <div>
        <h2 className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-texto-fraco">
          <Target size={14} aria-hidden /> Ao final desta aula você consegue
        </h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm">
          {meta.objetivos.map((o) => <li key={o}>{o}</li>)}
        </ul>
        {meta.preRequisitos && meta.preRequisitos.length > 0 && (
          <p className="mt-3 text-sm text-texto-suave">
            Antes, veja:{" "}
            {meta.preRequisitos.map((id, i) => {
              const p = getAulaPorId(id);
              return p ? (
                <span key={id}>{i > 0 && ", "}<Link href={p.href} className="text-marca underline underline-offset-2">{p.aula.titulo}</Link></span>
              ) : null;
            })}
          </p>
        )}
      </div>
      <div className="flex flex-row flex-wrap gap-4 text-sm text-texto-suave sm:flex-col">
        <span className="inline-flex items-center gap-2"><Clock size={14} aria-hidden /> {meta.duracaoMin} min</span>
        <span className="inline-flex items-start gap-2"><Tags size={14} className="mt-0.5" aria-hidden /> {meta.assuntos.length} assuntos</span>
      </div>
    </Cartao>
  );
}

function EmProducao() {
  return (
    <Cartao>
      <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Conteúdo em produção</p>
      <h2 className="mt-1 font-titulo text-xl font-semibold">O texto desta aula ainda está sendo escrito</h2>
      <p className="mt-2 text-texto-suave">Toda aula segue o mesmo formato:</p>
      <ol className="mt-3 flex list-decimal flex-col gap-1 pl-5 text-sm text-texto-suave">
        <li>Objetivos, tempo estimado e assuntos</li>
        <li>Para que serve, com um exemplo da Engenharia Civil</li>
        <li>Explicação em partes curtas, com imagens e elementos interativos</li>
        <li>Exemplos resolvidos passo a passo</li>
        <li>Perguntas rápidas no meio do texto</li>
        <li>Resumo e cartões de memorização</li>
        <li>Exercícios de múltipla escolha (fácil, médio e difícil)</li>
      </ol>
      <p className="mt-4 text-sm text-texto-suave">
        Veja um <Link href="/modelo-de-aula" className="text-marca underline underline-offset-2">exemplo do formato</Link>. Você já pode marcar a aula como concluída se estudou o assunto por outro material.
      </p>
    </Cartao>
  );
}

const TEXTO_ATIVIDADE = {
  exercicios: "Lista de exercícios de múltipla escolha sorteada das aulas abaixo. Você escolhe a dificuldade, e cada tentativa traz questões diferentes.",
  revisao: "Revisão automática: uma lista mista das aulas abaixo que começa pelas questões que você errou e completa com questões novas.",
  simulado: "Simulado cronometrado (3 minutos por questão) com questões das aulas abaixo, misturando as três dificuldades, no estilo da prova da UFRGS. A correção aparece só no final, com o resultado por assunto.",
} as const;

function Atividade({ atual }: { atual: AulaCompleta }) {
  const tipo = atual.aula.tipo as keyof typeof TEXTO_ATIVIDADE;
  const cobertas = aulasCobertas(atual);
  const porModulo = new Map<number, AulaCompleta[]>();
  for (const c of cobertas) porModulo.set(c.modulo.numero, [...(porModulo.get(c.modulo.numero) ?? []), c]);

  return (
    <div className="flex flex-col gap-6">
      <Cartao>
        <p className="text-texto-suave">{TEXTO_ATIVIDADE[tipo]}</p>
        <p className="mt-3 font-mono text-xs tabular-nums text-texto-fraco">
          Cobre {cobertas.length} aula{cobertas.length === 1 ? "" : "s"}
          {porModulo.size > 1 ? ` de ${porModulo.size} módulos` : ""}
        </p>
        <div className="mt-6">
          <IniciarExercicios modo={tipo === "exercicios" ? "lista" : tipo} aula={atual.id} />
        </div>
      </Cartao>
      <section aria-labelledby="cobertas">
        <h2 id="cobertas" className="mb-3 font-titulo text-lg font-semibold">Aulas cobertas</h2>
        <div className="flex flex-col gap-4">
          {[...porModulo.entries()].map(([num, lista]) => (
            <div key={num}>
              {porModulo.size > 1 && <p className="mb-1 font-mono text-xs text-texto-fraco">Módulo {num}: {lista[0].modulo.titulo}</p>}
              <ul className="flex flex-wrap gap-2">
                {lista.map((c) => (
                  <li key={c.id}>
                    <Link href={c.href} className="inline-flex min-h-9 items-center rounded-full border border-borda px-3 text-sm text-texto-suave hover:border-marca hover:text-texto">
                      {c.aula.titulo}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function LinkVizinha({ a, lado }: { a: AulaCompleta; lado: "anterior" | "proxima" }) {
  const proxima = lado === "proxima";
  return (
    <Link
      href={a.href}
      className={`group flex min-h-16 items-center gap-3 rounded-cartao border border-borda bg-superficie p-4 hover:border-marca ${proxima ? "sm:col-start-2 sm:flex-row-reverse sm:text-right" : ""}`}
    >
      {proxima ? <ChevronRight size={18} className="shrink-0 text-texto-fraco group-hover:text-marca" aria-hidden /> : <ChevronLeft size={18} className="shrink-0 text-texto-fraco group-hover:text-marca" aria-hidden />}
      <span className="min-w-0">
        <span className="block font-mono text-xs text-texto-fraco">{proxima ? "Próxima" : "Anterior"} · Módulo {a.modulo.numero}, aula {a.aula.numero}</span>
        <span className="block truncate font-medium group-hover:text-marca">{a.aula.titulo}</span>
      </span>
    </Link>
  );
}
