"use client";

import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { MATERIAS } from "@/data/curriculo";
import { salvarPesos } from "@/app/(app)/acoes-preparo";

/**
 * Pesos de cada matéria no % geral. Os números são relativos: o painel
 * divide cada um pela soma, então a coluna da direita mostra a fatia real.
 */
export function FormularioPesos({ inicial, podeSalvar }: { inicial: Record<string, number>; podeSalvar: boolean }) {
  const padrao = Object.fromEntries(MATERIAS.map((m) => [m.slug, m.peso]));
  const [pesos, setPesos] = useState<Record<string, number>>(inicial);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  const soma = MATERIAS.reduce((s, m) => s + (pesos[m.slug] ?? 0), 0);
  const ehPadrao = MATERIAS.every((m) => pesos[m.slug] === m.peso);
  const fatia = (v: number) => (soma > 0 ? Math.round((v / soma) * 1000) / 10 : 0);

  function salvar(valor: Record<string, number> | null) {
    setMsg(null);
    iniciar(async () => {
      const r = await salvarPesos(valor);
      setMsg(r.ok ? { ok: true, texto: "Pesos salvos. O painel já usa os novos valores." } : { ok: false, texto: r.erro });
      if (r.ok && valor === null) setPesos(padrao);
    });
  }

  return (
    <div className="mt-4">
      <ul className="flex flex-col gap-3">
        {MATERIAS.map((m) => {
          const v = pesos[m.slug] ?? 0;
          const id = `peso-${m.slug}`;
          return (
            <li key={m.slug} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_4rem]">
              <label htmlFor={id} className="text-sm">{m.nome}</label>
              <input
                id={id}
                type="range"
                min={0}
                max={60}
                step={5}
                value={v}
                onChange={(e) => {
                  setMsg(null);
                  setPesos({ ...pesos, [m.slug]: Number(e.target.value) });
                }}
                aria-valuetext={`${fatia(v)}% do preparo geral`}
                className="h-11 w-full accent-[var(--marca)]"
              />
              <span className="text-right font-mono text-sm tabular-nums">{fatia(v).toLocaleString("pt-BR")}%</span>
            </li>
          );
        })}
      </ul>
      {soma !== 100 && soma > 0 && (
        <p className="mt-3 text-xs text-texto-fraco">Os controles somam {soma}; a coluna da direita mostra a fatia de cada matéria depois de dividir pela soma.</p>
      )}
      {soma === 0 && <p role="alert" className="mt-3 text-xs text-erro">Pelo menos uma matéria precisa de peso.</p>}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!podeSalvar || pendente || soma === 0}
          onClick={() => salvar(ehPadrao ? null : pesos)}
          className="inline-flex h-11 items-center rounded-controle bg-marca px-5 text-sm font-medium text-marca-texto hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente ? "Salvando…" : "Salvar pesos"}
        </button>
        <button
          type="button"
          disabled={!podeSalvar || pendente || ehPadrao}
          onClick={() => salvar(null)}
          className="inline-flex h-11 items-center gap-2 rounded-controle border border-borda px-4 text-sm font-medium text-texto-suave hover:border-marca hover:text-texto disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCcw size={15} aria-hidden /> Voltar ao padrão
        </button>
        {!podeSalvar && <span className="text-xs text-texto-fraco">Entre na sua conta para salvar.</span>}
        {msg && <span role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-sucesso" : "text-erro"}`}>{msg.texto}</span>}
      </div>
    </div>
  );
}
