import { BookOpen, ListChecks, RefreshCw, Timer } from "lucide-react";
import { ROTULO_TIPO, type TipoAula } from "@/data/curriculo";

const ICONE = { conteudo: BookOpen, exercicios: ListChecks, revisao: RefreshCw, simulado: Timer } as const;

export function IconeTipo({ tipo, size = 16, className = "" }: { tipo: TipoAula; size?: number; className?: string }) {
  const I = ICONE[tipo];
  return <I size={size} strokeWidth={1.75} className={className} aria-hidden />;
}

export function ChipTipo({ tipo }: { tipo: TipoAula }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-borda px-2.5 py-0.5 font-mono text-xs text-texto-suave">
      <IconeTipo tipo={tipo} size={12} /> {ROTULO_TIPO[tipo]}
    </span>
  );
}
