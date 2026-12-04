"use client";

export function BotaoRecarregar() {
  return (
    <button type="button" onClick={() => location.reload()} className="inline-flex h-11 items-center rounded-controle bg-marca px-5 font-medium text-marca-texto">
      Tentar de novo
    </button>
  );
}
