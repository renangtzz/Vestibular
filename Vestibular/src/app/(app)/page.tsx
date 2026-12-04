import Link from "next/link";
import { cache, Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, CalendarDays, Hourglass, ListChecks, Target } from "lucide-react";
import { TOTAL_AULAS, type AulaCompleta } from "@/data/curriculo";
import { getUsuario, createClient } from "@/lib/supabase/server";
import { carregarPreparo } from "@/lib/preparo/dados";
import { DIAS_ESQUECIMENTO, type PreparoMateria } from "@/lib/preparo/calculo";
import { planoAtivo } from "@/lib/cronograma/dados";
import { Anel, Barra, Cartao, corNivel } from "@/components/ui";
import { Evolucao } from "@/components/preparo/evolucao";
import { BotaoAgendarRevisao } from "@/components/preparo/botoes";

function saudacao() {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: v > 0 && v < 10 ? 1 : 0 })}%`;

const dadosUsuario = cache(async () => {
  const usuario = await getUsuario();
  if (!usuario) return { nome: null as string | null, concluidas: 0, temPlano: false };
  const supabase = await createClient();
  const [{ data: perfil }, { count }, plano] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("user_id", usuario.id).maybeSingle(),
    supabase.from("lesson_progress").select("*", { count: "exact", head: true }).eq("status", "concluida"),
    planoAtivo(supabase),
  ]);
  return { nome: (perfil?.display_name as string | null) ?? null, concluidas: count ?? 0, temPlano: !!plano };
});

async function Saudacao() {
  await connection(); // a saudação depende da hora atual
  const { nome } = await dadosUsuario();
  return <>{saudacao()}{nome ? `, ${nome}` : ""}.</>;
}

export default function Painel() {
  return (
    <>
      <header className="mb-8">
        <p className="h-6 text-texto-suave"><Suspense fallback={<span className="inline-block h-4 w-40 animate-pulse rounded bg-superficie-2" />}><Saudacao /></Suspense></p>
        <h1 className="mt-1 font-titulo text-3xl font-semibold tracking-tight sm:text-4xl">Seu preparo para a Engenharia Civil</h1>
      </header>

      <Suspense fallback={<Esqueleto />}>
        <Conteudo />
      </Suspense>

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
            <h2 className="mt-3 font-titulo text-lg font-semibold">Cronograma</h2>
            <p className="mt-1 text-sm text-texto-suave">Seu plano dia a dia, com revisões 1, 7 e 30 dias depois de cada aula.</p>
          </Cartao>
        </Link>
      </div>

      <ComoCalcula />
    </>
  );
}

function Esqueleto() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]" aria-hidden>
      <div className="h-80 animate-pulse rounded-cartao bg-superficie" />
      <div className="h-80 animate-pulse rounded-cartao bg-superficie" />
      <div className="h-72 animate-pulse rounded-cartao bg-superficie lg:col-span-2" />
    </div>
  );
}

async function Conteudo() {
  await connection(); // o esquecimento e a evolução dependem da data de hoje
  const [p, u] = await Promise.all([carregarPreparo(), dadosUsuario()]);
  const treinadas = p.materias.reduce((s, m) => s + m.modulos.reduce((t, mod) => t + mod.ativas, 0), 0);

  return (
    <>
      {p.erro && (
        <p role="alert" className="mb-6 rounded-controle border border-aviso/40 bg-superficie px-4 py-3 text-sm text-aviso">
          Não foi possível calcular o preparo agora. Se a atualização do banco desta etapa (0007_preparo.sql) ainda não foi aplicada, rode-a no Supabase.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Cartao className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left lg:flex-col lg:justify-center lg:text-center">
          <Anel valor={p.geral} />
          <div>
            <h2 className="font-titulo text-lg font-semibold">Preparo geral</h2>
            <p className="mt-2 text-sm text-texto-suave">
              {p.temDados
                ? "Quanto você domina do que as aulas da UFRGS vão exigir. Sobe com os acertos nos exercícios e cai devagar se você ficar mais de 30 dias sem revisar."
                : "Ainda sem dados. Conclua aulas e responda os exercícios de cada uma: o % sobe com os acertos, com peso maior para as questões difíceis."}
            </p>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-left lg:text-center">
              <Numero rotulo="aulas concluídas" valor={u.concluidas} de={TOTAL_AULAS} />
              <Numero rotulo="aulas treinadas" valor={treinadas} />
              <Numero rotulo="questões feitas" valor={p.respondidasTotal} />
            </dl>
            {!p.pesosPadrao && (
              <p className="mt-3 text-xs text-texto-fraco">
                Usando seus pesos. <Link href="/configuracoes" className="text-marca hover:underline">Ajustar</Link>
              </p>
            )}
          </div>
        </Cartao>

        <Cartao>
          <div className="flex items-baseline justify-between">
            <h2 className="font-titulo text-lg font-semibold">Matérias</h2>
            <Link href="/configuracoes" className="text-sm font-medium text-marca hover:underline">Ajustar pesos</Link>
          </div>
          <p className="mt-1 text-xs text-texto-fraco">Cada quadradinho é um módulo: quanto mais forte a cor, maior o domínio.</p>
          <ul className="mt-3 divide-y divide-borda">
            {p.materias.map((m) => <LinhaMateria key={m.slug} m={m} />)}
          </ul>
        </Cartao>
      </div>

      <Cartao className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-titulo text-lg font-semibold">Evolução</h2>
          <p className="text-xs text-texto-fraco">Últimas {p.evolucao.length} semanas</p>
        </div>
        <div className="mt-4">
          {p.evolucao.length >= 2 ? (
            <Evolucao pontos={p.evolucao} />
          ) : (
            <p className="text-sm text-texto-suave">O gráfico aparece quando você entrar na sua conta.</p>
          )}
        </div>
      </Cartao>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Cartao>
          <div className="flex items-center gap-2">
            <Target size={18} className="text-erro" aria-hidden />
            <h2 className="font-titulo text-lg font-semibold">Pontos fracos</h2>
          </div>
          {p.fracos.length === 0 && p.assuntosFracos.length === 0 ? (
            <p className="mt-3 text-sm text-texto-suave">
              {p.respondidasTotal > 0
                ? "Nenhum por enquanto: em todas as aulas treinadas você acerta 70% ou mais."
                : "Aparecem aqui as aulas e os assuntos em que você mais erra, depois de alguns exercícios."}
            </p>
          ) : (
            <>
              {p.fracos.length > 0 && (
                <>
                  <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-texto-fraco">Aulas com menos acertos</h3>
                  <ul className="mt-1 divide-y divide-borda">
                    {p.fracos.map((f) => (
                      <LinhaAula key={f.aula.id} aula={f.aula} detalhe={`${pct(f.acerto)} de acerto em ${f.respondidas} questões`}>
                        <Link href={`${f.aula.href}#exercicios`} className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-marca hover:underline">Treinar</Link>
                      </LinhaAula>
                    ))}
                  </ul>
                </>
              )}
              {p.assuntosFracos.length > 0 && (
                <>
                  <h3 className="mt-5 text-xs font-semibold uppercase tracking-wider text-texto-fraco">Assuntos com mais erros (60 dias)</h3>
                  <ul className="mt-1 divide-y divide-borda">
                    {p.assuntosFracos.map((s) => (
                      <li key={`${s.aula.id}:${s.assunto}`} className="flex items-center gap-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm first-letter:uppercase">{s.assunto}</p>
                          <p className="truncate text-xs text-texto-fraco">{s.aula.materia.nome} · M{s.aula.modulo.numero} · {s.aula.aula.titulo}</p>
                        </div>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-texto-suave">{s.ok}/{s.n} certas</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/exercicios" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-marca hover:underline">
                    Montar uma lista por assunto <ArrowRight size={14} className="ml-1" aria-hidden />
                  </Link>
                </>
              )}
            </>
          )}
        </Cartao>

        <Cartao>
          <div className="flex items-center gap-2">
            <Hourglass size={18} className="text-aviso" aria-hidden />
            <h2 className="font-titulo text-lg font-semibold">Para revisar</h2>
          </div>
          {p.revisar.length === 0 && p.semTreino.length === 0 ? (
            <p className="mt-3 text-sm text-texto-suave">
              Nada pendente. Quando uma aula passa {DIAS_ESQUECIMENTO} dias sem exercícios nem revisão, o domínio dela começa a cair e ela aparece aqui.
            </p>
          ) : (
            <>
              {p.revisar.length > 0 && (
                <>
                  <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-texto-fraco">Domínio caindo por falta de revisão</h3>
                  <ul className="mt-1 divide-y divide-borda">
                    {p.revisar.map((r) => (
                      <LinhaAula key={r.aula.id} aula={r.aula} detalhe={`${r.dias} dias sem revisar · domínio ${pct(r.dominio)}`}>
                        {u.temPlano ? (
                          <BotaoAgendarRevisao aula={r.aula.id} />
                        ) : (
                          <Link href={`${r.aula.href}#exercicios`} className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-marca hover:underline">Revisar</Link>
                        )}
                      </LinhaAula>
                    ))}
                  </ul>
                </>
              )}
              {p.semTreino.length > 0 && (
                <>
                  <h3 className="mt-5 text-xs font-semibold uppercase tracking-wider text-texto-fraco">Estudadas, ainda sem exercícios</h3>
                  <ul className="mt-1 divide-y divide-borda">
                    {p.semTreino.map((a) => (
                      <LinhaAula key={a.id} aula={a} detalhe="Concluída: valem 25% até você treinar">
                        <Link href={`${a.href}#exercicios`} className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-marca hover:underline">Treinar</Link>
                      </LinhaAula>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </Cartao>
      </div>
    </>
  );
}

function Numero({ rotulo, valor, de }: { rotulo: string; valor: number; de?: number }) {
  return (
    <div>
      <dt className="sr-only">{rotulo}</dt>
      <dd className="font-mono text-lg font-semibold tabular-nums">
        {valor.toLocaleString("pt-BR")}
        {de ? <span className="text-xs font-normal text-texto-fraco">/{de}</span> : null}
      </dd>
      <dd aria-hidden className="text-xs text-texto-fraco">{rotulo}</dd>
    </div>
  );
}

function LinhaMateria({ m }: { m: PreparoMateria }) {
  return (
    <li className="py-3">
      <Link href={`/materias/${m.slug}`} className="group flex items-baseline justify-between gap-2">
        <span className="font-medium group-hover:text-marca">{m.nome}</span>
        <span className="font-mono text-xs tabular-nums text-texto-fraco">
          <span className="text-sm font-semibold text-texto">{pct(m.pct)}</span> · peso {pct(m.peso)}
        </span>
      </Link>
      <div className="mt-2"><Barra valor={m.pct} rotulo={`Preparo em ${m.nome}`} /></div>
      <ol className="mt-2 flex flex-wrap gap-1" aria-label={`Domínio por módulo em ${m.nome}`}>
        {m.modulos.map((mod) => {
          const forca = mod.pct > 0 ? Math.round(18 + mod.pct * 0.82) : 0;
          return (
            <li key={mod.numero}>
              <Link
                href={`/materias/${m.slug}/${mod.numero}`}
                title={`Módulo ${mod.numero}: ${mod.titulo} · ${pct(mod.pct)}`}
                aria-label={`Módulo ${mod.numero}, ${mod.titulo}: ${pct(mod.pct)}`}
                className="block size-4 rounded-[3px] outline-offset-2 hover:outline hover:outline-1 hover:outline-texto-suave sm:size-[18px]"
                style={{
                  background: forca ? `color-mix(in srgb, var(--marca) ${forca}%, var(--superficie-2))` : "var(--superficie-2)",
                  boxShadow: `inset 0 -2px 0 ${corNivel(mod.nivel)}`,
                }}
              />
            </li>
          );
        })}
      </ol>
    </li>
  );
}

function LinhaAula({ aula, detalhe, children }: { aula: AulaCompleta; detalhe: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <Link href={aula.href} className="block truncate text-sm hover:text-marca">{aula.aula.titulo}</Link>
        <p className="truncate text-xs text-texto-fraco">
          {aula.materia.nome} · M{aula.modulo.numero} · {detalhe}
        </p>
      </div>
      <div className="shrink-0">{children}</div>
    </li>
  );
}

function ComoCalcula() {
  return (
    <details className="mt-6 rounded-cartao border border-borda bg-superficie px-6 py-4 text-sm text-texto-suave">
      <summary className="cursor-pointer font-medium text-texto">Como o % de preparo é calculado</summary>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>
          <strong className="text-texto">Domínio de cada aula (0 a 100%):</strong> acerto nas 20 questões da aula respondidas por último
          (vale a sua última resposta a cada questão), com peso 0,5 para as fáceis, 1 para as médias e 1,5 para as difíceis.
          Para valer inteiro, é preciso responder o equivalente a 10 questões médias (ou todas, se a aula tiver menos).
        </li>
        <li>Aula concluída e ainda sem exercícios vale 25%. Aula nunca estudada vale 0.</li>
        <li>
          <strong className="text-texto">Esquecimento:</strong> depois de {DIAS_ESQUECIMENTO} dias sem exercícios, visitas ou revisões da aula,
          o domínio cai 0,5% por dia, até a metade. Basta treinar ou revisar para voltar.
        </li>
        <li>
          <strong className="text-texto">% do módulo e da matéria:</strong> média do domínio das aulas de conteúdo. As listas, revisões e
          simulados não entram como aulas: as respostas deles contam nas aulas que cobrem.
        </li>
        <li>
          <strong className="text-texto">% geral:</strong> média das matérias com os pesos de <Link href="/configuracoes" className="text-marca hover:underline">Ajustes</Link>
          {" "}(padrão: Matemática 35%, Física 30%, Química 15%, Português 10%, História 5% e Geografia 5%).
        </li>
      </ul>
    </details>
  );
}
