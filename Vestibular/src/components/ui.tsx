import type { Nivel } from "@/data/curriculo";

export function Cabecalho({ titulo, descricao, children }: { titulo: string; descricao?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-titulo text-3xl font-semibold tracking-tight sm:text-4xl">{titulo}</h1>
        {descricao && <p className="mt-2 max-w-2xl text-texto-suave">{descricao}</p>}
      </div>
      {children}
    </header>
  );
}

export function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-cartao border border-borda bg-superficie p-6 ${className}`}>{children}</div>;
}

const COR_NIVEL: Record<Nivel, string> = {
  1: "var(--nivel-1)",
  2: "var(--nivel-2)",
  3: "var(--nivel-3)",
};

export function corNivel(n: Nivel) {
  return COR_NIVEL[n];
}

export function SeloNivel({ nivel, nome }: { nivel: Nivel; nome?: string }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
      style={{ color: COR_NIVEL[nivel], borderColor: `color-mix(in srgb, ${COR_NIVEL[nivel]} 40%, transparent)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: COR_NIVEL[nivel] }} aria-hidden />
      Nível {nivel}
      {nome ? ` · ${nome}` : ""}
    </span>
  );
}

/** Barra de progresso fina. valor de 0 a 100. */
export function Barra({ valor, cor = "var(--marca)", rotulo }: { valor: number; cor?: string; rotulo: string }) {
  const v = Math.max(0, Math.min(100, valor));
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-superficie-2">
      <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${v}%`, background: cor }} />
    </div>
  );
}

/** Anel de % de preparo. */
export function Anel({ valor, tamanho = 168 }: { valor: number; tamanho?: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, valor));
  return (
    <svg viewBox="0 0 100 100" width={tamanho} height={tamanho} role="img" aria-label={`${Math.round(v)}% preparado`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--superficie-2)" strokeWidth="8" />
      <circle
        cx="50" cy="50" r={r} fill="none" stroke="var(--marca)" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} transform="rotate(-90 50 50)"
      />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="font-titulo" fontSize="22" fontWeight="600" fill="var(--texto)">
        {Math.round(v)}%
      </text>
    </svg>
  );
}

/** Estado de "ainda não construído", dizendo qual etapa entrega a tela. */
export function EmBreve({ etapa, titulo, texto, icone }: { etapa: number; titulo: string; texto: string; icone: React.ReactNode }) {
  return (
    <Cartao className="flex flex-col items-start gap-4 py-10 sm:flex-row sm:items-center sm:gap-6">
      <div className="grid size-14 shrink-0 place-items-center rounded-cartao bg-superficie-2 text-marca">{icone}</div>
      <div>
        <p className="font-mono text-xs uppercase tracking-wider text-texto-fraco">Etapa {etapa} do plano</p>
        <h2 className="mt-1 font-titulo text-xl font-semibold">{titulo}</h2>
        <p className="mt-2 max-w-xl text-texto-suave">{texto}</p>
      </div>
    </Cartao>
  );
}
