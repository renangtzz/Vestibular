import Link from "next/link";
import { CheckCircle2, ChevronDown, MinusCircle, XCircle } from "lucide-react";
import { getAulaPorId } from "@/data/curriculo";
import { DIFICULDADES, ROTULO_DIFICULDADE, ROTULO_MODO, type ItemCorrecao, type Sessao } from "@/lib/exercicios";
import { Barra, Cartao } from "@/components/ui";
import { BotaoRefazer } from "./iniciar";
import { TEXTO_QUESTAO } from "./estilo";

const LETRAS = ["A", "B", "C", "D", "E"];

function pct(a: number, t: number) {
  return t ? Math.round((a / t) * 100) : 0;
}

function corDoPct(p: number) {
  return p >= 70 ? "var(--sucesso)" : p >= 50 ? "var(--aviso)" : "var(--erro)";
}

function duracao(inicio: string, fim: string | null) {
  if (!fim) return null;
  const s = Math.max(0, (new Date(fim).getTime() - new Date(inicio).getTime()) / 1000);
  const min = Math.floor(s / 60);
  return min >= 1 ? `${min} min` : `${Math.round(s)} s`;
}

function agrupar(sessao: Sessao, correcao: Map<string, ItemCorrecao>, chave: (q: Sessao["questoes"][number]) => string) {
  const g = new Map<string, { certas: number; total: number }>();
  for (const q of sessao.questoes) {
    const k = chave(q);
    const v = g.get(k) ?? { certas: 0, total: 0 };
    v.total += 1;
    if (correcao.get(q.id)?.acertou) v.certas += 1;
    g.set(k, v);
  }
  return [...g.entries()].sort((a, b) => pct(a[1].certas, a[1].total) - pct(b[1].certas, b[1].total));
}

