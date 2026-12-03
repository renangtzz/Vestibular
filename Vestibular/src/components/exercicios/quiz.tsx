"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, Flag, XCircle } from "lucide-react";
import { finalizar, reportarQuestao, responder, type Correcao } from "@/app/(app)/exercicios/acoes";
import type { QuestaoTela, Sessao } from "@/lib/exercicios";
import { TEXTO_QUESTAO } from "./estilo";

const LETRAS = ["A", "B", "C", "D", "E"];
const ROTULO_DIF = { facil: "Fácil", medio: "Médio", dificil: "Difícil" } as const;

function mmss(s: number) {
  const v = Math.max(0, Math.floor(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
}

/** Uma questão por vez. Fora do simulado, corrige na hora e mostra a explicação. */
export function Quiz({ sessao }: { sessao: Sessao }) {
  const simulado = sessao.modo === "simulado";
  const router = useRouter();
  const pendentes = sessao.questoes.filter((q) => !(q.id in sessao.respondidas));
  const [indice, setIndice] = useState(0);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [correcao, setCorrecao] = useState<Correcao | null>(null);
  const [placar, setPlacar] = useState({ feitas: sessao.total, acertos: sessao.acertos });
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const inicioQuestao = useRef(0);
  const q: QuestaoTela | undefined = pendentes[indice];

  useEffect(() => {
    inicioQuestao.current = Date.now();
  }, [indice]);

  const encerrar = useCallback(() => {
    iniciar(async () => {
      await finalizar(sessao.id);
      router.refresh();
    });
  }, [router, sessao.id]);

  const confirmar = useCallback((valor: number | null) => {
    if (!q || correcao || pendente) return;
    setErro(null);
    iniciar(async () => {
      const r = await responder(sessao.id, q.id, valor, (Date.now() - inicioQuestao.current) / 1000);
      if (!r.ok) return setErro(r.erro);
      setPlacar((p) => ({ feitas: p.feitas + 1, acertos: p.acertos + (r.acertou ? 1 : 0) }));
      if (simulado) {
        if (r.finalizada) return router.refresh();
        setEscolha(null);
        setIndice((i) => i + 1);
      } else {
        setCorrecao(r);
      }
    });
  }, [q, correcao, pendente, sessao.id, simulado, router]);

  const proxima = useCallback(() => {
    if (correcao?.finalizada) return router.refresh();
    setCorrecao(null);
    setEscolha(null);
    setIndice((i) => i + 1);
  }, [correcao, router]);

  // Teclado: A–E ou 1–5 escolhem, Enter confirma / avança.
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!q) return;
      const k = e.key.toUpperCase();
      const i = LETRAS.indexOf(k) >= 0 ? LETRAS.indexOf(k) : "12345".indexOf(k);
      if (i >= 0 && i < q.alternativas.length && !correcao) setEscolha(i);
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (correcao) proxima();
        else if (escolha !== null) confirmar(escolha);
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [q, correcao, escolha, confirmar, proxima]);

  const total = sessao.questoes.length;
  const numero = total - pendentes.length + indice + 1;

  if (!q) {
    // Todas respondidas, mas a página ainda não recarregou.
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-texto-suave">Todas as questões foram respondidas.</p>
        <button type="button" onClick={encerrar} className="inline-flex h-12 items-center gap-2 rounded-controle bg-marca px-5 font-medium text-marca-texto hover:opacity-90">
          Ver resultado <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm tabular-nums text-texto-suave">Questão {numero} de {total}</span>
          {!simulado && (
            <span className="font-mono text-sm tabular-nums text-texto-fraco">· {placar.acertos} de {placar.feitas} certas</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {sessao.tempoLimite && <Cronometro inicio={sessao.iniciadaEm} limite={sessao.tempoLimite} aoAcabar={encerrar} />}
          <button type="button" onClick={encerrar} disabled={pendente} className="inline-flex h-11 items-center rounded-controle px-3 text-sm text-texto-suave hover:bg-superficie-2 hover:text-texto">
            Terminar agora
          </button>
        </div>
      </div>
      <div role="progressbar" aria-label="Progresso na lista" aria-valuenow={numero - 1} aria-valuemin={0} aria-valuemax={total} className="h-1.5 w-full overflow-hidden rounded-full bg-superficie-2">
        <div className="h-full rounded-full bg-marca transition-[width] duration-200" style={{ width: `${((numero - 1) / total) * 100}%` }} />
      </div>

      <article aria-labelledby={`enunciado-${q.id}`} className="rounded-cartao border border-borda bg-superficie p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-borda px-2.5 py-0.5 font-mono text-texto-suave">{ROTULO_DIF[q.dificuldade]}</span>
          {q.assunto && <span className="rounded-full border border-borda px-2.5 py-0.5 text-texto-suave">{q.assunto}</span>}
          <Link href={q.aulaHref} className="ml-auto text-texto-fraco hover:text-marca">{q.aulaTitulo}</Link>
        </div>
        <div id={`enunciado-${q.id}`} className={`${TEXTO_QUESTAO} text-lg leading-relaxed`} dangerouslySetInnerHTML={{ __html: q.enunciado }} />
        {q.imagem && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={q.imagem} alt="Figura da questão" className="mt-4 max-h-80 w-auto rounded-controle border border-borda bg-white" />
        )}

        <div role="radiogroup" aria-labelledby={`enunciado-${q.id}`} className="mt-6 flex flex-col gap-2">
          {q.alternativas.map((alt, i) => {
            const marcada = escolha === i;
            const certa = correcao && i === correcao.correta;
            const errada = correcao && marcada && !correcao.acertou;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={marcada}
                disabled={Boolean(correcao) || pendente}
                onClick={() => setEscolha(i)}
                className={`flex min-h-12 items-start gap-3 rounded-controle border p-3 text-left transition-colors duration-150 disabled:cursor-default ${
                  certa
                    ? "border-sucesso bg-sucesso/10"
                    : errada
                      ? "border-erro bg-erro/10"
                      : marcada
                        ? "border-marca bg-marca/10"
                        : "border-borda hover:border-marca"
                }`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full border font-mono text-sm ${
                    certa ? "border-sucesso text-sucesso" : errada ? "border-erro text-erro" : marcada ? "border-marca bg-marca text-marca-texto" : "border-borda text-texto-suave"
                  }`}
                >
                  {LETRAS[i]}
                </span>
                <span className={`${TEXTO_QUESTAO} pt-0.5`} dangerouslySetInnerHTML={{ __html: alt }} />
                {certa && <CheckCircle2 size={18} className="ml-auto mt-1 shrink-0 text-sucesso" aria-label="Alternativa correta" />}
                {errada && <XCircle size={18} className="ml-auto mt-1 shrink-0 text-erro" aria-label="Sua resposta" />}
              </button>
            );
          })}
        </div>
      </article>

      {correcao && (
        <section aria-live="polite" className={`rounded-cartao border p-5 ${correcao.acertou ? "border-sucesso/50" : "border-erro/50"}`}>
          <h2 className={`flex items-center gap-2 font-titulo text-lg font-semibold ${correcao.acertou ? "text-sucesso" : "text-erro"}`}>
            {correcao.acertou ? <CheckCircle2 size={20} aria-hidden /> : <XCircle size={20} aria-hidden />}
            {correcao.acertou ? "Certa!" : escolha === null ? `Sem resposta. A certa é a ${LETRAS[correcao.correta]}.` : `Não foi dessa vez. A certa é a ${LETRAS[correcao.correta]}.`}
          </h2>
          <div className={`${TEXTO_QUESTAO} mt-3 text-texto-suave`} dangerouslySetInnerHTML={{ __html: correcao.explicacao }} />
          <Reportar questao={q.id} />
        </section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {erro ? <p role="alert" className="text-sm text-erro">{erro}</p> : <p className="hidden text-sm text-texto-fraco sm:block">Atalhos: A–E para escolher, Enter para confirmar.</p>}
        {correcao ? (
          <button type="button" onClick={proxima} className="inline-flex h-12 items-center justify-center gap-2 rounded-controle bg-marca px-6 font-medium text-marca-texto hover:opacity-90">
            {correcao.finalizada ? "Ver resultado" : "Próxima questão"} <ArrowRight size={18} aria-hidden />
          </button>
        ) : (
          <div className="flex gap-2">
            {simulado && (
              <button type="button" onClick={() => confirmar(null)} disabled={pendente} className="inline-flex h-12 flex-1 items-center justify-center rounded-controle border border-borda px-4 text-sm text-texto-suave hover:text-texto sm:flex-none">
                Pular
              </button>
            )}
            <button
              type="button"
              onClick={() => confirmar(escolha)}
              disabled={escolha === null || pendente}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-controle bg-marca px-6 font-medium text-marca-texto hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            >
              {pendente ? "Salvando…" : simulado ? "Responder e seguir" : "Confirmar resposta"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Cronometro({ inicio, limite, aoAcabar }: { inicio: string; limite: number; aoAcabar: () => void }) {
  const fim = new Date(inicio).getTime() + limite * 1000;
  const [resta, setResta] = useState<number | null>(null);
  const acabou = useRef(false);
  useEffect(() => {
    const tick = () => {
      const r = (fim - Date.now()) / 1000;
      setResta(r);
      if (r <= 0 && !acabou.current) {
        acabou.current = true;
        aoAcabar();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [fim, aoAcabar]);
  if (resta === null) return null;
  const pouco = resta < 300;
  return (
    <span role="timer" aria-label="Tempo restante" className={`inline-flex items-center gap-1.5 font-mono text-sm tabular-nums ${pouco ? "text-aviso" : "text-texto-suave"}`}>
      <Clock size={14} aria-hidden /> {mmss(resta)}
    </span>
  );
}

function Reportar({ questao }: { questao: string }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"livre" | "enviando" | "ok" | "erro">("livre");
  if (estado === "ok") return <p className="mt-4 text-sm text-texto-fraco">Obrigado. A questão vai ser revisada.</p>;
  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="mt-4 inline-flex h-11 items-center gap-1.5 text-sm text-texto-fraco hover:text-texto">
        <Flag size={14} aria-hidden /> A questão tem erro?
      </button>
    );
  }
  return (
    <form
      className="mt-4 flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setEstado("enviando");
        const r = await reportarQuestao(questao, texto);
        setEstado(r.ok ? "ok" : "erro");
      }}
    >
      <label htmlFor={`rep-${questao}`} className="text-sm text-texto-suave">O que está errado?</label>
      <textarea id={`rep-${questao}`} value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} className="rounded-controle border border-borda bg-superficie-2 p-3 text-base" />
      <div className="flex gap-2">
        <button type="submit" disabled={estado === "enviando"} className="inline-flex h-11 items-center rounded-controle border border-borda px-4 text-sm hover:border-marca">Enviar</button>
        <button type="button" onClick={() => setAberto(false)} className="inline-flex h-11 items-center px-3 text-sm text-texto-suave">Cancelar</button>
      </div>
      {estado === "erro" && <p role="alert" className="text-sm text-erro">Não foi possível enviar. Tente de novo.</p>}
    </form>
  );
}
