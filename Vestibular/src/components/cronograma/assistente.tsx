"use client";

import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarCheck2, Star } from "lucide-react";
import { MATERIAS, getAulaPorId } from "@/data/curriculo";
import { gerarCronograma, MINUTOS_MIN, type ConfigPlano } from "@/lib/cronograma/gerador";
import { formatar, horas, NOMES_DIAS, type Dia } from "@/lib/cronograma/datas";
import { salvarPlano } from "@/app/(app)/cronograma/acoes";

interface Props {
  inicial: ConfigPlano;
  concluidas: [string, Dia][];
  hoje: Dia;
  editando: boolean;
  podeSalvar: boolean;
}

const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

export function Assistente({ inicial, concluidas, hoje, editando, podeSalvar }: Props) {
  const [cfg, setCfg] = useState<ConfigPlano>(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const router = useRouter();
  const adiada = useDeferredValue(cfg);
  const mapa = useMemo(() => new Map(concluidas), [concluidas]);
  const previa = useMemo(() => {
    if (!adiada.diasSemana.length || !adiada.materias.length) return null;
    return gerarCronograma({ config: adiada, hoje, concluidas: mapa });
  }, [adiada, hoje, mapa]);

  const muda = (p: Partial<ConfigPlano>) => setCfg((c) => ({ ...c, ...p }));
  const alterna = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    iniciar(async () => {
      const r = await salvarPlano(cfg);
      if (!r.ok) setErro(r.erro);
      else router.push("/cronograma");
    });
  }

  const noPrazo = previa && cfg.alvo && previa.fim ? previa.fim <= cfg.alvo : null;
  const minutosSemana = cfg.minutosPorDia * cfg.diasSemana.length;

  return (
    <form onSubmit={enviar} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <fieldset className="rounded-cartao border border-borda bg-superficie p-6">
          <legend className="sr-only">Dias de estudo</legend>
          <h2 className="font-titulo text-lg font-semibold">Em quais dias você estuda?</h2>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {ORDEM_DIAS.map((d) => {
              const on = cfg.diasSemana.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => muda({ diasSemana: alterna(cfg.diasSemana, d) })}
                  className={`h-11 rounded-controle border text-sm font-medium transition-colors duration-150 ${
                    on ? "border-marca bg-marca text-marca-texto" : "border-borda text-texto-suave hover:border-marca hover:text-texto"
                  }`}
                >
                  {NOMES_DIAS[d]}
                </button>
              );
            })}
          </div>

          <label htmlFor="tempo" className="mt-6 flex items-baseline justify-between">
            <span className="font-titulo text-lg font-semibold">Quanto tempo por dia?</span>
            <span className="font-mono text-sm tabular-nums text-marca">{horas(cfg.minutosPorDia)}</span>
          </label>
          <input
            id="tempo" type="range" min={MINUTOS_MIN} max={480} step={15} value={cfg.minutosPorDia}
            onChange={(e) => muda({ minutosPorDia: Number(e.target.value) })}
            className="mt-3 h-11 w-full accent-[var(--marca)]"
          />
          <p className="text-sm text-texto-fraco">{horas(minutosSemana)} por semana. Uma aula leva cerca de 40 min e cada revisão 10 a 15 min.</p>
        </fieldset>

        <fieldset className="grid gap-4 rounded-cartao border border-borda bg-superficie p-6 sm:grid-cols-2">
          <legend className="sr-only">Datas</legend>
          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Começar em</span>
            <input
              type="date" required min={hoje} value={cfg.inicio}
              onChange={(e) => e.target.value && muda({ inicio: e.target.value })}
              className="h-11 rounded-controle border border-borda bg-superficie-2 px-3 text-texto"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Data-alvo <span className="font-normal text-texto-fraco">(início das aulas na UFRGS)</span></span>
            <input
              type="date" min={cfg.inicio} value={cfg.alvo ?? ""}
              onChange={(e) => muda({ alvo: e.target.value || null })}
              className="h-11 rounded-controle border border-borda bg-superficie-2 px-3 text-texto"
            />
          </label>
        </fieldset>

        <fieldset className="rounded-cartao border border-borda bg-superficie p-6">
          <legend className="sr-only">Matérias</legend>
          <h2 className="font-titulo text-lg font-semibold">Matérias</h2>
          <p className="mt-1 text-sm text-texto-suave">A estrela marca prioridade: a matéria anda no dobro do ritmo e termina antes.</p>
          <ul className="mt-4 flex flex-col gap-2">
            {MATERIAS.map((m) => {
              const incluida = cfg.materias.includes(m.slug);
              const prioridade = cfg.prioridades.includes(m.slug);
              return (
                <li key={m.slug} className="flex items-center gap-2">
                  <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-controle border border-borda px-3 hover:border-marca">
                    <input
                      type="checkbox" checked={incluida} className="size-4 accent-[var(--marca)]"
                      onChange={() => muda({
                        materias: alterna(cfg.materias, m.slug),
                        prioridades: incluida ? cfg.prioridades.filter((p) => p !== m.slug) : cfg.prioridades,
                      })}
                    />
                    <span className={incluida ? "" : "text-texto-fraco"}>{m.nome}</span>
                    {previa?.fimPorMateria[m.slug] && (
                      <span className="ml-auto font-mono text-xs text-texto-fraco">até {formatar.curta(previa.fimPorMateria[m.slug])} {previa.fimPorMateria[m.slug].slice(0, 4)}</span>
                    )}
                  </label>
                  <button
                    type="button" disabled={!incluida} aria-pressed={prioridade}
                    aria-label={`Prioridade em ${m.nome}`}
                    onClick={() => muda({ prioridades: alterna(cfg.prioridades, m.slug) })}
                    className={`grid size-11 shrink-0 place-items-center rounded-controle border transition-colors duration-150 disabled:opacity-40 ${
                      prioridade ? "border-aviso text-aviso" : "border-borda text-texto-fraco hover:text-texto"
                    }`}
                  >
                    <Star size={18} fill={prioridade ? "currentColor" : "none"} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </div>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-cartao border border-borda bg-superficie p-6" aria-live="polite">
          <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Prévia</p>
          {!previa ? (
            <p className="mt-3 text-texto-suave">Escolha pelo menos um dia e uma matéria.</p>
          ) : (
            <>
              <h2 className="mt-2 font-titulo text-2xl font-semibold">
                {previa.fim ? <>Termina em {formatar.completa(previa.fim)}</> : "Tudo já concluído"}
              </h2>
              <p className="mt-2 text-sm text-texto-suave">
                {previa.aulasAgendadas} aulas e atividades, {previa.itens.filter((i) => i.etapaRevisao).length} revisões, {horas(minutosSemana)} por semana.
              </p>

              {noPrazo === true && (
                <p className="mt-4 flex gap-2 text-sm text-sucesso"><CalendarCheck2 size={18} className="shrink-0" aria-hidden /> Dá tempo de terminar antes da data-alvo.</p>
              )}
              {noPrazo === false && cfg.alvo && (
                <div className="mt-4 rounded-controle border border-aviso/40 bg-aviso/10 p-4 text-sm">
                  <p className="flex gap-2 font-medium text-aviso"><AlertTriangle size={18} className="shrink-0" aria-hidden /> Até {formatar.completa(cfg.alvo)} dá para fazer {previa.aulasNoPrazo} de {previa.aulasAgendadas} aulas.</p>
                  {previa.minutosNecessarios && (
                    <p className="mt-2 text-texto-suave">
                      Para terminar tudo no prazo seriam cerca de {horas(previa.minutosNecessarios)} por dia de estudo.
                      Uma saída é marcar Matemática e Física como prioridade, que são a base das primeiras cadeiras da Engenharia Civil.
                    </p>
                  )}
                </div>
              )}

              <h3 className="mt-6 text-sm font-medium">Primeiros dias</h3>
              <ol className="mt-2 flex flex-col gap-3">
                {[...new Set(previa.itens.map((i) => i.dia))].slice(0, 3).map((dia) => (
                  <li key={dia}>
                    <p className="font-mono text-xs text-texto-fraco">{formatar.longa(dia)}</p>
                    <ul className="mt-1 flex flex-col gap-1 text-sm">
                      {previa.itens.filter((i) => i.dia === dia).map((i) => {
                        const a = getAulaPorId(i.aulaId);
                        return (
                          <li key={`${i.aulaId}-${i.etapaRevisao}`} className="flex gap-2">
                            <span className="w-12 shrink-0 font-mono text-xs leading-5 text-texto-fraco">{i.minutos} min</span>
                            <span className="min-w-0">
                              {i.etapaRevisao ? <span className="text-texto-suave">Revisão: </span> : null}
                              {a?.aula.titulo} <span className="text-texto-fraco">· {a?.materia.nome}</span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ol>
            </>
          )}

          {erro && <p role="alert" className="mt-4 text-sm text-erro">{erro}</p>}
          {!podeSalvar && <p className="mt-4 text-sm text-texto-fraco">Entre na sua conta para salvar o cronograma.</p>}
          <button
            type="submit" disabled={!previa || pendente || !podeSalvar}
            className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-controle bg-marca px-5 font-medium text-marca-texto transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendente ? "Montando o cronograma…" : editando ? "Salvar e reorganizar" : "Gerar cronograma"}
          </button>
          {editando && <p className="mt-2 text-center text-xs text-texto-fraco">O que você já fez e os itens que arrastou continuam no lugar.</p>}
        </div>
      </div>
    </form>
  );
}