/** Tela de resultado de uma sessão encerrada, com a correção de cada questão. */
export function Resultado({ sessao, correcao }: { sessao: Sessao; correcao: Map<string, ItemCorrecao> }) {
  const total = sessao.questoes.length;
  const certas = sessao.questoes.filter((q) => correcao.get(q.id)?.acertou).length;
  const emBranco = sessao.questoes.filter((q) => correcao.get(q.id)?.acertou == null).length;
  const p = pct(certas, total);
  const origem = sessao.origem ? getAulaPorId(sessao.origem) : null;
  const porAssunto = agrupar(sessao, correcao, (q) => q.assunto ?? q.aulaTitulo);
  const porDif = DIFICULDADES.map((d) => {
    const qs = sessao.questoes.filter((q) => q.dificuldade === d);
    return { d, total: qs.length, certas: qs.filter((q) => correcao.get(q.id)?.acertou).length };
  }).filter((x) => x.total > 0);
  const erradas = total - certas;

  return (
    <div className="flex flex-col gap-8">
      <Cartao className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <span className="font-titulo text-5xl font-semibold tabular-nums" style={{ color: corDoPct(p) }}>{p}%</span>
          <span className="font-mono text-sm tabular-nums text-texto-suave">{certas} de {total} certas</span>
        </div>
        <div className="flex flex-col gap-4">
          <p className="text-texto-suave">
            {ROTULO_MODO[sessao.modo]}
            {origem ? <> · <Link href={origem.href} className="text-marca underline underline-offset-2">{origem.aula.titulo}</Link> ({origem.materia.nome}, módulo {origem.modulo.numero})</> : null}
            {duracao(sessao.iniciadaEm, sessao.finalizadaEm) ? ` · ${duracao(sessao.iniciadaEm, sessao.finalizadaEm)}` : ""}
            {emBranco ? ` · ${emBranco} sem resposta` : ""}
          </p>
          <div className="flex flex-wrap gap-3">
            <BotaoRefazer config={sessao.config} rotulo="Refazer com questões novas" principal />
            {erradas > 0 && <BotaoRefazer config={sessao.config} foco="erros" rotulo="Treinar só os erros" />}
          </div>
        </div>
      </Cartao>

      <div className="grid gap-6 md:grid-cols-2">
        <Cartao>
          <h2 className="font-titulo text-lg font-semibold">Por dificuldade</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {porDif.map(({ d, total: t, certas: c }) => (
              <li key={d} className="flex flex-col gap-1.5">
                <span className="flex justify-between text-sm"><span>{ROTULO_DIFICULDADE[d]}</span><span className="font-mono tabular-nums text-texto-suave">{c}/{t}</span></span>
                <Barra valor={pct(c, t)} cor={corDoPct(pct(c, t))} rotulo={`${ROTULO_DIFICULDADE[d]}: ${pct(c, t)}%`} />
              </li>
            ))}
          </ul>
        </Cartao>
        <Cartao>
          <h2 className="font-titulo text-lg font-semibold">Por assunto</h2>
          <p className="mt-1 text-sm text-texto-fraco">Os mais fracos primeiro.</p>
          <ul className="mt-4 flex flex-col gap-4">
            {porAssunto.slice(0, 8).map(([nome, v]) => (
              <li key={nome} className="flex flex-col gap-1.5">
                <span className="flex justify-between gap-3 text-sm"><span className="truncate">{nome}</span><span className="font-mono tabular-nums text-texto-suave">{v.certas}/{v.total}</span></span>
                <Barra valor={pct(v.certas, v.total)} cor={corDoPct(pct(v.certas, v.total))} rotulo={`${nome}: ${pct(v.certas, v.total)}%`} />
              </li>
            ))}
          </ul>
        </Cartao>
      </div>

      <section aria-labelledby="correcao">
        <h2 id="correcao" className="mb-3 font-titulo text-xl font-semibold">Correção</h2>
        <ol className="flex flex-col gap-3">
          {sessao.questoes.map((q, n) => {
            const c = correcao.get(q.id);
            const status = c?.acertou == null ? "branco" : c.acertou ? "certa" : "errada";
            const Icone = status === "certa" ? CheckCircle2 : status === "errada" ? XCircle : MinusCircle;
            const cor = status === "certa" ? "text-sucesso" : status === "errada" ? "text-erro" : "text-texto-fraco";
            return (
              <li key={q.id}>
                <details open={status !== "certa"} className="group rounded-cartao border border-borda bg-superficie">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 p-4">
                    <Icone size={18} className={`shrink-0 ${cor}`} aria-label={status === "certa" ? "Certa" : status === "errada" ? "Errada" : "Sem resposta"} />
                    <span className="font-mono text-sm tabular-nums text-texto-fraco">{n + 1}.</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{q.assunto ?? q.aulaTitulo} · {ROTULO_DIFICULDADE[q.dificuldade]}</span>
                    <ChevronDown size={16} className="shrink-0 text-texto-fraco transition-transform duration-150 group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="border-t border-borda p-4 sm:p-5">
                    <div className={`${TEXTO_QUESTAO} leading-relaxed`} dangerouslySetInnerHTML={{ __html: q.enunciado }} />
                    {q.imagem && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={q.imagem} alt="Figura da questão" className="mt-3 max-h-64 w-auto rounded-controle border border-borda bg-white" />
                    )}
                    <ul className="mt-4 flex flex-col gap-1.5">
                      {q.alternativas.map((alt, i) => {
                        const certa = c?.correta === i;
                        const marcada = c?.escolha === i;
                        return (
                          <li key={i} className={`flex items-start gap-3 rounded-controle border p-2.5 text-sm ${certa ? "border-sucesso bg-sucesso/10" : marcada ? "border-erro bg-erro/10" : "border-transparent"}`}>
                            <span className="font-mono text-texto-suave">{LETRAS[i]}</span>
                            <span className={TEXTO_QUESTAO} dangerouslySetInnerHTML={{ __html: alt }} />
                            {marcada && <span className="ml-auto shrink-0 font-mono text-xs text-texto-fraco">sua</span>}
                          </li>
                        );
                      })}
                    </ul>
                    {c && <div className={`${TEXTO_QUESTAO} mt-4 border-l-2 border-marca pl-4 text-sm text-texto-suave`} dangerouslySetInnerHTML={{ __html: c.explicacao }} />}
                    <Link href={q.aulaHref} className="mt-3 inline-flex h-11 items-center text-sm text-marca hover:underline">Rever a aula: {q.aulaTitulo}</Link>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
