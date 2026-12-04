"use client";

import { useState, useTransition } from "react";
import { CalendarPlus, Check } from "lucide-react";
import { agendarRevisao } from "@/app/(app)/acoes-preparo";

/** "Pôr no cronograma": agenda uma revisão da aula para hoje. */
export function BotaoAgendarRevisao({ aula }: { aula: string }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  if (msg?.ok) {
    return (
      <span role="status" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-sucesso">
        <Check size={14} aria-hidden /> {msg.texto}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            const r = await agendarRevisao(aula);
            setMsg(r.ok ? { ok: true, texto: r.aviso ?? "No cronograma de hoje" } : { ok: false, texto: r.erro });
          })
        }
        className="inline-flex min-h-11 items-center gap-1.5 rounded-controle px-2 text-xs font-medium text-marca hover:underline disabled:opacity-60"
      >
        <CalendarPlus size={14} aria-hidden /> {pendente ? "Agendando…" : "Pôr no cronograma"}
      </button>
      {msg && !msg.ok && <span role="alert" className="text-xs text-erro">{msg.texto}</span>}
    </span>
  );
}
