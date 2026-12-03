"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { CalendarClock, CheckCircle2, Circle, Pin, RefreshCw } from "lucide-react";
import type { ItemVisao } from "@/lib/cronograma/dados";
import { formatar, horas, type Dia } from "@/lib/cronograma/datas";
import { corNivel } from "@/components/ui";
import { excluirPlano, marcarItem, moverItem, reorganizar } from "@/app/(app)/cronograma/acoes";

interface DiaVisao {
  dia: Dia;
  estudo: boolean;
  itens: ItemVisao[];
}

type Acao = { tipo: "mover"; id: string; dia: Dia } | { tipo: "marcar"; id: string; feito: boolean };

export function Calendario({ dias, hoje, minutosPorDia, podeEditar }: { dias: DiaVisao[]; hoje: Dia; minutosPorDia: number; podeEditar: boolean }) {
  const todos = dias.flatMap((d) => d.itens);
  const [itens, aplicar] = useOptimistic(todos, (estado: ItemVisao[], a: Acao) =>
    estado.map((i) =>
      i.id !== a.id ? i : a.tipo === "mover" ? { ...i, dia: a.dia, fixo: true } : { ...i, feito: a.feito },
    ),
  );
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<Dia | null>(null);

  function executar(a: Acao) {
    setErro(null);
    iniciar(async () => {
      aplicar(a);
      const r = a.tipo === "mover" ? await moverItem(a.id, a.dia) : await marcarItem(a.id, a.feito);
      if (!r.ok) setErro(r.erro);
    });
  }

  return (
    <>
      {erro && <p role="alert" className="mb-4 text-sm text-erro">{erro}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 xl:gap-2">
        {dias.map(({ dia, estudo }) => {
          const doDia = itens.filter((i) => i.dia === dia);
          const total = doDia.reduce((s, i) => s + i.minutos, 0);
          const ehHoje = dia === hoje;
          return (
            <section
              key={dia}
              aria-label={formatar.longa(dia)}
              onDragOver={(e) => {
                if (!arrastando || dia < hoje) return;
                e.preventDefault();
                setAlvo(dia);
              }}
              onDragLeave={() => setAlvo((x) => (x === dia ? null : x))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || arrastando;
                setAlvo(null);
                setArrastando(null);
                const item = itens.find((i) => i.id === id);
                if (id && item && item.dia !== dia && dia >= hoje) executar({ tipo: "mover", id, dia });
              }}
              className={`flex min-w-0 flex-col rounded-cartao border p-3 transition-colors duration-150 lg:min-h-64 xl:p-2 ${
                alvo === dia ? "border-marca bg-marca/10" : ehHoje ? "border-marca/60 bg-superficie" : "border-borda bg-superficie"
              } ${estudo || doDia.length ? "" : "opacity-60"}`}
            >
              <header className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2 px-1">
                <h3 className={`text-sm font-semibold ${ehHoje ? "text-marca" : ""}`}>
                  {maiuscula(formatar.semana(dia))} <span className="font-normal text-texto-suave">{formatar.curta(dia)}</span>
                  {ehHoje && <span className="sr-only"> (hoje)</span>}
                </h3>
                {doDia.length > 0 && (
                  <span className={`font-mono text-[11px] tabular-nums ${total > minutosPorDia ? "text-aviso" : "text-texto-fraco"}`}>{horas(total)}</span>
                )}
              </header>
              {doDia.length === 0 ? (
                <p className="py-2 text-xs text-texto-fraco">{estudo ? "Nada agendado." : "Folga."}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {doDia.map((i) => (
                    <Item
                      key={i.id}
                      item={i}
                      hoje={hoje}
                      podeEditar={podeEditar}
                      atrasado={!i.feito && i.dia < hoje}
                      onArrastar={setArrastando}
                      onMarcar={(feito) => executar({ tipo: "marcar", id: i.id, feito })}
                      onMover={(d) => executar({ tipo: "mover", id: i.id, dia: d })}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function Item({ item, hoje, podeEditar, atrasado, onArrastar, onMarcar, onMover }: {
  item: ItemVisao; hoje: Dia; podeEditar: boolean; atrasado: boolean;
  onArrastar: (id: string | null) => void; onMarcar: (feito: boolean) => void; onMover: (dia: Dia) => void;
}) {
  const [movendo, setMovendo] = useState(false);
  const [novoDia, setNovoDia] = useState(item.dia < hoje ? hoje : item.dia);
  const arrastavel = podeEditar && !item.feito;
  return (
    <li
      draggable={arrastavel}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", item.id);
        e.dataTransfer.effectAllowed = "move";
        onArrastar(item.id);
      }}
      onDragEnd={() => onArrastar(null)}
      className={`group rounded-controle border border-borda bg-superficie-2 p-2 text-sm xl:text-[13px] ${arrastavel ? "pointer-fine:cursor-grab pointer-fine:active:cursor-grabbing" : ""} ${item.feito ? "opacity-60" : ""}`}
      style={{ borderLeft: `3px solid ${corNivel(item.nivel)}` }}
    >
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          disabled={!podeEditar}
          onClick={() => onMarcar(!item.feito)}
          aria-pressed={item.feito}
          aria-label={item.feito ? `Desmarcar ${item.titulo}` : `Marcar ${item.titulo} como feito`}
          className="-my-1.5 -ml-1.5 grid size-9 shrink-0 place-items-center rounded-full text-texto-fraco hover:text-sucesso disabled:cursor-not-allowed"
        >
          {item.feito ? <CheckCircle2 size={18} className="text-sucesso" aria-hidden /> : <Circle size={18} aria-hidden />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide text-texto-fraco" title={`${item.rotulo} · ${item.materia}, módulo ${item.modulo}`}>
            {item.etapa && <RefreshCw size={11} className="shrink-0" aria-hidden />}
            <span className="truncate">{item.materiaCurta} · {item.rotuloCurto}</span>
          </p>
          <Link href={item.href} className={`mt-0.5 block leading-snug break-words hyphens-auto hover:text-marca ${item.feito ? "line-through" : ""}`}>
            {item.titulo}
          </Link>
          <p className="mt-1 flex items-center gap-2 text-xs text-texto-fraco">
            <span className={`font-mono tabular-nums ${atrasado ? "text-aviso" : ""}`}>{item.minutos} min{atrasado ? " · atrasado" : ""}</span>
            {item.fixo && <Pin size={11} aria-label="Movido à mão" />}
          </p>
        </div>
      </div>
      {arrastavel && (
        movendo ? (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setMovendo(false);
              if (novoDia && novoDia !== item.dia) onMover(novoDia);
            }}
          >
            <label className="sr-only" htmlFor={`mover-${item.id}`}>Novo dia</label>
            <input
              id={`mover-${item.id}`} type="date" min={hoje} value={novoDia} onChange={(e) => setNovoDia(e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-controle border border-borda bg-superficie px-2 text-xs text-texto"
            />
            <button className="h-9 rounded-controle bg-marca px-3 text-xs font-medium text-marca-texto">Mover</button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setMovendo(true)}
            className="mt-1 inline-flex h-8 items-center gap-1 text-xs text-texto-fraco hover:text-texto pointer-fine:sr-only pointer-fine:focus:not-sr-only"
          >
            <CalendarClock size={13} aria-hidden /> Mudar de dia
          </button>
        )
      )}
    </li>
  );
}

function maiuscula(t: string) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Reorganiza sozinho uma vez por dia quando há itens atrasados. */
export function ReorganizacaoAutomatica({ atrasados, feitaHoje }: { atrasados: number; feitaHoje: boolean }) {
  const [msg, setMsg] = useState<string | null>(null);
  const disparou = useRef(false);
  useEffect(() => {
    if (disparou.current || atrasados === 0 || feitaHoje) return;
    disparou.current = true;
    setMsg("Reorganizando os itens atrasados…");
    reorganizar().then((r) =>
      setMsg(r.ok ? `Você tinha ${atrasados} ${atrasados === 1 ? "item atrasado" : "itens atrasados"}. O plano foi refeito a partir de hoje.` : r.erro),
    );
  }, [atrasados, feitaHoje]);
  if (!msg) return null;
  return <p role="status" className="mb-4 rounded-controle border border-aviso/40 bg-aviso/10 px-4 py-3 text-sm">{msg}</p>;
}

export function BotaoReorganizar() {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pendente}
        onClick={() => iniciar(async () => {
          const r = await reorganizar();
          setMsg(r.ok ? "Plano refeito a partir de hoje." : r.erro);
        })}
        className="inline-flex h-11 items-center gap-2 rounded-controle border border-borda px-4 text-sm font-medium hover:border-marca disabled:opacity-60"
      >
        <RefreshCw size={16} className={pendente ? "animate-spin" : ""} aria-hidden /> {pendente ? "Reorganizando…" : "Reorganizar"}
      </button>
      {msg && <p role="status" className="text-xs text-texto-suave">{msg}</p>}
    </div>
  );
}

/** Apagar o cronograma, com confirmação em dois cliques. */
export function BotaoExcluir() {
  const [confirmando, setConfirmando] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  if (!confirmando)
    return (
      <button type="button" onClick={() => setConfirmando(true)} className="inline-flex h-11 items-center px-2 text-sm text-texto-fraco hover:text-erro">
        Apagar cronograma
      </button>
    );
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-texto-suave">Apagar o cronograma? O progresso nas aulas continua salvo.</span>
      <button
        type="button" disabled={pendente}
        onClick={() => iniciar(async () => { const r = await excluirPlano(); if (!r.ok) setErro(r.erro); })}
        className="inline-flex h-11 items-center rounded-controle border border-erro px-4 font-medium text-erro disabled:opacity-60"
      >
        {pendente ? "Apagando…" : "Apagar"}
      </button>
      <button type="button" onClick={() => setConfirmando(false)} className="inline-flex h-11 items-center px-2 text-texto-suave hover:text-texto">Cancelar</button>
      {erro && <p role="alert" className="w-full text-erro">{erro}</p>}
    </div>
  );
}
