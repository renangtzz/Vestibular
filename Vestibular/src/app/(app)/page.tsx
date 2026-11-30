import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, CalendarDays, ListChecks } from "lucide-react";
import { MATERIAS, TOTAL_AULAS, totalAulas } from "@/data/curriculo";
import { getUsuario, createClient } from "@/lib/supabase/server";
import { Anel, Barra, Cartao } from "@/components/ui";

function saudacao() {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

async function dadosUsuario() {
  const usuario = await getUsuario();
  if (!usuario) return { nome: null as string | null, concluidas: 0 };
  const supabase = await createClient();
  const [{ data: perfil }, { count }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("user_id", usuario.id).maybeSingle(),
    supabase.from("lesson_progress").select("*", { count: "exact", head: true }).eq("status", "concluida"),
  ]);
  return { nome: (perfil?.display_name as string | null) ?? null, concluidas: count ?? 0 };
}

async function Saudacao() {
  await connection(); // a saudação depende da hora atual
  const { nome } = await dadosUsuario();
  return <>{saudacao()}{nome ? `, ${nome}` : ""}.</>;
}

async function AulasConcluidas() {
  const { concluidas } = await dadosUsuario();
  return <>{concluidas}</>;
}

export default function Painel() {
  // O cálculo completo do % de preparo (domínio por aula, pesos, esquecimento) chega na etapa 5.
  const preparo = 0;

  return (
    <>
      <header className="mb-8">
        <p className="h-6 text-texto-suave"><Suspense fallback={<span className="inline-block h-4 w-40 animate-pulse rounded bg-superficie-2" />}><Saudacao /></Suspense></p>
        <h1 className="mt-1 font-titulo text-3xl font-semibold tracking-tight sm:text-4xl">Seu preparo para a Engenharia Civil</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Cartao className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left lg:flex-col lg:text-center">
          <Anel valor={preparo} />
          <div>
            <h2 className="font-titulo text-lg font-semibold">Preparo geral</h2>
            <p className="mt-2 text-sm text-texto-suave">
              Mede o quanto você domina o que as aulas da UFRGS vão exigir. Sobe com os acertos nos exercícios,
              com peso maior para Matemática e Física.
            </p>
            <p className="mt-4 font-mono text-xs text-texto-fraco">
              <Suspense fallback="…"><AulasConcluidas /></Suspense> de {TOTAL_AULAS} aulas concluídas
            </p>
          </div>
        </Cartao>

        <Cartao>
          <div className="flex items-baseline justify-between">
            <h2 className="font-titulo text-lg font-semibold">Matérias</h2>
            <Link href="/materias" className="text-sm font-medium text-marca hover:underline">Ver todas</Link>
          </div>
          <ul className="mt-4 divide-y divide-borda">
            {MATERIAS.map((m) => (
              <li key={m.slug}>
                <Link href={`/materias/${m.slug}`} className="group flex items-center gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium group-hover:text-marca">{m.nome}</span>
                      <span className="font-mono text-xs tabular-nums text-texto-fraco">
                        peso {m.peso}% · {totalAulas(m)} aulas
                      </span>
                    </div>
                    <div className="mt-2"><Barra valor={0} rotulo={`Preparo em ${m.nome}`} /></div>
                  </div>
                  <ArrowRight size={16} className="text-texto-fraco group-hover:text-marca" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Cartao>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Link href="/exercicios" className="group">
          <Cartao className="h-full transition-colors duration-150 group-hover:border-marca">
            <ListChecks className="text-marca" size={22} strokeWidth={1.75} aria-hidden />
            <h2 className="mt-3 font-titulo text-lg font-semibold">Treinar exercícios</h2>
            <p className="mt-1 text-sm text-texto-suave">Escolha a matéria, o assunto e a dificuldade. Cada lista sai diferente.</p>
          </Cartao>
        </Link>
        <Link href="/cronograma" className="group">
          <Cartao className="h-full transition-colors duration-150 group-hover:border-marca">
            <CalendarDays className="text-marca" size={22} strokeWidth={1.75} aria-hidden />
            <h2 className="mt-3 font-titulo text-lg font-semibold">Montar cronograma</h2>
            <p className="mt-1 text-sm text-texto-suave">Diga seus dias e horas livres e a data de início das aulas.</p>
          </Cartao>
        </Link>
      </div>
    </>
  );
}
