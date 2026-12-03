import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import "katex/dist/katex.min.css";
import { getAulaPorId } from "@/data/curriculo";
import { ROTULO_MODO, carregarSessao, correcaoDaSessao } from "@/lib/exercicios";
import { getUsuario } from "@/lib/supabase/server";
import { Cartao } from "@/components/ui";
import { Quiz } from "@/components/exercicios/quiz";
import { Resultado } from "@/components/exercicios/resultado";

export const metadata: Metadata = { title: "Exercícios" };

type Busca = Promise<{ id?: string | string[] }>;

export default function PaginaSessao({ searchParams }: { searchParams: Busca }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/exercicios" className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> Exercícios
      </Link>
      <Suspense fallback={<Carregando />}>
        <ConteudoSessao searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ConteudoSessao({ searchParams }: { searchParams: Busca }) {
  const { id } = await searchParams;
  const sessaoId = Array.isArray(id) ? id[0] : id;
  if (!(await getUsuario())) return <Aviso titulo="Entre na sua conta" texto="Os exercícios ficam salvos no seu histórico, por isso precisam de login." />;
  const sessao = sessaoId ? await carregarSessao(sessaoId) : null;
  if (!sessao) return <Aviso titulo="Lista não encontrada" texto="Ela pode ter sido apagada, ou o link está incompleto." />;

  const origem = sessao.origem ? getAulaPorId(sessao.origem) : null;
  const titulo = origem ? origem.aula.titulo : ROTULO_MODO[sessao.modo];

  return (
    <>
      <header className="mb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">
          {ROTULO_MODO[sessao.modo]}{origem ? ` · ${origem.materia.nome} · Módulo ${origem.modulo.numero}` : ""}
        </p>
        <h1 className="mt-1 font-titulo text-2xl font-semibold tracking-tight sm:text-3xl">
          {sessao.finalizadaEm ? `Resultado: ${titulo}` : titulo}
        </h1>
      </header>
      {sessao.finalizadaEm ? (
        <Resultado sessao={sessao} correcao={await correcaoDaSessao(sessao.id)} />
      ) : (
        <Quiz key={sessao.id} sessao={sessao} />
      )}
    </>
  );
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <Cartao>
      <h1 className="font-titulo text-xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-texto-suave">{texto}</p>
      <Link href="/exercicios" className="mt-4 inline-flex h-11 items-center text-marca hover:underline">Montar uma lista nova</Link>
    </Cartao>
  );
}

function Carregando() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando">
      <div className="h-8 w-64 animate-pulse rounded bg-superficie-2" />
      <div className="h-64 animate-pulse rounded-cartao bg-superficie-2" />
    </div>
  );
}
