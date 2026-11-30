"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { marcarAula, registrarEstudo } from "@/app/(app)/materias/acoes";

/** Botão "Marcar como concluída", com resposta imediata. */
export function BotaoConcluir({ id, concluida, habilitado }: { id: string; concluida: boolean; habilitado: boolean }) {
  const [otimista, setOtimista] = useOptimistic(concluida);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function alternar() {
    setErro(null);
    iniciar(async () => {
      setOtimista(!otimista);
      const r = await marcarAula(id, !otimista);
      if (!r.ok) setErro(r.erro);
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={alternar}
        disabled={!habilitado || pendente}
        aria-pressed={otimista}
        className={`inline-flex h-12 items-center gap-2 rounded-controle px-5 font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${
          otimista ? "border border-sucesso bg-transparent text-sucesso" : "bg-marca text-marca-texto hover:opacity-90"
        }`}
      >
        {otimista ? <CheckCircle2 size={18} aria-hidden /> : <Circle size={18} aria-hidden />}
        {otimista ? "Aula concluída" : "Marcar como concluída"}
      </button>
      {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
      {!habilitado && <p className="text-sm text-texto-fraco">Entre na sua conta para salvar o progresso.</p>}
    </div>
  );
}

/**
 * Registra a visita à aula e soma 1 minuto de estudo a cada minuto com a aba
 * visível. Não desenha nada.
 */
export function RegistroEstudo({ id }: { id: string }) {
  useEffect(() => {
    void registrarEstudo(id, 0);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void registrarEstudo(id, 60);
    }, 60_000);
    return () => clearInterval(t);
  }, [id]);
  return null;
}
