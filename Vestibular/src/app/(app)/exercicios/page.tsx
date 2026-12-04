import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { Cabecalho, Cartao } from "@/components/ui";
import { Montador } from "@/components/exercicios/montador";
import { ROTULO_MODO, historico } from "@/lib/exercicios";
import { getUsuario } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Exercícios" };

export default function Exercicios() {
  return (
    <>
      <Cabecalho
        titulo="Exercícios"
        descricao="Monte uma lista de múltipla escolha: matéria, aulas, assunto e dificuldade. Cada vez sorteia questões diferentes, evitando as que você viu nos últimos dias."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Cartao>
          <h2 className="mb-5 font-titulo text-lg font-semibold">Montar lista</h2>
          <Suspense fallback={<Montador logado={false} />}>
            <MontadorComLogin />
          </Suspense>
        </Cartao>
        <section aria-labelledby="historico" className="flex flex-col gap-3">
          <h2 id="historico" className="font-titulo text-lg font-semibold">Histórico</h2>
          <Suspense fallback={<div className="h-40 animate-pulse rounded-cartao bg-superficie-2" />}>
            <Historico />
          </Suspense>
          <p className="text-sm text-texto-fraco">
            Listas, revisões e simulados de cada módulo também ficam nas aulas do tipo atividade, dentro de{" "}
            <Link href="/materias" className="text-marca underline underline-offset-2">Matérias</Link>.
          </p>
        </section>
      </div>
    </>
  );
}

async function MontadorComLogin() {
  return <Montador logado={Boolean(await getUsuario())} />;
}

const DATA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

async function Historico() {
  const sessoes = await historico(15);
  if (sessoes.length === 0) {
    return <Cartao className="!p-5 text-sm text-texto-suave">Suas listas aparecem aqui, com a nota e a correção de cada uma.</Cartao>;
  }
  return (
    <ul className="flex flex-col divide-y divide-borda rounded-cartao border border-borda bg-superficie">
      {sessoes.map((s) => {
        const p = s.total ? Math.round((s.acertos / s.total) * 100) : 0;
        return (
          <li key={s.id}>
            <Link href={`/exercicios/sessao?id=${s.id}`} className="group flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-superficie-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium group-hover:text-marca">{s.titulo}</span>
                <span className="block truncate font-mono text-xs text-texto-fraco">
                  {ROTULO_MODO[s.modo]}{s.materia ? ` · ${s.materia}` : ""} · {DATA.format(new Date(s.iniciadaEm))}
                </span>
              </span>
              {s.finalizada ? (
                <span className="font-mono text-sm tabular-nums" style={{ color: p >= 70 ? "var(--sucesso)" : p >= 50 ? "var(--aviso)" : "var(--erro)" }}>
                  {s.acertos}/{s.planejadas}
                </span>
              ) : (
                <span className="rounded-full border border-borda px-2 py-0.5 text-xs text-texto-suave">Continuar</span>
              )}
              <ChevronRight size={16} className="shrink-0 text-texto-fraco" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
